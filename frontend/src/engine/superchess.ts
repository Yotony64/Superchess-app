// Superchess engine — pure, immutable game logic.
// Board: board[row][col]; row 0 = rank 8 (black home, top), row 7 = rank 1 (white home, bottom).
// col 0 = file 'a'. White plays up the board (row decreases), black plays down.
//
// Superchess rules implemented:
//  - Game starts with ONLY the two kings on the board (e1 / e8). Everything else is in reserve.
//  - A turn is one of: move a piece, capture, castle, PLACE a reserve piece, or a
//    RESERVED-RIGHT capture (a reserve piece captures an enemy sitting on one of its home squares).
//  - Placement zones: Queen -> its home square only; Pawns -> ranks 2-4 (white) / 5-7 (black);
//    Rooks & Knights -> any empty square; Bishops -> any empty square but the two initial
//    bishops must stand on opposite colors (unless one was captured).
//  - Standard check / checkmate / stalemate. Castling is a special king move (rook may come
//    from its corner OR from reserve). Pawn promotion at the last rank.

export type Color = "white" | "black";
export type PieceType = "K" | "Q" | "R" | "B" | "N" | "P";

export interface Piece {
  type: PieceType;
  color: Color;
}
export type Cell = Piece | null;
export type Board = Cell[][];

export interface Reserve {
  K: number;
  Q: number;
  R: number;
  B: number;
  N: number;
  P: number;
}

export type GameStatus =
  | "playing"
  | "check"
  | "checkmate"
  | "stalemate"
  | "resign"
  | "timeout";

export interface GameState {
  board: Board;
  reserve: { white: Reserve; black: Reserve };
  turn: Color;
  kingMoved: { white: boolean; black: boolean };
  status: GameStatus;
  winner: Color | null;
}

export type Action =
  | { kind: "move"; from: [number, number]; to: [number, number]; promo?: PieceType }
  | { kind: "place"; piece: PieceType; to: [number, number] }
  | { kind: "castle"; side: "king" | "queen" }
  | { kind: "reservedCapture"; piece: PieceType; to: [number, number] };

export const FILES = "abcdefgh";
const RESERVE_TYPES: PieceType[] = ["Q", "R", "B", "N", "P"];

export function sq(pos: [number, number]): string {
  return FILES[pos[1]] + (8 - pos[0]);
}
function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}
export function isDarkSquare(r: number, c: number): boolean {
  return (r + c) % 2 === 1;
}
function cloneBoard(b: Board): Board {
  return b.map((row) => row.slice());
}
function opponent(color: Color): Color {
  return color === "white" ? "black" : "white";
}

export function initialState(): GameState {
  const board: Board = Array.from({ length: 8 }, () =>
    Array.from({ length: 8 }, () => null as Cell),
  );
  board[7][4] = { type: "K", color: "white" };
  board[0][4] = { type: "K", color: "black" };
  return {
    board,
    reserve: {
      white: { K: 0, Q: 1, R: 2, B: 2, N: 2, P: 8 },
      black: { K: 0, Q: 1, R: 2, B: 2, N: 2, P: 8 },
    },
    turn: "white",
    kingMoved: { white: false, black: false },
    status: "playing",
    winner: null,
  };
}

// Home squares used for the "reserved right" capture (and Q/K placement).
export function reservedHome(color: Color, type: PieceType): [number, number][] {
  const back = color === "white" ? 7 : 0;
  switch (type) {
    case "K":
      return [[back, 4]];
    case "Q":
      return [[back, 3]];
    case "R":
      return [
        [back, 0],
        [back, 7],
      ];
    case "N":
      return [
        [back, 1],
        [back, 6],
      ];
    case "B":
      return [
        [back, 2],
        [back, 5],
      ];
    case "P": {
      const r = color === "white" ? 6 : 1;
      return Array.from({ length: 8 }, (_, c) => [r, c] as [number, number]);
    }
  }
}

// ---- attack detection ----
function raysHit(
  b: Board,
  r: number,
  c: number,
  tr: number,
  tc: number,
  dirs: [number, number][],
): boolean {
  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      if (nr === tr && nc === tc) return true;
      if (b[nr][nc]) break;
      nr += dr;
      nc += dc;
    }
  }
  return false;
}

