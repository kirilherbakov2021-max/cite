<div align="center">

# `celestyal · 1000-7`

**Личный bio-сайт в тёмном editorial / ZXC стиле с музыкой, живым визуализатором и CS2-интерактивом.**

[![Netlify](https://img.shields.io/badge/LIVE-celestyal.netlify.app-ff1f3d?style=for-the-badge&logo=netlify&logoColor=white)](https://celestyal.netlify.app)
[![GitHub Pages](https://img.shields.io/badge/PAGES-github.io%2Fcite-8b3dff?style=for-the-badge&logo=github&logoColor=white)](https://kirilherbakov2021-max.github.io/cite/)

</div>

---

## Что внутри

- **Заставка `1000-7`** — отсчёт и подъём шторки, после клика стартует трек `Defka, fiveal, афоня рекордс — ETHNIC (SPEED UP)`.
- **Живой плеер** — винил, аудио-визуализатор на `<canvas>`, сворачивается в круглый диск по клику на обложку.
- **Профиль** — 3D-карточка с неоновой рамкой, статус `CS2 · Mirage`, счётчик просмотров и быстрые соцсети.
- **Секция CS2** — 10-сегментное кольцо `Faceit 8 lvl`, ELO-прогресс, `AK-47`, тактический блюпринт `DE_MIRAGE` и живой киллфид.
- **Секция Ангел** — пиксель-арт с белыми волосами, живой таймер отношений с `20.10.2026` и летящие сердечки.
- **Приколы** — кулер Adrenaline Rush на прозрачном фоне, live-счётчик `1000-7`, интерактивный генератор оправданий.
- **Пасхалка** — напечатай `zxc` на клавиатуре (или нажми 7 раз на логотип на телефоне).

---

## Структура проекта

```text
cite/
├── index.html          # Весь сайт (HTML + CSS + JS, без сборщиков и фреймворков)
├── ethnic.mp3          # Фоновый трек
├── assets/
│   ├── hero.jpg            # Манга-фон первого экрана
│   ├── kaneki-faceit.jpg   # Аватар профиля и обложка диска
│   ├── couple-white.png    # Пиксельная парочка (блок Ангела)
│   ├── cooler-dark.png     # Вырезанный кулер Adrenaline Rush (прозрачный PNG)
│   ├── ak-setup.jpg        # Фон карточки AK-47
│   ├── mirage-map.jpg      # Тёмная тактическая схема DE_MIRAGE
│   └── cs-red.jpg          # Фон карточки генератора оправданий
├── AGENTS.md           # Гайд и правила проекта для любых ИИ-ассистентов
├── CLAUDE.md           # Ссылка на AGENTS.md для Claude Code
└── README.md
```

---

## Локальный запуск

Никаких `npm install` не нужно — это чистая статика:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Открой `http://127.0.0.1:8765/` в браузере.

---

## Работа с ИИ-ассистентами

В репозитории лежит **[AGENTS.md](./AGENTS.md)** — там описаны все правила стиля, цвета, ссылки, ограничения по производительности (60/120 FPS) и чек-лист проверки. Любая модель (Claude, Codex, Cursor, Antigravity, Gemini и др.) автоматически подхватит контекст и не сломает дизайн.
