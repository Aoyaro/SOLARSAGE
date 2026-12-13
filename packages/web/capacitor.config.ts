import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.solarsage.pvstudio',
  appName: 'SolarSage PV Studio',
  webDir: 'dist',
  android: { allowMixedContent: false },
};

export default config;
