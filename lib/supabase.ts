import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// null until the two Supabase settings are added to .env.local
export const supabase = url && key ? createClient(url, key) : null;

// Lets you look at the chat screen on your computer before Supabase is set up.
// Always false in a production build. Replies stay locked.
export const preview = !supabase && process.env.NODE_ENV === "development";
