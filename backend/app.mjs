/**
 * HTTP API «Улыбки». Сервер — источник истины для прогресса пользователя.
 * Правила начисления не дублируются: используются те же чистые функции,
 * что и в приложении (shared/state/*Logic.ts), поэтому результат совпадает.
 */
import { timingSafeEqual } from 'node:crypto'
import { createReadStream, statSync } from 'node:fs'
import { extname, join, normalize, sep } from 'node:path'
import {
  BADGES,
  CITIES,
  COFFEE_PROGRAM,
  FAMILY_QUEST,
  PLACES,
} from '../shared/data/catalog.ts'
import {
  applyCoffeePayment,
  applyCoffeeRedemption,
  applyDemoPreset4of6,
  clearDemoPreset4of6,
  createInitialProgress,
  getReadyCoffeeCoupon,
} from '../shared/state/coffeeLogic.ts'
import {
  DEMO_MUSEUM_VISIT_EVENT_ID,
  applyFamilyVisit,
  completeDemoMuseumVisit,
  startFamilyQuest,
} from '../shared/state/questLogic.ts'
import { normalizeProgress } from '../shared/state/progressNormalize.ts'
import { applyDemoStreak } from '../shared/state/activityLogic.ts'

const MAX_BODY_BYTES = 16 * 1024
const USER_ID_RE = /^[A-Za-z0-9_-]{8,80}$/
const EVENT_ID_RE = /^[A-Za-z0-9_.:-]{1,120}$/
const OUTCOMES = new Set(['approved', 'declined', 'canceled'])
const DAY_MS = 24 * 60 * 60 * 1000

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

/* ---------- валидация входа ---------- */

function requireUserId(req) {
  const raw = req.headers['x-ulybka-user']
  const userId = typeof raw === 'string' ? raw.trim() : ''
  if (!USER_ID_RE.test(userId)) {
    throw new HttpError(401, 'Нужен заголовок X-Ulybka-User с ID пользователя.')
  }
  return userId
}

function optEventId(body, fallback) {
  if (body.eventId === undefined || body.eventId === null || body.eventId === '') {
    return fallback()
  }
  if (typeof body.eventId !== 'string' || !EVENT_ID_RE.test(body.eventId)) {
    throw new HttpError(400, 'Некорректный eventId.')
  }
  return body.eventId
}

function reqString(body, key) {
  const value = body[key]
  if (typeof value !== 'string' || value.length === 0 || value.length > 120) {
    throw new HttpError(400, `Поле ${key} обязательно.`)
  }
  return value
}

function reqOutcome(body, fallback) {
  const value = body.outcome ?? fallback
  if (!OUTCOMES.has(value)) {
    throw new HttpError(400, 'outcome: approved | declined | canceled.')
  }
  return value
}

function optStringArray(body, key) {
  const value = body[key]
  if (value === undefined) return undefined
  if (
    !Array.isArray(value) ||
    value.length > 20 ||
    !value.every((item) => typeof item === 'string' && item.length <= 120)
  ) {
    throw new HttpError(400, `Поле ${key} должно быть списком строк.`)
  }
  return value
}

function serverEventId(prefix) {
  return `${prefix}-srv-${crypto.randomUUID()}`
}

/* ---------- HTTP-утилиты ---------- */

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'Слишком большой запрос.')
    chunks.push(chunk)
  }
  if (size === 0) return {}
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new Error('not an object')
    }
    return parsed
  } catch {
    throw new HttpError(400, 'Тело запроса должно быть JSON-объектом.')
  }
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a))
  const right = Buffer.from(String(b))
  if (left.length !== right.length) {
    timingSafeEqual(left, left)
    return false
  }
  return timingSafeEqual(left, right)
}

function singleHeader(value) {
  return typeof value === 'string' ? value.trim() : ''
}

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cross-Origin-Resource-Policy': 'same-site',
}

function sendJson(res, status, payload, cors) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS,
    ...cors,
  })
  res.end(body)
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
}

