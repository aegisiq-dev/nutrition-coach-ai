# Project rules

- The product is `artifacts/nutrition-companion` (Expo + React Native, Expo Router, TypeScript). `artifacts/sehatai-coach` and `artifacts/api-server` are the older imported app, kept for reference: do not extend them. Why: one app, no duplicate systems.
- Layers in the mobile app: `app/` routes compose only; logic lives in `src/lib` (pure, tested), data access in `src/services`, server state in `src/hooks` (TanStack Query), client-only state in `src/store` (Zustand). Why: keeps UI, logic and data separable.
- Styling is React Native `StyleSheet` reading tokens from `src/theme`; no raw hex colours in components. Why: one source for the brand palette.
- The app never calls OpenAI or nutrition APIs directly and holds no private keys; it calls our own server through `src/services/apiClient.ts`. Why: `EXPO_PUBLIC_*` values are readable by anyone with the app.
- Sample data lives only in `src/data/sample.ts`, is returned tagged `source: "sample"`, and screens that show it render `SampleDataBadge`; edits made in demo mode go through the services to the in-memory `src/services/sampleSession.ts`. Why: never present invented nutrition data as real, and keep demo edits behind the same service calls live data will use.
- The Lovable preview is `scripts/lovable-preview.mjs`: it web-exports the mobile app in a /tmp copy (Metro cannot follow the sandbox's symlinked node_modules) and serves it in a phone frame. Why: the preview pane is a browser.
- Pushed screens draw their own `StackHeader` inside `Screen` (native headers are off) and confirmations use `Dialog`/`Sheet`, never `Alert`. Why: identical behaviour on iOS, Android and the web preview, and keyboard avoidance needs no header offset.
- Features that are not built (camera scan, AI coach, reminders, accounts) show a labelled placeholder; AI-looking text is computed in `src/lib` and labelled as not AI. Why: nothing in the UI may pretend to work.
