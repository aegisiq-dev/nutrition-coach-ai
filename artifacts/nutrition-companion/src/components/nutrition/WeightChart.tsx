import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";

import { AppText } from "@/components/ui";
import { formatShortDate, fromDateKey } from "@/lib/date";
import { convertWeight } from "@/lib/format";
import type { WeightEntry, WeightUnit } from "@/models";
import { colors, spacing } from "@/theme";

const HEIGHT = 150;
const PAD = 10;

export function WeightChart({ entries, unit }: { entries: WeightEntry[]; unit: WeightUnit }) {
  const [width, setWidth] = useState(0);
  const values = entries.map((e) => convertWeight(e.weightKg, unit));
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const points = values.map((v, i) => ({
    x: PAD + (entries.length === 1 ? 0.5 : i / (entries.length - 1)) * (width - PAD * 2),
    y: PAD + (1 - (v - min) / range) * (HEIGHT - PAD * 2),
  }));
  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const area = points.length ? `${line} L${points[points.length - 1].x} ${HEIGHT} L${points[0].x} ${HEIGHT} Z` : "";
  const last = points[points.length - 1];

  return (
    <View>
      <View style={styles.chart} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && points.length > 0 ? (
          <Svg width={width} height={HEIGHT}>
            <Defs>
              <LinearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.mintAccent} stopOpacity={0.35} />
                <Stop offset="1" stopColor={colors.mintAccent} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={area} fill="url(#weightFill)" />
            <Path d={line} stroke={colors.forest} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={last.x} cy={last.y} r={5} fill={colors.forest} stroke={colors.surface} strokeWidth={2} />
          </Svg>
        ) : null}
      </View>
      <View style={styles.axis}>
        <AppText variant="caption" color="textMuted">
          {formatShortDate(fromDateKey(entries[0].date))}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {min.toFixed(1)}–{max.toFixed(1)} {unit}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {formatShortDate(fromDateKey(entries[entries.length - 1].date))}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT },
  axis: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm },
});
