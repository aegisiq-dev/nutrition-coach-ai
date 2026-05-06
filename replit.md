# SehatAI Coach

A production-ready mobile-first AI nutrition coach app for Pakistani food. Built with Expo React Native + Express API backend.

## Architecture

### Monorepo Structure (pnpm workspace)
- `artifacts/sehatai-coach/` — Expo React Native mobile app (web-compatible)
- `artifacts/api-server/` — Express 5 API backend
- `lib/db/` — PostgreSQL + Drizzle ORM schema and client
- `lib/api-spec/` — OpenAPI spec (source of truth for all API contracts)
- `lib/api-client-react/` — Generated React Query hooks (from Orval codegen)
- `lib/integrations-openai-ai-server/` — OpenAI AI integration (Replit-managed)

### Key Tech
- **Backend**: Express 5, Drizzle ORM, PostgreSQL, bcryptjs + JWT auth
- **Frontend**: Expo SDK 54, Expo Router v6, React Query, Inter font
- **AI**: OpenAI gpt-5.4 (coaching), gpt-5-nano (nutrition estimates) via Replit AI Integrations
- **Language**: TypeScript throughout

## Features
- Multi-language support: English / Roman Urdu / Urdu (اردو)
- City-personalized coaching: Karachi, Lahore, Islamabad, General
- 5-step onboarding (city, goal, activity level, body stats, health conditions)
- AI calorie target calculation (Mifflin-St Jeor formula)
- Meal logging with AI description analysis (gpt-5-nano)
- 40+ Pakistani foods database with per-city personalization
- AI coach chat (gpt-5.4) with conversation history
- Progress tracking: calorie charts, weight log, streaks
- Diabetes-friendly food flags, fried food tracking

## Database Tables
- `users` — profiles with goals, health flags, calorie targets
- `foods` — 40+ Pakistani foods with full nutrition data
- `meals` / meal items (JSONB) — logged meals with AI estimates
- `weight_entries` — weight history
- `cities` — city profiles with health tips and popular dishes
- `coach_conversations` / `coach_messages` — AI chat history
- `feature_flags`, `conversations`, `messages` — from AI integration templates

## API Routes
All routes under `/api/v1/`:
- `POST /auth/register` — register + JWT
- `POST /auth/login` — login + JWT
- `GET/PATCH /users/me` — profile CRUD
- `POST /users/me/onboarding` — complete onboarding (calculates calorie target)
- `GET /foods` — search + filter
- `GET /foods/popular` — city-personalized popular foods
- `GET/POST /meals` — meal CRUD
- `GET /meals/today/summary` — today's calories + macros
- `POST /meals/analyze` — AI meal analysis from text
- `POST /coach/chat` — AI coaching chat
- `POST /coach/feedback` — per-meal AI feedback
- `GET /coach/history` — conversation history
- `GET /progress` — 7/14/30 day progress with weight entries
- `POST /progress/weight` — log weight
- `GET /cities` — all city profiles

## Mobile Screens
- `(auth)/login` — email + password login
- `(auth)/register` — new account
- `onboarding` — 5-step onboarding flow
- `(tabs)/index` — Home: calorie ring, macros, today's meals, popular foods
- `(tabs)/log` — Log Meal: AI analyze + food search + manual items
- `(tabs)/coach` — Coach: chat UI with quick prompts
- `(tabs)/progress` — Progress: calorie bar chart, weight history, streak
- `(tabs)/profile` — Profile: stats, health conditions, logout

## Design
- Pakistani green (#2E7D32) + gold accent (#FF8F00)
- Inter font family (400/500/600/700)
- Light/dark mode support via `useColors()` hook
- Full dark mode token set in `constants/colors.ts`

## Environment Variables
- `SESSION_SECRET` — JWT signing secret (set in Replit Secrets)
- `DATABASE_URL` — PostgreSQL connection string (auto-provided by Replit DB)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — OpenAI proxy URL (Replit AI Integration)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI API key (Replit AI Integration)
- `EXPO_PUBLIC_DOMAIN` — Replit dev domain for API base URL

## Workflows
- `artifacts/api-server: API Server` — Express API on PORT (proxy path: /api)
- `artifacts/sehatai-coach: expo` — Expo web/mobile on PORT

## Codegen
Run after changing `lib/api-spec/openapi.yaml`:
```
pnpm --filter @workspace/api-spec run codegen
```

## DB Schema Changes
Run after changing `lib/db/src/schema/`:
```
pnpm --filter @workspace/db run push
```
