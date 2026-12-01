# «Улыбка» — ТЗ на мобильное приложение и этапы разработки

## 1. Что собираем

Новое приложение для взрослых и семей в Якутске. На карте можно найти места с «Оплатой улыбкой», в кофейне — накопить отметки на бесплатный напиток, а за семейный поход в музей — получить значок. Макет определяет четыре вкладки: «Главная», «Карта», «Коллекция», «Семья». Купон на кофе размещается внутри «Мой кофе». Отдельная вкладка купонов для этой версии не нужна.

Технологии для MVP: React + TypeScript + Vite, затем Capacitor для выбранной мобильной платформы. Каталог — типизированные демо-данные, прогресс — локальное версионированное сохранение. Платёжный результат и подтверждение визита имитируются. Для демо используем отдельную папку `ulybka-family`, отдельный ID приложения и ключ сохранения.

## 2. Экраны и переходы

| Экран | Что показывает | Действия |
|---|---|---|
| Главная | Шапка «Улыбка» + «Якутск», карточка «Где оплатить улыбкой» с мини-картой, «Мой кофе», «Вместе в музей» | «Открыть карту» → «Карта». «Мой кофе» → карточка программы. Квест → детали в «Семье». Нажатие на город открывает выбор с доступным в MVP Якутском |
| Карта | Партнёрские точки Якутска, категории «Все», «Кафе», «Музеи», режим списка | Маркер и строка открывают одну карточку места. «Где я?» запрашивает позицию. Из карточки можно перейти к кофейной программе или квесту |
| Коллекция | Полученные и доступные значки; для каждого условие и статус | Открыть детали значка или перейти к связанному квесту. В пустом состоянии предложить «Вместе в музей» |
| Семья | Квест «Вместе в музей», условия, участники демо-группы и статус | Начать квест, открыть музей на карте, выполнить демо-подтверждение визита |
| Мой кофе | Партнёр, правило «Седьмой кофе в подарок», шесть отметок, состояние купона | Получить отметку за подтверждённую демо-покупку. После шести — посмотреть и применить купон в демо |

Главная повторяет порядок макета: тёплая кремовая шапка, заголовок, белая карточка карты с зелёной кнопкой, карточка кофе с шестью чашками, карточка квеста, нижняя панель. Ширина ориентира 390 CSS px, проверка на 320 и 430 px. Навигация видна при прокрутке. Учесть safe area, видимый фокус и подписи для иконок. Рамка телефона и системные индикаторы относятся к референсу.

## 3. Правила и данные

**Карта.** Использовать официальную интеграцию 2ГИС MapGL для рабочего режима. Хранить каталог отдельно от подложки. У места есть стабильный ID, название, категория, адрес, долгота, широта, статус терминала, список доступных программ и признак «Демо». Мини-карта ведёт на полноэкранную карту. При отсутствии ключа, сети или WebGL остаётся рабочий список. Геолокация запрашивается по кнопке, позиция используется в текущей сессии. При отказе фильтры и список работают. Близость к точке не подтверждает покупку или визит.

**Кофейная программа.** По умолчанию 0 из 6. Для показа макета сделать явный демо-пресет «4 из 6». Одна отметка начисляется за одну уникальную подтверждённую демо-покупку подходящего кофе у партнёра. Отказ, отмена, другой партнёр и повтор того же события ничего не начисляют. После шестой отметки создаётся один купон «Седьмой кофе в подарок». Карточка показывает «Купон готов» и «Показать на кассе» с демо-кодом. Успешное демо-погашение отмечает купон использованным, сохраняет его в истории и запускает новый цикл с нуля. Пока купон ожидает погашения, программа держит 6 из 6. Покупка, создавшая шестую отметку, и выдача купона сохраняются одним обновлением.

**Семейный квест.** «Начать квест» меняет статус на «В процессе». Использовать вымышленные роли «Взрослый» и «Участник семьи». Для MVP одно событие «Демо-подтверждение семейного визита» в выбранном музее завершает начатый квест и открывает значок «Вместе в музей». В рабочей интеграции источник подтверждения согласуется отдельно. Повторный визит и повтор события не выдают второй значок. Шаринг, приглашения и синхронизация семейных аккаунтов выходят за объём MVP.

