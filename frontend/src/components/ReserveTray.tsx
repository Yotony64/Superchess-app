import React from "react";
import { View, Pressable, Text, StyleSheet, ScrollView } from "react-native";
import { BlurView } from "expo-blur";

import { COLORS, FONTS, RADIUS, SOLID_GLYPH, SPACING } from "@/src/theme";
import { Color, PieceType, Reserve } from "@/src/engine/superchess";

const ORDER: PieceType[] = ["Q", "R", "B", "N", "P"];

export default function ReserveTray({
  color,
  reserve,
  active,
  selectedType,
  onSelect,
}: {
  color: Color;
  reserve: Reserve;
  active: boolean; // is it this side's turn (can interact)
  selectedType: PieceType | null;
  onSelect: (t: PieceType) => void;
}) {
  const chips = ORDER.filter((t) => reserve[t] > 0);
  const isWhite = color === "white";

  return (
    <BlurView intensity={28} tint="dark" style={styles.tray}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {chips.length === 0 ? (
          <Text style={styles.empty}>Sin piezas en reserva</Text>
        ) : (
          chips.map((t) => {
            const selected = active && selectedType === t;
            return (
              <Pressable
                key={t}
                testID={`reserve-${color}-${t}`}
                disabled={!active}
                onPress={() => onSelect(t)}
                style={[
                  styles.chip,
                  selected && styles.chipSelected,
                  !active && styles.chipDisabled,
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={[
                    styles.glyph,
                    {
                      color: isWhite ? COLORS.pieceWhite : COLORS.pieceBlack,
                      textShadowColor: isWhite
                        ? "rgba(0,0,0,0.5)"
                        : COLORS.pieceBlackHalo,
                    },
                  ]}
                >
                  {SOLID_GLYPH[t]}
                </Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{reserve[t]}</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  tray: {
    borderRadius: RADIUS.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "rgba(26,26,28,0.55)",
    minHeight: 52,
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    gap: SPACING.sm,
    alignItems: "center",
  },
  chip: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "transparent",
    flexShrink: 0,
  },
  chipSelected: {
    borderColor: COLORS.brand,
    backgroundColor: COLORS.brandTertiary,
  },
  chipDisabled: { opacity: 0.5 },
  glyph: {
    fontSize: 26,
    lineHeight: 30,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 2,
  },
  badge: {
    position: "absolute",
    right: -3,
    top: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: COLORS.brand,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 10, color: COLORS.onBrand, fontFamily: FONTS.bold },
  empty: {
    color: COLORS.onSurfaceTertiary,
    fontFamily: FONTS.regular,
    fontSize: 13,
    paddingHorizontal: SPACING.sm,
  },
});
