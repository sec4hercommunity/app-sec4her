import { NextResponse, type NextRequest } from 'next/server'
import type Stripe from 'stripe'
import { chiaveServizioSupabase, configStripe } from '@/lib/stripe/config'
import { stripe } from '@/lib/stripe/server'
import { creaClientServizio } from '@/lib/supabase/servizio'

// ============================================================================
// Il webhook di Stripe: l'unico posto del sito che può dire "questa è socia".
// ============================================================================
//
// È l'indirizzo più esposto che abbiamo: chiunque conosca l'URL può mandarci una richiesta
// che dice "pagamento riuscito". Per questo la prima cosa che succede qui non è leggere il
// messaggio: è verificarne la FIRMA. Stripe firma ogni messaggio con un segreto che abbiamo
// solo noi e loro; senza quella firma il messaggio non viene nemmeno guardato.
//
// TRE COSE CHE QUI SI SBAGLIANO SEMPRE, e perché sono fatte così:
//
// 1. IL CORPO VA LETTO GREZZO (req.text()). La firma è calcolata sui byte esatti che Stripe ha
//    spedito: basta passare dal JSON e riconvertirlo — uno spazio diverso, un ordine di campi
//    diverso — e la verifica fallisce. Non è un capriccio, è il senso stesso di una firma.
//
// 2. IL PROXY NON DEVE PASSARE DI QUI. Il nostro proxy.ts manda ad /accedi chi non è loggata, e
//    Stripe non è loggata: senza l'esclusione nel matcher, ogni pagamento finirebbe in un
//    redirect e noi non sapremmo mai di essere state pagate. L'esclusione è in proxy.ts.
//
// 3. SI RISPONDE 200 ANCHE QUANDO NON SI FA NIENTE. Stripe considera un errore una scusa per
//    riprovare, all'infinito. Un evento che non ci interessa, o già visto, è un lavoro FINITO:
//    merita un 200. Si risponde con un errore solo se il problema è nostro e riprovare può
//    servire a qualcosa.
// ============================================================================

// Lo SDK di Stripe è Node: non gira sul runtime Edge.
export const runtime = 'nodejs'

// Gli eventi che cambiano davvero qualcosa per noi. Tutti gli altri si ignorano in silenzio:
// Stripe ne manda decine di tipi, e ascoltarli tutti vorrebbe dire scrivere codice che non
// serve a niente in un posto dove ogni riga in più è una riga da difendere.
const DA_ASCOLTARE = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
])

function idDi(v: string | { id: string } | null | undefined): string | null {
  if (!v) return null
  return typeof v === 'string' ? v : v.id
}

function istante(secondi: number | null | undefined): string | null {
  return typeof secondi === 'number' ? new Date(secondi * 1000).toISOString() : null
}

// Dalla Subscription di Stripe ai campi che scriviamo noi.
// La scadenza del periodo NON sta sulla Subscription: dalle versioni recenti dell'API sta sui
// singoli items (un abbonamento può avere più voci con periodi diversi). Prendiamo la più
// lontana: è fin quando la persona ha diritto a quello che ha pagato.
function datiAbbonamento(sub: Stripe.Subscription) {
  const fini = sub.items.data.map((i) => i.current_period_end).filter((n): n is number => typeof n === 'number')
  return {
    p_subscription: sub.id,
    p_customer: idDi(sub.customer) ?? '',
    p_stato: sub.status,
    p_prezzo: sub.items.data[0]?.price?.id ?? null,
    p_periodo_fine: istante(fini.length ? Math.max(...fini) : null),
    p_annulla: sub.cancel_at_period_end === true,
  }
}

