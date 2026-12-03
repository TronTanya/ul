import type { CapacitorConfig } from '@capacitor/cli'

/** Отдельный ID от детского приложения (ru.ulybka.kids). */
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
