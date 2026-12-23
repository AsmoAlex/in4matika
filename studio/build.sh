#!/bin/sh
# Збірка 3D-студії (фони й фото): sh studio/build.sh (потрібні node та npm)
set -e; cd "$(dirname "$0")"; D=${LABDEPS:-/tmp/in4lab}; mkdir -p "$D"; [ -d "$D/node_modules/three" ] || npm i --prefix "$D" --silent three@0.188.0 esbuild
NODE_PATH="$D/node_modules" "$D/node_modules/.bin/esbuild" src/main.js --bundle --minify --target=es2020 --format=iife --legal-comments=none --outfile=../app/assets/studio.js
