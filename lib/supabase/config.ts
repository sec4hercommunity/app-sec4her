// Configurazione di Supabase letta dalle variabili d'ambiente (.env.local in locale, impostazioni su Vercel).
// Qui ci sono SOLO valori pubblici: l'URL del progetto e la chiave pubblica, protetta dalle regole RLS.
// Le chiavi segrete (service role) non devono mai comparire in questo file né avere il prefisso NEXT_PUBLIC_.

export function configSupabase(): { url: string; chiave: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chiave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !chiave) return null
  return { url, chiave }
}

export const MESSAGGIO_CONFIG_MANCANTE =
  'Supabase non è configurato: copia .env.example in .env.local e inserisci NEXT_PUBLIC_SUPABASE_URL e ' +
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (vedi docs/SUPABASE-SETUP.md), poi riavvia "npm run dev".'

export function configSupabaseObbligatoria(): { url: string; chiave: string } {
  const config = configSupabase()
  if (!config) throw new Error(MESSAGGIO_CONFIG_MANCANTE)
  return config
}

// Indirizzo del sito, per i link nelle email (conferma account, nuova password).
export function urlSito(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '')
  if (!url) throw new Error('Manca NEXT_PUBLIC_SITE_URL nelle variabili d’ambiente.')
  return url.replace(/\/$/, '')
}
