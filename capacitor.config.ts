import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.torrescreditsolutions.credix',
  appName: 'Credix',
  webDir: 'www',
  android: {
    allowMixedContent: false,
    captureInput: true
  },
  server: {
    androidScheme: 'https'
  },
  plugins: {
    StatusBar: {
      backgroundColor: '#14110a',
      style: 'DARK'
    },
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#14110a',
      showSpinner: false
    }
  }
};

export default config;
