// Función de Vercel: entrega al navegador la URL y la clave pública (anon) de Supabase.
// Las lee de las variables de entorno del proyecto en Vercel (las crea la integración de Supabase,
// o puedes añadirlas a mano en Settings → Environment Variables).
// La clave anon es pública por diseño: la seguridad la ponen las políticas RLS de supabase/schema.sql.
module.exports = (req, res) => {
  const env = process.env;
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ url, key }));
};
