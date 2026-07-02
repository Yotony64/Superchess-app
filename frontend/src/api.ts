// Backend client. Failures are swallowed so the game never blocks on network.

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface SavedGame {
  id: string;
  mode: string;
  white_name: string;
  black_name: string;
  result: string;
  winner: string | null;
  moves: string[];
  move_count: number;
  created_at: string;
}

export interface Stats {
  total: number;
  white_wins: number;
  black_wins: number;
  draws: number;
  vs_ai: number;
  local: number;
}

export async function saveGame(payload: {
  mode: string;
  white_name: string;
  black_name: string;
  result: string;
  winner: string | null;
  moves: string[];
}): Promise<void> {
  try {
    await fetch(`${BASE}/api/games`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, move_count: payload.moves.length }),
    });
  } catch {
    // offline / preview — ignore
  }
}

export async function fetchGames(): Promise<SavedGame[]> {
  try {
    const r = await fetch(`${BASE}/api/games`);
    if (!r.ok) return [];
    return await r.json();
  } catch {
    return [];
  }
}

export async function fetchStats(): Promise<Stats | null> {
  try {
    const r = await fetch(`${BASE}/api/stats`);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}
