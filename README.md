# GreenDev — full‑stack 3D model gallery (parody-inspired, not affiliated)

GreenDev is an original учебный full‑stack проект в стиле **галереи 3D‑моделей** (вдохновлено сайтами вроде Sketchfab),
но **не использует их брендинг/лого/ассеты** и **не является клоном**.

## Что умеет
- Регистрация / вход (JWT)
- Лента моделей (поиск, сортировка)
- Страница модели с 3D‑просмотром **.glb**
- Загрузка модели + превью (thumbnail)
- Лайк/анлайк, просмотры
- “Мои модели” (личный кабинет)

## Технологии
- Frontend: React + Vite + React Router + @react-three/fiber + drei
- Backend: Node.js + Express + NeDB (файловая БД) + Multer (upload)

> ⚠️ Для простоты viewer поддерживает **.glb** (binary glTF).  
> Если у тебя .gltf с текстурами — конвертируй в .glb (например, через Blender).

---

## Быстрый старт (без Docker)

### 1) Backend
```bash
cd backend
npm install
npm run dev
```
Backend поднимется на: http://localhost:4000

### 2) Frontend
```bash
cd ../frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

---

## Переменные окружения
Backend читает:
- `PORT` (по умолчанию 4000)
- `JWT_SECRET` (по умолчанию "dev_secret_change_me")
- `UPLOAD_MAX_MB` (по умолчанию 50)

Можно создать `backend/.env`:
```env
PORT=4000
JWT_SECRET=change_me
UPLOAD_MAX_MB=80
```

---

## Структура
- `backend/uploads` — загруженные файлы (.glb и картинки)
- `backend/data` — NeDB базы (json)

---

## Идеи для улучшения (если захочешь)
- Приватность (private/unlisted)
- Комментарии
- Теги как отдельная сущность
- Хранение в S3 / облаке
- Поддержка .gltf + текстуры/zip


## Admin
- Логин: **Мирас** (можно вводить как никнейм в поле login)
- Пароль: **Админ1234**
- Email (внутренний): miras@greendev.local

Admin может удалять любые модели через /admin.

## Форматы 3D
Viewer поддерживает: **.glb**.

### Fix v3
- Исправлен backend `src/index.js` (seed admin) и сделаны URL-ы файлов Windows-safe.


## Deploy на Render

Проект — монорепо (backend + frontend). На Render проще всего поднять **2 сервиса**: API (Node web service) + WEB (static site). Render Blueprint читает файл `render.yaml` в корне репозитория.

### Вариант A (самый простой): Blueprint через render.yaml
1) Залей папку `greendev` как репозиторий на GitHub (в корне должен быть `render.yaml`).
2) В Render: **New + → Blueprint** и выбери репозиторий.
3) После создания сервисов:
   - Открой сервис **greendev-api** и скопируй его публичный URL (…onrender.com).
   - В сервисе **greendev-web** поставь env `VITE_API_BASE` = URL backend и сделай redeploy (иначе фронт будет звать REPLACE_ME).

### Важно про сохранение данных (uploads/db)
По умолчанию у сервисов Render **ephemeral filesystem** — файлы и база NeDB сбросятся при redeploy/restart.
Если нужно чтобы модели/пользователи/коллекции сохранялись:
- подключи **Persistent Disk** (доступен только на платных планах)
- Mount path: `/var/data`
- Добавь env `PERSIST_DIR=/var/data/greendev` и сделай redeploy.


## Самый простой деплой (1 сервис)

В этой версии фронт собирается в `frontend/dist`, а потом копируется в `backend/public`. Backend раздаёт и API (`/api/...`), и сайт (SPA).

### Render (1 сервис)
1) Залей репозиторий на GitHub
2) Render → **New → Web Service**
3) Settings:
- Build Command: `npm run render-build`
- Start Command: `npm start`

4) Environment:
- `JWT_SECRET` (любой секрет / generate)
- (опционально) `PERSIST_DIR=/var/data/greendev` если подключишь Persistent Disk.

Готово: один URL для сайта и API.

## Альтернативы попроще/подешевле
- **Replit**: удобно “в браузере”, но для постоянного хостинга используются Deployments (Always On убрали). 
- **Railway**: простой деплой из GitHub, но сейчас в основном через trial credits / платные планы.

