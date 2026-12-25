// Tipi e regole della sezione Eventi (indipendenti da dove arrivano i dati: mock oggi, Supabase domani).

export const TEMI = {
  web: 'Web',
  forensics: 'Forensics',
  osint: 'OSINT',
  hardware: 'Hardware/Device hacking',
  'social-engineering': 'Social engineering',
  privacy: 'Privacy',
} as const

export type Tema = keyof typeof TEMI
export type Modalita = 'online' | 'presenza'

export const PIATTAFORME = {
  zoom: 'Zoom',
  meet: 'Google Meet',
  discord: 'Discord',
} as const

export type Piattaforma = keyof typeof PIATTAFORME

export type Evento = {
  id: string
  titolo: string
  tema: Tema
  inizio: string // data e ora in formato ISO
  durataMinuti: number
  modalita: Modalita
  descrizione: string
  cosaPortare: string[]
  // Online: piattaforma e link della call (mostrato solo dopo l'iscrizione).
  piattaforma?: Piattaforma
  linkCall?: string
  // In presenza: luogo e posti.
  luogo?: string
  postiTotali?: number
  // Quante persone (oltre all'utente attuale) sono già iscritte. Pubblico solo il NUMERO, mai i nomi.
  iscritte: number
  inEvidenza?: boolean
}

export type Iscrizione = { nome: string; cognome: string }

export function fineEvento(e: Evento): number {
  return Date.parse(e.inizio) + e.durataMinuti * 60_000
}

export function eventoPassato(e: Evento, ora: number): boolean {
  return fineEvento(e) <= ora
}

export function eventoInCorso(e: Evento, ora: number): boolean {
  return Date.parse(e.inizio) <= ora && ora < fineEvento(e)
}

export function soldOut(e: Evento, iscrittiTotali: number): boolean {
  return e.postiTotali !== undefined && iscrittiTotali >= e.postiTotali
}

// "2h", "1h 30m", "45 min"
export function durataTesto(minuti: number): string {
  const h = Math.floor(minuti / 60)
  const m = minuti % 60
  if (h === 0) return `${m} min`
  return m ? `${h}h ${m}m` : `${h}h`
}

// Conto alla rovescia stile terminale: "12g 04h 33m".
export function contoAllaRovescia(ms: number): string {
  const minuti = Math.max(0, Math.floor(ms / 60_000))
  const g = Math.floor(minuti / 1440)
  const h = Math.floor((minuti % 1440) / 60)
  const m = minuti % 60
  const p = (n: number) => String(n).padStart(2, '0')
  return `${g}g ${p(h)}h ${p(m)}m`
}

const DATA = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
const ORA = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' })

export function dataEvento(iso: string): string {
  return DATA.format(new Date(iso))
}

export function oraEvento(iso: string): string {
  return ORA.format(new Date(iso))
}

export function validaIscrizione(d: Iscrizione): Partial<Record<keyof Iscrizione, string>> {
  const errori: Partial<Record<keyof Iscrizione, string>> = {}
  if (!d.nome.trim()) errori.nome = 'Inserisci il tuo nome.'
  else if (d.nome.trim().length < 2) errori.nome = 'Il nome deve contenere almeno 2 caratteri.'
  if (!d.cognome.trim()) errori.cognome = 'Inserisci il tuo cognome.'
  else if (d.cognome.trim().length < 2) errori.cognome = 'Il cognome deve contenere almeno 2 caratteri.'
  return errori
}

// ---- Creazione di un evento (area admin) ----

export type DatiNuovoEvento = {
  tipo: string // 'evento' oppure 'sessione_live'
  modulo: string // solo per le sessioni live: lo slug del modulo del percorso
  titolo: string
  tema: string
  inizio: string // valore di <input type="datetime-local">
  durataMinuti: string
  modalita: string
  piattaforma: string
  linkCall: string
  luogo: string
  postiTotali: string
  descrizione: string
  cosaPortare: string // una cosa per riga
  inEvidenza: boolean
}

export const DESCRIZIONE_EVENTO_MAX = 2000

// Le stesse regole che il database fa rispettare con i suoi vincoli, scritte una volta sola e
// usate sia dal modulo sia dalla Server Action. Il database resta l'ultima parola: questo serve
// a dare messaggi in italiano invece di errori di Postgres.
export function validaNuovoEvento(
  d: DatiNuovoEvento,
  moduliValidi: readonly string[] = [],
): Partial<Record<keyof DatiNuovoEvento, string>> {
  const e: Partial<Record<keyof DatiNuovoEvento, string>> = {}

  if (d.tipo !== 'evento' && d.tipo !== 'sessione_live') e.tipo = 'Scegli che cosa stai creando.'
  // Una sessione live senza modulo non saprebbe dove comparire nel percorso. Lo slug si
  // confronta con i moduli veri: inventarne uno romperebbe il collegamento in silenzio.
  if (d.tipo === 'sessione_live' && !moduliValidi.includes(d.modulo)) e.modulo = 'Scegli il modulo della sessione.'

  const titolo = d.titolo.trim()
  if (!titolo) e.titolo = 'Inserisci il titolo.'
  else if (titolo.length < 2 || titolo.length > 140) e.titolo = 'Il titolo deve avere fra 2 e 140 caratteri.'

  if (!(d.tema in TEMI)) e.tema = 'Scegli il tema.'

  if (!d.inizio) e.inizio = 'Inserisci data e ora di inizio.'
  else if (Number.isNaN(Date.parse(d.inizio))) e.inizio = 'Data non valida.'

  const durata = Number(d.durataMinuti)
  if (!Number.isInteger(durata) || durata < 5 || durata > 1440) e.durataMinuti = 'La durata va da 5 a 1440 minuti.'

  if (d.modalita === 'online') {
    if (!(d.piattaforma in PIATTAFORME)) e.piattaforma = 'Scegli la piattaforma.'
    // Il link della call non è obbligatorio subito: spesso si crea la call dopo. Se c'è, dev'essere un link.
    if (d.linkCall.trim() && !/^https:\/\/\S+$/.test(d.linkCall.trim())) e.linkCall = 'Il link deve iniziare con https://'
  } else if (d.modalita === 'presenza') {
    if (!d.luogo.trim()) e.luogo = 'Per un evento in presenza serve il luogo.'
  } else {
    e.modalita = 'Scegli la modalità.'
  }

  if (d.postiTotali.trim()) {
    const posti = Number(d.postiTotali)
    if (!Number.isInteger(posti) || posti < 1) e.postiTotali = 'I posti devono essere un numero maggiore di zero.'
  }

  if (d.descrizione.trim().length > DESCRIZIONE_EVENTO_MAX)
    e.descrizione = `La descrizione può avere al massimo ${DESCRIZIONE_EVENTO_MAX} caratteri.`

  return e
}

// "una cosa per riga" → elenco pulito, senza righe vuote e senza doppioni.
export function righeInElenco(testo: string, massimo = 20): string[] {
  const viste = new Set<string>()
  for (const riga of testo.split('\n')) {
    const pulita = riga.trim().slice(0, 120)
    if (pulita) viste.add(pulita)
    if (viste.size >= massimo) break
  }
  return [...viste]
}
