"""
Superchess online rooms API tests.
Covers: POST /api/rooms, POST /api/rooms/{code}/join, GET /api/rooms/{code},
POST /api/rooms/{code}/move (with turn validation).
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://superchess-mobile.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _initial_state(turn="white"):
    # Minimal serialized GameState — engine values aren't validated by the server.
    return {
        "board": [[None] * 8 for _ in range(8)],
        "reserve": {"white": {}, "black": {}},
        "turn": turn,
        "status": "playing",
        "winner": None,
    }


# ---- Create ----
class TestCreateRoom:
    def test_create_room_returns_code_and_ids(self, api):
        payload = {"name": "TEST_Host", "color": "white", "minutes": 10, "state": _initial_state()}
        r = api.post(f"{API}/rooms", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "player_id" in data and data["player_id"]
        assert data["color"] == "white"
        room = data["room"]
        assert len(room["code"]) == 5
        assert room["code"].isalnum() and room["code"].isupper()
        assert room["host"]["name"] == "TEST_Host"
        assert room["host"]["color"] == "white"
        assert room["guest"] is None
        assert room["status"] == "waiting"
        assert room["white_time"] == 10 * 60
        assert room["black_time"] == 10 * 60
        assert room["version"] == 0
        assert "_id" not in room

    def test_create_room_as_black(self, api):
        payload = {"name": "TEST_HostB", "color": "black", "minutes": 5, "state": _initial_state()}
        r = api.post(f"{API}/rooms", json=payload, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["color"] == "black"
        assert data["room"]["host"]["color"] == "black"
        assert data["room"]["white_time"] == 5 * 60


# ---- Join ----
class TestJoinRoom:
    def test_join_flow_assigns_opposite_color(self, api):
        c = api.post(f"{API}/rooms", json={"name": "TEST_H", "color": "white", "minutes": 10, "state": _initial_state()}, timeout=15).json()
        code = c["room"]["code"]

        j = api.post(f"{API}/rooms/{code}/join", json={"name": "TEST_G"}, timeout=15)
        assert j.status_code == 200, j.text
        data = j.json()
        assert data["color"] == "black"  # opposite of host
        room = data["room"]
        assert room["guest"]["name"] == "TEST_G"
        assert room["guest"]["color"] == "black"
        assert room["status"] == "playing"  # no longer 'waiting'
        assert room["version"] == 1

    def test_join_room_not_found(self, api):
        r = api.post(f"{API}/rooms/ZZZZZ/join", json={"name": "TEST_X"}, timeout=15)
        assert r.status_code == 404

    def test_join_full_room_returns_409(self, api):
        c = api.post(f"{API}/rooms", json={"name": "TEST_H2", "color": "white", "minutes": 10, "state": _initial_state()}, timeout=15).json()
        code = c["room"]["code"]
        j1 = api.post(f"{API}/rooms/{code}/join", json={"name": "TEST_G1"}, timeout=15)
        assert j1.status_code == 200
        j2 = api.post(f"{API}/rooms/{code}/join", json={"name": "TEST_G2"}, timeout=15)
        assert j2.status_code == 409


# ---- Get ----
class TestGetRoom:
    def test_get_room_returns_state(self, api):
        c = api.post(f"{API}/rooms", json={"name": "TEST_H3", "color": "white", "minutes": 10, "state": _initial_state()}, timeout=15).json()
        code = c["room"]["code"]
        g = api.get(f"{API}/rooms/{code}", timeout=15)
        assert g.status_code == 200
        room = g.json()
        assert room["code"] == code
        assert "_id" not in room
        assert room["status"] == "waiting"

    def test_get_missing_room_404(self, api):
        r = api.get(f"{API}/rooms/AAAAA", timeout=15)
        assert r.status_code == 404


# ---- Move (turn validation) ----
class TestMoveTurns:
    @pytest.fixture(scope="class")
    def joined_room(self, api):
        c = api.post(f"{API}/rooms", json={"name": "TEST_HW", "color": "white", "minutes": 10, "state": _initial_state("white")}, timeout=15).json()
        code = c["room"]["code"]
        host_id = c["player_id"]
        j = api.post(f"{API}/rooms/{code}/join", json={"name": "TEST_GB"}, timeout=15).json()
        guest_id = j["player_id"]
        return {"code": code, "host_id": host_id, "guest_id": guest_id}

    def test_move_before_join_returns_409(self, api):
        c = api.post(f"{API}/rooms", json={"name": "TEST_Solo", "color": "white", "minutes": 10, "state": _initial_state("white")}, timeout=15).json()
        code = c["room"]["code"]
        host_id = c["player_id"]
        payload = {
            "player_id": host_id, "state": _initial_state("black"),
            "moves": ["Qd1"], "white_time": 600, "black_time": 600,
            "status": "playing", "winner": None,
        }
        r = api.post(f"{API}/rooms/{code}/move", json=payload, timeout=15)
        assert r.status_code == 409

    def test_out_of_turn_move_rejected(self, api, joined_room):
        # Black tries to move when it's white's turn -> 409
        payload = {
            "player_id": joined_room["guest_id"], "state": _initial_state("white"),
            "moves": ["Bad"], "white_time": 600, "black_time": 600,
            "status": "playing", "winner": None,
        }
        r = api.post(f"{API}/rooms/{joined_room['code']}/move", json=payload, timeout=15)
        assert r.status_code == 409

    def test_host_white_moves_then_guest_black_moves(self, api, joined_room):
        code = joined_room["code"]
        # White (host) plays, next turn goes to black
        p1 = {
            "player_id": joined_room["host_id"], "state": _initial_state("black"),
            "moves": ["Qd1"], "white_time": 590, "black_time": 600,
            "status": "playing", "winner": None,
        }
        r1 = api.post(f"{API}/rooms/{code}/move", json=p1, timeout=15)
        assert r1.status_code == 200, r1.text
        room1 = r1.json()
        assert room1["state"]["turn"] == "black"
        assert room1["moves"] == ["Qd1"]
        assert room1["version"] >= 2

        # GET verifies persistence
        g = api.get(f"{API}/rooms/{code}", timeout=15).json()
        assert g["state"]["turn"] == "black"
        assert g["moves"] == ["Qd1"]

        # Black (guest) plays, next turn goes to white
        p2 = {
            "player_id": joined_room["guest_id"], "state": _initial_state("white"),
            "moves": ["Qd1", "Qd8"], "white_time": 590, "black_time": 590,
            "status": "playing", "winner": None,
        }
        r2 = api.post(f"{API}/rooms/{code}/move", json=p2, timeout=15)
        assert r2.status_code == 200, r2.text
        assert r2.json()["state"]["turn"] == "white"
        assert r2.json()["moves"] == ["Qd1", "Qd8"]

    def test_unknown_player_move_403(self, api, joined_room):
        payload = {
            "player_id": "not-a-real-player", "state": _initial_state("black"),
            "moves": [], "white_time": 600, "black_time": 600,
            "status": "playing", "winner": None,
        }
        r = api.post(f"{API}/rooms/{joined_room['code']}/move", json=payload, timeout=15)
        assert r.status_code == 403

    def test_terminal_resign_allowed_out_of_turn(self, api):
        # Setup fresh room + join
        c = api.post(f"{API}/rooms", json={"name": "TEST_HR", "color": "white", "minutes": 10, "state": _initial_state("white")}, timeout=15).json()
        code = c["room"]["code"]
        host_id = c["player_id"]
        j = api.post(f"{API}/rooms/{code}/join", json={"name": "TEST_GR"}, timeout=15).json()
        guest_id = j["player_id"]
        # Black (guest) resigns even though it's white's turn — must be allowed
        payload = {
            "player_id": guest_id, "state": _initial_state("white"),
            "moves": [], "white_time": 600, "black_time": 600,
            "status": "resign", "winner": "white",
        }
        r = api.post(f"{API}/rooms/{code}/move", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        room = r.json()
        assert room["status"] == "resign"
        assert room["winner"] == "white"

    def test_move_missing_room_404(self, api):
        payload = {
            "player_id": "x", "state": _initial_state(),
            "moves": [], "white_time": 600, "black_time": 600,
            "status": "playing", "winner": None,
        }
        r = api.post(f"{API}/rooms/NOPE1/move", json=payload, timeout=15)
        assert r.status_code == 404
