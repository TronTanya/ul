import type { CapacitorConfig } from '@capacitor/cli'

/** Отдельный ID от pet (com.example.ulybka) и adult-прототипов. */
const config: CapacitorConfig = {
  appId: 'ru.ulybka.family',
  appName: 'Улыбка',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    Geolocation: {
      // Только foreground по кнопке «Где я?»
    },
  },
}

export default config
