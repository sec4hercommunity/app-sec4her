'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useEventi } from '@/components/eventi/useEventi'
import { anteprimaAttiva, PARAM_ANTEPRIMA } from '@/config/anteprima'
import type { Evento, Iscrizione } from '@/lib/eventi'
import type { SessioniCaricate } from '@/lib/eventi-db'
import { xpTotali, type Modulo, type SessioneLive } from '@/lib/lezioni'
import AvvisoAnteprima from './AvvisoAnteprima'

type ValoreLezioni = {
  moduli: Modulo[] // catalogo letto dal server (lib/catalogo.ts)
  completate: ReadonlySet<string> // id "modulo/lezione"
  segnaCompletata: (id: string, completata: boolean) => void
  xp: number // XP guadagnati (somma delle lezioni completate)
  // Modalità anteprima (SOLO sviluppo, config/anteprima.ts): true = lucchetti ignorati.
  anteprima: boolean
  // Sessioni live: stessa logica di iscrizione degli Eventi (solo il numero di iscritte è pubblico).
  sessioni: SessioneLive[]
  iscrizioni: Record<string, Iscrizione>
  iscritteTotali: (s: Evento) => number
  // Rispondono true solo se il server ha detto sì: la pagina non conferma prima di saperlo.
  iscriviti: (s: Evento, dati: Iscrizione) => Promise<boolean>
  annullaIscrizione: (id: string) => Promise<boolean>
}

const ContestoLezioni = createContext<ValoreLezioni | null>(null)

// Nessuna sessione, e non per finta: chi non ne mostra non deve passare dati inventati.
const NESSUNA_SESSIONE: SessioniCaricate = { sessioni: [], iscrizioni: {}, finti: false }

// Stato della sezione Lezioni condiviso tra percorso, moduli e lezioni.
//
// "completateIniziali" arriva dal SERVER (lib/progressi.ts, tabella lesson_progress): è il
// percorso vero di chi sta guardando. Prima partiva sempre da un elenco vuoto, ed è per questo
// che ricaricando la pagina i progressi sparivano.
//
// Da qui in avanti la memoria del browser serve solo a far cambiare la pagina SUBITO dopo una
// prova superata, senza aspettare un altro giro sul server: il salvataggio vero l'ha già fatto
// il database dentro verifica_quiz / verifica_flag / completa_lezione.
export default function LezioniProvider({
  moduli,
  completateIniziali = [],
  sessioni = NESSUNA_SESSIONE,
  children,
}: {
  moduli: Modulo[]
  completateIniziali?: readonly string[]
  // Le sessioni live, lette dal server (lib/eventi-db.ts → caricaSessioniLive). La sezione Note
  // usa questo stesso provider ma non mostra sessioni: per lei il valore di partenza va bene.
  sessioni?: SessioniCaricate
  children: ReactNode
}) {
  const [completate, setCompletate] = useState<ReadonlySet<string>>(() => new Set(completateIniziali))
  // Le sessioni live stanno nella stessa tabella degli eventi, con tipo "sessione_live":
  // prenotare il posto passa dalle stesse Server Action, quindi è il database a contare i posti.
  // Se "finti" è true stiamo guardando data/lezioni-mock.ts e non si salva niente (solo sviluppo).
  const { iscrizioni, iscritteTotali, iscriviti, annullaIscrizione } = useEventi({
    eventi: sessioni.sessioni,
    iscrizioni: sessioni.iscrizioni,
    finti: sessioni.finti,
  })

  // Modalità anteprima (SOLO sviluppo). All'inizio conta solo il flag in config (così server e client combaciano);
  // dopo il montaggio si aggiunge il parametro ?anteprima=1 dell'URL, letto nel browser.
  const [anteprima, setAnteprima] = useState(() => anteprimaAttiva())
  useEffect(() => {
    if (anteprima) return
    // Leggiamo l'URL (sistema esterno) solo dopo il montaggio: così il primo render combacia con il server
    // ed evitiamo un mismatch di idratazione. Questo setState nell'effetto è voluto e corretto.
    const param = new URLSearchParams(window.location.search).get(PARAM_ANTEPRIMA)
    // oxlint-disable-next-line react/set-state-in-effect
    if (anteprimaAttiva(param)) setAnteprima(true)
  }, [anteprima])

  function segnaCompletata(id: string, completata: boolean) {
    setCompletate((prima) => {
      const nuove = new Set(prima)
      if (completata) nuove.add(id)
      else nuove.delete(id)
      return nuove
    })
  }

  return (
    <ContestoLezioni.Provider
      value={{
        moduli,
        completate,
        segnaCompletata,
        xp: xpTotali(moduli, completate),
        anteprima,
        sessioni: sessioni.sessioni,
        iscrizioni,
        iscritteTotali,
        iscriviti,
        annullaIscrizione,
      }}
    >
      {anteprima && <AvvisoAnteprima />}
      {children}
    </ContestoLezioni.Provider>
  )
}

export function useLezioni(): ValoreLezioni {
  const valore = useContext(ContestoLezioni)
  if (!valore) throw new Error('useLezioni va usato dentro <LezioniProvider>')
  return valore
}
