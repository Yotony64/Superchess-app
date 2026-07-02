from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import random
import string
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")


# ---- Models ----
class GameCreate(BaseModel):
    mode: str                       # "local" | "ai"
    white_name: str
    black_name: str
    result: str                     # "checkmate" | "stalemate" | "resign" | "timeout"
    winner: Optional[str] = None    # "white" | "black" | None (draw)
    moves: List[str] = Field(default_factory=list)
    move_count: int = 0


class Game(GameCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


@api_router.get("/")
async def root():
    return {"message": "Superchess API"}


@api_router.post("/games", response_model=Game)
async def create_game(payload: GameCreate):
    game = Game(**payload.dict())
    await db.games.insert_one(game.dict())
    return game


@api_router.get("/games", response_model=List[Game])
async def list_games():
    docs = await db.games.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [Game(**d) for d in docs]


@api_router.get("/stats")
async def get_stats():
    docs = await db.games.find({}, {"_id": 0}).to_list(1000)
    total = len(docs)
    white_wins = sum(1 for d in docs if d.get("winner") == "white")
    black_wins = sum(1 for d in docs if d.get("winner") == "black")
    draws = sum(1 for d in docs if not d.get("winner"))
    vs_ai = sum(1 for d in docs if d.get("mode") == "ai")
    local = sum(1 for d in docs if d.get("mode") == "local")
    return {
        "total": total,
        "white_wins": white_wins,
        "black_wins": black_wins,
        "draws": draws,
        "vs_ai": vs_ai,
        "local": local,
    }


# ---- Online rooms (room-code multiplayer, polling-synced) ----
class RoomCreate(BaseModel):
    name: str
    color: str = "white"            # host color: "white" | "black"
    minutes: int = 10
    state: Dict[str, Any]           # serialized initial GameState from the client engine


class RoomJoin(BaseModel):
    name: str


class RoomMove(BaseModel):
    player_id: str
    state: Dict[str, Any]
    moves: List[str] = Field(default_factory=list)
    white_time: int
    black_time: int
    status: str
    winner: Optional[str] = None


def _room_public(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


async def _gen_code() -> str:
    alphabet = string.ascii_uppercase + string.digits
    for _ in range(20):
        code = "".join(random.choice(alphabet) for _ in range(5))
        if not await db.rooms.find_one({"code": code}):
            return code
    return uuid.uuid4().hex[:6].upper()


@api_router.post("/rooms")
async def create_room(payload: RoomCreate):
    host_color = "black" if payload.color == "black" else "white"
    code = await _gen_code()
    host_id = str(uuid.uuid4())
    secs = max(1, payload.minutes) * 60
    room = {
        "id": str(uuid.uuid4()),
        "code": code,
        "minutes": payload.minutes,
        "host": {"id": host_id, "name": payload.name or "Anfitrión", "color": host_color},
        "guest": None,
        "state": payload.state,
        "moves": [],
        "white_time": secs,
        "black_time": secs,
        "status": "waiting",       # "waiting" until guest joins, then engine status
        "winner": None,
        "version": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.rooms.insert_one(dict(room))
    return {"player_id": host_id, "color": host_color, "room": _room_public(dict(room))}


@api_router.post("/rooms/{code}/join")
async def join_room(code: str, payload: RoomJoin):
    room = await db.rooms.find_one({"code": code.upper()})
    if not room:
        raise HTTPException(status_code=404, detail="Sala no encontrada")
    if room.get("guest"):
        raise HTTPException(status_code=409, detail="La sala ya está llena")
    guest_color = "white" if room["host"]["color"] == "black" else "black"
    guest_id = str(uuid.uuid4())
    guest = {"id": guest_id, "name": payload.name or "Invitado", "color": guest_color}
    new_status = room["state"].get("status", "playing")
    await db.rooms.update_one(
        {"code": code.upper()},
        {"$set": {"guest": guest, "status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()},
         "$inc": {"version": 1}},
    )
    updated = await db.rooms.find_one({"code": code.upper()})
    return {"player_id": guest_id, "color": guest_color, "room": _room_public(updated)}


@api_router.get("/rooms/{code}")
async def get_room(code: str):
    room = await db.rooms.find_one({"code": code.upper()})
    if not room:
        raise HTTPException(status_code=404, detail="Sala no encontrada")
    return _room_public(room)


@api_router.post("/rooms/{code}/move")
async def push_move(code: str, payload: RoomMove):
    room = await db.rooms.find_one({"code": code.upper()})
    if not room:
        raise HTTPException(status_code=404, detail="Sala no encontrada")
    # identify player + color
    color = None
    if room["host"]["id"] == payload.player_id:
        color = room["host"]["color"]
    elif room.get("guest") and room["guest"]["id"] == payload.player_id:
        color = room["guest"]["color"]
    if color is None:
        raise HTTPException(status_code=403, detail="Jugador no pertenece a la sala")
    # turn ownership: the mover's color must match whose turn it was
    prev_turn = room["state"].get("turn")
    prev_status = room.get("status")
    if prev_status in ("waiting",) or not room.get("guest"):
        raise HTTPException(status_code=409, detail="La partida aún no ha comenzado")
    # allow terminal pushes (resign/timeout) by the affected player regardless of exact turn
    is_terminal_push = payload.status in ("resign", "timeout")
    if not is_terminal_push and prev_turn != color:
        raise HTTPException(status_code=409, detail="No es tu turno")
    await db.rooms.update_one(
        {"code": code.upper()},
        {"$set": {
            "state": payload.state,
            "moves": payload.moves,
            "white_time": payload.white_time,
            "black_time": payload.black_time,
            "status": payload.status,
            "winner": payload.winner,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }, "$inc": {"version": 1}},
    )
    updated = await db.rooms.find_one({"code": code.upper()})
    return _room_public(updated)


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
