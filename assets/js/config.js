/* ================================================================
   Saltwater Oyster & Grill (demo) — connect to the SAME Supabase project
   as the main site, so the one admin panel can manage it.
     SUPABASE_URL      -> Project URL (https://xxxx.supabase.co, nothing after .co)
     SUPABASE_ANON_KEY -> the legacy anon / public key (starts with eyJ)
   NEVER put the "service_role" / secret key in this file.
   Leave both empty to show the built-in demo content.
   ================================================================ */
window.SOLA_CONFIG = {
  SUPABASE_URL: "https://iosvsrhhpmeqfnysezzt.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlvc3ZzcmhocG1lcWZueXNlenp0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NjY5OTYsImV4cCI6MjExMzM0Mjk5Nn0.WnhUPpw83ReCmT9CUwJ4dlXioimnw7lBC03cEsz8oI8",
  // This website's id in the shared admin panel. Do not change it later.
  SITE: "saltwater",
};
