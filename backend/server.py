from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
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
