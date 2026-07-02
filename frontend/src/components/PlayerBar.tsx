import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import { COLORS, FONTS, RADIUS, SPACING, IMAGES } from "@/src/theme";
import { Color } from "@/src/engine/superchess";

function fmt(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

export default function PlayerBar({
  name,
  color,
  seconds,
  active,
  isAI,
  captured,
}: {
  name: string;
  color: Color;
  seconds: number;
  active: boolean;
  isAI: boolean;
  captured: string;
}) {
  const low = seconds <= 30;
  return (
    <View
      testID={`player-bar-${color}`}
      style={[styles.wrap, active && styles.active]}
    >
      <View style={styles.left}>
        {isAI ? (
          <Image source={{ uri: IMAGES.aiAvatar }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.initial, { borderColor: color === "white" ? COLORS.pieceWhite : COLORS.borderStrong }]}>
            <Text style={styles.initialText}>{(name || "?").charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.dotWrap}>
          <View
            style={[
              styles.colorDot,
              { backgroundColor: color === "white" ? COLORS.pieceWhite : "#3a3a40", borderColor: COLORS.borderStrong },
            ]}
          />
          <View>
            <Text numberOfLines={1} style={styles.name}>
              {name}
            </Text>
            <Text style={styles.captured} numberOfLines={1}>
              {captured || (color === "white" ? "Blancas" : "Negras")}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.clock, active && styles.clockActive, low && styles.clockLow]}>
        <Ionicons name="time-outline" size={13} color={low ? COLORS.errorBright : active ? COLORS.brand : COLORS.onSurfaceTertiary} />
        <Text style={[styles.clockText, active && { color: COLORS.brandSecondary }, low && { color: COLORS.errorBright }]}>
          {fmt(seconds)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  active: { borderColor: COLORS.brand, backgroundColor: "#201B0E" },
  left: { flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 },
  avatar: { width: 38, height: 38, borderRadius: RADIUS.sm },
  initial: {
    backgroundColor: COLORS.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  initialText: { color: COLORS.onSurface, fontFamily: FONTS.semibold, fontSize: 16 },
  dotWrap: { flexDirection: "row", alignItems: "center", gap: SPACING.sm, marginLeft: SPACING.sm, flex: 1, minWidth: 0 },
  colorDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
  name: { color: COLORS.onSurface, fontFamily: FONTS.semibold, fontSize: 14 },
  captured: { color: COLORS.onSurfaceTertiary, fontFamily: FONTS.regular, fontSize: 11 },
  clock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  clockActive: { borderColor: COLORS.brand },
  clockLow: { borderColor: COLORS.errorBright },
  clockText: { fontFamily: FONTS.displaySemi, fontSize: 20, color: COLORS.onSurfaceSecondary, minWidth: 42, textAlign: "right" },
});
