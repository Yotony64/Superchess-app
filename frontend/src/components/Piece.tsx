import React from "react";
import { Text, StyleSheet } from "react-native";

import { COLORS, SOLID_GLYPH } from "@/src/theme";
import { Color, PieceType } from "@/src/engine/superchess";

export default function Piece({
  type,
  color,
  size,
}: {
  type: PieceType;
  color: Color;
  size: number;
}) {
  const isWhite = color === "white";
  return (
    <Text
      allowFontScaling={false}
      style={[
        styles.glyph,
        {
          fontSize: size,
          lineHeight: size * 1.02,
          color: isWhite ? COLORS.pieceWhite : COLORS.pieceBlack,
          textShadowColor: isWhite
            ? "rgba(0,0,0,0.55)"
            : COLORS.pieceBlackHalo,
          textShadowRadius: isWhite ? 2 : 2.5,
        },
      ]}
    >
      {SOLID_GLYPH[type]}
    </Text>
  );
}

const styles = StyleSheet.create({
  glyph: {
    textAlign: "center",
    textShadowOffset: { width: 0, height: 0 },
  },
});
