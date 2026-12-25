// Tipi e regole della sezione Lezioni (indipendenti da dove arrivano i dati: mock oggi, Supabase domani).

import type { Evento } from './eventi'

// Una domanda come la vede il browser: il testo e le opzioni, e NIENT'ALTRO.
// La risposta giusta non sta qui apposta: tutto ciò che arriva in questo tipo finisce
// nella pagina, quindi è leggibile da chiunque apra gli strumenti di sviluppo.
export type DomandaQuiz = { domanda: string; opzioni: string[] }

// Prova finale di una lezione: superarla completa la lezione, dà gli XP e sblocca la successiva.
// Questa è la parte PUBBLICA: serve solo a disegnare il modulo da compilare.
// La correzione la fa il server (app/(riservata)/lezioni/azioni.ts).
export type Prova = { tipo: 'quiz'; soglia: number; domande: DomandaQuiz[] } | { tipo: 'flag' }

// La parte che NON esce mai dal server: risposte giuste, spiegazioni, flag, suggerimento.
// Vive solo nel frontmatter dei file MDX, letto sul server, e nella tabella lesson_secrets.
export type SegretiProva =
  | { tipo: 'quiz'; soglia: number; corrette: number[]; spiegazioni: (string | null)[] }
  | { tipo: 'flag'; flag: string; suggerimento: string | null }

// L'esito di un quiz corretto: dice quante ne hai prese e QUALI hai sbagliato,
// ma non quale fosse la risposta giusta. Si impara dalla spiegazione, non dalla soluzione.
export type EsitoQuiz = {
  superato: boolean
  giuste: number
  totale: number
  punteggio: number
  esiti: boolean[]
}

export type Lezione = {
  slug: string // nome del file MDX in content/lezioni/<modulo>/<slug>.mdx
  titolo: string
  durataMinuti: number
  xp: number
  ordine: number
  livello?: string // es. "Da zero", "Avanzato"
  avanzata?: boolean // true = lezione avanzata: si sblocca solo quando tutte le lezioni base del modulo sono fatte
  descrizione?: string
  sessioneLive?: string // id della riga della sessione (tabella events, tipo "sessione_live")
  prossima?: string // slug della lezione successiva nello stesso modulo
  prova?: Prova // senza prova: pulsante "Segna come completata"
  haContenuto: boolean // false = il file MDX non c'è ancora ("note in preparazione")
}

export type Modulo = {
  numero: number
  slug: string // nome della cartella in content/lezioni/
  titolo: string
  sottotitolo?: string // es. "OWASP Top 10"
  contenuto: string // cosa si impara (frase breve, per la mappa)
  approccio: string
  descrizione: string // testo della pagina del modulo
  aperto: boolean // false = 🔒 prossimamente
  // true = le lezioni di questo modulo si leggono solo da socie (fase B7).
  //
  // È una DECISIONE DI PRODOTTO, non tecnica: quanto si dà prima di chiedere di pagare.
  // Per questo vive in un posto solo e ben visibile, data/lezioni-mock.ts, dove si cambia
  // una parola per modulo. Il controllo però non è qui: una riga del browser non chiude
  // niente. Chiude il server, nella pagina della lezione e nelle azioni del quiz.
  soloSocie?: boolean
  lezioni: Lezione[]
}

export type StatoModulo = 'completato' | 'in-corso' | 'prossimamente'
export type StatoLezione = 'completata' | 'prossima' | 'da-fare' | 'bloccata'

// Sessione live settimanale: è un evento online (stessa iscrizione degli Eventi) legato a un modulo.
export type SessioneLive = Evento & { modulo: string }

// Identificativo unico di una lezione: "modulo/lezione".
export function idLezione(modulo: string, lezione: string): string {
  return `${modulo}/${lezione}`
}

export function lezioniCompletate(modulo: Modulo, completate: ReadonlySet<string>): number {
  return modulo.lezioni.filter((l) => completate.has(idLezione(modulo.slug, l.slug))).length
}

