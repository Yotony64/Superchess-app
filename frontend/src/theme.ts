// Design tokens for Superchess — "Glass / Luxe DARK": deep charcoal + antique gold.

export const COLORS = {
  surface: "#0F0F11",
  onSurface: "#EDEDED",
  surfaceSecondary: "#1A1A1C",
  onSurfaceSecondary: "#D1D1D1",
  surfaceTertiary: "#252528",
  onSurfaceTertiary: "#A0A0A0",
  brand: "#CFA33D",
  brandSecondary: "#E5C370",
  brandTertiary: "#3D3112",
  onBrand: "#0F0F11",
  success: "#2E5C3D",
  warning: "#996B1F",
  error: "#7D2525",
  errorBright: "#B23B3B",
  border: "#2A2A2D",
  borderStrong: "#404045",
  divider: "#1F1F22",
  boardDark: "#151518",
  boardLight: "#2A2A2D",
  highlightReserved: "#3D3112",
  // piece glyph colors
  pieceWhite: "#F3ECD9",
  pieceBlack: "#111114",
  pieceBlackHalo: "#E8E2D0",
};

export const FONTS = {
  displayBold: "Cormorant-Bold",
  displaySemi: "Cormorant-SemiBold",
  displayMedium: "Cormorant-Medium",
  regular: "Geist-Regular",
  medium: "Geist-Medium",
  semibold: "Geist-SemiBold",
  bold: "Geist-Bold",
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const RADIUS = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
};

export const SOLID_GLYPH: Record<string, string> = {
  K: "♚",
  Q: "♛",
  R: "♜",
  B: "♝",
  N: "♞",
  P: "♟",
};

export const IMAGES = {
  hero:
    "https://images.unsplash.com/photo-1781942271136-9ae6ee4c6015?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NzR8MHwxfHNlYXJjaHwxfHxjaGVzcyUyMHBpZWNlJTIwY2luZW1hdGljJTIwZGFya3xlbnwwfHx8fDE3ODMwMTU1MDV8MA&ixlib=rb-4.1.0&q=85",
  aiAvatar:
    "https://images.pexels.com/photos/12378574/pexels-photo-12378574.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
};

export const PIECE_NAMES_ES: Record<string, string> = {
  K: "Rey",
  Q: "Dama",
  R: "Torre",
  B: "Alfil",
  N: "Caballo",
  P: "Peón",
};
