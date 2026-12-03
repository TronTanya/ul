/**
 * Запуск: npm start (в папке backend) или npm run server (в корне)
 *
 * Переменные окружения:
 *   PORT         — порт (по умолчанию 8787)
 *   HOST         — адрес (по умолчанию 0.0.0.0)
 *   DATA_DIR     — папка для SQLite (по умолчанию backend/data)
 *   STATIC_DIR   — собранный фронтенд (по умолчанию frontend/dist; пусто — не раздавать)
 *   CORS_ORIGIN  — '*' или список origin через запятую (в production не *)
 *   ADMIN_TOKEN  — токен для GET /api/metrics (X-Admin-Token)
 */
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { createHandler } from './app.mjs'
import { openDatabase } from './db.mjs'

const production = process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT ?? 8787)
const host = process.env.HOST ?? '0.0.0.0'
const here = import.meta.dirname
const dataDir = resolve(process.env.DATA_DIR ?? resolve(here, 'data'))
const staticEnv = process.env.STATIC_DIR ?? resolve(here, '../frontend/dist')
const staticDir = staticEnv && existsSync(resolve(staticEnv)) ? resolve(staticEnv) : null
const corsOrigin = process.env.CORS_ORIGIN ?? (production ? '' : '*')
const adminToken = (process.env.ADMIN_TOKEN ?? '').trim() || 'dev-admin-token'

if (production) {
  if (!corsOrigin || corsOrigin === '*') {
    throw new Error('CORS_ORIGIN must list explicit origins in production (not *)')
  }
  if (adminToken.length < 16 || adminToken.startsWith('dev-admin')) {
    throw new Error('ADMIN_TOKEN must be a strong secret in production')
  }
}

const store = openDatabase(dataDir)
const server = createServer(createHandler({ store, staticDir, corsOrigin, adminToken }))

server.listen(port, host, () => {
  console.log(`Улыбка API: http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`)
  console.log(`  БД: ${dataDir}/ulybka.db`)
  console.log(`  Фронтенд: ${staticDir ?? 'не раздаётся (нет dist)'}`)
})

function shutdown() {
  server.close(() => {
    store.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(0), 3000).unref()
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
