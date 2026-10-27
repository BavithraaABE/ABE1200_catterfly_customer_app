# Catterfly — React Native (Expo) app

This is the Catterfly customer app, converted from the original React +
TypeScript + Vite web project into a real React Native app using Expo, so it
installs and runs like any other app via **Expo Go**.

Everything — every screen, the royal-purple/gold theme, the butterfly and
sheen animations, the SVG measurement diagrams, the AI look-generation flow,
Tamil/English language switching, and all 192 catalogue photos — has been
ported 1:1. Nothing is a placeholder.

## Run it

1. Install dependencies (only needed once):
   ```
   npm install
   ```
2. Start the dev server:
   ```
   npx expo start
   ```
3. Install **Expo Go** on your phone (App Store / Play Store), then scan the
   QR code printed in the terminal with your phone's camera (iOS) or directly
   in the Expo Go app (Android). Your phone and computer need to be on the
   same Wi-Fi network.

If a scan doesn't work, press `s` in the terminal to switch connection mode
between LAN and tunnel, or run `npx expo start --tunnel`.

## Optional: AI features

The AI "Generate My Look" step (Custom Blouse / Custom Kurti) and the Design
Upload style-analysis step call external AI APIs. The app works fully without
them — those specific buttons will just show an error until you add keys.

Copy `.env.example` to `.env` and fill in whichever keys you want:

- `EXPO_PUBLIC_GEMINI_API_KEY` — powers the AI look generation (get a free
  key at https://aistudio.google.com/apikey)
- `EXPO_PUBLIC_HF_API_TOKEN` — fallback image generator if Gemini is
  unavailable (https://huggingface.co/settings/tokens)
- `EXPO_PUBLIC_OLLAMA_URL` — only if you run Ollama locally for the Design
  Upload style-analysis feature; point it at your computer's LAN IP, not
  `localhost` (localhost on a phone means the phone itself)

After editing `.env`, restart with `npx expo start -c` (the `-c` clears the
bundler cache so the new values are picked up).

## What changed vs. the original web app

Functionally this is the same app; a few things were necessarily adapted for
a native environment rather than a browser:

- Routing: React Router → React Navigation (native stack), wrapped in a thin
  shim (`src/nav/router.tsx`) so screen code still calls `useNavigate()`,
  `useParams()`, etc.
- Images/CSS → StyleSheet objects, `expo-linear-gradient`, and
  `react-native-svg` for the decorative graphics and measurement diagrams.
- File/photo uploads → `expo-image-picker`, with images sent to the AI APIs
  as base64 instead of browser `Blob`/`fetch`.
- Saving/sharing generated looks → `expo-media-library` (save to Photos) and
  `expo-sharing` (share sheet), since browsers don't have a "Photos app".
- Language preference persistence → `AsyncStorage` instead of `localStorage`.
- The unused Supabase client in the original project was dropped (nothing in
  the app actually called it).

## Project structure

```
App.tsx                 App entry: font loading, providers, route table
src/
  nav/router.tsx         React Navigation-backed router shim
  theme.ts                Colors, fonts, shadows, gradient helpers
  ui/                      Shared building blocks (Button, Card, Sheet, animations…)
  components/              Layout, catalogue, customize-flow, measurement, decor components
  contexts/                All 17 app-state providers (auth, cart, catalogue, etc.)
  data/                    Design catalogue, customize-flow options, measurement fields
  lib/                     Image map, AI clients (Gemini/Hugging Face/Ollama)
  pages/                   Every screen (Home, Designs, Checkout, Profile, ...)
assets/
  images/                  192 catalogue photos (compressed to WebP)
  videos/                  Measurement-guide clip
  brand/                   Logo
```
