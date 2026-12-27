# AI Nutrition Companion

Native iOS and Android app built with Expo and React Native: an AI nutrition
companion for Pakistani and South Asian food. Accounts, onboarding and the profile are live on Lovable Cloud (Postgres, auth
and one server function), and so are the food catalog, the food diary, water and progress. The diet plan still shows
labelled demonstration data, and AI features are not connected yet.

## Run it

```bash
pnpm install                                   # from the repository root
cd artifacts/nutrition-companion
cp .env.example .env                           # optional, see below
pnpm dev                                       # Expo dev server, scan the QR with Expo Go
pnpm ios | pnpm android                        # simulators (Xcode / Android Studio)
pnpm typecheck
pnpm test                                      # bun test, nutrition maths
```

## Structure

```
app/                    Expo Router routes (screens only compose, no logic)
  _layout.tsx           Fonts, QueryClient, safe area, root stack
  (tabs)/               Home, Meals, Diet Plan, Progress, Profile
  log-meal.tsx          Search foods and save a meal
  meal/[id].tsx         Edit or delete a logged meal
  coach.tsx             Coach conversation (demo replies, no AI call)
  scan.tsx              Food scanning placeholder (camera not built)
  edit-profile.tsx      Personal details, measurements, calorie target, meal times, food lists
  sign-in.tsx, sign-up.tsx, forgot-password.tsx, reset-password.tsx
  onboarding.tsx        Six steps, each saved as it is completed
src/
  theme/                Colours, spacing, radius, typography, shadows
  components/ui/        Generic pieces: Screen, StackHeader, Card, Button, Chip,
                        TextField, Dialog, Sheet, ListRow, rings, states
  components/nutrition/ Domain pieces: day hero, meal cards, food picker,
                        plan cards, charts, habit grid, conversation bar
  models/               TypeScript data models
  components/profile/   Form sections shared by onboarding and the profile screens
  components/auth/      Sign-in screen header and the Google/Apple placeholder
  lib/                  Pure logic: nutrition maths, profile validation and calorie
                        estimate, demo coach, dates, formatting (+ tests)
  services/             Config, Supabase client, API client, data and AI services,
                        sampleSession (in-memory demo plan)
                        authService (sign-up, sign-in, reset, delete), profileService
  hooks/                TanStack Query hooks: one per read, one per change;
                        account.ts holds the session listener, account and profile
  store/                Zustand stores: who is signed in, coach conversation
  data/sample.ts        Clearly labelled demonstration data
assets/images/food/     Bundled demonstration food photos
```

## Configuration

Only `EXPO_PUBLIC_*` variables reach the app, and anyone with the app can read
them. Private keys (OpenAI, nutrition APIs, Supabase service role) belong on
your own server, reached through `EXPO_PUBLIC_API_BASE_URL`.

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Database, sign-in and file storage |
| `EXPO_PUBLIC_API_BASE_URL` | Your server that calls OpenAI and nutrition APIs |

## Accounts and saved data

- `app/_layout.tsx` decides which screens exist: signed out → sign-in screens,
  signed in without a finished profile → onboarding, otherwise the app.
- Tables (migrations in `/drizzle/migrations`): `profiles` (one per account,
  created by a sign-up trigger), `user_goals`, `dietary_preferences`,
  `user_consents`, `meals`, `meal_items`, `meal_photos`, `diet_plans`,
  `diet_plan_meals`, `daily_progress`, `weight_history`, `ai_conversations`,
  `ai_messages`, `coaching_insights`. Row-level security limits every row to
  its owner. Units: kcal, grams, mg sodium, kg, cm, ml.
- `food_items` is the shared reference list: any signed-in person reads it,
  only accounts with the `admin` role in `user_roles` change it. Its 59
  starting foods (all labelled estimated) were loaded straight into the database,
  which preview and the published app share; they are not in a migration, so a
  brand-new database would start with an empty catalog. No admin exists yet.
- Calories eaten per day are not stored: the `daily_nutrition_totals` view adds
  them up from the meals.
- Meal photos go to the private `meal-photos` bucket under `<user id>/…`.
- Coach replies, insights and photo analysis can only be written by server
  code (which is also where any AI key will live); the app can only add the
  person's own messages.
- `src/services/cloud/` holds typed access to these tables
  (`database.types.ts` is a copy of the generated types; refresh it with
  `bash scripts/sync-db-types.sh` after a migration).
- Health conditions are stored only while a `health_data` consent is granted;
  the database refuses them otherwise and erases them when consent is withdrawn.
- Deleting an account runs `/supabase/functions/delete-account`, which removes
  the person's photo files and the auth user; every table cascades.
- New accounts must confirm their email before signing in.
- Google and Apple sign-in are not configured: `authService.signInWithProvider`
  refuses, and the sign-in screens say "Coming soon".

Still to configure before a phone build: add `nutritioncompanion://**` to the
backend's allowed redirect URLs so confirmation and reset links open the app.

## Data honesty

- Profile, goals, food preferences and consent are the signed-in person's own
  saved data, and so are meals, favourite foods, water and weigh-ins.
- The food catalog (`food_items`, `food_servings`) stores nutrition per 100 g.
  Every entry is labelled "estimated" until it is replaced from a cited source.
  All totals use one formula, `portionNutrition` in `src/lib/nutrition.ts`:
  grams eaten / 100 x the per-100 g value.
- The diet plan is `src/data/sample.ts`, tagged `source: "sample"`, and carries a
  "Demo data" badge; swapping planned meals works only in memory.
- Insights on Home and replies in the coach are arithmetic on the diary and
  plan (`lib/nutrition.ts`, `lib/coach.ts`), not AI output, and are labelled.
- Food scanning, voice logging, reminders and data export are placeholders that
  say so; nothing pretends to work.
