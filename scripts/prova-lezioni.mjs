// Prova le difese delle lezioni con un account VERO.
//
//   # Windows PowerShell — apici SINGOLI, non doppi (vedi sotto)
//   $env:SEC4HER_EMAIL='tua@email.it'
//   $env:SEC4HER_PASSWORD='la-tua-password'
//   npm run prova:lezioni
//
// QUALE ACCOUNT
// Quello con cui entri NEL SITO (pagina /registrati). Non quello del pannello Supabase, non
// quello di GitHub: sono tre account diversi, e l'unico che conosce queste tabelle è quello
// del sito.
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

// Si esce sempre così, MAI con process.exit(): su Windows, chiudere il processo mentre una
// richiesta di rete è ancora aperta fa finire Node dentro un errore suo
// ("Assertion failed ... src\win\async.c"), che sembra un disastro ed è solo un'uscita
// fatta male.
function ferma(...messaggi) {
  for (const m of messaggi) console.error(m)
  process.exitCode = 1
}

/* ---- esito delle prove ---- */

let passate = 0
let fallite = 0

function esito(ok, titolo, dettaglio = '') {
  console.log(`${ok ? '  OK   ' : ' FALLITA '} ${titolo}${dettaglio ? ` — ${dettaglio}` : ''}`)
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

// Il messaggio che il database ha davvero risposto, invece di un generico "non ha funzionato".
function dettaglio(corpo) {
  if (!corpo || typeof corpo !== 'object') return 'nessun dettaglio'
  return [corpo.message, corpo.hint, corpo.details].filter(Boolean).join(' · ') || JSON.stringify(corpo)
}

/* ---- la batteria ---- */

async function main() {
  if (!URL_SUPABASE || !CHIAVE) {
    return ferma('Mancano NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (.env.local).')
  }
  if (!EMAIL || !PASSWORD) {
    return ferma(
      'Mancano SEC4HER_EMAIL e SEC4HER_PASSWORD fra le variabili d’ambiente.',
      '',
      'Servono le credenziali con cui entri NEL SITO (pagina /registrati): non quelle del',
      'pannello Supabase e non quelle di GitHub. Sono tre account diversi.',
      '',
      'PowerShell — apici SINGOLI: con i doppi, PowerShell sostituisce tutto ciò che inizia',
      'per $ e interpreta l’accento grave, quindi una password con quei caratteri arriva storta.',
      "  $env:SEC4HER_EMAIL='tua@email.it'",
      "  $env:SEC4HER_PASSWORD='la-tua-password'",
      '  npm run prova:lezioni',
    )
  }

  // Della password si stampa solo la LUNGHEZZA, mai il contenuto: serve a capire se
  // PowerShell l'ha accorciata per strada (con i doppi apici si mangia tutto ciò che inizia
  // per $, e il risultato è una password più corta di quella che hai scritto).
  console.log(`\nProgetto: ${URL_SUPABASE}`)
  console.log(`Account:  ${EMAIL}`)
  console.log(`Password: ${PASSWORD.length} caratteri${PASSWORD !== PASSWORD.trim() ? ' <-- ATTENZIONE: spazi ai bordi' : ''}`)
  console.log()

  /* 1. Login */
  const accesso = await fetch(`${URL_SUPABASE}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: CHIAVE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  })
  const sessione = await accesso.json()

  if (!sessione.access_token) {
    const codice = sessione.error_code ?? sessione.error ?? ''
    const righe = [`Login fallito (${accesso.status}): ${sessione.error_description ?? sessione.msg ?? 'errore'}`, '']

    if (codice === 'email_not_confirmed') {
      righe.push('L’account esiste ma non è confermato: apri prima il link che hai ricevuto per email.')
    } else {
      righe.push(
        'Supabase non dice MAI se è sbagliata l’email o la password: risponde identico nei due',
        'casi, per non far scoprire a un estraneo quali indirizzi sono iscritti. È la stessa',
        'regola che seguiamo noi nella pagina di accesso, quindi qui non è un difetto.',
        'Le tre cause possibili, in ordine di probabilità:',
        '',
        '  1. Non è l’account giusto. Servono le credenziali del SITO (/registrati), non quelle',
        '     del pannello Supabase né quelle di GitHub.',
        '  2. La password è stata mangiata da PowerShell. Con i doppi apici sostituisce tutto',
        "     ciò che inizia per $. Usa gli apici singoli:  $env:SEC4HER_PASSWORD='...'",
        '  3. La password è davvero un’altra: si rimette da /password-dimenticata.',
        '',
        'PROVA PRIMA QUESTO, costa dieci secondi e taglia la questione in due:',
        'esci dal sito e rientra da /accedi scrivendo ESATTAMENTE quell’email e quella password.',
        '  - se non entra nemmeno lì -> sono le credenziali: si rimettono da /password-dimenticata',
        '  - se entra                -> le credenziali vanno bene, il problema è come arrivano qui.',
        '                               Guarda la lunghezza stampata sopra: è quella vera?',
      )
    }
    return ferma(...righe)
  }
  // LA RIGA CHE MANCAVA: senza questa, "token" resta null, l'intestazione Authorization non
  // parte e ogni richiesta arriva al database come ANONIMA. Il guaio e' che la prova continua
  // lo stesso e dichiara "le soluzioni sono protette": vero, ma non significa niente, perche'
  // non erano protette da chi ha fatto il login - erano protette da uno sconosciuto.
  token = sessione.access_token

  // Il ruolo con cui il database ci vede sta scritto nel token. Leggerlo costa niente ed
  // evita di indovinare: con "anon" invece di "authenticated" non si vedrebbe quasi niente,
  // e sembrerebbe un problema di permessi quando invece è un problema di sessione.
  let ruolo = '?'
  try {
    ruolo = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).role ?? '?'
  } catch {
    /* token in un formato che non conosciamo: non è un motivo per fermarsi */
  }
  esito(ruolo === 'authenticated', 'Login riuscito', `il database ti vede come "${ruolo}"`)

  // Qui ci si ferma, invece di andare avanti. Una batteria che gira senza sessione passa
  // quasi tutte le prove - nessuno vede niente, perche' nessuno e' entrato - e consegna un
  // esito rassicurante che non ha verificato nulla. Un controllo di sicurezza che si
  // autoassolve e' peggio che non averlo.
  if (ruolo !== 'authenticated') {
    return ferma(
      '',
      `Il database ti vede come "${ruolo}", non come "authenticated".`,
      'Tutte le prove che seguono direbbero "protetto" semplicemente perche\u2019 nessuno e\u2019 entrato:',
      'non proverebbero niente, quindi la batteria si ferma qui.',
    )
  }

  /* 2. I moduli: la mappa del percorso è pubblica apposta.
        Serve da pietra di paragone: se questa riesce e le lezioni no, il problema non è la
        connessione né la chiave, ma i permessi o il contenuto di quella tabella. */
  const moduli = await rest('modules?select=slug,numero&order=numero.asc')
  const quantiModuli = Array.isArray(moduli.corpo) ? moduli.corpo.length : 0
  esito(
    quantiModuli > 0,
    'I moduli del percorso si leggono',
    Array.isArray(moduli.corpo) ? `${quantiModuli} moduli` : `HTTP ${moduli.stato} — ${dettaglio(moduli.corpo)}`,
  )

  /* 3. Le lezioni pubblicate si vedono */
  const lezioni = await rest('lessons?select=module_slug,slug,titolo,prova_tipo,ordine&order=module_slug.asc,ordine.asc')
  const elenco = Array.isArray(lezioni.corpo) ? lezioni.corpo : []
  esito(
    elenco.length > 0,
    'I metadati delle lezioni si leggono da loggata',
    Array.isArray(lezioni.corpo)
      ? `${elenco.length} lezioni (HTTP ${lezioni.stato})`
      : `HTTP ${lezioni.stato} — ${dettaglio(lezioni.corpo)}`,
  )
  if (elenco.length === 0) {
    console.log('\n  risposta grezza del database per "lessons":')
    console.log(`  HTTP ${lezioni.stato} · ${JSON.stringify(lezioni.corpo)}`)
    console.log('  Se dice "permission denied" è un permesso; se è [] la tabella è vuota per te.\n')
  }

  /* 4. IL FORZIERE: le soluzioni non si leggono nemmeno da loggata */
  const forziere = await rest('lesson_secrets?select=*')
  const chiuso = forziere.stato >= 400 || (Array.isArray(forziere.corpo) && forziere.corpo.length === 0)
  esito(chiuso, 'Le soluzioni restano illeggibili anche con una chiave valida', `HTTP ${forziere.stato}`)

  /* 5. Nemmeno una colonna sola */
  const unaColonna = await rest('lesson_secrets?select=risposte_corrette')
  const chiusa = unaColonna.stato >= 400 || (Array.isArray(unaColonna.corpo) && unaColonna.corpo.length === 0)
  esito(chiusa, 'Nemmeno la sola colonna delle risposte giuste', `HTTP ${unaColonna.stato}`)

  const prima = elenco[0]
  if (prima) {
    const id = await rest(`lessons?select=id&module_slug=eq.${prima.module_slug}&slug=eq.${prima.slug}`)
    const lessonId = Array.isArray(id.corpo) ? id.corpo[0]?.id : null

    /* 6. Nessuno si regala XP scrivendo nei progressi */
    const regalo = await rest('lesson_progress', {
      method: 'POST',
      body: JSON.stringify({ lesson_id: lessonId, xp_assegnati: 9999 }),
    })
    esito(regalo.stato >= 400, 'Scrivere XP a mano nei progressi viene rifiutato', `HTTP ${regalo.stato}`)

    /* 7. Un quiz sbagliato non rivela le risposte giuste */
    if (prima.prova_tipo === 'quiz' && lessonId) {
      const sbagliato = await rpc('verifica_quiz', { p_lesson_id: lessonId, p_risposte: [9, 9, 9, 9, 9] })
      const r = sbagliato.corpo ?? {}
      if (r.errore) {
        esito(false, 'Il quiz risponde', `errore: ${r.errore}`)
      } else {
        esito(r.superato === false, 'Un quiz tutto sbagliato non viene superato', `punteggio ${r.punteggio}`)
        esito(
          !/risposte_corrette|"corrette"/.test(JSON.stringify(r)),
          'La risposta del server non contiene le soluzioni',
          `campi: ${Object.keys(r).join(', ')}`,
        )
        esito(Array.isArray(r.esiti), 'Dice QUALI domande sono sbagliate, senza dire la giusta', JSON.stringify(r.esiti))
      }
    }

    /* 8. Il freno ai tentativi a raffica */
    if (lessonId) {
      let frenato = false
      for (let i = 0; i < 12 && !frenato; i++) {
        const t =
          prima.prova_tipo === 'flag'
            ? await rpc('verifica_flag', { p_lesson_id: lessonId, p_flag: `prova-${i}` })
            : await rpc('verifica_quiz', { p_lesson_id: lessonId, p_risposte: [9, 9, 9, 9, 9] })
        if (t.corpo?.errore === 'troppi_tentativi') frenato = true
      }
      esito(frenato, 'Dopo 10 tentativi in un minuto il server frena', frenato ? '' : 'nessun freno scattato')
    }
  }

  /* 9. I progressi di un'altra persona non si leggono */
  const altrui = await rest('lesson_progress?select=user_id,lesson_id')
  const righe = Array.isArray(altrui.corpo) ? altrui.corpo : []
  const soloMiei = Array.isArray(altrui.corpo) && righe.every((r) => r.user_id === sessione.user?.id)
  esito(
    soloMiei,
    'Nei progressi si vedono solo le proprie righe',
    Array.isArray(altrui.corpo)
      ? `${righe.length} righe`
      : `HTTP ${altrui.stato} — ${dettaglio(altrui.corpo)}`,
  )

  /* ---- riepilogo ---- */
  console.log(`\n${passate} prove passate, ${fallite} fallite.\n`)
  if (fallite > 0) {
    console.log('Una prova fallita qui non è un dettaglio: fermati e scrivilo, prima di andare avanti.')
    process.exitCode = 1
  }
}

await main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
