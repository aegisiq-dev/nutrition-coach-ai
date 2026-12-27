import { TextField } from "@/components/ui";

import type { SectionProps } from "./types";

export function FoodListFields({ form, onChange, errors }: SectionProps) {
  return (
    <>
      <TextField
        label="Other food restrictions"
        placeholder="e.g. no beef, low salt"
        value={form.restrictions}
        onChangeText={(restrictions) => onChange({ restrictions })}
        error={errors.restrictions}
        maxLength={300}
      />
      <TextField
        label="Foods you dislike"
        placeholder="e.g. karela, liver"
        value={form.dislikedFoods}
        onChangeText={(dislikedFoods) => onChange({ dislikedFoods })}
        error={errors.dislikedFoods}
        maxLength={300}
      />
    </>
  );
}
