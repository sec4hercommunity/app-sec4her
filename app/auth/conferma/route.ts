import { NextResponse, type NextRequest } from 'next/server'
import { creaClientServer } from '@/lib/supabase/server'
import { percorsoInterno } from '@/lib/validazione'

// Arrivo dai link nelle email di Supabase (conferma dell'account, reimpostazione della password).
// Il link porta un codice monouso: lo scambiamo SUL SERVER con una sessione (cookie) e andiamo avanti.
// Accetta sia "?code=" (flusso PKCE) sia "?token_hash=&type=" (template email personalizzati).
// "prossima" è la pagina dove andare dopo, solo se interna al sito (no open redirect).
const TIPI = ['signup', 'email', 'recovery', 'invite', 'magiclink', 'email_change'] as const
type Tipo = (typeof TIPI)[number]

export async function GET(richiesta: NextRequest) {
  const parametri = richiesta.nextUrl.searchParams
  const codice = parametri.get('code')
  const tokenHash = parametri.get('token_hash')
  const tipo = parametri.get('type')
  const prossima = percorsoInterno(parametri.get('prossima'))

  const supabase = await creaClientServer()
  let riuscito = false
  if (codice) {
    riuscito = !(await supabase.auth.exchangeCodeForSession(codice)).error
  } else if (tokenHash && TIPI.includes(tipo as Tipo)) {
    riuscito = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tipo as Tipo })).error
  }

  const destinazione = riuscito ? prossima : '/accedi?errore=link'
  return NextResponse.redirect(new URL(destinazione, richiesta.url))
}
