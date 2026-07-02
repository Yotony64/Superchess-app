// Local heuristic AI for Superchess. 1-ply greedy evaluation with
// material, mate detection, check bonus, hanging-piece penalty and light
// positional shaping. Fast enough to run on-device with no network cost.

import {
  Action,
  Board,
  Color,
  GameState,
  PieceType,
  applyAction,
  isSquareAttacked,
  legalActions,
} from "./superchess";

const VALUE: Record<PieceType, number> = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };

function material(b: Board, color: Color): number {
  let score = 0;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p) continue;
      score += p.color === color ? VALUE[p.type] : -VALUE[p.type];
    }
  return score;
}

// Largest own piece the opponent can grab that we do not defend.
function hangingValue(b: Board, color: Color): number {
  const opp: Color = color === "white" ? "black" : "white";
  let worst = 0;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p || p.color !== color) continue;
      if (isSquareAttacked(b, r, c, opp) && !isSquareAttacked(b, r, c, color)) {
        worst = Math.max(worst, VALUE[p.type]);
      }
    }
  return worst;
}

function positionalBonus(a: Action, color: Color): number {
  const centerish = (r: number, c: number) =>
    r >= 2 && r <= 5 && c >= 2 && c <= 5 ? 0.6 : 0;
  if (a.kind === "place") return 1.4 + centerish(a.to[0], a.to[1]);
  if (a.kind === "reservedCapture") return 1.2;
  if (a.kind === "castle") return 1.8;
  if (a.kind === "move") return centerish(a.to[0], a.to[1]);
  return 0;
}

export function chooseAIAction(state: GameState): Action | null {
  const actions = legalActions(state);
  if (!actions.length) return null;
  const color = state.turn;

  let best: Action | null = null;
  let bestScore = -Infinity;

  for (const a of actions) {
    const { next } = applyAction(state, a);
    let score = material(next.board, color);
    if (next.status === "checkmate" && next.winner === color) score += 1000;
    if (next.status === "stalemate" && material(next.board, color) > 0) score -= 6;
    if (next.status === "check") score += 0.5;
    score -= hangingValue(next.board, color) * 0.9;
    score += positionalBonus(a, color);
    score += Math.random() * 0.35;
    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best;
}