function serveStatic(staticDir, pathname, res) {
  const root = normalize(staticDir)
  let rel
  try {
    rel = decodeURIComponent(pathname)
  } catch {
    return false
  }
  let file = normalize(join(root, rel))
  if (file !== root && !file.startsWith(root + sep)) return false
  let stat = null
  try {
    stat = statSync(file)
    if (stat.isDirectory()) {
      file = join(file, 'index.html')
      stat = statSync(file)
    }
  } catch {
    stat = null
  }
  if (!stat || !stat.isFile()) {
    // SPA: неизвестный путь без расширения → index.html
    if (extname(rel)) return false
    file = join(root, 'index.html')
    try {
      stat = statSync(file)
    } catch {
      return false
    }
  }
  const isAsset = file.includes(`${sep}assets${sep}`)
  res.writeHead(200, {
    'Content-Type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  createReadStream(file).pipe(res)
  return true
}

/* ---------- прогресс пользователя ---------- */

function loadState(store, userId) {
  const json = store.getProgressJson(userId)
  if (json) {
    try {
      const normalized = normalizeProgress(JSON.parse(json))
      if (normalized) return normalized
    } catch {
      // повреждённая запись → начинаем заново
    }
  }
  return createInitialProgress()
}

/**
 * Атомарно: прочитать состояние → применить команду → сохранить → записать в журнал.
 * mutate(state) возвращает { state, message, changed, ... }.
 */
function runCommand(store, userId, meta, mutate) {
  const now = new Date().toISOString()
  return store.transaction(() => {
    store.ensureUser(userId, now)
    const current = loadState(store, userId)
    const result = mutate(current, now)
    if (result.changed) {
      store.saveProgressJson(userId, JSON.stringify(result.state), now)
    }
    store.logEvent(
      userId,
      {
        kind: meta.kind,
        eventId: meta.eventId,
        outcome: meta.outcome,
        changed: result.changed,
        message: result.message,
      },
      now,
    )
    return result
  })
}

/* ---------- метрики из брифа ---------- */

function computeMetrics(store, nowMs = Date.now()) {
  const { db } = store
  const iso = (ms) => new Date(ms).toISOString()
  const totalUsers = db.prepare('SELECT COUNT(*) AS n FROM users').get().n
  const mau = db
    .prepare(
      'SELECT COUNT(DISTINCT user_id) AS n FROM events WHERE created_at >= ?',
    )
    .get(iso(nowMs - 30 * DAY_MS)).n

  const retention = (days) => {
    const cohort = db
      .prepare('SELECT COUNT(*) AS n FROM users WHERE created_at <= ?')
      .get(iso(nowMs - days * DAY_MS)).n
    if (cohort === 0) return { cohort: 0, returned: 0, rate: null }
    const returned = db
      .prepare(
        `SELECT COUNT(*) AS n FROM users u
         WHERE u.created_at <= ?
           AND EXISTS (
             SELECT 1 FROM events e
             WHERE e.user_id = u.id
               AND julianday(e.created_at) >= julianday(u.created_at) + ?
           )`,
      )
      .get(iso(nowMs - days * DAY_MS), days).n
    return { cohort, returned, rate: returned / cohort }
  }

  const payments = db
    .prepare(
      `SELECT
         COUNT(DISTINCT CASE WHEN outcome = 'approved' THEN user_id || ':' || event_id END) AS approved,
         COUNT(DISTINCT user_id || ':' || event_id) AS total
       FROM events WHERE kind = 'coffee.payment'`,
    )
    .get()

  const withBadges = db
    .prepare(
      `SELECT COUNT(*) AS n FROM progress
       WHERE json_array_length(json_extract(state_json, '$.badges')) > 0`,
    )
    .get().n

  return {
    generatedAt: iso(nowMs),
    users: totalUsers,
    mau,
    retentionD7: retention(7),
    retentionD30: retention(30),
    smilePayments: {
      approved: payments.approved ?? 0,
      total: payments.total ?? 0,
    },
    engagement: {
      usersWithBadges: withBadges,
      rate: totalUsers === 0 ? null : withBadges / totalUsers,
    },
  }
}

/* ---------- маршруты ---------- */

function buildRoutes(store) {
  const reply = (result) => ({
    state: result.state,
    message: result.message,
    changed: result.changed,
    ...(result.completed !== undefined ? { completed: result.completed } : {}),
    ...(result.error !== undefined ? { error: result.error } : {}),
  })

  return {
    'GET /api/health': () => ({ ok: true, service: 'ulybka-family-api' }),

    'GET /api/catalog': () => ({
      cities: CITIES,
      places: PLACES,
      coffeeProgram: COFFEE_PROGRAM,
      familyQuest: FAMILY_QUEST,
      badges: BADGES,
    }),

    'GET /api/metrics': () => computeMetrics(store),

    'GET /api/progress': ({ userId }) => {
      const now = new Date().toISOString()
      return store.transaction(() => {
        store.ensureUser(userId, now)
        return { state: loadState(store, userId) }
      })
    },

    'POST /api/progress/reset': ({ userId }) =>
      reply(
        runCommand(store, userId, { kind: 'progress.reset' }, () => ({
          state: createInitialProgress(),
          message: 'Прогресс сброшен.',
          changed: true,
        })),
      ),

    'POST /api/coffee/payments': ({ userId, body }) => {
      const event = {
        eventId: optEventId(body, () => serverEventId('pay')),
        outcome: reqOutcome(body),
        placeId: reqString(body, 'placeId'),
        eligibleItem: body.eligibleItem === true,
      }
      return reply(
        runCommand(
          store,
          userId,
          { kind: 'coffee.payment', eventId: event.eventId, outcome: event.outcome },
          (state, at) => applyCoffeePayment(state, { ...event, at }),
        ),
      )
    },

    'POST /api/coffee/redemptions': ({ userId, body }) => {
      const eventId = optEventId(body, () => serverEventId('redeem'))
      const outcome = reqOutcome(body, 'approved')
      return reply(
        runCommand(
          store,
          userId,
          { kind: 'coffee.redemption', eventId, outcome },
          (state, at) => {
            const coupon = getReadyCoffeeCoupon(state)
            if (!coupon) {
              return {
                state,
                changed: false,
                message: 'Нет купона, ожидающего погашения.',
              }
            }
            return applyCoffeeRedemption(state, {
              eventId,
              couponId: coupon.id,
              outcome,
              at,
            })
          },
        ),
      )
    },

    'POST /api/coffee/demo-preset': ({ userId, body }) => {
      const enabled = body.enabled !== false
      return reply(
        runCommand(
          store,
          userId,
          { kind: enabled ? 'coffee.demo-preset.on' : 'coffee.demo-preset.off' },
          (state) =>
            enabled ? applyDemoPreset4of6(state) : clearDemoPreset4of6(state),
        ),
      )
    },

    'POST /api/activity/demo-streak': ({ userId }) =>
      reply(
        runCommand(store, userId, { kind: 'activity.demo-streak' }, (state, at) =>
          applyDemoStreak(state, at),
        ),
      ),

    'POST /api/quest/start': ({ userId }) =>
      reply(
        runCommand(store, userId, { kind: 'quest.start' }, (state) =>
          startFamilyQuest(state),
        ),
      ),

    'POST /api/quest/visits': ({ userId, body }) => {
      const event = {
        eventId: optEventId(body, () => serverEventId('visit')),
        outcome: reqOutcome(body),
        placeId: reqString(body, 'placeId'),
        participantIds: optStringArray(body, 'participantIds'),
        questId: 'family-museum-quest',
      }
      return reply(
        runCommand(
          store,
          userId,
          { kind: 'quest.visit', eventId: event.eventId, outcome: event.outcome },
          (state, at) => applyFamilyVisit(state, { ...event, at }),
        ),
      )
    },

    'POST /api/quest/demo-visit': ({ userId, body }) => {
      const params = {
        eventId: optEventId(body, () => DEMO_MUSEUM_VISIT_EVENT_ID),
        placeId: reqString(body, 'placeId'),
        questId: reqString(body, 'questId'),
        participantIds: optStringArray(body, 'participantIds') ?? [],
      }
      return reply(
        runCommand(
          store,
          userId,
          { kind: 'quest.demo-visit', eventId: params.eventId, outcome: 'approved' },
          (state, at) => completeDemoMuseumVisit(state, { ...params, at }),
        ),
      )
    },
  }
}

const PUBLIC_ROUTES = new Set(['GET /api/health', 'GET /api/catalog'])

export function createHandler({
  store,
  staticDir = null,
  corsOrigin = '*',
  adminToken = process.env.ADMIN_TOKEN?.trim() || 'dev-admin-token',
}) {
  const routes = buildRoutes(store)

  return async function handle(req, res) {
    const origin = req.headers.origin
    const allowOrigin =
      corsOrigin === '*'
        ? '*'
        : corsOrigin.split(',').map((s) => s.trim()).includes(origin ?? '')
          ? origin
          : null
    const cors = allowOrigin
      ? {
          'Access-Control-Allow-Origin': allowOrigin,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, X-Ulybka-User, X-Admin-Token',
          'Access-Control-Max-Age': '600',
          Vary: 'Origin',
        }
      : {}

    const url = new URL(req.url ?? '/', 'http://localhost')
    const pathname = url.pathname.replace(/\/+$/, '') || '/'

    try {
      if (pathname.startsWith('/api/') || pathname === '/api') {
        if (req.method === 'OPTIONS') {
          res.writeHead(204, { ...SECURITY_HEADERS, ...cors })
          res.end()
          return
        }
        const key = `${req.method} ${pathname}`
        const route = routes[key]
        if (!route) throw new HttpError(404, 'Маршрут не найден.')
        if (key === 'GET /api/metrics') {
          const token = singleHeader(req.headers['x-admin-token'])
          if (!token || !safeEqual(token, adminToken)) {
            throw new HttpError(401, 'Нужен заголовок X-Admin-Token.')
          }
        }
        const userId =
          PUBLIC_ROUTES.has(key) || key === 'GET /api/metrics'
            ? null
            : requireUserId(req)
        const body = req.method === 'POST' ? await readJson(req) : {}
        const payload = await route({ userId, body })
        sendJson(res, 200, payload, cors)
        return
      }

      if ((req.method === 'GET' || req.method === 'HEAD') && staticDir) {
        if (serveStatic(staticDir, pathname, res)) return
      }
      throw new HttpError(404, 'Не найдено.')
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(res, error.status, { error: error.message }, cors)
        return
      }
      console.error('[api] ошибка', error)
      sendJson(res, 500, { error: 'Внутренняя ошибка сервера.' }, cors)
    }
  }
}

export { computeMetrics }
