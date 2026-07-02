# Superchess — Mobile App PRD

## Original Problem Statement
"Crea una app móvil: He adjuntado archivo de Superchess game para revisión y desarrollo de app mobile."
User uploaded `superchess_online_multiplayer_v05_fixed.html` (a web implementation of the chess
variant "Superchess"). User instruction on scope/design: "Diseña lo que mejor consideres."

## What is Superchess (rules)
- 8x8 board. Game starts with ONLY the two Kings on the board (e1 white / e8 black); every other
  piece begins in a per-side RESERVE tray (Q, 2R, 2N, 2B, 8P).
- A turn is one of: move a board piece, capture, castle, PLACE a reserve piece onto an allowed
  square, or a RESERVED-RIGHT capture (a reserve piece captures an enemy sitting on one of its
  home squares).
- Placement zones: Queen -> d1/d8 only; Pawns -> ranks 2-4 (white)/5-7 (black); Rooks & Knights ->
  any empty square; Bishops -> any empty square but the two initial bishops must be on opposite
  colors (unless one is captured). Castling rook may come from its corner OR from reserve.
- Standard check/checkmate/stalemate, pawn promotion, dual countdown clocks, algebraic move list.

## Architecture
- Frontend: Expo Router (React Native), stack navigation. Screens: `/` (Home/setup), `/game`,
  `/rules`, `/history`.
- Pure TS game engine at `src/engine/superchess.ts` (immutable state, legal-move generation,
  check/mate/stalemate, notation) + local heuristic AI at `src/engine/ai.ts` (1-ply eval:
  material, mate, check bonus, hanging-piece penalty, positional shaping).
- UI components: `Board`, `ReserveTray`, `PlayerBar`, `PromotionModal`, `GameOverModal`,
  `MovesModal`, `Piece`. Design tokens in `src/theme.ts` (Glass/Luxe DARK: charcoal + antique gold,
  Cormorant Garamond + Geist fonts, expo-blur trays/overlays, haptics).
- Backend: FastAPI + MongoDB. Endpoints (all `/api`): `POST /games`, `GET /games`, `GET /stats`.
  Stores completed games (mode, players, result, winner, moves) for history & stats.

## User Personas
- Casual/curious chess players wanting a fresh variant to learn and play locally.
- Two friends playing pass-and-play on one phone.
- Solo player practicing vs a local AI.

## Core Requirements (static)
- Faithful Superchess rules (reserve placement, reserved-right capture, bishop-color rule,
  special castling, promotion, check/mate/stalemate).
- Two modes: pass-and-play (local 2P) and vs local AI. Spanish UI.
- Clocks, move list, resign, rematch, rules manual, game history/stats.

## Implemented (2026-06)
- [x] Complete Superchess engine (placement, moves, reserved-right, castling, promotion,
      check/checkmate/stalemate, algebraic + `0-` placement notation). Verified via AI-vs-AI sim.
- [x] Local heuristic AI opponent.
- [x] Home setup (mode, names, color, time control), Game screen (board + 2 reserve trays +
      2 clocks + status), Promotion / Game Over / Moves modals, Rules, History+Stats.
- [x] Backend games persistence + stats. Testing agent: backend 8/8 + all frontend flows PASS.

## Backlog (prioritized)
- P0: none blocking.
- P1: Online multiplayer between devices (room code; needs backend rooms + realtime sync).
      Board flip so the human's color is at the bottom in AI mode / on black's turn in local mode.
      Captured-pieces material differential display.
- P2: AI difficulty levels (depth/eval tuning), en passant, draw by repetition / insufficient
      material, undo/takeback, save & resume in-progress games, sound effects, PGN export/share.

## Next Action Items
- Confirm with user whether to build P1 online multiplayer next, or polish single-device play
  (board flip, difficulty levels).
