# Улыбка (семейный MVP)

[![CI](https://github.com/TronTanya/ul/actions/workflows/ci.yml/badge.svg)](https://github.com/TronTanya/ul/actions/workflows/ci.yml)

Мобильный прототип для взрослых и семей в Якутске: оплата улыбкой на карте, отметки за кофе и семейный квест в музей. Отдельное приложение от pet- и adult-прототипов.

Стек: React + TypeScript + Vite. Бриф трека «Оплата улыбкой» — в [`docs/track-brief.pdf`](docs/track-brief.pdf).

Вкладки: **Главная**, **Карта**, **Награды**, **Профиль**.

## Экраны

| Главная | Награды | Профиль | Семья |
|:---:|:---:|:---:|:---:|
| <img src="docs/screens/01-home.jpg" width="200" alt="Главная"> | <img src="docs/screens/02-rewards.jpg" width="200" alt="Награды"> | <img src="docs/screens/03-profile.jpg" width="200" alt="Профиль"> | <img src="docs/screens/04-family.jpg" width="200" alt="Семья"> |

## Связка с «Улыбкой Kids»

Это взрослое приложение проекта «Улыбка». Детское — **[Улыбка Kids](https://github.com/TronTanya/ulkids)**: цифровой питомец, карта приключений по Якутску и финансовая грамотность для детей. Вместе они образуют семейный продукт: родитель и ребёнок объединяются в семью и выполняют общие квесты.

```mermaid
flowchart LR
    A["Улыбка — взрослое приложение<br/>TronTanya/ul"]
    K["Улыбка Kids — детское приложение<br/>TronTanya/ulkids"]
    S[("Сервер семьи<br/>ulkids/backend · /api/v1/family")]
    A -- "создаёт семью,<br/>получает код" --> S
    K -- "входит по коду<br/>или через Сбер ID" --> S
    A <-- "общие квесты:<br/>задание взрослому + задание ребёнку" --> S
    K <--> S
```

- **Семья.** Взрослый создаёт семью на экране «Семья» и получает код из 6 цифр. Ребёнок вводит этот код в «Улыбке Kids». В демо есть быстрый путь: оба входят через имитацию Сбер ID и сразу попадают в одну демо-семью.
- **Общие квесты.** Любой участник предлагает квест из каталога: «Вместе в музей», «Семейный обед улыбкой», «Копилка на мечту» и другие. У взрослого и у ребёнка своя часть задания. Квест засчитывается, когда обе части выполнены, и оба получают бонусы.
- **Сервер семьи** — это backend детского приложения (`ulkids/backend`, Fastify + SQLite). Взрослое приложение обращается к нему по адресу из `VITE_KIDS_API_URL`. Личных данных ребёнка сервер не хранит: устройство регистрируется анонимно.

### Как запустить оба приложения вместе

```bash
# 1. Сервер семьи и детское приложение (репозиторий ulkids)
git clone https://github.com/TronTanya/ulkids.git
cd ulkids/backend && npm install && npm run dev          # http://localhost:8080
cd ../frontend && npm install
echo "VITE_API_URL=http://localhost:8080/api" >> .env
npm run dev -- --port 5174                               # http://localhost:5174

# 2. Взрослое приложение (репозиторий ul), в другом терминале
git clone https://github.com/TronTanya/ul.git
cd ul && npm run install:frontend
npm run dev                                              # http://localhost:5173
```

В режиме разработки взрослое приложение само ищет сервер семьи на `http://localhost:8080/api`. Для сборки укажите адрес явно: `VITE_KIDS_API_URL=https://ваш-домен/api`, а на сервере ulkids добавьте адрес взрослого приложения в `CORS_ORIGINS`.

Туда же уходят метрики для общей админ-панели (входы и оплаты улыбкой). Панель живёт в репозитории Kids: [`ulkids/admin`](https://github.com/TronTanya/ulkids/tree/main/admin) — `npm run dev` на порту 5175, токен `ADMIN_TOKEN` / `dev-admin-token`.

### Демо

Развёрнутого демо пока нет: ссылка появится здесь после деплоя.

## Структура проекта

```
ul/
├── frontend/   приложение: React + TypeScript + Vite, Capacitor (android/, ios/)
├── backend/    API: Node + SQLite (node:sqlite), без npm-зависимостей
├── shared/     общие правила начисления и каталог — их используют обе части
│   ├── data/     места, программы, значки, семья
│   └── state/    логика кофе, квеста, района; типы прогресса
├── scripts/    проверки (npm run verify) для всех частей
├── docs/       бриф, отчёты, референсы
└── Dockerfile  деплой: backend + собранный frontend в одном контейнере
```

Во фронтенде общие модули подключаются через алиас `@shared/…` (Vite + tsconfig). Backend загружает их напрямую из TS через загрузчик `backend/loader/`.

## Запуск

```bash
git clone https://github.com/TronTanya/ul.git
cd ul
npm run install:frontend   # зависимости только у фронтенда
npm run dev                # http://localhost:5173
```

## Сборка

```bash
npm run build              # → frontend/dist
```

## Проверка перед показом

```bash
npm run verify
npm run build
```

`npm run verify` гоняет все сценарии одной командой (кофе, музей, коллекция, семья, карта, сервер). Падение любого обязательного сценария даёт ненулевой код и имя сценария.

То же самое при каждом пуше в `main` запускает GitHub Actions (`.github/workflows/ci.yml`): линтер, `npm run verify`, сборка фронтенда и Docker-образа.

## Сервер (API)

Сервер — источник истины для прогресса: отметки за кофе, купоны, квест, значки. Он использует те же правила, что и приложение (`shared/state/*Logic.ts`), хранит данные в SQLite (`node:sqlite`, без npm-зависимостей) и ведёт журнал событий для метрик из брифа.

```bash
npm run build      # фронтенд (необязательно — сервер раздаст frontend/dist, если он есть)
npm run server     # http://localhost:8787  (или: cd backend && npm start)
```

Разработка с сервером: в одном терминале `npm run server`, в другом `VITE_API_URL=/ npm run dev` (Vite проксирует `/api` на 8787).

Без `VITE_API_URL` приложение работает как раньше — только локально. С ним действие сразу применяется на устройстве и уходит на сервер; без сети команды копятся в очереди и досылаются позже (события идемпотентны по `eventId`).

| Метод | Путь | Что делает |
|---|---|---|
| GET | `/api/catalog` | Города, места, программа кофе, квест, значки |
| GET | `/api/metrics` | Пользователи, MAU, Retention D7/D30, оплаты улыбкой (нужен `X-Admin-Token`) |
| GET | `/api/progress` | Прогресс пользователя |
| POST | `/api/coffee/payments` | `{eventId, outcome, placeId, eligibleItem}` — оплата улыбкой |
| POST | `/api/coffee/redemptions` | `{eventId, outcome}` — погашение купона |
| POST | `/api/coffee/demo-preset` | `{enabled}` — демо «4 из 6» |
| POST | `/api/quest/start` | Начать семейный квест |
| POST | `/api/quest/visits` | `{eventId, outcome, placeId, participantIds}` — визит |
| POST | `/api/quest/demo-visit` | Демо-подтверждение визита с экрана квеста |
| POST | `/api/progress/reset` | Сброс прогресса |

Пользователь определяется заголовком `X-Ulybka-User` (ID устройства из демо-входа). Настоящей авторизации Сбер ID в MVP нет.

Переменные: `PORT` (8787), `HOST`, `DATA_DIR` (`backend/data`), `STATIC_DIR` (`frontend/dist`), `CORS_ORIGIN` (`*` или список через запятую).

### Деплой

Один Docker-контейнер отдаёт и API, и фронтенд на одном порту:

```bash
docker build -t ulybka --build-arg VITE_2GIS_MAP_KEY=ваш_ключ .
docker run -p 8787:8787 -v ulybka-data:/app/backend/data ulybka
```

Подходит любой хостинг с Docker и постоянным диском (VPS, Timeweb Cloud, Yandex Cloud, Render, Railway, Fly.io). Папку `/app/backend/data` нужно примонтировать как том, иначе SQLite обнулится при перезапуске.

Для мобильной сборки (Capacitor) укажите полный адрес: `VITE_API_URL=https://ваш-домен npm run cap:sync` (переменные фронтенда — в `frontend/.env.local`).

Ключ сохранения прогресса: `ulybka-family-progress-v1`.
