import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { COLORS, FONTS, RADIUS, SPACING } from "@/src/theme";
import { createRoom, joinRoom } from "@/src/api";
import { initialState } from "@/src/engine/superchess";

const TIMES = [5, 10, 30];

export default function Online() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [color, setColor] = useState<"white" | "black">("white");
  const [minutes, setMinutes] = useState(10);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const goGame = (params: Record<string, string>) =>
    router.replace({ pathname: "/game", params });

  const onCreate = async () => {
    setError("");
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await createRoom({
        name: name.trim() || "Anfitrión",
        color,
        minutes,
        state: initialState(),
      });
      goGame({
        mode: "online",
        code: res.room.code,
        playerId: res.player_id,
        color: res.color,
        name: name.trim() || "Anfitrión",
      });
    } catch (e: any) {
      setError(e?.message || "No se pudo crear la sala");
      setBusy(false);
    }
  };

  const onJoin = async () => {
    const c = code.trim().toUpperCase();
    if (c.length < 4) {
      setError("Ingresa un código válido");
      return;
    }
    setError("");
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await joinRoom(c, name.trim() || "Invitado");
      goGame({
        mode: "online",
        code: res.room.code,
        playerId: res.player_id,
        color: res.color,
        name: name.trim() || "Invitado",
      });
    } catch (e: any) {
      setError(e?.message || "No se pudo unir");
      setBusy(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable testID="online-back" onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={COLORS.onSurfaceSecondary} />
        </Pressable>
        <Text style={styles.headerTitle}>Jugar Online</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={{ padding: SPACING.lg, paddingBottom: insets.bottom + SPACING.xxl }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.intro}>
            Juega contra un amigo en otro dispositivo. Crea una sala y comparte el código, o únete con un código existente.
          </Text>

          <Text style={styles.smallLabel}>Tu nombre</Text>
          <TextInput
            testID="online-name"
            value={name}
            onChangeText={setName}
            placeholder="Tu nombre"
            placeholderTextColor={COLORS.onSurfaceTertiary}
            style={styles.input}
            maxLength={16}
          />

          {/* Create */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Crear sala</Text>
            <Text style={styles.smallLabel}>Juegas con</Text>
            <View style={styles.row}>
              <Chip label="Blancas" active={color === "white"} onPress={() => setColor("white")} testID="online-color-white" light />
              <Chip label="Negras" active={color === "black"} onPress={() => setColor("black")} testID="online-color-black" />
            </View>
            <Text style={[styles.smallLabel, { marginTop: SPACING.md }]}>Tiempo por jugador</Text>
            <View style={styles.row}>
              {TIMES.map((t) => (
                <Pressable key={t} testID={`online-time-${t}`} onPress={() => setMinutes(t)} style={[styles.chip, minutes === t && styles.chipActive]}>
                  <Text style={[styles.chipText, minutes === t && styles.chipTextActive]}>{t} min</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={styles.primary} testID="create-room-button" disabled={busy} onPress={onCreate}>
              {busy ? <ActivityIndicator color={COLORS.onBrand} /> : (
                <>
                  <Ionicons name="add-circle-outline" size={18} color={COLORS.onBrand} />
                  <Text style={styles.primaryText}>Crear sala</Text>
                </>
              )}
            </Pressable>
          </View>

          <View style={styles.orRow}>
            <View style={styles.line} />
            <Text style={styles.or}>o</Text>
            <View style={styles.line} />
          </View>

          {/* Join */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Unirse con código</Text>
            <TextInput
              testID="join-code-input"
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              placeholder="CÓDIGO"
              placeholderTextColor={COLORS.onSurfaceTertiary}
              autoCapitalize="characters"
              maxLength={6}
              style={[styles.input, styles.codeInput]}
            />
            <Pressable style={styles.secondary} testID="join-room-button" disabled={busy} onPress={onJoin}>
              {busy ? <ActivityIndicator color={COLORS.brand} /> : (
                <>
                  <Ionicons name="enter-outline" size={18} color={COLORS.brand} />
                  <Text style={styles.secondaryText}>Unirse a la sala</Text>
                </>
              )}
            </Pressable>
          </View>

          {!!error && <Text style={styles.error} testID="online-error">{error}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Chip({ label, active, onPress, testID, light }: any) {
  return (
    <Pressable testID={testID} onPress={onPress} style={[styles.colorChip, active && styles.chipActive]}>
      {light !== undefined && <View style={[styles.swatch, { backgroundColor: light ? COLORS.pieceWhite : "#2c2c30" }]} />}
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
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
  intro: { fontFamily: FONTS.regular, fontSize: 14, lineHeight: 21, color: COLORS.onSurfaceTertiary, marginBottom: SPACING.lg },
  smallLabel: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.onSurfaceSecondary, marginBottom: SPACING.xs },
  input: {
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    color: COLORS.onSurface,
    fontFamily: FONTS.regular,
    fontSize: 15,
  },
  codeInput: { fontFamily: FONTS.bold, fontSize: 22, letterSpacing: 6, textAlign: "center" },
  card: {
    backgroundColor: COLORS.surfaceSecondary,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.lg,
    marginTop: SPACING.lg,
    gap: SPACING.xs,
  },
  cardTitle: { fontFamily: FONTS.displaySemi, fontSize: 22, color: COLORS.brandSecondary, marginBottom: SPACING.sm },
  row: { flexDirection: "row", gap: SPACING.md },
  chip: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: "center",
    backgroundColor: COLORS.surfaceTertiary,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  colorChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceTertiary,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  chipActive: { borderColor: COLORS.brand, backgroundColor: "#201B0E" },
  chipText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.onSurfaceSecondary },
  chipTextActive: { color: COLORS.brandSecondary },
  swatch: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: COLORS.borderStrong },
  primary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.brand,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
  },
  primaryText: { fontFamily: FONTS.bold, fontSize: 16, color: COLORS.onBrand },
  secondary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    borderWidth: 1.5,
    borderColor: COLORS.brand,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md,
  },
  secondaryText: { fontFamily: FONTS.semibold, fontSize: 16, color: COLORS.brand },
  orRow: { flexDirection: "row", alignItems: "center", gap: SPACING.md, marginTop: SPACING.lg },
  line: { flex: 1, height: 1, backgroundColor: COLORS.divider },
  or: { fontFamily: FONTS.medium, color: COLORS.onSurfaceTertiary, fontSize: 13 },
  error: { fontFamily: FONTS.medium, color: COLORS.errorBright, fontSize: 14, marginTop: SPACING.lg, textAlign: "center" },
});
