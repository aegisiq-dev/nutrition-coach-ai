# Project rules

- The product is `artifacts/nutrition-companion` (Expo + React Native, Expo Router, TypeScript). `artifacts/sehatai-coach` and `artifacts/api-server` are the older imported app, kept for reference: do not extend them. Why: one app, no duplicate systems.
- Layers in the mobile app: `app/` routes compose only; logic lives in `src/lib` (pure, tested), data access in `src/services`, server state in `src/hooks` (TanStack Query), client-only state in `src/store` (Zustand). Why: keeps UI, logic and data separable.
- Styling is React Native `StyleSheet` reading tokens from `src/theme`; no raw hex colours in components. Why: one source for the brand palette.
- The app never calls OpenAI or nutrition APIs directly and holds no private keys; it calls our own server through `src/services/apiClient.ts`. Why: `EXPO_PUBLIC_*` values are readable by anyone with the app.
- Sample data lives only in `src/data/sample.ts`, is returned tagged `source: "sample"`, and screens that show it render `SampleDataBadge`. Why: never present invented nutrition data as real.
- The Lovable preview is `scripts/lovable-preview.mjs`: it web-exports the mobile app in a /tmp copy (Metro cannot follow the sandbox's symlinked node_modules) and serves it in a phone frame. Why: the preview pane is a browser.
