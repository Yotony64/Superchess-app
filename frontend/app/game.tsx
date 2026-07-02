import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { COLORS, FONTS, RADIUS, SPACING, SOLID_GLYPH } from "@/src/theme";
import {
  Action,
  Color,
  GameState,
  PieceType,
  applyAction,
  castleKingDest,
  initialState,
  legalActions,
  sq,
} from "@/src/engine/superchess";
import { chooseAIAction } from "@/src/engine/ai";
import { saveGame } from "@/src/api";
import Board from "@/src/components/Board";
import ReserveTray from "@/src/components/ReserveTray";
import PlayerBar from "@/src/components/PlayerBar";
import PromotionModal from "@/src/components/PromotionModal";
import GameOverModal from "@/src/components/GameOverModal";
import MovesModal from "@/src/components/MovesModal";

type Selected =
  | { kind: "board"; r: number; c: number }
  | { kind: "reserve"; type: PieceType }
  | null;

export default function GameScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{
    mode: string;
    white: string;
    black: string;
    human: string;
    minutes: string;
  }>();

  const mode = params.mode === "ai" ? "ai" : "local";
  const whiteName = params.white || "Blancas";
  const blackName = params.black || "Negras";
  const humanColor = (params.human === "black" ? "black" : "white") as Color;
  const aiColor: Color = humanColor === "white" ? "black" : "white";
  const totalSeconds = (parseInt(params.minutes || "10", 10) || 10) * 60;

  const [state, setState] = useState<GameState>(() => initialState());
  const [selected, setSelected] = useState<Selected>(null);
  const [moves, setMoves] = useState<string[]>([]);
  const [whiteTime, setWhiteTime] = useState(totalSeconds);
  const [blackTime, setBlackTime] = useState(totalSeconds);
  const [promoPending, setPromoPending] = useState<{ from: [number, number]; to: [number, number] } | null>(null);
  const [showMoves, setShowMoves] = useState(false);
  const [capW, setCapW] = useState<PieceType[]>([]);
  const [capB, setCapB] = useState<PieceType[]>([]);
  const [lastMoveKeys, setLastMoveKeys] = useState<string[]>([]);
  const savedRef = useRef(false);

  const boardSize = Math.min(width - SPACING.lg * 2, 400);
  const isOver =
    state.status === "checkmate" ||
    state.status === "stalemate" ||
    state.status === "timeout" ||
    state.status === "resign";
  const active = state.status === "playing" || state.status === "check";

  const acts = useMemo<Action[]>(() => (active ? legalActions(state) : []), [state, active]);

  const humanTurn = mode === "local" || state.turn === humanColor;
  const canInteract = active && !promoPending && humanTurn;

  const apply = useCallback(
    (action: Action) => {
      const keys: string[] = [];
      if (action.kind === "move") keys.push(`${action.from[0]},${action.from[1]}`, `${action.to[0]},${action.to[1]}`);
      else if (action.kind === "place" || action.kind === "reservedCapture") keys.push(`${action.to[0]},${action.to[1]}`);
      setLastMoveKeys(keys);
      setState((prev) => {
        const mover = prev.turn;
        const { next, notation, captured } = applyAction(prev, action);
        setMoves((m) => [...m, notation]);
        if (captured) {
          if (mover === "white") setCapW((x) => [...x, captured]);
          else setCapB((x) => [...x, captured]);
        }
        if (next.status === "checkmate") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        else if (next.status === "check") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        else if (captured) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        return next;
      });
      setSelected(null);
    },
    [],
  );

  // ---- derived highlights ----
  const { moveHi, capHi, selKey, lastMove, checkSquare } = useMemo(() => {
    const moveHi = new Set<string>();
    const capHi = new Set<string>();
    let selKey: string | null = null;

    if (selected?.kind === "board") {
      selKey = `${selected.r},${selected.c}`;
      const piece = state.board[selected.r][selected.c];
      for (const a of acts) {
        if (a.kind === "move" && a.from[0] === selected.r && a.from[1] === selected.c) {
          const key = `${a.to[0]},${a.to[1]}`;
          if (state.board[a.to[0]][a.to[1]]) capHi.add(key);
          else moveHi.add(key);
        }
      }
      if (piece?.type === "K") {
        for (const a of acts) {
          if (a.kind === "castle") {
            const d = castleKingDest(state.turn, a.side);
            moveHi.add(`${d[0]},${d[1]}`);
          }
        }
      }
    } else if (selected?.kind === "reserve") {
      for (const a of acts) {
        if (a.kind === "place" && a.piece === selected.type) moveHi.add(`${a.to[0]},${a.to[1]}`);
        if (a.kind === "reservedCapture" && a.piece === selected.type) capHi.add(`${a.to[0]},${a.to[1]}`);
      }
    }

    // last move
    const lastMove = new Set<string>(lastMoveKeys);
    // check square
    let checkSquare: string | null = null;
    if (state.status === "check" || state.status === "checkmate") {
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          const p = state.board[r][c];
          if (p && p.type === "K" && p.color === state.turn) checkSquare = `${r},${c}`;
        }
    }
    return { moveHi, capHi, selKey, lastMove, checkSquare };
  }, [selected, acts, state, lastMoveKeys]);

  const onSquarePress = useCallback(
    (r: number, c: number) => {
      if (!canInteract) return;
      const cell = state.board[r][c];

      if (selected?.kind === "reserve") {
        const place = acts.find(
          (a) => a.kind === "place" && a.piece === selected.type && a.to[0] === r && a.to[1] === c,
        );
        if (place) return apply(place);
        const cap = acts.find(
          (a) => a.kind === "reservedCapture" && a.piece === selected.type && a.to[0] === r && a.to[1] === c,
        );
        if (cap) return apply(cap);
        if (cell && cell.color === state.turn) return setSelected({ kind: "board", r, c });
        return setSelected(null);
      }

      if (selected?.kind === "board") {
        const selPiece = state.board[selected.r][selected.c];
        if (selPiece?.type === "K") {
          const castle = acts.find(
            (a) => a.kind === "castle" && castleKingDest(state.turn, a.side)[0] === r && castleKingDest(state.turn, a.side)[1] === c,
          );
          if (castle) return apply(castle);
        }
        const moveActs = acts.filter(
          (a) => a.kind === "move" && a.from[0] === selected.r && a.from[1] === selected.c && a.to[0] === r && a.to[1] === c,
        );
        if (moveActs.length > 1) {
          setPromoPending({ from: [selected.r, selected.c], to: [r, c] });
          return;
        }
        if (moveActs.length === 1) return apply(moveActs[0]);
        if (cell && cell.color === state.turn) return setSelected({ kind: "board", r, c });
        return setSelected(null);
      }

      if (cell && cell.color === state.turn) {
        Haptics.selectionAsync();
        setSelected({ kind: "board", r, c });
      }
    },
    [acts, apply, canInteract, selected, state],
  );

  const onReserveSelect = useCallback(
    (type: PieceType) => {
      if (!canInteract) return;
      Haptics.selectionAsync();
      setSelected((s) => (s?.kind === "reserve" && s.type === type ? null : { kind: "reserve", type }));
    },
    [canInteract],
  );

  const onPromoPick = useCallback(
    (t: PieceType) => {
      if (!promoPending) return;
      const [fr, fc] = promoPending.from;
      const [tr, tc] = promoPending.to;
      const a = acts.find(
        (x) => x.kind === "move" && x.from[0] === fr && x.from[1] === fc && x.to[0] === tr && x.to[1] === tc && x.promo === t,
      );
      setPromoPending(null);
      if (a) apply(a);
    },
    [acts, apply, promoPending],
  );

  const resign = useCallback(() => {
    if (!active) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setState((s) => ({ ...s, status: "resign", winner: s.turn === "white" ? "black" : "white" }));
  }, [active]);

  const rematch = useCallback(() => {
    savedRef.current = false;
    setState(initialState());
    setSelected(null);
    setMoves([]);
    setCapW([]);
    setCapB([]);
    setLastMoveKeys([]);
    setWhiteTime(totalSeconds);
    setBlackTime(totalSeconds);
  }, [totalSeconds]);

  // ---- timers ----
  useEffect(() => {
    if (!active || promoPending) return;
    const id = setInterval(() => {
      if (state.turn === "white") {
        setWhiteTime((t) => {
          if (t <= 1) {
            setState((s) => (s.status === "playing" || s.status === "check" ? { ...s, status: "timeout", winner: "black" } : s));
            return 0;
          }
          return t - 1;
        });
      } else {
        setBlackTime((t) => {
          if (t <= 1) {
            setState((s) => (s.status === "playing" || s.status === "check" ? { ...s, status: "timeout", winner: "white" } : s));
            return 0;
          }
          return t - 1;
        });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [state.turn, active, promoPending]);

  // ---- AI ----
  useEffect(() => {
    if (mode !== "ai" || !active || state.turn !== aiColor) return;
    const id = setTimeout(() => {
      const a = chooseAIAction(state);
      if (a) apply(a);
    }, 500);
    return () => clearTimeout(id);
  }, [state, active, aiColor, mode, apply]);

  // ---- persist on game end ----
  useEffect(() => {
    if (isOver && !savedRef.current) {
      savedRef.current = true;
      saveGame({
        mode,
        white_name: whiteName,
        black_name: blackName,
        result: state.status,
        winner: state.winner,
        moves,
      });
    }
  }, [isOver, state.status, state.winner]);

  const overInfo = useMemo(() => {
    const winnerName = state.winner === "white" ? whiteName : blackName;
    switch (state.status) {
      case "checkmate":
        return { title: "¡Jaque mate!", msg: `${winnerName} gana la partida.` };
      case "timeout":
        return { title: "Tiempo agotado", msg: `${winnerName} gana por tiempo.` };
      case "resign":
        return { title: "Rendición", msg: `${winnerName} gana.` };
      case "stalemate":
        return { title: "Tablas", msg: "Rey ahogado. La partida termina en empate." };
      default:
        return { title: "", msg: "" };
    }
  }, [state.status, state.winner, whiteName, blackName]);

  const statusText = useMemo(() => {
    if (state.status === "check") return `¡Jaque a las ${state.turn === "white" ? "blancas" : "negras"}!`;
    if (state.turn === "white") return `Turno de ${whiteName}`;
    return `Turno de ${blackName}`;
  }, [state.status, state.turn, whiteName, blackName]);

  const capStr = (arr: PieceType[]) => arr.map((t) => SOLID_GLYPH[t]).join(" ");

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/* header */}
      <View style={styles.header}>
        <Pressable testID="back-button" onPress={() => router.replace("/")} hitSlop={10} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={22} color={COLORS.onSurfaceSecondary} />
        </Pressable>
        <Text style={styles.statusText} numberOfLines={1}>{statusText}</Text>
        <View style={styles.headerRight}>
          <Pressable testID="moves-button" onPress={() => setShowMoves(true)} hitSlop={10} style={styles.headerBtn}>
            <Ionicons name="list-outline" size={20} color={COLORS.onSurfaceSecondary} />
          </Pressable>
          <Pressable testID="resign-button" onPress={resign} hitSlop={10} style={styles.headerBtn}>
            <Ionicons name="flag-outline" size={19} color={COLORS.errorBright} />
          </Pressable>
        </View>
      </View>

      <View style={styles.content}>
        {/* top player (black) */}
        <PlayerBar
          name={blackName}
          color="black"
          seconds={blackTime}
          active={state.turn === "black" && active}
          isAI={mode === "ai" && aiColor === "black"}
          captured={capStr(capB)}
        />
        <View style={styles.trayWrap}>
          <ReserveTray
            color="black"
            reserve={state.reserve.black}
            active={canInteract && state.turn === "black"}
            selectedType={selected?.kind === "reserve" && state.turn === "black" ? selected.type : null}
            onSelect={onReserveSelect}
          />
        </View>

        {/* board */}
        <View style={styles.boardWrap}>
          <Board
            board={state.board}
            size={boardSize}
            moveHi={moveHi}
            capHi={capHi}
            selected={selKey}
            lastMove={lastMove}
            checkSquare={checkSquare}
            onSquarePress={onSquarePress}
          />
        </View>

        {/* bottom tray (white) */}
        <View style={styles.trayWrap}>
          <ReserveTray
            color="white"
            reserve={state.reserve.white}
            active={canInteract && state.turn === "white"}
            selectedType={selected?.kind === "reserve" && state.turn === "white" ? selected.type : null}
            onSelect={onReserveSelect}
          />
        </View>
        <PlayerBar
          name={whiteName}
          color="white"
          seconds={whiteTime}
          active={state.turn === "white" && active}
          isAI={mode === "ai" && aiColor === "white"}
          captured={capStr(capW)}
        />
      </View>

      <PromotionModal visible={!!promoPending} color={state.turn} onPick={onPromoPick} />
      <MovesModal visible={showMoves} moves={moves} onClose={() => setShowMoves(false)} />
      <GameOverModal visible={isOver} title={overInfo.title} message={overInfo.msg} onRematch={rematch} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  headerBtn: { padding: 4 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: SPACING.md },
  statusText: { flex: 1, textAlign: "center", fontFamily: FONTS.displaySemi, fontSize: 20, color: COLORS.brandSecondary, marginHorizontal: SPACING.sm },
  content: { flex: 1, paddingHorizontal: SPACING.lg, justifyContent: "center", gap: SPACING.sm },
  trayWrap: {},
  boardWrap: { alignItems: "center", marginVertical: SPACING.xs },
});
