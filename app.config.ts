import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'aa-wallet-edu',
  slug: 'aa-wallet-edu',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  scheme: 'aawalletedu',
  experiments: {
    typedRoutes: true,
  },
  plugins: [
    'expo-dev-client',
    'expo-router',
    [
      'expo-build-properties',
      {
        android: {
          compileSdkVersion: 34,
        },
        ios: {
          deploymentTarget: '16.4',
        },
      },
    ],
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.aawalletedu.app',
    // Passkeys: Android-only in this project (assetlinks via server/aasa + ngrok).
    // iOS would need apple-app-site-association + associatedDomains — not configured.
  },
  android: {
    package: 'com.aawalletedu.app',
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
  },
};

export default config;