// "anteprima" (solo sviluppo, vedi config/anteprima.ts): con true un modulo chiuso risulta comunque apribile.
// Con il valore di default (false) la logica è identica a prima.
export function statoModulo(modulo: Modulo, completate: ReadonlySet<string>, anteprima = false): StatoModulo {
  if (!modulo.aperto) return anteprima ? 'in-corso' : 'prossimamente'
  if (modulo.lezioni.length > 0 && lezioniCompletate(modulo, completate) === modulo.lezioni.length) return 'completato'
  return 'in-corso'
}

// true se restano lezioni BASE (non avanzate) del modulo ancora da completare.
// Le lezioni avanzate si sbloccano solo quando questo è false ("completa prima le basi del modulo").
export function basiDaCompletare(modulo: Modulo, completate: ReadonlySet<string>): boolean {
  return modulo.lezioni.some((l) => !l.avanzata && !completate.has(idLezione(modulo.slug, l.slug)))
}

// Lucchetti: la prima lezione di un modulo aperto è sempre libera; le altre si sbloccano
// quando la lezione precedente è completata (per le lezioni con prova: quando la prova è superata).
// Le lezioni avanzate hanno un vincolo in più: restano bloccate finché non sono fatte tutte le basi del modulo.
// "anteprima" (solo sviluppo, vedi config/anteprima.ts): con true ogni lezione esistente è sbloccata.
// Con il valore di default (false) la logica è identica a prima.
export function lezioneSbloccata(
  modulo: Modulo,
  slug: string,
  completate: ReadonlySet<string>,
  anteprima = false,
): boolean {
  const i = modulo.lezioni.findIndex((l) => l.slug === slug)
  if (i < 0) return false
  if (anteprima) return true
  if (!modulo.aperto) return false
  if (modulo.lezioni[i].avanzata && basiDaCompletare(modulo, completate)) return false
  if (i === 0) return true
  return completate.has(idLezione(modulo.slug, modulo.lezioni[i - 1].slug))
}

// La "prossima" è la prima lezione sbloccata e non ancora completata del modulo.
// "anteprima" (solo sviluppo): con true nessuna lezione risulta "bloccata". Default false = logica identica a prima.
export function statoLezione(
  modulo: Modulo,
  lezione: Lezione,
  completate: ReadonlySet<string>,
  anteprima = false,
): StatoLezione {
  if (completate.has(idLezione(modulo.slug, lezione.slug))) return 'completata'
  if (!lezioneSbloccata(modulo, lezione.slug, completate, anteprima)) return 'bloccata'
  const prima = modulo.lezioni.find((l) => !completate.has(idLezione(modulo.slug, l.slug)))
  return prima?.slug === lezione.slug ? 'prossima' : 'da-fare'
}

// XP guadagnati: la somma degli XP delle lezioni completate.
export function xpTotali(moduli: Modulo[], completate: ReadonlySet<string>): number {
  return moduli
    .flatMap((m) => m.lezioni.filter((l) => completate.has(idLezione(m.slug, l.slug))))
    .reduce((somma, l) => somma + l.xp, 0)
}

// Quante risposte giuste servono per superare un quiz (es. 70% di 5 domande = 4).
export function risposteNecessarie(prova: { soglia: number; domande: unknown[] }): number {
  return Math.ceil((prova.soglia / 100) * prova.domande.length)
}

// Corregge un quiz. Funzione pura: stesse regole della funzione SQL verifica_quiz,
// così la correzione dà lo stesso risultato da qualunque strada arrivi.
// Va chiamata SOLO sul server: riceve le risposte giuste.
export function correggiQuiz(
  segreti: { soglia: number; corrette: number[] },
  risposte: readonly (number | null)[],
): EsitoQuiz {
  const totale = segreti.corrette.length
  const esiti = segreti.corrette.map((giusta, i) => risposte[i] === giusta)
  const giuste = esiti.filter(Boolean).length
  const punteggio = totale === 0 ? 0 : Math.round((giuste / totale) * 100)
  return { superato: totale > 0 && punteggio >= segreti.soglia, giuste, totale, punteggio, esiti }
}

