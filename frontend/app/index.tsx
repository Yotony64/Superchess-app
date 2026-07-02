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
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { COLORS, FONTS, RADIUS, SPACING } from "@/src/theme";

const TIMES = [5, 10, 30];

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const heroHeight = Math.min(width * 1.02, 460);
  const [white, setWhite] = useState("");
  const [black, setBlack] = useState("");
  const [minutes, setMinutes] = useState(10);

  const tap = () => Haptics.selectionAsync();

  const start = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/game",
      params: {
        mode: "local",
        white: white.trim() || "Jugador 1",
        black: black.trim() || "Jugador 2",
        minutes: String(minutes),
      },
    });
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: insets.bottom + 110 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Hero */}
          <View style={[styles.hero, { height: heroHeight }]}>
            <Image
              source={require("../assets/images/superchess-hero.png")}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
            <LinearGradient
              colors={["rgba(15,15,17,0.15)", "rgba(15,15,17,0.55)", COLORS.surface]}
              locations={[0, 0.6, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.heroTop, { paddingTop: insets.top + SPACING.sm }]}>
              <View style={styles.headerBtns}>
                <Pressable style={styles.iconBtn} testID="rules-link" onPress={() => { tap(); router.push("/rules"); }}>
                  <Ionicons name="book-outline" size={16} color={COLORS.brandSecondary} />
                  <Text style={styles.iconBtnText}>Reglas</Text>
                </Pressable>
                <Pressable style={styles.iconBtn} testID="history-link" onPress={() => { tap(); router.push("/history"); }}>
                  <Ionicons name="stats-chart-outline" size={16} color={COLORS.brandSecondary} />
                  <Text style={styles.iconBtnText}>Historial</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.heroText}>
              <Image
                source={require("../assets/images/superchess-logo.png")}
                style={styles.logo}
                contentFit="contain"
              />
              <Text style={styles.subtitle}>
                La nueva forma de jugar ajedrez. Despliega tu ejército desde la reserva.
              </Text>
            </View>
          </View>

          <View style={styles.body}>
            <Text style={styles.sectionLabel}>JUGADORES</Text>
            <LabeledInput label="Blancas" value={white} onChange={setWhite} placeholder="Jugador 1" testID="input-white" />
            <LabeledInput label="Negras" value={black} onChange={setBlack} placeholder="Jugador 2" testID="input-black" />

            <Text style={styles.sectionLabel}>TIEMPO POR JUGADOR</Text>
            <View style={styles.timeRow}>
              {TIMES.map((t) => (
                <Pressable
                  key={t}
                  testID={`time-${t}`}
                  onPress={() => { tap(); setMinutes(t); }}
                  style={[styles.timeChip, minutes === t && styles.timeChipActive]}
                >
                  <Text style={[styles.timeText, minutes === t && styles.timeTextActive]}>{t} min</Text>
                </Pressable>
              ))}
            </View>

            <Pressable style={styles.onlineBtn} testID="online-link" onPress={() => { tap(); router.push("/online"); }}>
              <Ionicons name="globe-outline" size={20} color={COLORS.brandSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.onlineTitle}>Jugar Online con amigos</Text>
                <Text style={styles.onlineDesc}>Crea una sala y comparte el código</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.onSurfaceTertiary} />
            </Pressable>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.md }]}>
          <Pressable style={styles.startBtn} testID="start-game-button" onPress={start}>
            <Ionicons name="people" size={20} color={COLORS.onBrand} />
            <Text style={styles.startText}>Pasar y Jugar</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function LabeledInput({ label, value, onChange, placeholder, testID }: any) {
  return (
    <View style={styles.inputWrap}>
      <Text style={styles.smallLabel}>{label}</Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={COLORS.onSurfaceTertiary}
        style={styles.input}
        maxLength={16}
        returnKeyType="done"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  hero: { width: "100%" },
  heroTop: { paddingHorizontal: SPACING.lg },
  headerBtns: { flexDirection: "row", justifyContent: "flex-end", gap: SPACING.sm },
  iconBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(15,15,17,0.55)",
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconBtnText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.brandSecondary },
  heroText: { position: "absolute", bottom: SPACING.lg, left: SPACING.lg, right: SPACING.lg },
  logo: { width: 150, height: 150, marginLeft: -SPACING.xs },
  subtitle: { fontFamily: FONTS.regular, fontSize: 15, color: COLORS.onSurfaceSecondary, marginTop: SPACING.xs, maxWidth: "94%" },
  body: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  sectionLabel: { fontFamily: FONTS.semibold, fontSize: 12, letterSpacing: 1.5, color: COLORS.onSurfaceTertiary, marginTop: SPACING.xl, marginBottom: SPACING.md },
  inputWrap: { marginBottom: SPACING.md },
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
  timeRow: { flexDirection: "row", gap: SPACING.md },
  timeChip: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    alignItems: "center",
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  timeChipActive: { borderColor: COLORS.brand, backgroundColor: "#201B0E" },
  timeText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.onSurfaceSecondary },
  timeTextActive: { color: COLORS.brandSecondary },
  onlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    marginTop: SPACING.xl,
    padding: SPACING.lg,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: COLORS.brandTertiary,
  },
  onlineTitle: { fontFamily: FONTS.semibold, fontSize: 15, color: COLORS.onSurface },
  onlineDesc: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.onSurfaceTertiary, marginTop: 1 },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    backgroundColor: "rgba(15,15,17,0.92)",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.brand,
    paddingVertical: SPACING.lg,
    borderRadius: RADIUS.md,
  },
  startText: { fontFamily: FONTS.bold, fontSize: 17, color: COLORS.onBrand },
});
