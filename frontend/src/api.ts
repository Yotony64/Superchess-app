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

// ---- Online rooms ----
export interface RoomPlayer {
  id: string;
  name: string;
  color: "white" | "black";
}
export interface Room {
  id: string;
  code: string;
  minutes: number;
  host: RoomPlayer;
  guest: RoomPlayer | null;
  state: any;
  moves: string[];
  white_time: number;
  black_time: number;
  status: string;
  winner: string | null;
  version: number;
}

export async function createRoom(payload: {
  name: string;
  color: "white" | "black";
  minutes: number;
  state: any;
}): Promise<{ player_id: string; color: "white" | "black"; room: Room }> {
  const r = await fetch(`${BASE}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error("No se pudo crear la sala");
  return await r.json();
}

export async function joinRoom(
  code: string,
  name: string,
): Promise<{ player_id: string; color: "white" | "black"; room: Room }> {
  const r = await fetch(`${BASE}/api/rooms/${code}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (r.status === 404) throw new Error("Sala no encontrada");
  if (r.status === 409) throw new Error("La sala ya está llena");
  if (!r.ok) throw new Error("No se pudo unir a la sala");
  return await r.json();
}

export async function getRoom(code: string): Promise<Room | null> {
  try {
    const r = await fetch(`${BASE}/api/rooms/${code}`);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

export async function pushMove(
  code: string,
  payload: {
    player_id: string;
    state: any;
    moves: string[];
    white_time: number;
    black_time: number;
    status: string;
    winner: string | null;
  },
): Promise<Room | null> {
  try {
    const r = await fetch(`${BASE}/api/rooms/${code}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}
