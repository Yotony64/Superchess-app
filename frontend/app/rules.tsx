import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { COLORS, FONTS, SPACING } from "@/src/theme";

const SECTIONS: { h: string; p: string }[] = [
  {
    h: "The concept",
    p: "Superchess starts with an almost empty board: only the two Kings are placed (e1 and e8). Every other piece waits in the reserve, ready to enter like in a chess composition.",
  },
  {
    h: "A turn",
    p: "On your turn you can: move a piece on the board, capture, castle, PLACE a piece from your reserve, or make a reserved-right capture. Every move must leave your own King out of check.",
  },
  {
    h: "Placing pieces",
    p: "Select a piece from your reserve and tap it onto a valid square. The Queen only enters on its home square (d1/d8). Pawns enter on ranks 2–4 (White) or 5–7 (Black). Rooks and Knights may be placed on any empty square.",
  },
  {
    h: "The bishops",
    p: "The two initial bishops must occupy opposite square colors. If one is captured, the surviving bishop may be placed on any color — the player's choice.",
  },
  {
    h: "Reserved right",
    p: "A piece still in the reserve may capture an enemy piece that occupies one of its home squares. For example, your Knight in reserve can capture an enemy sitting on b1 or g1. Select the reserve piece and tap the square highlighted in red.",
  },
  {
    h: "Castling",
    p: "Castling is a special King move. Unlike classical chess, the King MAY castle even while in check and may pass through attacked squares, as long as the square it LANDS on is NOT attacked. The rook may come from its corner or directly from the reserve, and the King must not have moved.",
  },
  {
    h: "Promotion",
    p: "A pawn that reaches the last rank promotes: choose Queen, Rook, Bishop or Knight.",
  },
  {
    h: "End of the game",
    p: "The game ends by checkmate, resignation or time-out. Stalemate is a draw.",
  },
];

export default function Rules() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable testID="rules-back" onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={COLORS.onSurfaceSecondary} />
        </Pressable>
        <Text style={styles.headerTitle}>Rules</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: insets.bottom + SPACING.xl }} showsVerticalScrollIndicator={false}>
        <Text style={styles.big}>How to play Superchess</Text>
        <Text style={styles.lead}>A chess variant where you deploy your army from the reserve.</Text>
        {SECTIONS.map((s, i) => (
          <View key={i} style={styles.section}>
            <Text style={styles.h}>{s.h}</Text>
            <Text style={styles.p}>{s.p}</Text>
            {i < SECTIONS.length - 1 && <View style={styles.divider} />}
          </View>
        ))}
      </ScrollView>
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
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerTitle: { fontFamily: FONTS.displaySemi, fontSize: 22, color: COLORS.brandSecondary },
  big: { fontFamily: FONTS.displayBold, fontSize: 34, color: COLORS.onSurface, marginBottom: SPACING.xs },
  lead: { fontFamily: FONTS.regular, fontSize: 15, color: COLORS.onSurfaceTertiary, marginBottom: SPACING.lg },
  section: { marginTop: SPACING.md },
  h: { fontFamily: FONTS.semibold, fontSize: 17, color: COLORS.brandSecondary, marginBottom: SPACING.xs },
  p: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 23, color: COLORS.onSurfaceSecondary },
  divider: { height: 1, backgroundColor: COLORS.divider, marginTop: SPACING.lg },
});
