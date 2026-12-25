# Bridge App (Mobile)

React Native (Expo) mobile prototype for **Bridge** — a stage-by-stage roadmap and deadline-sequencing app for international students navigating admissions, F-1 arrival, enrollment, and CPT/OPT career readiness.

**Web companion & live interactive roadmap:** [bridged.vercel.app](https://bridged.vercel.app) · [`VeedhiBhanushali/bridge-web`](https://github.com/VeedhiBhanushali/bridge-web)

## Product Evolution

This repository preserves the early Expo mobile prototype (MVP 1.0–2.46) tested with San José State University students, including stage intake quizzes, per-stage timelines (`Applying`, `Admitted`, `Studying`), and the `Bri` contextual assistant.

Following **300+ student surveys and 60 interviews**, social discovery and campus-event feeds (`app/feed.tsx`, `app/events.tsx`, `app/discover.tsx`) were explicitly cut from the active product roadmap so onboarding focuses strictly on stage-sequenced checklists and hard deadline dependencies. See the full product decision log, interactive four-stage roadmap, and onboarding cohort / statistical power analysis in [`bridge-web`](https://github.com/VeedhiBhanushali/bridge-web).

## Stack

- **Mobile:** React Native, Expo (`expo-router`), TypeScript
- **Data & Auth:** Firebase Authentication, Cloud Firestore (`@supabase/supabase-js` client included for PostgreSQL analytics/migration experiments)
- **Assistant:** OpenAI API via `EXPO_PUBLIC_OPENAI_API_KEY` (loaded from local `.env`, not committed)

## Project Structure

```text
bridge-app/
├── app/
│   ├── (quiz)/             # Stage & degree track intake (UG / MS)
│   ├── (applying)/         # Applying stage checklist & Bri view
│   ├── (admitted)/         # Pre-arrival I-20 / SEVIS / visa checklist
│   ├── (studying)/         # First-semester enrollment & campus checklist
│   ├── bri.tsx             # Bri contextual Q&A screen
│   └── career.tsx          # Career & internship preparation views
├── lib/
│   ├── timeline-data.ts    # Stage task definitions (UG, MS, Admitted, Studying)
│   ├── firebase.ts         # Firebase client initialization
│   └── openai.ts           # Bri OpenAI client helper
└── .env.example            # Required local environment variables
```

## Running Locally

```bash
npm install
cp .env.example .env
# Add your own EXPO_PUBLIC_OPENAI_API_KEY to .env
npx expo start
```

## License

MIT