const DIAG: [number, number][] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const ORTHO: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const KNIGHT: [number, number][] = [
  [2, 1],
  [2, -1],
  [-2, 1],
  [-2, -1],
  [1, 2],
  [1, -2],
  [-1, 2],
  [-1, -2],
];

function pieceAttacksSquare(
  b: Board,
  r: number,
  c: number,
  p: Piece,
  tr: number,
  tc: number,
): boolean {
  const dr = tr - r;
  const dc = tc - c;
  switch (p.type) {
    case "P": {
      const dir = p.color === "white" ? -1 : 1;
      return dr === dir && Math.abs(dc) === 1;
    }
    case "N":
      return KNIGHT.some(([a, bb]) => a === dr && bb === dc);
    case "K":
      return Math.max(Math.abs(dr), Math.abs(dc)) === 1;
    case "B":
      return raysHit(b, r, c, tr, tc, DIAG);
    case "R":
      return raysHit(b, r, c, tr, tc, ORTHO);
    case "Q":
      return raysHit(b, r, c, tr, tc, [...DIAG, ...ORTHO]);
  }
}

export function isSquareAttacked(
  b: Board,
  tr: number,
  tc: number,
  by: Color,
): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (p && p.color === by && pieceAttacksSquare(b, r, c, p, tr, tc)) return true;
    }
  }
  return false;
}

function findKing(b: Board, color: Color): [number, number] | null {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (p && p.type === "K" && p.color === color) return [r, c];
    }
  return null;
}

export function inCheck(b: Board, color: Color): boolean {
  const k = findKing(b, color);
  if (!k) return false;
  return isSquareAttacked(b, k[0], k[1], opponent(color));
}

// ---- pseudo-legal destinations for a piece on the board ----
function pseudoDests(b: Board, r: number, c: number, p: Piece): [number, number][] {
  const out: [number, number][] = [];
  const color = p.color;
  const slide = (dirs: [number, number][]) => {
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const t = b[nr][nc];
        if (!t) out.push([nr, nc]);
        else {
          if (t.color !== color) out.push([nr, nc]);
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  };
  switch (p.type) {
    case "N":
      for (const [dr, dc] of KNIGHT) {
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc) && (!b[nr][nc] || b[nr][nc]!.color !== color))
          out.push([nr, nc]);
      }
      break;
    case "K":
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && (!b[nr][nc] || b[nr][nc]!.color !== color))
            out.push([nr, nc]);
        }
      break;
    case "B":
      slide(DIAG);
      break;
    case "R":
      slide(ORTHO);
      break;
    case "Q":
      slide([...DIAG, ...ORTHO]);
      break;
    case "P": {
      const dir = color === "white" ? -1 : 1;
      const startRow = color === "white" ? 6 : 1;
      if (inBounds(r + dir, c) && !b[r + dir][c]) {
        out.push([r + dir, c]);
        if (r === startRow && !b[r + 2 * dir][c]) out.push([r + 2 * dir, c]);
      }
      for (const dc of [-1, 1]) {
        const nr = r + dir;
        const nc = c + dc;
        if (inBounds(nr, nc) && b[nr][nc] && b[nr][nc]!.color !== color)
          out.push([nr, nc]);
      }
      break;
    }
  }
  return out;
}

// ---- bishop color rule ----
function countActiveBishops(b: Board, color: Color): [number, number] {
  let count = 0;
  let firstDark = -1; // -1 none, 0 light, 1 dark
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (p && p.type === "B" && p.color === color) {
        count++;
        if (firstDark === -1) firstDark = isDarkSquare(r, c) ? 1 : 0;
      }
    }
  return [count, firstDark];
}
function canPlaceBishop(state: GameState, color: Color, dark: boolean): boolean {
  const [active, firstDark] = countActiveBishops(state.board, color);
  const inReserve = state.reserve[color].B;
  // If an original bishop was captured (active + reserve < 2), the survivor is free.
  if (active + inReserve < 2) return true;
  if (active === 1 && firstDark !== -1) return (dark ? 1 : 0) !== firstDark;
  return true;
}

