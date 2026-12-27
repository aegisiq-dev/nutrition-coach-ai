Typed access to the signed-in person's saved records (meals, photos, plans,
progress, weight, coach conversations, insights) and the shared food list.
Row-level security limits every call to the caller's own rows.

The diary, food search and progress screens read these through
`nutritionService` and `progressService`. Only the diet plan is still the
labelled demonstration plan (`planService`).

Nutrition columns on `food_items` and `meal_items` are per 100 g. A meal item
also stores `serving_g` (grams of one serving) and `quantity` (servings eaten);
eaten nutrition = quantity x serving_g / 100 x the per-100 g value.
