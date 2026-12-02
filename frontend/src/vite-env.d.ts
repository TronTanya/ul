/// <reference types="vite/client" />
/// <reference path="../node_modules/@2gis/mapgl/global.d.ts" />

interface ImportMetaEnv {
  readonly VITE_2GIS_MAP_KEY?: string
  /** Адрес API. Пусто — только локальное сохранение. */
  readonly VITE_API_URL?: string
  /** Сервер семьи «Улыбки Kids» (общие квесты). */
  readonly VITE_KIDS_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
