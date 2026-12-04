# LightSync · Proof of Concept

**LightSync** зіставляє графік відключень світла з розкладом пар і заздалегідь, за 2-3 години, дає студенту персональний сигнал і план дій: що зарядити, що завантажити, куди перейти й що написати викладачу.

Це POC для самостійного завдання №3 курсу «Інновації та підприємництво в інженерії програмного забезпечення» (НУ «Львівська політехніка»).

## Гіпотеза

> Ми віримо, що студенти зі змішаним навчанням без підказок можуть визначити, яку пару зачепить відключення, і назвати, що зробити до її початку, за допомогою персонального сигналу LightSync.

**Критерій успіху:** щонайменше 4 з 5 учасників (≥ 75%) без підказок називають пару під загрозою і дію з дедлайном.

| У POC | Свідомо поза межами |
| --- | --- |
| адреса → черга відключень, розклад групи, детектор конфліктів | реальні графіки обленерго й API тривог (тут зразкові дані) |
| сигнал за 3 години до ризику з конкретною дією | справжні push-сповіщення й Telegram-бот |
| план дій із дедлайнами, шаблон повідомлення викладачу | імпорт Google Calendar і розкладу ЗВО |
| мапа точок з живленням (MapLibre + OpenStreetMap) | акаунти, оплата, тарифи Plus, Teams, Campus |
| журнал тестових сесій і підрахунок критерію | офлайн-пакет і факт «світло є/нема» від спільноти |

## Архітектура

```
Browser ──► Next.js 16 + shadcn/ui (apps/web)
              │  /api/* (same-origin proxy)
              ▼
            API Gateway · NestJS (services/gateway)  ── REST, валідація, оркестрація
              │  TCP-повідомлення (@nestjs/microservices)
   ┌──────────┼──────────────┬──────────────────┐
   ▼          ▼              ▼                  ▼
outage-    schedule-     planner-          research-service ──► PostgreSQL
service    service       service           (журнал тестових сесій)
адреси,    групи й       конфлікти, план
черги,     розклад пар   дій, сигнал,
графік                   точки живлення
```

- `packages/contracts` — спільні типи, шаблони повідомлень, утиліти часу (Київ, UTC+2).
- Кожен мікросервіс має власні дані та власні тести; gateway — єдиний HTTP-вхід.
- Стек збігається з бізнес-планом: Node.js (TypeScript) + PostgreSQL, MapLibre з OpenStreetMap. Мобільний застосунок замінено адаптивним вебзастосунком (у MVP він стане Telegram Mini App).

## Запуск локально

Потрібні Node.js 24 і pnpm 11.

```bash
pnpm install
pnpm build                 # contracts, 5 сервісів, Next.js
node scripts/run-all.mjs   # http://localhost:3000
```

Без PostgreSQL журнал сесій зберігається в пам'яті. Із базою: `DATABASE_URL=postgres://...` для research-service.

Усе в контейнерах: `docker compose up --build` (кожен мікросервіс окремо + PostgreSQL).

## Тести

```bash
pnpm test                                   # Jest (backend) + Vitest (frontend)
pnpm typecheck
pnpm --filter @lightsync/web test:e2e       # Playwright: телефон і десктоп
```

- **Backend (Jest + SWC):** юніт-тести кожного сервісу, інтеграційний тест PostgreSQL (у CI), e2e gateway: HTTP → TCP → 4 справжні мікросервіси.
- **Frontend (Vitest + Testing Library):** бібліотеки, компоненти, API-проксі.
- **E2E (Playwright):** налаштування → сигнал → план дій; запис тестової сесії; стан сервісів.

## Тестування з користувачами

Сторінка `/research` для фасилітатора: створити сесію, надіслати учаснику посилання `/?session=<id>&date=<день>`, спостерігати без підказок і заповнити журнал. Застосунок сам рахує час до сигналу й до плану, а сторінка показує, чи виконано критерій 4 з 5. Експорт: `/api/research/export.csv`.

## Розгортання (Railway)

Живе посилання: **https://web-production-922d54f1.up.railway.app** (сторінка фасилітатора: `/research`).

Мікросервіси збираються з `services/Dockerfile` (змінна `SERVICE`), вебзастосунок з `apps/web/Dockerfile`. Сервіси спілкуються приватною мережею Railway (`*.railway.internal`), назовні відкритий лише вебзастосунок. Безкоштовний план Railway дозволяє 5 сервісів у проєкті, тому outage, schedule і planner ділять один контейнер `core-services`, але працюють як окремі процеси на власних TCP-портах (`scripts/run-services.mjs`). Локально й у `docker-compose.yml` кожен мікросервіс має окремий контейнер.

| Railway-сервіс | Змінні |
| --- | --- |
| core-services | `SERVICE=outage-service,schedule-service,planner-service`, `TCP_HOST=::` (порти 4101-4103) |
| research-service | `SERVICE=research-service`, `TCP_HOST=::`, `TCP_PORT=4104`, `DATABASE_URL=${{Postgres.DATABASE_URL}}` |
| gateway | `SERVICE=gateway`, `HOST=::`, `PORT=4000`, `OUTAGE_HOST`/`SCHEDULE_HOST`/`PLANNER_HOST=core-services.railway.internal`, `RESEARCH_HOST=research-service.railway.internal`, порти |
| web | `GATEWAY_URL=http://gateway.railway.internal:4000`, `NEXT_PUBLIC_REPO_URL`, `PORT=3000` |
| Postgres | плагін Railway |

Усі дані (адреси, черги, графіки, розклад, точки) демонстраційні й не відображають реальних графіків обленерго.
