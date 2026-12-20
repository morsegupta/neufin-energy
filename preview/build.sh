#!/usr/bin/env bash
# Builds a single-file preview (preview/index.html) of the app with an in-page
# router instead of Next.js routing, for hosting where only one HTML file is served.
set -euo pipefail
cd "$(dirname "$0")/.."
npx tailwindcss -i app/globals.css -o preview/out.css --minify
npx esbuild preview/entry.tsx --bundle --minify --format=iife --target=es2020 --jsx=automatic --tsconfig=tsconfig.json \
  --alias:next/link=./preview/next-link.tsx --alias:next/navigation=./preview/next-navigation.ts \
  --banner:js='var process={env:{NODE_ENV:"production",NEXT_PUBLIC_IES_PROVIDER:"mock"}};' \
  --define:process.env.NODE_ENV='"production"' --outfile=preview/app.js --log-level=warning
python3 preview/inline.py
