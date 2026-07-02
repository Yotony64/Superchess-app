import React from "react";
import { Modal, View, Text, Pressable, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { COLORS, FONTS, RADIUS, SPACING } from "@/src/theme";

export default function GameOverModal({
  visible,
  title,
  message,
  onRematch,
  hideRematch,
}: {
  visible: boolean;
  title: string;
  message: string;
  onRematch: () => void;
  hideRematch?: boolean;
}) {
  const router = useRouter();
  const isWin = title === "¡Jaque mate!";
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <BlurView intensity={50} tint="dark" style={styles.card}>
          <View style={styles.iconWrap}>
            <Ionicons
              name={isWin ? "trophy" : "flag"}
              size={40}
              color={COLORS.brand}
            />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <Pressable style={styles.primary} testID="rematch-button" onPress={onRematch}>
            <Ionicons name={hideRematch ? "home" : "refresh"} size={18} color={COLORS.onBrand} />
            <Text style={styles.primaryText}>{hideRematch ? "Menú principal" : "Revancha"}</Text>
          </Pressable>
          {!hideRematch && (
            <Pressable style={styles.secondary} testID="go-home-button" onPress={() => router.replace("/")}>
              <Text style={styles.secondaryText}>Menú principal</Text>
            </Pressable>
          )}
        </BlurView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "center", padding: SPACING.xl },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: RADIUS.lg,
    overflow: "hidden",
    padding: SPACING.xl,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: "rgba(20,20,22,0.75)",
  },
  iconWrap: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: COLORS.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.brand,
  },
  title: { fontFamily: FONTS.displayBold, fontSize: 32, color: COLORS.brandSecondary, textAlign: "center" },
  message: { fontFamily: FONTS.regular, fontSize: 15, color: COLORS.onSurfaceSecondary, textAlign: "center", marginTop: SPACING.xs, marginBottom: SPACING.xl },
  primary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    backgroundColor: COLORS.brand,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    width: "100%",
  },
  primaryText: { fontFamily: FONTS.semibold, fontSize: 16, color: COLORS.onBrand },
  secondary: { paddingVertical: SPACING.md, marginTop: SPACING.sm },
  secondaryText: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.onSurfaceTertiary },
});
