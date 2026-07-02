import React from "react";
import { View, Pressable, Text, StyleSheet } from "react-native";

import { COLORS, FONTS } from "@/src/theme";
import { Board as BoardType, FILES, isDarkSquare } from "@/src/engine/superchess";
import Piece from "@/src/components/Piece";

interface Props {
  board: BoardType;
  size: number;
  moveHi: Set<string>; // squares to move/place onto
  capHi: Set<string>; // capture / reserved-capture targets
  selected: string | null; // "r,c"
  lastMove: Set<string>;
  checkSquare: string | null;
  onSquarePress: (r: number, c: number) => void;
  flipped?: boolean;
}

export default function Board({
  board,
  size,
  moveHi,
  capHi,
  selected,
  lastMove,
  checkSquare,
  onSquarePress,
  flipped = false,
}: Props) {
  const cell = size / 8;
  const rowOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const colOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const leftCol = flipped ? 7 : 0;
  const bottomRow = flipped ? 0 : 7;
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      {rowOrder.map((r) => (
        <View key={r} style={styles.row}>
          {colOrder.map((c) => {
            const piece = board[r][c];
            const key = `${r},${c}`;
            const dark = isDarkSquare(r, c);
            const isMove = moveHi.has(key);
            const isCap = capHi.has(key);
            const isSel = selected === key;
            const isLast = lastMove.has(key);
            const isCheck = checkSquare === key;
            return (
              <Pressable
                key={c}
                testID={`cell-${FILES[c]}${8 - r}`}
                onPress={() => onSquarePress(r, c)}
                style={[
                  styles.cell,
                  {
                    width: cell,
                    height: cell,
                    backgroundColor: dark ? COLORS.boardDark : COLORS.boardLight,
                  },
                  isLast && styles.lastMove,
                  isSel && styles.selected,
                  isCheck && styles.check,
                ]}
              >
                {/* coordinate hints on edges */}
                {c === leftCol && (
                  <Text allowFontScaling={false} style={styles.rankLabel}>
                    {8 - r}
                  </Text>
                )}
                {r === bottomRow && (
                  <Text allowFontScaling={false} style={styles.fileLabel}>
                    {FILES[c]}
                  </Text>
                )}
                {piece && <Piece type={piece.type} color={piece.color} size={cell * 0.74} />}
                {isMove && !piece && <View style={[styles.dot, { width: cell * 0.28, height: cell * 0.28, borderRadius: cell * 0.14 }]} />}
                {isMove && piece && <View style={styles.ring} />}
                {isCap && <View style={styles.captureRing} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: COLORS.borderStrong,
  },
  row: { flexDirection: "row" },
  cell: { alignItems: "center", justifyContent: "center" },
  dot: { backgroundColor: "rgba(207,163,61,0.85)" },
  ring: {
    position: "absolute",
    top: 3,
    left: 3,
    right: 3,
    bottom: 3,
    borderRadius: 6,
    borderWidth: 3,
    borderColor: "rgba(207,163,61,0.85)",
  },
  captureRing: {
    position: "absolute",
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderRadius: 6,
    borderWidth: 3,
    borderColor: COLORS.errorBright,
  },
  selected: { backgroundColor: "#463A17" },
  lastMove: { backgroundColor: "#332B12" },
  check: { backgroundColor: "#5A2020" },
  rankLabel: {
    position: "absolute",
    top: 1,
    left: 2,
    fontSize: 9,
    color: "rgba(160,160,160,0.7)",
    fontFamily: FONTS.medium,
  },
  fileLabel: {
    position: "absolute",
    bottom: 1,
    right: 2,
    fontSize: 9,
    color: "rgba(160,160,160,0.7)",
    fontFamily: FONTS.medium,
  },
});
