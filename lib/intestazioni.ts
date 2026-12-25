// Le intestazioni di sicurezza: le istruzioni che il sito dà al browser su cosa NON permettere.
//
// A che servono davvero. Finché il nostro codice è corretto non cambiano niente. Servono per il
// giorno in cui una riga sbagliata — nostra, o di una libreria che aggiorniamo — lascia entrare
// uno script estraneo in una pagina. Senza queste, quello script può fare tutto quello che
// potrebbe fare l'utente: leggere la sessione, chiamare le nostre API, mandare i dati altrove.
// Con queste, il browser si rifiuta di eseguirlo. Non è una difesa che sostituisce le altre:
// è l'ultima rete, quella che si spera di non usare mai.

const CONNESSIONI_SUPABASE = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').trim()

// ---- Le tre deroghe dello SVILUPPO, e perché non arrivano in produzione ----
//
// "npm run dev" non è il sito: è un'officina con la pagina ancora aperta sul banco. React in
// modalità sviluppo usa eval() per ricostruire gli stack degli errori (in produzione non lo fa
// mai), Turbopack ricarica la pagina via websocket, e il riquadro rosso degli errori si disegna
// in un worker creato da un blob. Senza queste tre righe la CSP blocca tutto e in locale compare
// "eval() is not supported in this environment".
//
// Che NON finiscano online non è una promessa: lo decide `next build`, che fissa NODE_ENV a
// "production". Ed è lo stesso interruttore della modalità vetrina (config/vetrina.ts), scelto
// apposta: un solo interruttore da controllare, non due.
const IN_SVILUPPO = process.env.NODE_ENV !== 'production'
const EVAL_SVILUPPO = IN_SVILUPPO ? " 'unsafe-eval'" : ''
const WEBSOCKET_SVILUPPO = IN_SVILUPPO ? ' ws: wss:' : ''

// Content-Security-Policy: l'elenco di dove il browser può prendere le cose.
// Tutto ciò che non è scritto qui dentro è vietato.
export function csp(nonce: string | null): string {
  const script = nonce
    ? // 'strict-dynamic': vale il nonce, e gli script caricati da uno script fidato ereditano la
      // fiducia. Così non serve elencare i domini a mano, che è la fonte principale di CSP
      // scritte male. Le due voci dopo le ignorano i browser moderni e servono ai vecchi.
      `'nonce-${nonce}' 'strict-dynamic' https: 'unsafe-inline'${EVAL_SVILUPPO}`
    : // Pagine pubbliche servite come file già pronti: non c'è una richiesta per cui generare
      // un nonce diverso ogni volta. Vedi il commento in proxy.ts: è una scelta, non una svista.
      `'self' 'unsafe-inline'${EVAL_SVILUPPO}`

  return [
    `default-src 'self'`,
    `script-src ${script}`,
    // Gli stili inline servono a Next e a Tailwind. Uno stile non esegue codice: il rischio è
    // molto minore di quello di uno script, e il costo di toglierlo sarebbe riscrivere mezzo sito.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob:`,
    `font-src 'self' data:`,
    // Dove il browser può mandare dati: noi e Supabase. Se uno script estraneo finisse in pagina,
    // questa riga gli impedisce di spedire altrove quello che ha letto.
    `connect-src 'self' ${CONNESSIONI_SUPABASE}${WEBSOCKET_SVILUPPO}`.trim(),
    `form-action 'self'`,
    // Nessuno può mettere il nostro sito dentro un iframe: è la difesa contro il clickjacking,
    // cioè la pagina finta sovrapposta alla nostra per far cliccare cose non volute.
    `frame-ancestors 'none'`,
    `base-uri 'self'`,
    `object-src 'none'`,
    // I worker: in produzione solo i nostri file, in sviluppo anche i blob del riquadro errori.
    `worker-src 'self'${IN_SVILUPPO ? ' blob:' : ''}`,
    `upgrade-insecure-requests`,
  ].join('; ')
}

// Le altre intestazioni, uguali per tutte le pagine.
export const INTESTAZIONI_SICUREZZA: { key: string; value: string }[] = [
  // Non indovinare il tipo di un file: se diciamo che è testo, è testo. Senza, un file caricato
  // come immagine ma che "sembra" JavaScript può essere eseguito.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Quando si esce dal sito non si dice da quale pagina esatta si arriva. Un indirizzo può
  // contenere più di quanto sembri.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Niente iframe: la stessa cosa di frame-ancestors, per i browser che non leggono la CSP.
  { key: 'X-Frame-Options', value: 'DENY' },
  // Non chiediamo videocamera, microfono o posizione: lo dichiariamo, così nemmeno un codice
  // estraneo potrebbe provarci.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  // Solo HTTPS, per due anni, e lo stesso per i sottodomini. Da qui non si torna indietro
  // facilmente: è il senso di questa intestazione, e per questo va messa quando si è sicure.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
]
