import React from "react";
import { Modal, View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { COLORS, FONTS, RADIUS, SPACING } from "@/src/theme";

export default function MovesModal({
  visible,
  moves,
  onClose,
}: {
  visible: boolean;
  moves: string[];
  onClose: () => void;
}) {
  const pairs: { n: number; w: string; b: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ n: i / 2 + 1, w: moves[i], b: moves[i + 1] || "" });
  }
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Jugadas</Text>
            <Pressable testID="close-moves" onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={COLORS.onSurfaceSecondary} />
            </Pressable>
          </View>
          <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: SPACING.xl }}>
            {pairs.length === 0 ? (
              <Text style={styles.empty}>Aún no hay jugadas.</Text>
            ) : (
              pairs.map((p) => (
                <View key={p.n} style={styles.rowItem}>
                  <Text style={styles.num}>{p.n}.</Text>
                  <Text style={styles.mv}>{p.w}</Text>
                  <Text style={styles.mv}>{p.b}</Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: {
    maxHeight: "72%",
    backgroundColor: COLORS.surfaceSecondary,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.borderStrong, marginBottom: SPACING.sm },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: SPACING.sm },
  title: { fontFamily: FONTS.displayBold, fontSize: 24, color: COLORS.brandSecondary },
  list: { marginTop: SPACING.xs },
  rowItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  num: { width: 40, fontFamily: FONTS.medium, fontSize: 14, color: COLORS.onSurfaceTertiary },
  mv: { flex: 1, fontFamily: FONTS.medium, fontSize: 15, color: COLORS.onSurface },
  empty: { fontFamily: FONTS.regular, fontSize: 14, color: COLORS.onSurfaceTertiary, paddingVertical: SPACING.xl, textAlign: "center" },
});