**Источники данных.** Один каталог мест и программ для всех вкладок. Хранить обработанные ID событий, текущий кофейный цикл, купоны и их статус, прогресс квеста и полученные значки. Результат события применять к актуальному состоянию. При перезагрузке прогресс восстанавливается. Демо работает без камеры, биометрии, реквизитов карт и списания денег.

## 4. Пошаговые промпты для разработки

Создайте папку `ulybka-family`, положите это ТЗ в корень и прикрепите макет или сохраните его как `docs/home-reference.jpg`. Отправляйте один блок за раз. После каждого этапа запустите приложение и сделайте проверку. Интерфейс и сообщения об ошибках — на русском.

### Этап 0. Новый проект

```text
Create a new mobile-first React + TypeScript + Vite app in the current
ulybka-family folder. Read Ulybka-Family-MVP-Spec.md. Preserve this spec
and the reference assets. Set up the app shell and a typed demo catalog.
Use Russian UI copy. This app has four tabs: «Главная», «Карта»,
«Коллекция», «Семья». Build a separate app from the earlier pet and
adult coupon prototypes. Install dependencies and run npm run build.
Tell me how to launch the dev server.
```

**Проверка.** `npm run dev` запускает приложение из новой папки.

### Этап 1. Главная и навигация

```text
Build the Home screen from the supplied mockup and Section 2. Implement
the four bottom tabs, one active at a time, and the Yakutsk city selector.
Build the map preview, six-stamp coffee card, and museum quest card.
Use reusable components and data from the shared catalog. Wire every
CTA to its destination. Keep demo state explicit. Match 390 CSS px and
check 320 px for clipping and bottom navigation overlap. Run the build.
```

**Проверка.** «Открыть карту», карточка кофе и музейный квест открывают свои экраны.

### Этап 2. Карта 2ГИС и поиск мест

```text
Build the Map tab and the shared place card. Consult the current official
2GIS MapGL documentation and integrate it with a client map key from
VITE_2GIS_MAP_KEY. Put an empty entry in .env.example and exclude the
populated local environment file from Git. Center on Yakutsk. Add
category filters, tappable markers, a synchronized place list, and the
provider attribution. Label sample places as demo. Keep the list usable
when the map key or tiles are missing. Add «Где я?» with an explicit
permission request, in-memory position, and a denied-permission state.
Do not count location as a visit. Verify list fallback and run the build.
```

**Проверка.** Кофейня и музей открываются из списка. С ключом 2ГИС эти же карточки открываются по меткам.

### Этап 3. Отметки и купон на кофе

```text
Implement «Мой кофе» and the versioned local state from Section 3.
Add a labeled demo purchase simulator and a clearly labeled 4/6 demo
preset. Credit one stamp per eligible approved purchase ID. Issue
exactly one free-coffee coupon at six stamps. Show its demo cashier
code, support successful demo redemption, preserve coupon history,
and start the next cycle after redemption. Apply state transitions
atomically and deduplicate repeated payment and redemption events.
Verify decline, cancel, duplicate events, and reload. Run the build.
```

**Проверка.** Из «4 из 6» две разные операции дают один купон. Повтор первой операции отметку не добавляет. После использования счётчик показывает «0 из 6».

### Этап 4. Семья и коллекция

```text
Implement the Family and Collection tabs. Add the museum quest
«Вместе в музей», demo participant roles, quest details, and a link
to its venue on the Map. Support quest start and an explicit mock
visit confirmation. On the first approved visit after quest start,
save quest completion and the badge together. Show the unlocked badge
in Collection and reflect progress on Home. Repeated confirmations
must leave one badge. Verify reload and run the build.
```

**Проверка.** «Начать квест» → музей → подтверждение демо-визита → один значок в «Коллекции».

### Этап 5. Приёмка и сборка на телефон

```text
Verify the two complete flows: cafe → six stamps → coupon → redemption,
and Family → museum → confirmed visit → badge. Check reload, empty
state, missing map key, permission denial, and responsive widths
320/390/430 CSS px. Run npm run build. Then package the verified app
with Capacitor for the selected locally available platform. Consult
the official version-compatible setup docs and use dist as webDir.
Use a distinct app ID. Verify safe areas, foreground geolocation, and
persistence on a simulator or device if available. Report which
checks actually ran and what still needs a key, toolchain, or device.
```

**Итоговый показ.** Открыть главную по макету, найти кофейню, получить и использовать купон, затем пройти семейный квест и открыть коллекцию. Подтвердить, что после повторного запуска купон использован, а значок сохранён.
