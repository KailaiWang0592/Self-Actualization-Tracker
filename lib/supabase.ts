import { createClient, SupabaseClient } from "@supabase/supabase-js";

declare global {
  interface Window {
    __SUPABASE_ENV__?: {
      NEXT_PUBLIC_SUPABASE_URL?: string;
      NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
    };
  }
}

function getSupabaseConfig(): { url: string; anonKey: string } | null {
  if (typeof window !== "undefined" && window.__SUPABASE_ENV__) {
    const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey } = window.__SUPABASE_ENV__;
    if (typeof url === "string" && typeof anonKey === "string" && url && anonKey) return { url, anonKey };
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (typeof url === "string" && typeof anonKey === "string" && url && anonKey) return { url, anonKey };
  return null;
}

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  if (!client) {
    client = createClient(config.url, config.anonKey);
  }
  return client;
}

export function isSupabaseConfigured(): boolean {
  return getSupabase() !== null;
}
