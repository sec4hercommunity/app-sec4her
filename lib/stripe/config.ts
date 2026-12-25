import 'server-only'

// Le chiavi di Stripe e la chiave segreta di Supabase.
//
// NESSUNA DI QUESTE HA IL PREFISSO NEXT_PUBLIC_, ed è la cosa più importante di questo file.
// In Next.js quel prefisso non è una convenzione di stile: è l'interruttore che fa finire il
// valore dentro il JavaScript scaricato dal browser. Una chiave segreta con quel prefisso
// sarebbe leggibile da chiunque apra gli strumenti per sviluppatori, per sempre, anche dopo
// averla tolta — perché nel frattempo l'hanno già vista.
//
// 'server-only' in cima è la rete di sicurezza: se un giorno qualcuna importasse questo file
// da un componente del browser, il progetto non compilerebbe. Meglio un errore di build oggi
// che una chiave pubblicata domani.

export type ConfigStripe = {
  chiaveSegreta: string
  segretoWebhook: string
  prezzoId: string
}

// Tutte e tre o niente: con una sola mancante il pagamento si romperebbe a metà strada,
// che è il momento peggiore possibile per accorgersene.
export function configStripe(): ConfigStripe | null {
  const chiaveSegreta = process.env.STRIPE_SECRET_KEY
  const segretoWebhook = process.env.STRIPE_WEBHOOK_SECRET
  const prezzoId = process.env.STRIPE_PRICE_ID
  if (!chiaveSegreta || !segretoWebhook || !prezzoId) return null
  return { chiaveSegreta, segretoWebhook, prezzoId }
}

// La chiave SEGRETA di Supabase (Project Settings → API Keys → "secret", oppure la vecchia
// "service_role"). Nel database può tutto e non rispetta le regole RLS: è la ragione per cui
// la usa un solo file di tutto il progetto, il webhook di Stripe, e solo dopo aver verificato
// la firma del messaggio. Se dovesse servire altrove, è il segnale che qualcosa è storto.
export function chiaveServizioSupabase(): string | null {
  return process.env.SUPABASE_SECRET_KEY || null
}

// Il pagamento è acceso solo se c'è tutto. Senza, il sito funziona come adesso e la pagina
// Membership lo dice chiaramente invece di mostrare un pulsante che non porta da nessuna parte.
export function pagamentiAttivi(): boolean {
  return Boolean(configStripe() && chiaveServizioSupabase())
}
