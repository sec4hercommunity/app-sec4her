// Regole della sezione CTF Groups: qui ci sono le opzioni dei moduli e i numeri da MOSTRARE.
//
// ⚠️ I LIMITI VERI NON SONO QUI. Dal 25/12 li fa rispettare il database (le funzioni
// crea_gruppo e unisciti_gruppo in supabase/migrations/20261213150000_ctf.sql), perché un
// limite scritto nel browser lo riscrive chiunque apra la console. I valori qui sotto servono
// alle barre e alle scritte “3/5 membri”: se li cambi senza cambiare anche le funzioni SQL,
// la pagina dirà una cosa e il database ne farà un'altra.

// Quanti gruppi si possono creare al massimo per ogni CTF.
export const MAX_GRUPPI_PER_CTF = 5

// Quante persone possono stare al massimo in un gruppo.
export const MAX_MEMBRI_PER_GRUPPO = 5

// Il link di un CTF deve puntare a CTFtime.
export const PREFISSO_CTFTIME = 'https://ctftime.org/'

export const FORMATI = ['Jeopardy', 'Attack-Defense'] as const
export const LIVELLI = ['Principiante', 'Intermedio', 'Avanzato'] as const
