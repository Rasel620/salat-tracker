import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.rasel620.salattracker',
  appName: 'Salat Tracker',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  backgroundColor: '#14532d',
}

export default config
