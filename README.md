# Baeboo (Phase 1)
Bae to Boos and Boo to Baes.

## Run it (needs a computer with Node.js LTS)
1. Get an API key at https://console.anthropic.com, add about $5 credit and set a spending limit.
2. Copy `.env.example` to `.env.local` and paste your key into it.
3. `npm install`
4. `npm run dev`, then open http://localhost:3000

## Before putting it online
- Set `APP_PASSCODE` (long and hard to guess) on your host, then enter it under Memory in the app.
- This version is for you only. Public users need login, per-user limits and a privacy policy (NDPA 2023).

## How memory works
Chat and notes stay in your browser. The last 20 messages and your notes are sent to the AI with each reply.
