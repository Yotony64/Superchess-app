import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { COLORS, FONTS, SPACING, RADIUS } from "@/src/theme";
import { fetchGames, fetchStats, SavedGame, Stats } from "@/src/api";

const RESULT_ES: Record<string, string> = {
  checkmate: "Jaque mate",
  stalemate: "Tablas",
  resign: "Rendición",
  timeout: "Tiempo",
};

export default function History() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [games, setGames] = useState<SavedGame[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [g, s] = await Promise.all([fetchGames(), fetchStats()]);
    setGames(g);
    setStats(s);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable testID="history-back" onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={COLORS.onSurfaceSecondary} />
        </Pressable>
        <Text style={styles.headerTitle}>Historial</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.brand} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: insets.bottom + SPACING.xl }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={COLORS.brand} />}
        >
          {stats && (
            <View style={styles.statsGrid}>
              <StatCard label="Partidas" value={stats.total} testID="stat-total" />
              <StatCard label="Vs IA" value={stats.vs_ai} testID="stat-ai" />
              <StatCard label="Gana Blancas" value={stats.white_wins} testID="stat-white" />
              <StatCard label="Gana Negras" value={stats.black_wins} testID="stat-black" />
              <StatCard label="Tablas" value={stats.draws} testID="stat-draws" />
              <StatCard label="Locales" value={stats.local} testID="stat-local" />
            </View>
          )}

          <Text style={styles.sectionTitle}>Partidas recientes</Text>
          {games.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="game-controller-outline" size={40} color={COLORS.onSurfaceTertiary} />
              <Text style={styles.emptyText}>Aún no has jugado ninguna partida.</Text>
              <Pressable style={styles.playBtn} testID="empty-play" onPress={() => router.replace("/")}>
                <Text style={styles.playBtnText}>Jugar ahora</Text>
              </Pressable>
            </View>
          ) : (
            games.map((g) => (
              <View key={g.id} style={styles.gameCard} testID={`game-${g.id}`}>
                <View style={styles.gameLeft}>
                  <Text style={styles.gamePlayers} numberOfLines={1}>
                    {g.white_name} <Text style={styles.vs}>vs</Text> {g.black_name}
                  </Text>
                  <Text style={styles.gameMeta}>
                    {RESULT_ES[g.result] || g.result} · {g.move_count} jugadas · {g.mode === "ai" ? "IA" : "Local"}
                  </Text>
                </View>
                <View style={[styles.badge, g.winner ? styles.badgeWin : styles.badgeDraw]}>
                  <Text style={styles.badgeText}>
                    {g.winner === "white" ? "1–0" : g.winner === "black" ? "0–1" : "½–½"}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function StatCard({ label, value, testID }: { label: string; value: number; testID: string }) {
  return (
    <View style={styles.statCard} testID={testID}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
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
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md },
  statCard: {
    width: "31%",
    flexGrow: 1,
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    alignItems: "center",
  },
  statValue: { fontFamily: FONTS.displayBold, fontSize: 28, color: COLORS.brandSecondary },
  statLabel: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.onSurfaceTertiary, marginTop: 2 },
  sectionTitle: { fontFamily: FONTS.semibold, fontSize: 13, letterSpacing: 1, color: COLORS.onSurfaceTertiary, marginTop: SPACING.xl, marginBottom: SPACING.md },
  empty: { alignItems: "center", paddingVertical: SPACING.xxxl, gap: SPACING.md },
  emptyText: { fontFamily: FONTS.regular, fontSize: 14, color: COLORS.onSurfaceTertiary },
  playBtn: { backgroundColor: COLORS.brand, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderRadius: RADIUS.md },
  playBtnText: { fontFamily: FONTS.semibold, color: COLORS.onBrand, fontSize: 15 },
  gameCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  gameLeft: { flex: 1, minWidth: 0, marginRight: SPACING.md },
  gamePlayers: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.onSurface },
  vs: { fontFamily: FONTS.regular, color: COLORS.onSurfaceTertiary },
  gameMeta: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.onSurfaceTertiary, marginTop: 2 },
  badge: { paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.sm, borderWidth: 1 },
  badgeWin: { backgroundColor: COLORS.brandTertiary, borderColor: COLORS.brand },
  badgeDraw: { backgroundColor: COLORS.surfaceTertiary, borderColor: COLORS.border },
  badgeText: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.brandSecondary },
});
