import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { COLORS, FONTS, SPACING, RADIUS } from "@/src/theme";

const SECTIONS: { h: string; p: string }[] = [
  {
    h: "El concepto",
    p: "Superchess comienza con el tablero casi vacío: solo los dos Reyes están colocados (e1 y e8). Todas las demás piezas esperan en la reserva, listas para entrar como en una composición de ajedrez.",
  },
  {
    h: "Una jugada",
    p: "En tu turno puedes: mover una pieza del tablero, capturar, enrocar, COLOCAR una pieza desde la reserva, o realizar una captura por derecho reservado. Toda jugada debe dejar a tu propio Rey fuera de jaque.",
  },
  {
    h: "Colocar piezas",
    p: "Selecciona una pieza de tu reserva y tócala sobre una casilla válida. La Dama entra solo en su casilla de origen (d1/d8). Los peones entran en las filas 2–4 (blancas) o 5–7 (negras). Torres y Caballos pueden colocarse en cualquier casilla vacía.",
  },
  {
    h: "Los alfiles",
    p: "Los dos alfiles iniciales deben ocupar colores de casilla opuestos. Si uno es capturado, el alfil restante puede colocarse en cualquier color.",
  },
  {
    h: "Derecho reservado",
    p: "Una pieza que sigue en la reserva puede capturar a una pieza enemiga que ocupe una de sus casillas de origen. Por ejemplo, tu Caballo en reserva puede capturar a un enemigo situado en b1 o g1. Selecciona la pieza de reserva y toca la casilla marcada en rojo.",
  },
  {
    h: "Enroque",
    p: "El enroque es un movimiento especial del Rey. A diferencia del ajedrez clásico, el Rey PUEDE enrocar aunque esté en jaque e incluso pasar por casillas atacadas, siempre que la casilla donde aterriza NO esté atacada. La torre puede provenir de su esquina o directamente desde la reserva, y el Rey no debe haberse movido.",
  },
  {
    h: "Coronación",
    p: "Un peón que alcanza la última fila corona: elige Dama, Torre, Alfil o Caballo.",
  },
  {
    h: "Fin de la partida",
    p: "La partida termina por jaque mate, rendición o tiempo agotado. Es tablas por rey ahogado.",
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
        <Text style={styles.headerTitle}>Reglas</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: insets.bottom + SPACING.xl }} showsVerticalScrollIndicator={false}>
        <Text style={styles.big}>Cómo jugar Superchess</Text>
        <Text style={styles.lead}>Una variante de ajedrez donde despliegas tu ejército desde la reserva.</Text>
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
