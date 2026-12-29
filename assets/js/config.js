/* ================================================================
   Saltwater Oyster & Grill (demo) — connect to the SAME Supabase project
   as the main site, so the one admin panel can manage it.
     SUPABASE_URL      -> Project URL (https://xxxx.supabase.co, nothing after .co)
     SUPABASE_ANON_KEY -> the legacy anon / public key (starts with eyJ)
   NEVER put the "service_role" / secret key in this file.
   Leave both empty to show the built-in demo content.
   ================================================================ */
window.SOLA_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  // This website's id in the shared admin panel. Do not change it later.
  SITE: "saltwater",
};
