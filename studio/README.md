# 3D-студія: фони й фото
`src/scenes.js` — сцени (циклорама за замовчуванням, урок, зима, космос, пекло, disco), `src/main.js` — живий режим і рендер фото, `src/kit.js` — матеріали, дзеркальна підлога, робот.
Збірка: `sh studio/build.sh` → `app/assets/studio.js`. Мініатюри фонів для магазину й рейтингу: `python3 studio/bake.py` → `app/assets/bg/*.webp`. Після змін підніміть `?v=` у `app/index.html` (studio.js) і `app/assets/bg.js` (webp).
Нова сцена: функція в `scenes.js` + рядок у `SCENES`, запис у `LIST` (`app/assets/bg.js`) і товар `kind = 'bg'` у базі.

Рейтинг: `src/podium.js` — один WebGL-контекст на всі картки; живий робот + готовий кадр сцени `bg/*-w.webp` з картою глибини `*-z.webp` (`python3 studio/bake.py lb`). Перші три місця рухаються, решта — один кадр.

Кіберскриня (розпаковка покупки): `src/chest.js` → `In4Studio.chest(...)`, вікно й кнопки — функція `unbox` в `app/index.html`. Колір і кількість ефектів за рідкісністю — `RARE`. Для Light-версії показуються готові кадри `app/assets/chest/*.webp` (`python3 studio/bake_chest.py`). Звук — `app/assets/chest-sound.js` і чотири файли `app/assets/chest/*.mp3`, що грають за подіями анімації.

## Ефекти й лід у костюмах (`app/assets/robot.js`)

- `fx: rare | epic | legend` вмикає ефекти, `fxc`/`fxc2` — кольори, `fxs` — тема частинок (`FXS`: spark, ember, pixel, heart, star, bubble, snow, ice, magic).
- Усі частинки костюма — один меш, рух рахує шейдер (`swarm`). `floorFx` — коло на підлозі, `shaft` — стовп світла, `glowAt` (у костюмі `k.glow`) — ореол навколо лампи чи кристала.
- Той самий код малює магазин (старий three, світлий фон) і студію: `T.hd` — студія, `T.direct` — картки рейтингу без світіння (bloom).
- `k.ice(матеріал, {deep, light, glow, frost, crack})` перетворює матеріал на лід; `crystals(T, список)` — друза кристалів одним мешем.

## Спільне 1 місце
`podium.live(el, {hoodie}, { team: [аватари], first, moves })` — кілька роботів в одній сцені, у кожного своя стійка (`STANCE`). Картку збирає `crewCard()` в `app/index.html`; місця з однаковим XP рахуються як у `_rank_of` (етап 37).

## Обкладинка новорічного подарунка
`src/gift.js` — два роботи на горі Байтсів, `python3 studio/bake_gift.py` → `app/assets/news/ny2027.webp`. Костюми й пози — `OPT` у `bake_gift.py`.

Ефекти персонажа (`avatar.effect`): `EFX` в `app/assets/robot-new.js`, вмикає `build()` у `robot.js`. Чернетки костюмів, ефектів, фонів і бейджів запускає лише вчитель: адмінка → Магазин → «В розробці».