export async function POST(richiesta: NextRequest) {
  const config = configStripe()
  // Senza configurazione non c'è niente da ricevere. 503 e non 200: qui il problema è nostro,
  // e Stripe facendo riprovare ci sta facendo un favore.
  if (!config) return new NextResponse('Stripe non configurato', { status: 503 })

  const firma = richiesta.headers.get('stripe-signature')
  if (!firma) return new NextResponse('Firma mancante', { status: 400 })

  // I byte esatti, prima di qualsiasi interpretazione.
  const corpo = await richiesta.text()

  let evento: Stripe.Event
  try {
    // constructEvent verifica la firma E l'orario: un messaggio vecchio viene rifiutato, così
    // non si può registrare un pagamento vero oggi e rigiocarlo fra un mese.
    evento = stripe().webhooks.constructEvent(corpo, firma, config.segretoWebhook)
  } catch {
    // Non si dice perché ha fallito: a chi sta provando a indovinare non si danno indizi.
    return new NextResponse('Firma non valida', { status: 400 })
  }

  // Da qui in poi il messaggio è autentico: viene da Stripe, non è stato modificato in viaggio
  // e non è una copia vecchia rigiocata.

  if (!DA_ASCOLTARE.has(evento.type)) {
    return NextResponse.json({ ignorato: evento.type })
  }

  // La chiave segreta di Supabase si controlla QUI, non in cima: prima viene la firma.
  // Un messaggio falso dev'essere respinto senza che il server faccia nient'altro, e senza
  // che la risposta lasci capire com'è configurato il sito.
  if (!chiaveServizioSupabase()) return new NextResponse('Database non configurato', { status: 503 })

  const supabase = creaClientServizio()

  // Già visto? Stripe rimanda lo stesso evento finché non riceve un 2xx, e un pagamento
  // applicato due volte è un problema vero. A rispondere è la chiave primaria del database,
  // non un "if" nostro: due richieste nello stesso istante non possono vincere entrambe.
  const { data: nuovo, error: erroreMemoria } = await supabase.rpc('evento_stripe_nuovo', {
    p_id: evento.id,
    p_tipo: evento.type,
  })
  if (erroreMemoria) {
    // Il database non risponde: 500, così Stripe riprova. È il caso in cui riprovare serve.
    return new NextResponse('Errore interno', { status: 500 })
  }
  if (nuovo === false) {
    return NextResponse.json({ gia_elaborato: evento.id })
  }

  // Da qui in poi l'evento risulta "preso in carico". Se qualcosa andasse storto bisogna
  // RESTITUIRLO, altrimenti il riscontro di Stripe lo troverebbe già visto e lo salterebbe:
  // la memoria che serve a non applicare due volte diventerebbe il motivo per non applicare
  // mai. Applicare due volte lo stesso abbonamento sarebbe comunque innocuo (è una scrittura
  // che sovrascrive sé stessa), quindi fra i due rischi si sceglie quello che non perde nulla.
  const restituisci = async () => {
    await supabase.from('stripe_events').delete().eq('id', evento.id)
  }

  // L'istante dell'evento secondo Stripe: serve al database per non far vincere un messaggio
  // vecchio arrivato in ritardo su uno più recente già registrato.
  const eventoAt = new Date(evento.created * 1000).toISOString()

  try {
    let sub: Stripe.Subscription | null = null

    if (evento.type === 'checkout.session.completed') {
      const sessione = evento.data.object
      // Pagamento una tantum o sessione senza abbonamento: non ci riguarda.
      const subId = idDi(sessione.subscription)
      if (!subId) return NextResponse.json({ ignorato: 'nessun abbonamento' })


      // Il collegamento utente → cliente Stripe lo abbiamo scritto al Checkout, ma qui lo
      // riscriviamo: se quella scrittura fosse fallita, senza di questo l'abbonamento
      // resterebbe orfano e la persona avrebbe pagato per niente.
      const utente = sessione.client_reference_id
      const cliente = idDi(sessione.customer)
      if (utente && cliente) {
        await supabase.rpc('collega_cliente_stripe', { p_user: utente, p_customer: cliente })
      }

      sub = await stripe().subscriptions.retrieve(subId)
    } else {
      sub = evento.data.object as Stripe.Subscription
    }

    const { data, error } = await supabase.rpc('applica_abbonamento', {
      ...datiAbbonamento(sub),
      p_evento_at: eventoAt,
    })

    if (error) {
      await restituisci()
      return new NextResponse('Errore interno', { status: 500 })
    }
    return NextResponse.json({ ok: true, esito: data })
  } catch {
    // Stripe non risponde, la rete cade, la riga non si scrive: si restituisce l'evento e si
    // risponde 500, così il prossimo tentativo di Stripe lo trova di nuovo da fare.
    await restituisci()
    return new NextResponse('Errore interno', { status: 500 })
  }
}
