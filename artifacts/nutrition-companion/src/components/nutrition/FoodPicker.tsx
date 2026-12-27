import { useState } from "react";
import { StyleSheet, View } from "react-native";

import {
  AppText,
  Card,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  QuantityStepper,
  SampleDataBadge,
  SectionHeader,
  TextField,
} from "@/components/ui";
import { useFoodSearch } from "@/hooks/queries";
import { formatNumber } from "@/lib/format";
import { itemMacros } from "@/lib/nutrition";
import type { FoodItem } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, spacing } from "@/theme";

import { FoodImage } from "./FoodImage";

interface FoodPickerProps {
  items: FoodItem[];
  onChange: (items: FoodItem[]) => void;
  autoFocusSearch?: boolean;
}

/** What's in the meal, with portions, plus a search to add more. Shared by logging and editing. */
export function FoodPicker({ items, onChange, autoFocusSearch }: FoodPickerProps) {
  const [query, setQuery] = useState("");
  const { data, isPending, isError, error, refetch } = useFoodSearch(query);
  const chosen = new Set(items.map((item) => item.id));
  const matches = data?.data ?? [];
  const results = matches.filter((food) => !chosen.has(food.id));

  const setQuantity = (id: string, quantity: number) =>
    onChange(items.map((item) => (item.id === id ? { ...item, quantity } : item)));
  const remove = (id: string) => onChange(items.filter((item) => item.id !== id));

  return (
    <View style={styles.wrap}>
      {items.length ? (
        <>
          <SectionHeader title="In this meal" />
          <Card padded={false}>
            {items.map((item, index) => (
              <View key={item.id} style={[styles.row, index > 0 && styles.divider]}>
                <FoodImage image={item.image} label={item.name} size={48} />
                <View style={styles.flex}>
                  <AppText variant="bodyMedium" numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    {item.serving} · {formatNumber(itemMacros(item).calories)} kcal
                  </AppText>
                </View>
                <QuantityStepper
                  value={item.quantity}
                  name={item.name}
                  onChange={(quantity) => setQuantity(item.id, quantity)}
                  onRemove={() => remove(item.id)}
                />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <SectionHeader title="Add food" right={data?.source === "sample" ? <SampleDataBadge label="Demo food list" /> : null} />
      <TextField
        icon="search"
        placeholder="Search foods, e.g. roti or biryani"
        value={query}
        onChangeText={setQuery}
        autoFocus={autoFocusSearch}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search foods"
      />

      {isPending ? (
        <LoadingState label="Searching…" />
      ) : isError ? (
        <ErrorState title="Couldn't search foods" message={errorMessage(error)} onRetry={refetch} />
      ) : results.length === 0 ? (
        <EmptyState
          icon="search"
          title={matches.length ? "Already in this meal" : `Nothing found for “${query}”`}
          message={matches.length ? "Change the amount above, or search for something else." : "Try a shorter or different name."}
        />
      ) : (
        <Card padded={false}>
          {results.map((food, index) => (
            <View key={food.id} style={[styles.row, index > 0 && styles.divider]}>
              <FoodImage image={food.image} label={food.name} size={48} />
              <View style={styles.flex}>
                <AppText variant="bodyMedium" numberOfLines={1}>
                  {food.name}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {food.serving} · {formatNumber(food.macros.calories)} kcal
                </AppText>
              </View>
              <IconButton
                icon="plus"
                label={`Add ${food.name}`}
                tone="mint"
                size={40}
                onPress={() => {
                  onChange([...items, { ...food, quantity: 1 }]);
                  setQuery("");
                }}
              />
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  flex: { flex: 1 },
});
