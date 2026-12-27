import { Platform, type TextStyle, type ViewStyle } from "react-native";

import { colors } from "./colors";

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

/** Font family names match the keys loaded in app/_layout.tsx. */
export const fonts = {
  display: "Fraunces_600SemiBold",
  displayRegular: "Fraunces_400Regular",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemiBold: "Inter_600SemiBold",
} as const;

export const typography = {
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.4 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.bodySemiBold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16 },
  overline: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  metric: { fontFamily: fonts.display, fontSize: 36, lineHeight: 40, letterSpacing: -0.6 },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

const shadow = (elevation: number, opacity: number, blur: number, y: number): ViewStyle =>
  Platform.select<ViewStyle>({
    android: { elevation },
    default: {
      shadowColor: colors.forestDeep,
      shadowOpacity: opacity,
      shadowRadius: blur,
      shadowOffset: { width: 0, height: y },
    },
  }) ?? {};

export const shadows = {
  soft: shadow(2, 0.06, 14, 6),
  raised: shadow(6, 0.12, 22, 10),
} as const;

export const gradients = {
  brand: [colors.forestSoft, colors.forest, colors.forestDeep] as const,
};

export const theme = { colors, spacing, radius, fonts, typography, shadows, gradients } as const;
export { colors };