// ---- placement zone ----
function inPlacementZone(color: Color, type: PieceType, r: number, c: number): boolean {
  switch (type) {
    case "Q":
      return color === "white" ? r === 7 && c === 3 : r === 0 && c === 3;
    case "P":
      return color === "white" ? r >= 4 && r <= 6 : r >= 1 && r <= 3;
    case "R":
    case "N":
    case "B":
      return true; // any empty square (bishop color checked separately)
    default:
      return false;
  }
}

// ---- resulting board for an action (no reserve / status bookkeeping) ----
function boardAfter(state: GameState, a: Action): { board: Board; captured: PieceType | null } {
  const b = cloneBoard(state.board);
  const color = state.turn;
  let captured: PieceType | null = null;
  if (a.kind === "move") {
    const p = b[a.from[0]][a.from[1]]!;
    const tgt = b[a.to[0]][a.to[1]];
    if (tgt) captured = tgt.type;
    b[a.to[0]][a.to[1]] = a.promo ? { type: a.promo, color: p.color } : p;
    b[a.from[0]][a.from[1]] = null;
  } else if (a.kind === "place") {
    b[a.to[0]][a.to[1]] = { type: a.piece, color };
  } else if (a.kind === "reservedCapture") {
    const tgt = b[a.to[0]][a.to[1]];
    if (tgt) captured = tgt.type;
    b[a.to[0]][a.to[1]] = { type: a.piece, color };
  } else {
    const back = color === "white" ? 7 : 0;
    const kingDest = a.side === "king" ? 6 : 2;
    const rookDest = a.side === "king" ? 5 : 3;
    const corner = a.side === "king" ? 7 : 0;
    b[back][4] = null;
    b[back][kingDest] = { type: "K", color };
    const cornerPiece = b[back][corner];
    if (cornerPiece && cornerPiece.type === "R" && cornerPiece.color === color)
      b[back][corner] = null;
    b[back][rookDest] = { type: "R", color };
  }
  return { board: b, captured };
}

function actionKingSafe(state: GameState, a: Action): boolean {
  const { board } = boardAfter(state, a);
  return !inCheck(board, state.turn);
}

function canCastle(state: GameState, color: Color, side: "king" | "queen"): boolean {
  if (state.kingMoved[color]) return false;
  const back = color === "white" ? 7 : 0;
  const king = state.board[back][4];
  if (!king || king.type !== "K" || king.color !== color) return false;
  // Superchess rule 5.1: castling is a special king move. Unlike classical chess it is NOT
  // prevented by the king being in check or by transit squares being attacked. The only
  // requirement (enforced later by actionKingSafe) is that the king's LANDING square is safe.
  const corner = side === "king" ? 7 : 0;
  const cornerPiece = state.board[back][corner];
  const rookAvailable =
    (cornerPiece && cornerPiece.type === "R" && cornerPiece.color === color) ||
    state.reserve[color].R > 0;
  if (!rookAvailable) return false;
  const emptyCols = side === "king" ? [5, 6] : [1, 2, 3];
  for (const c of emptyCols) if (state.board[back][c]) return false;
  return true;
}

// ---- action generation ----
function generateActions(state: GameState, onlyFirst = false): Action[] {
  const color = state.turn;
  const b = state.board;
  const res: Action[] = [];
  const tryPush = (a: Action): boolean => {
    if (actionKingSafe(state, a)) {
      res.push(a);
      if (onlyFirst) return true;
    }
    return false;
  };

  // 1. moves of pieces already on the board
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p || p.color !== color) continue;
      for (const [tr, tc] of pseudoDests(b, r, c, p)) {
        if (p.type === "P" && (tr === 0 || tr === 7)) {
          for (const promo of ["Q", "R", "B", "N"] as PieceType[])
            if (tryPush({ kind: "move", from: [r, c], to: [tr, tc], promo })) return res;
        } else if (tryPush({ kind: "move", from: [r, c], to: [tr, tc] })) return res;
      }
    }

  // 2. castling
  for (const side of ["king", "queen"] as const)
    if (canCastle(state, color, side))
      if (tryPush({ kind: "castle", side })) return res;

  // 3. placements from reserve
  for (const type of RESERVE_TYPES) {
    if (state.reserve[color][type] <= 0) continue;
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        if (b[r][c]) continue;
        if (!inPlacementZone(color, type, r, c)) continue;
        if (type === "B" && !canPlaceBishop(state, color, isDarkSquare(r, c))) continue;
        if (tryPush({ kind: "place", piece: type, to: [r, c] })) return res;
      }
  }

  // 4. reserved-right captures
  for (const type of RESERVE_TYPES) {
    if (state.reserve[color][type] <= 0) continue;
    for (const [hr, hc] of reservedHome(color, type)) {
      const tgt = b[hr][hc];
      if (!tgt || tgt.color === color || tgt.type === "K") continue;
      if (type === "B" && !canPlaceBishop(state, color, isDarkSquare(hr, hc))) continue;
      if (tryPush({ kind: "reservedCapture", piece: type, to: [hr, hc] })) return res;
    }
  }

  return res;
}

