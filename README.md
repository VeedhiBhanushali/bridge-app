# Bridge App

A React Native (Expo) application built with TypeScript, expo-router, and Firebase.

## Features

- **Authentication**: Firebase Auth with Google and Email/Password login
- **Onboarding**: Profile intake for new users
- **Dashboard**: Main navigation hub
- **BRI Assistant**: AI-powered career guidance
- **Community**: Connect with other students
- **Profile**: View and edit your story

## Tech Stack

- React Native (Expo)
- TypeScript
- Expo Router for navigation
- Firebase (Authentication, Firestore)
- React Context for state management

## Project Structure

```
app/
├── index.tsx         → Dashboard
├── login.tsx         → Firebase Auth
├── onboarding.tsx    → Profile Intake
├── bri.tsx           → Assistant
├── community.tsx     → Posts
├── profile.tsx       → Your Story
```

## Setup

1. Clone the repository
2. Install dependencies:
   ```
   npm install
   ```
3. Configure Firebase:
   - Create a Firebase project
   - Update the Firebase configuration in `lib/firebase.ts`
4. Start the development server:
   ```
   npx expo start
   ```

## Development

- `lib/firebase.ts`: Firebase configuration
- `lib/auth.tsx`: Authentication context and hooks
- `app/`: Screen components and routing

## License

MIT 