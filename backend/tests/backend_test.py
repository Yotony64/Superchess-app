"""
Superchess backend API tests.
Covers: GET /api/, POST /api/games, GET /api/games, GET /api/stats
"""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://superchess-mobile.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# -------- Root endpoint --------
class TestRoot:
    def test_root_message(self, api):
        r = api.get(f"{API}/", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "message" in data
        assert "Superchess" in data["message"]


# -------- Games CRUD --------
class TestGames:
    def test_create_game_and_persist(self, api):
        payload = {
            "mode": "ai",
            "white_name": "TEST_Alice",
            "black_name": "TEST_IA",
            "result": "checkmate",
            "winner": "white",
            "moves": ["Qd1", "Kd8", "Qxd8#"],
            "move_count": 3,
        }
        r = api.post(f"{API}/games", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        game = r.json()
        assert game["id"]
        assert game["created_at"]
        assert game["mode"] == "ai"
        assert game["white_name"] == "TEST_Alice"
        assert game["result"] == "checkmate"
        assert game["winner"] == "white"
        assert game["moves"] == ["Qd1", "Kd8", "Qxd8#"]

        # verify listing contains new game
        list_r = api.get(f"{API}/games", timeout=15)
        assert list_r.status_code == 200
        games = list_r.json()
        ids = [g["id"] for g in games]
        assert game["id"] in ids

    def test_create_draw_local_game(self, api):
        payload = {
            "mode": "local",
            "white_name": "TEST_P1",
            "black_name": "TEST_P2",
            "result": "stalemate",
            "winner": None,
            "moves": ["e2e4"],
            "move_count": 1,
        }
        r = api.post(f"{API}/games", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        game = r.json()
        assert game["winner"] is None
        assert game["mode"] == "local"

    def test_list_games_newest_first(self, api):
        # Create two games in known order
        first = {
            "mode": "local", "white_name": "TEST_First", "black_name": "TEST_X",
            "result": "resign", "winner": "black", "moves": [], "move_count": 0,
        }
        r1 = api.post(f"{API}/games", json=first, timeout=15)
        assert r1.status_code == 200
        time.sleep(1.1)  # ensure created_at differs
        second = {
            "mode": "ai", "white_name": "TEST_Second", "black_name": "TEST_Y",
            "result": "timeout", "winner": "white", "moves": [], "move_count": 0,
        }
        r2 = api.post(f"{API}/games", json=second, timeout=15)
        assert r2.status_code == 200
        id2 = r2.json()["id"]
        id1 = r1.json()["id"]

        r = api.get(f"{API}/games", timeout=15)
        assert r.status_code == 200
        games = r.json()
        assert len(games) > 0
        # The most recent among our two should appear before the older one.
        idx1 = next((i for i, g in enumerate(games) if g["id"] == id1), None)
        idx2 = next((i for i, g in enumerate(games) if g["id"] == id2), None)
        assert idx1 is not None and idx2 is not None
        assert idx2 < idx1, f"Expected newest first: idx2={idx2} < idx1={idx1}"

    def test_list_returns_no_mongo_id(self, api):
        r = api.get(f"{API}/games", timeout=15)
        assert r.status_code == 200
        for g in r.json():
            assert "_id" not in g


# -------- Stats --------
class TestStats:
    def test_stats_shape_and_counts(self, api):
        r = api.get(f"{API}/stats", timeout=15)
        assert r.status_code == 200, r.text
        s = r.json()
        for k in ("total", "white_wins", "black_wins", "draws", "vs_ai", "local"):
            assert k in s
            assert isinstance(s[k], int)
        # totals should be consistent
        assert s["total"] >= s["white_wins"] + s["black_wins"] + s["draws"] - 0
        assert s["total"] == s["vs_ai"] + s["local"]

    def test_stats_reflects_new_game(self, api):
        before = api.get(f"{API}/stats", timeout=15).json()
        payload = {
            "mode": "ai", "white_name": "TEST_StatCheck", "black_name": "TEST_IA",
            "result": "checkmate", "winner": "black", "moves": [], "move_count": 0,
        }
        r = api.post(f"{API}/games", json=payload, timeout=15)
        assert r.status_code == 200
        after = api.get(f"{API}/stats", timeout=15).json()
        assert after["total"] == before["total"] + 1
        assert after["black_wins"] == before["black_wins"] + 1
        assert after["vs_ai"] == before["vs_ai"] + 1


# -------- Validation --------
class TestValidation:
    def test_create_game_missing_fields(self, api):
        r = api.post(f"{API}/games", json={"mode": "ai"}, timeout=15)
        assert r.status_code == 422
