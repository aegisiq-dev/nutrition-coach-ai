import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText, Badge, Button, Card, Chip, IconButton, QuantityStepper, Sheet, TextField } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { MAX_SERVING_GRAMS, formatGrams, parseGrams, portionNutrition, servingOptions } from "@/lib/nutrition";
import { FOOD_CATEGORY_LABELS, type CatalogFood, type Serving } from "@/models";
import { colors, spacing } from "@/theme";

import { FoodImage } from "./FoodImage";
import { MacroLine } from "./MacroLine";

interface FoodSheetProps {
  /** The food to show; null keeps the sheet closed. */
  food: CatalogFood | null;
  /** The serving and amount to start from, when changing a food already in the meal. */
  initial?: { serving: Serving; quantity: number };
  confirmLabel: string;
  /** Null hides the favourite button, for foods that are no longer in the catalog. */
  favourite: boolean | null;
  onToggleFavourite: () => void;
  onConfirm: (serving: Serving, quantity: number) => void;
  onClose: () => void;
}

/** Food details: names, where the numbers come from, values per 100 g, and the serving and amount to log. */
export function FoodSheet({ food, onClose, ...rest }: FoodSheetProps) {
  return (
    <Sheet
      visible={food !== null}
      title={food?.name ?? ""}
      subtitle={food?.category ? FOOD_CATEGORY_LABELS[food.category] : undefined}
      onClose={onClose}
    >
      {food ? <FoodSheetBody key={food.id} food={food} {...rest} /> : null}
    </Sheet>
  );
}

const sameServing = (a: Serving, b: Serving) => a.label === b.label && a.grams === b.grams;

function FoodSheetBody({ food, initial, confirmLabel, favourite, onToggleFavourite, onConfirm }: Omit<FoodSheetProps, "onClose"> & { food: CatalogFood }) {
  const options = servingOptions(food);
  const startsCustom = initial !== undefined && !food.servings.some((s) => sameServing(s, initial.serving)) && initial.serving.grams !== 100;
  const [chosen, setChosen] = useState<Serving>(initial?.serving ?? options[0]);
  const [custom, setCustom] = useState(startsCustom);
  const [gramsText, setGramsText] = useState(startsCustom && initial ? String(initial.serving.grams) : "");
  const [quantity, setQuantity] = useState(initial?.quantity ?? 1);

  const customGrams = parseGrams(gramsText);
  const serving: Serving | null = custom ? (customGrams === null ? null : { label: formatGrams(customGrams), grams: customGrams }) : chosen;
  const grams = serving ? serving.grams * quantity : 0;
  const portion = portionNutrition(food.per100g, grams);
  const otherNames = [food.nameRomanUrdu, ...food.altNames].filter((name): name is string => !!name && name.toLowerCase() !== food.name.toLowerCase());
  const per = food.per100g;

  return (
    <>
      <View style={styles.top}>
        <FoodImage image={food.image} label={food.name} size={72} />
        <View style={styles.flex}>
          {food.nameUrdu ? <AppText variant="heading">{food.nameUrdu}</AppText> : null}
          {otherNames.length ? (
            <AppText variant="caption" color="textMuted">
              Also called: {[...new Set(otherNames)].join(", ")}
            </AppText>
          ) : null}
        </View>
        {favourite === null ? null : (
          <IconButton
            icon="heart"
            label={favourite ? `Remove ${food.name} from favourites` : `Add ${food.name} to favourites`}
            tone={favourite ? "primary" : "surface"}
            onPress={onToggleFavourite}
          />
        )}
      </View>

      <View style={styles.source}>
        <Badge label={food.verified ? "Verified values" : "Estimated values"} tone={food.verified ? "mint" : "warning"} icon={food.verified ? "check" : "info"} />
        <AppText variant="caption" color="textMuted">
          {food.dataSource}
        </AppText>
      </View>

      <Card tone="muted" style={styles.facts}>
        <AppText variant="overline" color="textSubtle">
          Per 100 g
        </AppText>
        <Fact label="Calories" value={`${formatNumber(per.calories)} kcal`} />
        <Fact label="Protein" value={`${per.proteinG} g`} />
        <Fact label="Carbohydrates" value={`${per.carbsG} g`} />
        <Fact label="Fat" value={`${per.fatG} g`} />
        <Fact label="Fibre" value={per.fiberG === null ? "Not available" : `${per.fiberG} g`} />
      </Card>

      <AppText variant="label" color="textMuted">
        Serving
      </AppText>
      <View style={styles.chips}>
        {options.map((option) => (
          <Chip
            key={`${option.label}-${option.grams}`}
            label={option.label === formatGrams(option.grams) ? option.label : `${option.label} · ${formatGrams(option.grams)}`}
            selected={!custom && sameServing(option, chosen)}
            onPress={() => {
              setChosen(option);
              setCustom(false);
            }}
          />
        ))}
        <Chip label="Custom weight" selected={custom} onPress={() => setCustom(true)} />
      </View>
      {custom ? (
        <TextField
          label="Weight in grams"
          suffix="g"
          keyboardType="decimal-pad"
          inputMode="decimal"
          value={gramsText}
          onChangeText={setGramsText}
          error={gramsText.trim() && customGrams === null ? `Enter a weight between 1 and ${MAX_SERVING_GRAMS} g.` : undefined}
        />
      ) : null}

      <View style={styles.amount}>
        <AppText variant="label" color="textMuted" style={styles.flex}>
          How many
        </AppText>
        <QuantityStepper value={quantity} name={food.name} onChange={setQuantity} />
      </View>

      <Card tone="mint" style={styles.portion}>
        <AppText variant="label" color="forestSoft">
          This portion · {formatGrams(grams)}
        </AppText>
        <AppText variant="title" color="forestDeep">
          {formatNumber(portion.calories)} kcal
        </AppText>
        <MacroLine macros={portion} />
        {portion.fiberG === null ? null : (
          <AppText variant="caption" color="textMuted">
            Fibre {Math.round(portion.fiberG * 10) / 10} g
          </AppText>
        )}
      </Card>

      <Button label={confirmLabel} icon="check" disabled={serving === null} onPress={() => serving && onConfirm(serving, quantity)} />
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact} accessible accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="label" style={styles.flex}>
        {label}
      </AppText>
      <AppText variant="label" color="textMuted">
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  flex: { flex: 1 },
  source: { gap: spacing.xs },
  facts: { gap: spacing.sm, padding: spacing.lg },
  fact: { flexDirection: "row", alignItems: "center", gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  amount: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  portion: { gap: spacing.xs, padding: spacing.lg },
});
