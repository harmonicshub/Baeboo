# Baeboo (Phase 1)
Bae to Boos and Boo to Baes.

## Run it (needs Node.js LTS)
1. Get an API key at https://console.anthropic.com, add about $5 credit and set a spending limit.
2. Create a free project at https://supabase.com. Copy the Project URL and anon/publishable key.
3. In Supabase, under Authentication > URL Configuration, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/**` to Redirect URLs.
   For Google sign-in: in Google Cloud Console create an OAuth client (Web application), add the callback URL shown in Supabase under Authentication > Sign In / Providers > Google as an authorised redirect URI, then paste the Client ID and Secret there and enable it.
4. Copy `.env.example` to `.env.local` and fill it in.
5. `npm install`, then `npm run dev`, and open http://localhost:3000

## Before putting it online
- Set `ALLOWED_EMAILS`, keep email confirmation on in Supabase, and add your live address to the Redirect URLs.
- Public users need per-user usage limits and a privacy policy (NDPA 2023).

## How memory works
Chat and notes stay in your browser, kept separately for each account (they don't sync between devices). The last 20 messages and your notes are sent to the AI with each reply.
