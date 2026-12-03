// Configuración de Supabase para cuando la función /api/config de Vercel no está disponible
// (por ejemplo, al abrir index.html directamente en local). En Vercel se usan las variables de entorno.
// Pega aquí la "Project URL" y la clave "anon public" de Supabase (Project Settings → API).
// Ambas son públicas; no pongas nunca aquí la clave "service_role".
window.WS423_SUPABASE = {
  url: '',
  anonKey: '',
};
