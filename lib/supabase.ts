import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// null until the two Supabase settings are added to .env.local
export const supabase = url && key ? createClient(url, key) : null;
