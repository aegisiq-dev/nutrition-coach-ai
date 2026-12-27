import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import {
  AppText,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  IconButton,
  LoadingState,
  QuantityStepper,
  SectionHeader,
  TextField,
} from "@/components/ui";
import { useFavouriteFoods, useFood, useFoodSearch, useRecentFoods, useToggleFavourite } from "@/hooks/queries";
import { formatNumber } from "@/lib/format";
import { addItem, foodMatches, formatGrams, itemAsFood, itemGrams, itemMacros, portionNutrition } from "@/lib/nutrition";
import { FOOD_CATEGORIES, FOOD_CATEGORY_LABELS, type CatalogFood, type FoodCategory, type FoodItem } from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, spacing } from "@/theme";

import { FoodImage } from "./FoodImage";
import { FoodSheet } from "./FoodSheet";

interface FoodPickerProps {
  items: FoodItem[];
  onChange: (items: FoodItem[]) => void;
  autoFocusSearch?: boolean;
}

type Filter = "all" | "favourites" | "recent" | FoodCategory;

const isCategory = (filter: Filter): filter is FoodCategory => FOOD_CATEGORIES.includes(filter as FoodCategory);

/** What's in the meal, with portions, plus the food catalog to add more. Shared by logging and editing. */
export function FoodPicker({ items, onChange, autoFocusSearch }: FoodPickerProps) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [viewing, setViewing] = useState<CatalogFood | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  // Wait for a pause in typing before asking the catalog.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(query), 250);
    return () => clearTimeout(timer);
  }, [query]);

  const catalog = useFoodSearch(search, isCategory(filter) ? filter : null);
  const favourites = useFavouriteFoods();
  const recent = useRecentFoods();
  const toggleFavourite = useToggleFavourite();
  const favouriteIds = new Set((favourites.data ?? []).map((food) => food.id));

  const editing = items.find((item) => item.key === editingKey) ?? null;
  const editingFood = useFood(editing?.foodId ?? null).data;

  const source = filter === "favourites" ? favourites : filter === "recent" ? recent : catalog;
  const listed = source.data ?? [];
  const results = filter === "favourites" || filter === "recent" ? listed.filter((food) => foodMatches(food, query)) : listed;

  const setQuantity = (key: string, quantity: number) =>
    onChange(items.map((item) => (item.key === key ? { ...item, quantity } : item)));
  const remove = (key: string) => onChange(items.filter((item) => item.key !== key));
  const flip = (food: CatalogFood) => toggleFavourite.mutate({ food, favourite: !favouriteIds.has(food.id) });

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "favourites", label: "Favourites" },
    { key: "recent", label: "Recent" },
    ...FOOD_CATEGORIES.map((key) => ({ key, label: FOOD_CATEGORY_LABELS[key] })),
  ];

  return (
    <View style={styles.wrap}>
      {items.length ? (
        <>
          <SectionHeader title="In this meal" />
          <Card padded={false}>
            {items.map((item, index) => (
              <View key={item.key} style={[styles.row, index > 0 && styles.divider]}>
                <Pressable
                  onPress={() => setEditingKey(item.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`Change portion of ${item.name}`}
                  style={({ pressed }) => [styles.main, pressed && styles.pressed]}
                >
                  <FoodImage image={item.image} label={item.name} size={48} />
                  <View style={styles.flex}>
                    <AppText variant="bodyMedium" numberOfLines={1}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {item.quantity} × {item.serving.label} · {formatGrams(itemGrams(item))} · {formatNumber(itemMacros(item).calories)} kcal
                    </AppText>
                  </View>
                </Pressable>
                <QuantityStepper
                  value={item.quantity}
                  name={item.name}
                  onChange={(quantity) => setQuantity(item.key, quantity)}
                  onRemove={() => remove(item.key)}
                />
              </View>
            ))}
          </Card>
        </>
      ) : null}

      <SectionHeader title="Add food" />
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

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
        {filters.map((option) => (
          <Chip key={option.key} label={option.label} selected={filter === option.key} onPress={() => setFilter(option.key)} />
        ))}
      </ScrollView>

      {toggleFavourite.isError ? (
        <AppText variant="caption" color="danger">
          {errorMessage(toggleFavourite.error)}
        </AppText>
      ) : null}

      {source.isPending ? (
        <LoadingState label="Loading foods…" />
      ) : source.isError ? (
        <ErrorState title="Couldn't load foods" message={errorMessage(source.error)} onRetry={source.refetch} />
      ) : results.length === 0 ? (
        query.trim() ? (
          <EmptyState icon="search" title={`Nothing found for “${query.trim()}”`} message="Try a shorter or different name." />
        ) : filter === "favourites" ? (
          <EmptyState icon="heart" title="No favourites yet" message="Tap the heart on a food to keep it here." />
        ) : filter === "recent" ? (
          <EmptyState icon="clock" title="No recent foods yet" message="Foods you log will show up here." />
        ) : (
          <EmptyState icon="search" title="No foods in this category yet" />
        )
      ) : (
        <Card padded={false}>
          {results.map((food, index) => {
            const serving = food.servings[0];
            const isFavourite = favouriteIds.has(food.id);
            return (
              <View key={food.id} style={[styles.row, index > 0 && styles.divider]}>
                <Pressable
                  onPress={() => setViewing(food)}
                  accessibilityRole="button"
                  accessibilityLabel={`Details for ${food.name}`}
                  style={({ pressed }) => [styles.main, pressed && styles.pressed]}
                >
                  <FoodImage image={food.image} label={food.name} size={48} />
                  <View style={styles.flex}>
                    <AppText variant="bodyMedium" numberOfLines={1}>
                      {food.name}
                    </AppText>
                    <AppText variant="caption" color="textMuted" numberOfLines={1}>
                      {serving.label} ({formatGrams(serving.grams)}) · {formatNumber(portionNutrition(food.per100g, serving.grams).calories)} kcal
                      {food.verified ? "" : " · est."}
                    </AppText>
                  </View>
                </Pressable>
                <IconButton
                  icon="heart"
                  label={isFavourite ? `Remove ${food.name} from favourites` : `Add ${food.name} to favourites`}
                  tone={isFavourite ? "primary" : "plain"}
                  size={36}
                  onPress={() => flip(food)}
                />
                <IconButton
                  icon="plus"
                  label={`Add ${food.name}`}
                  tone="mint"
                  size={40}
                  onPress={() => onChange(addItem(items, food, serving, 1))}
                />
              </View>
            );
          })}
        </Card>
      )}

      <FoodSheet
        food={viewing}
        confirmLabel="Add to meal"
        favourite={viewing ? favouriteIds.has(viewing.id) : null}
        onToggleFavourite={() => viewing && flip(viewing)}
        onConfirm={(serving, quantity) => {
          if (viewing) onChange(addItem(items, viewing, serving, quantity));
          setViewing(null);
        }}
        onClose={() => setViewing(null)}
      />

      <FoodSheet
        food={editing ? (editingFood ?? itemAsFood(editing)) : null}
        initial={editing ? { serving: editing.serving, quantity: editing.quantity } : undefined}
        confirmLabel="Update portion"
        favourite={editing && editingFood ? favouriteIds.has(editingFood.id) : null}
        onToggleFavourite={() => editingFood && flip(editingFood)}
        onConfirm={(serving, quantity) => {
          onChange(items.map((item) => (item.key === editingKey ? { ...item, serving, quantity } : item)));
          setEditingKey(null);
        }}
        onClose={() => setEditingKey(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md },
  main: { flex: 1, flexDirection: "row", alignItems: "center", gap: spacing.md },
  pressed: { opacity: 0.6 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  flex: { flex: 1 },
  filters: { gap: spacing.sm, paddingRight: spacing.lg },
});
