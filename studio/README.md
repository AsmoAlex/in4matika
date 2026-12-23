# 3D-студія: фони й фото
`src/scenes.js` — сцени (циклорама за замовчуванням, урок, зима, космос, пекло, disco), `src/main.js` — живий режим і рендер фото, `src/kit.js` — матеріали, дзеркальна підлога, робот.
Збірка: `sh studio/build.sh` → `app/assets/studio.js`. Мініатюри фонів для магазину й рейтингу: `python3 studio/bake.py` → `app/assets/bg/*.webp`. Після змін підніміть `?v=` у `app/index.html` (studio.js) і `app/assets/bg.js` (webp).
Нова сцена: функція в `scenes.js` + рядок у `SCENES`, запис у `LIST` (`app/assets/bg.js`) і товар `kind = 'bg'` у базі.

Рейтинг: `src/podium.js` — один WebGL-контекст на всі картки; живий робот + готовий кадр сцени `bg/*-w.webp` з картою глибини `*-z.webp` (`python3 studio/bake.py lb`). Перші три місця рухаються, решта — один кадр.

Кіберскриня (розпаковка покупки): `src/chest.js` → `In4Studio.chest(...)`, вікно й кнопки — функція `unbox` в `app/index.html`. Колір і кількість ефектів за рідкісністю — `RARE`. Для Light-версії показуються готові кадри `app/assets/chest/*.webp` (`python3 studio/bake_chest.py`). Звук — `app/assets/chest-sound.js` і чотири файли `app/assets/chest/*.mp3`, що грають за подіями анімації.
