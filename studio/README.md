# 3D-студія: фони й фото
`src/scenes.js` — сцени (циклорама за замовчуванням, урок, зима, космос, пекло, disco), `src/main.js` — живий режим і рендер фото, `src/kit.js` — матеріали, дзеркальна підлога, робот.
Збірка: `sh studio/build.sh` → `app/assets/studio.js`. Мініатюри фонів для магазину й рейтингу: `python3 studio/bake.py` → `app/assets/bg/*.webp`. Після змін підніміть `?v=` у `app/index.html` (studio.js) і `app/assets/bg.js` (webp).
Нова сцена: функція в `scenes.js` + рядок у `SCENES`, запис у `LIST` (`app/assets/bg.js`) і товар `kind = 'bg'` у базі.
