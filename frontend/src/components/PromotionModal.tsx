import React from "react";
import { Modal, View, Text, Pressable, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";

import { COLORS, FONTS, RADIUS, SOLID_GLYPH, SPACING, PIECE_NAMES_ES } from "@/src/theme";
import { Color, PieceType } from "@/src/engine/superchess";

const OPTS: PieceType[] = ["Q", "R", "B", "N"];

export default function PromotionModal({
  visible,
  color,
  onPick,
}: {
  visible: boolean;
  color: Color;
  onPick: (t: PieceType) => void;
}) {
  const isWhite = color === "white";
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <BlurView intensity={40} tint="dark" style={styles.card}>
          <Text style={styles.title}>Coronación</Text>
          <Text style={styles.sub}>Elige una pieza para tu peón</Text>
          <View style={styles.row}>
            {OPTS.map((t) => (
              <Pressable
                key={t}
                testID={`promo-${t}`}
                style={styles.opt}
                onPress={() => onPick(t)}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.glyph,
                    {
                      color: isWhite ? COLORS.pieceWhite : COLORS.pieceBlack,
                      textShadowColor: isWhite ? "rgba(0,0,0,0.5)" : COLORS.pieceBlackHalo,
                    },
                  ]}
                >
                  {SOLID_GLYPH[t]}
                </Text>
                <Text style={styles.label}>{PIECE_NAMES_ES[t]}</Text>
              </Pressable>
            ))}
          </View>
        </BlurView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center", padding: SPACING.xl },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: "rgba(26,26,28,0.7)",
  },
  title: { fontFamily: FONTS.displayBold, fontSize: 26, color: COLORS.brandSecondary, textAlign: "center" },
  sub: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.onSurfaceTertiary, textAlign: "center", marginTop: 2, marginBottom: SPACING.lg },
  row: { flexDirection: "row", justifyContent: "space-between", gap: SPACING.sm },
  opt: {
    flex: 1,
    alignItems: "center",
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceTertiary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  glyph: { fontSize: 34, lineHeight: 40, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 2 },
  label: { fontFamily: FONTS.medium, fontSize: 11, color: COLORS.onSurfaceSecondary, marginTop: 2 },
});
