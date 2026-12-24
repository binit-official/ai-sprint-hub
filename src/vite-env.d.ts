/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_SPRINT_ROOM_ID?: string;
  readonly VITE_SPRINT_START_DATE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
