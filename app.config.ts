import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Bridge App',
  slug: 'bridge-app',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff'
  },
  assetBundlePatterns: [
    '**/*'
  ],
  ios: {
    bundleIdentifier: "com.veedhibhanushali.bridgeapp",
    supportsTablet: true
  },
  android: {
    package: "com.veedhibhanushali.bridgeapp",
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff'
    }
  },
  extra: {
    openAIApiKey: process.env.EXPO_PUBLIC_OPENAI_API_KEY
  }
}); 