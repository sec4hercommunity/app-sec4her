// Prova del webhook di Stripe: la firma regge davvero?
//
//   node scripts/prova-webhook.mjs [indirizzo]        (default http://localhost:3000)
//
// Perché serve. Il webhook è l'indirizzo più esposto del sito: chiunque lo conosca può mandarci
// una richiesta che dice "pagamento riuscito". L'unica cosa che separa un pagamento vero da uno
// inventato è la verifica della firma. Una difesa che non è stata provata non è una difesa: è
// un'intenzione.
//
// Queste prove NON richiedono un account Stripe. La firma è un HMAC-SHA256 del corpo con il
// segreto del webhook: qui lo calcoliamo noi, come lo calcola Stripe, e proviamo i quattro casi
// che contano. Il segreto usato è finto e vive solo dentro questo processo.

import crypto from 'node:crypto'

const BASE = (process.argv[2] ?? 'http://localhost:3000').replace(/\/$/, '')
const URL_WEBHOOK = `${BASE}/api/stripe/webhook`

// Deve combaciare con STRIPE_WEBHOOK_SECRET del server che stiamo provando.
const SEGRETO = process.env.STRIPE_WEBHOOK_SECRET ?? 'whsec_prova_locale_non_e_un_segreto_vero'

let passate = 0
let fallite = 0

function esito(ok, titolo, dettaglio) {
  if (ok) {
    passate++
    console.log(`  OK      ${titolo}${dettaglio ? ` — ${dettaglio}` : ''}`)
  } else {
    fallite++
    console.log(`  FALLITA ${titolo}${dettaglio ? ` — ${dettaglio}` : ''}`)
  }
}

// La firma come la costruisce Stripe: "t=<secondi>,v1=<hmac di 't.corpo'>".
function firma(corpo, segreto, secondi = Math.floor(Date.now() / 1000)) {
  const v1 = crypto.createHmac('sha256', segreto).update(`${secondi}.${corpo}`).digest('hex')
  return `t=${secondi},v1=${v1}`
}

function evento(tipo, oggetto = {}) {
  return JSON.stringify({
    id: `evt_prova_${crypto.randomUUID()}`,
    object: 'event',
    type: tipo,
    created: Math.floor(Date.now() / 1000),
    data: { object: oggetto },
  })
}

async function invia(corpo, intestazioneFirma) {
  const risposta = await fetch(URL_WEBHOOK, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(intestazioneFirma ? { 'stripe-signature': intestazioneFirma } : {}),
    },
    body: corpo,
    redirect: 'manual',
  })
  return { stato: risposta.status, testo: (await risposta.text()).slice(0, 200) }
}

async function main() {
  console.log(`\nWebhook sotto prova: ${URL_WEBHOOK}\n`)

  // 0. Il proxy non deve mangiarsi la richiesta.
  // Se il matcher di proxy.ts non escludesse questo indirizzo, qui arriverebbe un 307 verso
  // /accedi: Stripe non è loggata, e il pagamento sparirebbe senza nessun errore visibile.
  {
    const r = await invia(evento('ping'), null)
    esito(
      r.stato !== 307 && r.stato !== 302,
      'Il proxy lascia passare il webhook',
      r.stato === 307 || r.stato === 302
        ? `REDIRECT ${r.stato}: il proxy lo sta intercettando, Stripe non arriverebbe mai`
        : `nessun redirect (HTTP ${r.stato})`,
    )
    if (r.stato === 503) {
      console.log('\n  Il server dice 503: mancano le variabili STRIPE_* .')
      console.log('  Avvia il sito con delle chiavi di prova, per esempio:')
      console.log('    STRIPE_SECRET_KEY=sk_test_finta STRIPE_PRICE_ID=price_finto \\')
      console.log(`    STRIPE_WEBHOOK_SECRET=${SEGRETO} npm run dev\n`)
      console.log('  (sono finte: servono solo a far partire il controllo della firma.)\n')
      process.exitCode = 1
      return
    }
  }

  // 1. Nessuna firma: è il caso di chi prova a mano con curl.
  {
    const r = await invia(evento('checkout.session.completed'), null)
    esito(r.stato === 400, 'Senza firma viene rifiutato', `HTTP ${r.stato} (atteso 400)`)
  }

  // 2. Firma inventata.
  {
    const corpo = evento('checkout.session.completed')
    const r = await invia(corpo, 't=1700000000,v1=' + 'a'.repeat(64))
    esito(r.stato === 400, 'Una firma inventata viene rifiutata', `HTTP ${r.stato} (atteso 400)`)
  }

  // 3. Firma calcolata con il segreto SBAGLIATO: è il caso di chi conosce lo schema ma non il
  //    segreto, cioè chiunque, visto che lo schema è pubblico.
  {
    const corpo = evento('checkout.session.completed')
    const r = await invia(corpo, firma(corpo, 'whsec_segreto_diverso'))
    esito(r.stato === 400, 'Una firma con il segreto sbagliato viene rifiutata', `HTTP ${r.stato} (atteso 400)`)
  }

  // 4. Firma VALIDA, su un evento che non ci interessa.
  //    È la prova che la verifica funziona davvero: se rifiutasse anche questa, le prove 1-3
  //    non direbbero niente — rifiuterebbe tutto, comprese le richieste vere di Stripe.
  {
    const corpo = evento('customer.created')
    const r = await invia(corpo, firma(corpo, SEGRETO))
    esito(r.stato === 200, 'Una firma valida passa il controllo', `HTTP ${r.stato} (atteso 200) ${r.testo}`)
  }

  // 5. Firma valida, ma corpo cambiato DOPO averla calcolata.
  //    È l'attacco vero: intercettare un pagamento piccolo e gonfiarlo, o cambiare il
  //    destinatario. La firma copre i byte, quindi deve saltare.
  {
    const corpo = evento('customer.created')
    const buona = firma(corpo, SEGRETO)
    const manomesso = corpo.replace('"customer.created"', '"checkout.session.completed"')
    const r = await invia(manomesso, buona)
    esito(r.stato === 400, 'Il corpo manomesso dopo la firma viene rifiutato', `HTTP ${r.stato} (atteso 400)`)
  }

  // 6. Firma valida ma vecchia: un messaggio vero, catturato e rigiocato più tardi.
  //    Stripe mette una tolleranza di 5 minuti sull'orario, dentro la firma stessa.
  {
    const corpo = evento('customer.created')
    const vecchia = firma(corpo, SEGRETO, Math.floor(Date.now() / 1000) - 60 * 60)
    const r = await invia(corpo, vecchia)
    esito(r.stato === 400, 'Un messaggio vecchio rigiocato viene rifiutato', `HTTP ${r.stato} (atteso 400)`)
  }

  console.log(`\n${passate} prove passate, ${fallite} fallite.\n`)
  if (fallite > 0) process.exitCode = 1
}

await main().catch((e) => {
  console.error('\nProva interrotta:', e.message)
  console.error('Il sito è avviato? Serve "npm run dev" (o "npm run start") sulla porta giusta.\n')
  process.exitCode = 1
})
