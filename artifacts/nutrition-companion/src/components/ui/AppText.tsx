import { Text, type TextProps } from "react-native";

import { colors, typography, type TypographyVariant } from "@/theme";
import type { ColorName } from "@/theme/colors";

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: ColorName;
}

export function AppText({ variant = "body", color = "text", style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[typography[variant], { color: colors[color] }, style]} />;
}
