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
  log-meal.tsx          Modal: the three ways to log (not wired yet)
src/
  theme/                Colours, spacing, radius, typography, shadows
  components/ui/        Generic pieces: Screen, Card, Button, Chip, rings, states
  components/nutrition/ Domain pieces: assistant card, calorie ring, meal cards, charts
  models/               TypeScript data models
  lib/                  Pure logic: nutrition maths, dates, formatting (+ tests)
  services/             Config, Supabase client, API client, data and AI services
  hooks/                TanStack Query hooks, one per read
  store/                Zustand stores for client-only state
  data/sample.ts        Clearly labelled sample data for previews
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
  `source: "sample"`, and every screen showing it carries a "Sample data" badge.
- With Supabase configured, services raise "not connected yet" instead of
  showing sample data to a real account, until the live queries are written.
- The observations on Home are arithmetic on the diary (`lib/nutrition.ts`),
  not AI output, and are labelled as such.
