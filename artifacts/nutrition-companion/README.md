# AI Nutrition Companion

Native iOS and Android app built with Expo and React Native: an AI nutrition
companion for Pakistani and South Asian food. This is the foundation: theme,
navigation, screen layouts and the service boundaries. AI features, sign-in and
saved data are not connected yet.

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
  edit-profile.tsx      Name, age, height, weight, targets
src/
  theme/                Colours, spacing, radius, typography, shadows
  components/ui/        Generic pieces: Screen, StackHeader, Card, Button, Chip,
                        TextField, Dialog, Sheet, ListRow, rings, states
  components/nutrition/ Domain pieces: day hero, meal cards, food picker,
                        plan cards, charts, habit grid, conversation bar
  models/               TypeScript data models
  lib/                  Pure logic: nutrition maths, demo coach, dates, formatting (+ tests)
  services/             Config, Supabase client, API client, data and AI services,
                        sampleSession (in-memory demo diary and plan)
  hooks/                TanStack Query hooks: one per read, one per change
  store/                Zustand stores: profile, hydration, coach conversation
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

## Data honesty

- With no backend configured, services return `src/data/sample.ts`, tagged
  `source: "sample"`, and every screen showing it carries a "Demo data" badge.
  The profile is an example person and is labelled "Demo profile".
- Adding, editing and deleting meals, swapping planned meals and editing the
  profile all work, but only in memory: they reset when the app closes.
- With Supabase configured, services raise "not connected yet" instead of
  showing demo data to a real account, until the live queries are written.
- Insights on Home and replies in the coach are arithmetic on the diary and
  plan (`lib/nutrition.ts`, `lib/coach.ts`), not AI output, and are labelled.
- Food scanning, voice logging, reminders and accounts are placeholders that
  say so; nothing pretends to work.
