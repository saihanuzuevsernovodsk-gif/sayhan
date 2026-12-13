# NEURAL ACADEMY API

Backend для регистрации, входа и синхронизации прогресса учеников.

## Переменные окружения

- `DATABASE_URL` — PostgreSQL connection string (Neon или другой PostgreSQL).
- `JWT_SECRET` — случайная секретная строка не короче 32 символов.
- `FRONTEND_ORIGIN` — `https://saihanuzuevsernovodsk-gif.github.io`.
- `NODE_ENV` — `production` на Render.
- `PORT` — Render задаёт автоматически.

## Развёртывание на Render

Создай Web Service из этого репозитория:
- Root Directory: `ai-academy/server`
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/health`

Добавь переменные окружения из списка выше. Создай PostgreSQL в Neon, скопируй pooled connection string в `DATABASE_URL`. Схема таблиц создаётся при старте приложения.

После появления публичного URL сервиса вставь его в `ai-academy/api-config.js` в значение `window.NEURAL_API_URL` и закоммить файл.

## API

- `POST /api/auth/register` — регистрация.
- `POST /api/auth/login` — вход.
- `GET /api/account` — профиль, доступные курсы и прогресс.
- `PUT /api/progress` — сохранение отметки урока.
- `GET /health` — проверка сервера.

Пароли хешируются bcrypt. API использует JWT с 12-часовым сроком действия, CORS с точным origin, ограничение частоты попыток входа и параметризованные SQL-запросы.

## Важные ограничения текущей версии

- Подтверждение email, восстановление пароля, MFA и панель администратора пока не реализованы.
- Выдача доступа к курсам после оплаты пока не реализована. Новые аккаунты создаются без курсов.
- Токен хранится в sessionStorage на время вкладки/сессии. Для production рекомендуется перевести фронтенд и API под один домен и использовать защищённую HttpOnly cookie.
- Не используй реальные платежи до интеграции провайдера и проверки юридических требований.
