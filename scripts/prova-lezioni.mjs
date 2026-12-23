// Prova le difese delle lezioni con un account VERO.
//
//   # Windows PowerShell
//   $env:SEC4HER_EMAIL="tua@email.it"; $env:SEC4HER_PASSWORD="la-tua-password"
//   node scripts/prova-lezioni.mjs
//
// PERCHÉ SERVE UN ACCOUNT
// Senza login si può verificare solo che gli estranei non vedano niente, e quello è già
// verificato. La domanda che conta è un'altra: una persona REGISTRATA, che ha una chiave
// valida e la console del browser aperta, riesce a leggere le soluzioni o a regalarsi XP?
// A quella domanda risponde solo una sessione vera, ed è questo che fa questo script.
//
// La password non si scrive da nessuna parte: si passa come variabile d'ambiente e resta
// nella sessione del terminale. Non finisce in nessun file, quindi non finisce su GitHub.
//
// ATTENZIONE: lo script scrive davvero nel database (tentativi, ed eventualmente progressi)
// con l'account che gli dai. Usa il tuo, non quello di un'altra persona.

import fs from 'node:fs'

/* ---- configurazione ---- */

function daEnvLocal(nome) {
  if (process.env[nome]) return process.env[nome]
  try {
    const riga = fs
      .readFileSync('.env.local', 'utf8')
      .split('\n')
      .find((r) => r.trim().startsWith(`${nome}=`))
    return riga?.slice(riga.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')
  } catch {
    return undefined
  }
}

const URL_SUPABASE = daEnvLocal('NEXT_PUBLIC_SUPABASE_URL')
const CHIAVE = daEnvLocal('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY')
const EMAIL = process.env.SEC4HER_EMAIL
const PASSWORD = process.env.SEC4HER_PASSWORD

if (!URL_SUPABASE || !CHIAVE) {
  console.error('Mancano NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (.env.local).')
  process.exit(1)
}
if (!EMAIL || !PASSWORD) {
  console.error('Mancano SEC4HER_EMAIL e SEC4HER_PASSWORD fra le variabili d’ambiente.')
  console.error('PowerShell:  $env:SEC4HER_EMAIL="tua@email.it"; $env:SEC4HER_PASSWORD="..."')
  process.exit(1)
}

/* ---- esito delle prove ---- */

let passate = 0
let fallite = 0

function esito(ok, titolo, dettaglio = '') {
  console.log(`${ok ? '  OK  ' : ' FALLITA '} ${titolo}${dettaglio ? ` — ${dettaglio}` : ''}`)
  if (ok) passate++
  else fallite++
}

/* ---- chiamate ---- */

let token = null

async function rest(percorso, opzioni = {}) {
  const r = await fetch(`${URL_SUPABASE}/rest/v1/${percorso}`, {
    ...opzioni,
    headers: {
      apikey: CHIAVE,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': 'application/json',
      ...(opzioni.headers ?? {}),
    },
  })
  let corpo = null
  try {
    corpo = await r.json()
  } catch {
    /* risposta senza corpo */
  }
  return { stato: r.status, corpo }
}

const rpc = (nome, parametri) => rest(`rpc/${nome}`, { method: 'POST', body: JSON.stringify(parametri) })

/* ---- la batteria ---- */

async function main() {
  console.log(`\nProgetto: ${URL_SUPABASE}\nAccount:  ${EMAIL}\n`)

  /* 1. Login */
  const accesso = await fetch(`${URL_SUPABASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: CHIAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const sessione = await accesso.json()
  if (!sessione.access_token) {
    console.error(`Login fallito (${accesso.status}): ${sessione.error_description ?? sessione.msg ?? 'errore'}`)
    console.error('Se l’account non è confermato, apri prima il link che hai ricevuto per email.')
    process.exit(1)
  }
  token = sessione.access_token
  esito(true, 'Login riuscito')

  /* 2. Le lezioni pubblicate si vedono */
  const lezioni = await rest('lessons?select=module_slug,slug,titolo,prova_tipo,ordine&order=module_slug,ordine')
  const elenco = Array.isArray(lezioni.corpo) ? lezioni.corpo : []
  esito(elenco.length > 0, 'I metadati delle lezioni sono leggibili da chi ha fatto il login', `${elenco.length} lezioni`)

  /* 3. IL FORZIERE: le soluzioni non si leggono nemmeno da loggata */
  const forziere = await rest('lesson_secrets?select=*')
  const chiuso = forziere.stato >= 400 || (Array.isArray(forziere.corpo) && forziere.corpo.length === 0)
  esito(chiuso, 'Le soluzioni restano illeggibili anche con una chiave valida', `HTTP ${forziere.stato}`)

  /* 4. Nemmeno una colonna sola */
  const unaColonna = await rest('lesson_secrets?select=risposte_corrette')
  const chiusa = unaColonna.stato >= 400 || (Array.isArray(unaColonna.corpo) && unaColonna.corpo.length === 0)
  esito(chiusa, 'Nemmeno la sola colonna delle risposte giuste', `HTTP ${unaColonna.stato}`)

  /* 5. Nessuno si regala XP scrivendo nei progressi */
  const prima = elenco[0]
  if (prima) {
    const id = await rest(`lessons?select=id&module_slug=eq.${prima.module_slug}&slug=eq.${prima.slug}`)
    const lessonId = Array.isArray(id.corpo) ? id.corpo[0]?.id : null

    const regalo = await rest('lesson_progress', {
      method: 'POST',
      body: JSON.stringify({ lesson_id: lessonId, xp_assegnati: 9999 }),
    })
    esito(regalo.stato >= 400, 'Scrivere XP a mano nei progressi viene rifiutato', `HTTP ${regalo.stato}`)

    /* 6. Un quiz sbagliato non rivela le risposte giuste */
    if (prima.prova_tipo === 'quiz' && lessonId) {
      const sbagliato = await rpc('verifica_quiz', { p_lesson_id: lessonId, p_risposte: [9, 9, 9, 9, 9] })
      const r = sbagliato.corpo ?? {}
      esito(r.superato === false, 'Un quiz tutto sbagliato non viene superato', `punteggio ${r.punteggio}`)
      const testo = JSON.stringify(r)
      esito(
        !/risposte_corrette|"corrette"/.test(testo),
        'La risposta del server non contiene le soluzioni',
        `campi: ${Object.keys(r).join(', ')}`,
      )
      esito(Array.isArray(r.esiti), 'Dice QUALI domande sono sbagliate (senza dire la giusta)', `${JSON.stringify(r.esiti)}`)
    }

    /* 7. Il freno sui tentativi a raffica */
    if (lessonId) {
      let frenato = false
      for (let i = 0; i < 12 && !frenato; i++) {
        const t = await rpc(prima.prova_tipo === 'flag' ? 'verifica_flag' : 'verifica_quiz',
          prima.prova_tipo === 'flag'
            ? { p_lesson_id: lessonId, p_flag: `prova-${i}` }
            : { p_lesson_id: lessonId, p_risposte: [9, 9, 9, 9, 9] })
        if (t.corpo?.errore === 'troppi_tentativi') frenato = true
      }
      esito(frenato, 'Dopo 10 tentativi in un minuto il server frena', frenato ? '' : 'nessun freno scattato')
    }
  }

  /* 8. I progressi di un’altra persona non si leggono */
  const altrui = await rest('lesson_progress?select=user_id,lesson_id')
  const righe = Array.isArray(altrui.corpo) ? altrui.corpo : []
  const soloMiei = righe.every((r) => r.user_id === sessione.user?.id)
  esito(soloMiei, 'Nei progressi si vedono solo le proprie righe', `${righe.length} righe, tutte mie`)

  /* ---- riepilogo ---- */
  console.log(`\n${passate} prove passate, ${fallite} fallite.\n`)
  if (fallite > 0) {
    console.log('Una prova fallita qui non è un dettaglio: fermati e scrivilo, prima di andare avanti.')
  }
  process.exit(fallite > 0 ? 1 : 0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