export function legalActions(state: GameState): Action[] {
  if (state.status === "checkmate" || state.status === "stalemate") return [];
  return generateActions(state, false);
}
function hasAnyLegalAction(state: GameState): boolean {
  return generateActions(state, true).length > 0;
}

// ---- notation ----
const LETTER: Record<PieceType, string> = { K: "K", Q: "Q", R: "R", B: "B", N: "N", P: "" };
function buildNotation(state: GameState, a: Action, captured: PieceType | null): string {
  if (a.kind === "castle") return a.side === "king" ? "0-0" : "0-0-0";
  if (a.kind === "place") return `0-${LETTER[a.piece]}${sq(a.to)}`;
  if (a.kind === "reservedCapture")
    return `0-${LETTER[a.piece] || "P"}x${sq(a.to)}`;
  const p = state.board[a.from[0]][a.from[1]]!;
  let s: string;
  if (p.type === "P") {
    s = captured ? `${FILES[a.from[1]]}x${sq(a.to)}` : `${sq(a.to)}`;
  } else {
    s = `${LETTER[p.type]}${captured ? "x" : ""}${sq(a.to)}`;
  }
  if (a.promo) s += `=${a.promo}`;
  return s;
}

export interface ApplyResult {
  next: GameState;
  notation: string;
  captured: PieceType | null;
}

export function applyAction(state: GameState, a: Action): ApplyResult {
  const color = state.turn;
  const { board, captured } = boardAfter(state, a);
  const reserve = {
    white: { ...state.reserve.white },
    black: { ...state.reserve.black },
  };
  if (a.kind === "place" || a.kind === "reservedCapture") reserve[color][a.piece]--;
  const kingMoved = { ...state.kingMoved };
  if (a.kind === "castle") {
    kingMoved[color] = true;
    const back = color === "white" ? 7 : 0;
    const corner = a.side === "king" ? 7 : 0;
    const cornerPiece = state.board[back][corner];
    const hadCornerRook =
      cornerPiece && cornerPiece.type === "R" && cornerPiece.color === color;
    if (!hadCornerRook) reserve[color].R--;
  }
  if (a.kind === "move") {
    const p = state.board[a.from[0]][a.from[1]]!;
    if (p.type === "K") kingMoved[color] = true;
  }

  const opp = opponent(color);
  const next: GameState = {
    board,
    reserve,
    turn: opp,
    kingMoved,
    status: "playing",
    winner: null,
  };

  let notation = buildNotation(state, a, captured);
  const oppInCheck = inCheck(board, opp);
  const oppHasMove = hasAnyLegalAction(next);
  if (oppInCheck && !oppHasMove) {
    next.status = "checkmate";
    next.winner = color;
    notation += "#";
  } else if (oppInCheck) {
    next.status = "check";
    notation += "+";
  } else if (!oppHasMove) {
    next.status = "stalemate";
    next.winner = null;
  }
  return { next, notation, captured };
}

// Helper: destination key of a castle action (for UI hit-testing).
export function castleKingDest(color: Color, side: "king" | "queen"): [number, number] {
  const back = color === "white" ? 7 : 0;
  return [back, side === "king" ? 6 : 2];
}
