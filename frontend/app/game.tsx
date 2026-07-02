import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, useWindowDimensions, Share, ActivityIndicator } from "react-native";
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
} from "@/src/engine/superchess";
import { chooseAIAction } from "@/src/engine/ai";
import { saveGame, getRoom, pushMove } from "@/src/api";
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
    code: string;
    playerId: string;
    color: string;
  }>();

  const mode = params.mode === "ai" ? "ai" : params.mode === "online" ? "online" : "local";
  const isOnline = mode === "online";
  const roomCode = (params.code || "").toUpperCase();
  const myPlayerId = params.playerId || "";
  const myColor = (params.color === "black" ? "black" : "white") as Color;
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
  const [onlineNames, setOnlineNames] = useState<{ white: string; black: string }>({ white: "Blancas", black: "Negras" });
  const [opponentJoined, setOpponentJoined] = useState(false);
  const savedRef = useRef(false);
  const versionRef = useRef(-1);
  const terminalPushedRef = useRef(false);
  const whiteTimeRef = useRef(totalSeconds);
  const blackTimeRef = useRef(totalSeconds);
  useEffect(() => { whiteTimeRef.current = whiteTime; }, [whiteTime]);
  useEffect(() => { blackTimeRef.current = blackTime; }, [blackTime]);

  const whiteName = isOnline ? onlineNames.white : params.white || "Blancas";
  const blackName = isOnline ? onlineNames.black : params.black || "Negras";
  const flipped = isOnline ? myColor === "black" : mode === "ai" ? humanColor === "black" : false;

  const boardSize = Math.min(width - SPACING.lg * 2, 400);
  const isOver =
    state.status === "checkmate" ||
    state.status === "stalemate" ||
    state.status === "timeout" ||
    state.status === "resign";
  const active = state.status === "playing" || state.status === "check";

  const acts = useMemo<Action[]>(() => (active ? legalActions(state) : []), [state, active]);

  const humanTurn = isOnline
    ? state.turn === myColor && opponentJoined
    : mode === "local"
    ? true
    : state.turn === humanColor;
  const canInteract = active && !promoPending && humanTurn;

  const apply = useCallback(
    (action: Action) => {
      const keys: string[] = [];
      if (action.kind === "move") keys.push(`${action.from[0]},${action.from[1]}`, `${action.to[0]},${action.to[1]}`);
      else if (action.kind === "place" || action.kind === "reservedCapture") keys.push(`${action.to[0]},${action.to[1]}`);

      const mover = state.turn;
      const { next, notation, captured } = applyAction(state, action);
      const newMoves = [...moves, notation];

      setLastMoveKeys(keys);
      setMoves(newMoves);
      setState(next);
      if (captured) {
        if (mover === "white") setCapW((x) => [...x, captured]);
        else setCapB((x) => [...x, captured]);
      }
      if (next.status === "checkmate") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      else if (next.status === "check") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      else if (captured) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelected(null);

      if (isOnline) {
        versionRef.current += 1; // optimistic bump so polling won't revert our own move
        pushMove(roomCode, {
          player_id: myPlayerId,
          state: next,
          moves: newMoves,
          white_time: whiteTimeRef.current,
          black_time: blackTimeRef.current,
          status: next.status,
          winner: next.winner,
        }).then((room) => {
          if (room) versionRef.current = room.version;
          else getRoom(roomCode).then((r) => { if (r) versionRef.current = r.version - 1; });
        });
      }
    },
    [state, moves, isOnline, roomCode, myPlayerId],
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
    if (isOnline && !opponentJoined) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const loser = isOnline ? myColor : state.turn;
    setState((s) => ({ ...s, status: "resign", winner: loser === "white" ? "black" : "white" }));
  }, [active, isOnline, opponentJoined, myColor, state.turn]);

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
    if (isOnline && !opponentJoined) return;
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
  }, [state.turn, active, promoPending, isOnline, opponentJoined]);

  // ---- online polling ----
  useEffect(() => {
    if (!isOnline) return;
    let cancelled = false;
    const poll = async () => {
      const room = await getRoom(roomCode);
      if (!room || cancelled) return;
      setOpponentJoined(!!room.guest);
      const names: { white: string; black: string } = { white: "Blancas", black: "Negras" };
      if (room.host) names[room.host.color] = room.host.name;
      if (room.guest) names[room.guest.color] = room.guest.name;
      setOnlineNames(names);
      if (room.version > versionRef.current) {
        versionRef.current = room.version;
        const srv = room.state as GameState;
        const st: GameState = { ...srv, board: srv.board, reserve: srv.reserve };
        if (room.status === "resign" || room.status === "timeout") st.status = room.status as GameState["status"];
        st.winner = (room.winner as Color | null) ?? srv.winner;
        setState(st);
        setMoves(room.moves || []);
        setWhiteTime(room.white_time);
        setBlackTime(room.black_time);
        setSelected(null);
      }
    };
    poll();
    const id = setInterval(poll, 1500);
    return () => { cancelled = true; clearInterval(id); };
  }, [isOnline, roomCode]);

  // ---- push terminal state (resign / timeout) to the room ----
  useEffect(() => {
    if (!isOnline) return;
    if ((state.status === "resign" || state.status === "timeout") && !terminalPushedRef.current) {
      terminalPushedRef.current = true;
      pushMove(roomCode, {
        player_id: myPlayerId,
        state,
        moves,
        white_time: whiteTimeRef.current,
        black_time: blackTimeRef.current,
        status: state.status,
        winner: state.winner,
      });
    }
  }, [isOnline, state.status]);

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
    if (isOver && !savedRef.current && !isOnline) {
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
    if (isOnline && !opponentJoined) return "Esperando rival...";
    if (state.status === "check") return `¡Jaque a las ${state.turn === "white" ? "blancas" : "negras"}!`;
    if (isOnline) return state.turn === myColor ? "Tu turno" : "Turno del rival";
    if (state.turn === "white") return `Turno de ${whiteName}`;
    return `Turno de ${blackName}`;
  }, [state.status, state.turn, whiteName, blackName, isOnline, opponentJoined, myColor]);

  const shareCode = useCallback(() => {
    Share.share({ message: `Únete a mi partida de Superchess con el código: ${roomCode}` }).catch(() => {});
  }, [roomCode]);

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
        {[flipped ? "white" : "black", flipped ? "black" : "white"].map((color, idx) => {
          const c = color as Color;
          const isTop = idx === 0;
          const bar = (
            <PlayerBar
              key={`bar-${c}`}
              name={c === "white" ? whiteName : blackName}
              color={c}
              seconds={c === "white" ? whiteTime : blackTime}
              active={state.turn === c && active}
              isAI={mode === "ai" && aiColor === c}
              captured={capStr(c === "white" ? capW : capB)}
            />
          );
          const tray = (
            <View key={`tray-${c}`} style={styles.trayWrap}>
              <ReserveTray
                color={c}
                reserve={state.reserve[c]}
                active={canInteract && state.turn === c}
                selectedType={selected?.kind === "reserve" && state.turn === c ? selected.type : null}
                onSelect={onReserveSelect}
              />
            </View>
          );
          if (isTop) {
            return (
              <React.Fragment key={`top-${c}`}>
                {bar}
                {tray}
                {/* board sits between the two sides */}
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
                    flipped={flipped}
                  />
                </View>
              </React.Fragment>
            );
          }
          return (
            <React.Fragment key={`bottom-${c}`}>
              {tray}
              {bar}
            </React.Fragment>
          );
        })}

        {isOnline && !opponentJoined && !isOver && (
          <View style={styles.waitingOverlay} testID="waiting-overlay">
            <ActivityIndicator color={COLORS.brand} size="large" />
            <Text style={styles.waitingTitle}>Esperando al rival</Text>
            <Text style={styles.waitingSub}>Comparte este código para que se una:</Text>
            <Text style={styles.roomCode} testID="room-code">{roomCode}</Text>
            <Pressable style={styles.shareBtn} testID="share-code" onPress={shareCode}>
              <Ionicons name="share-outline" size={18} color={COLORS.onBrand} />
              <Text style={styles.shareText}>Compartir código</Text>
            </Pressable>
          </View>
        )}
      </View>

      <PromotionModal visible={!!promoPending} color={state.turn} onPick={onPromoPick} />
      <MovesModal visible={showMoves} moves={moves} onClose={() => setShowMoves(false)} />
      <GameOverModal
        visible={isOver}
        title={overInfo.title}
        message={overInfo.msg}
        onRematch={isOnline ? () => router.replace("/") : rematch}
        hideRematch={isOnline}
      />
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
  waitingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15,15,17,0.92)",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
  },
  waitingTitle: { fontFamily: FONTS.displayBold, fontSize: 26, color: COLORS.brandSecondary, marginTop: SPACING.md },
  waitingSub: { fontFamily: FONTS.regular, fontSize: 14, color: COLORS.onSurfaceTertiary, textAlign: "center" },
  roomCode: {
    fontFamily: FONTS.bold,
    fontSize: 40,
    letterSpacing: 10,
    color: COLORS.onSurface,
    marginVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.brand,
    backgroundColor: COLORS.surfaceSecondary,
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.brand,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
  },
  shareText: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.onBrand },
});