// ---------- Lettura del frontmatter (le proprietà in cima al file MDX, come in Obsidian) ----------

function testo(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined
}

function numero(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

function elenco(v: unknown): string[] {
  return Array.isArray(v)
    ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim())
    : []
}

// "15 min" → 15, "1h 30m" → 90, 20 → 20
export function minuti(v: unknown): number {
  if (typeof v === 'number') return v
  const s = testo(v) ?? ''
  const ore = Number(s.match(/(\d+)\s*h/)?.[1] ?? 0)
  const min = Number(s.match(/(\d+)\s*(min|m\b)/)?.[1] ?? (ore ? 0 : (s.match(/\d+/)?.[0] ?? 0)))
  return ore * 60 + min
}

// Legge la prova dal frontmatter UNA VOLTA SOLA e la separa in due:
//   pubblica → può arrivare nel browser (domande e opzioni)
//   segreti  → resta sul server (risposte giuste, spiegazioni, flag)
// Separarle qui, e non in due funzioni diverse, è voluto: le domande scartate perché
// scritte male spariscono da entrambe insieme, quindi gli indici non possono mai
// disallinearsi. Un disallineamento correggerebbe la domanda 3 con la risposta della 4.
export function leggiProva(v: unknown): { pubblica: Prova; segreti: SegretiProva } | null {
  if (!v || typeof v !== 'object') return null
  const p = v as Record<string, unknown>

  if (p.tipo === 'flag') {
    const flag = testo(p.flag)
    if (!flag) return null
    return {
      pubblica: { tipo: 'flag' },
      segreti: { tipo: 'flag', flag, suggerimento: testo(p.suggerimento) ?? null },
    }
  }

  if (p.tipo === 'quiz' && Array.isArray(p.domande)) {
    type Valida = { domanda: DomandaQuiz; corretta: number; spiegazione: string | null }
    const valide = p.domande.flatMap((d): Valida[] => {
      if (!d || typeof d !== 'object') return []
      const q = d as Record<string, unknown>
      const opzioni = elenco(q.opzioni)
      const corretta = numero(q.corretta)
      const domanda = testo(q.domanda)
      if (!domanda || opzioni.length < 2 || corretta === undefined || !opzioni[corretta]) return []
      return [{ domanda: { domanda, opzioni }, corretta, spiegazione: testo(q.spiegazione) ?? null }]
    })
    if (!valide.length) return null
    const soglia = Math.min(100, Math.max(0, numero(p.soglia) ?? 70))
    return {
      pubblica: { tipo: 'quiz', soglia, domande: valide.map((x) => x.domanda) },
      segreti: {
        tipo: 'quiz',
        soglia,
        corrette: valide.map((x) => x.corretta),
        spiegazioni: valide.map((x) => x.spiegazione),
      },
    }
  }

  return null
}

// Trasforma il frontmatter di una lezione in una Lezione, senza fidarsi del formato:
// le proprietà mancanti o scritte male prendono un valore di riserva invece di rompere la pagina.
export function lezioneDaFrontmatter(raw: unknown, slugFile: string): Lezione {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    slug: slugFile,
    titolo: testo(p.titolo) ?? slugFile,
    durataMinuti: minuti(p.durata),
    xp: numero(p.xp) ?? 0,
    ordine: numero(p.ordine) ?? 999,
    livello: testo(p.livello),
    avanzata: testo(p.livello)?.toLowerCase() === 'avanzato',
    sessioneLive: testo(p.sessioneLive),
    prossima: testo(p.prossima),
    prova: leggiProva(p.prova)?.pubblica,
    haContenuto: true,
  }
}
