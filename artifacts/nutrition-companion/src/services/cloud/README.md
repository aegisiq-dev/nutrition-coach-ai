Typed access to the signed-in person's saved records (meals, photos, plans,
progress, weight, coach conversations, insights) and the shared food list.
Row-level security limits every call to the caller's own rows.

The diary, plan and progress screens still read the labelled demonstration
data through `nutritionService`, `planService` and `progressService`. They
switch to these once a real food reference list is loaded into `food_items`.
