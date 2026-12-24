'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { annullaIscrizioneEvento, iscrivitiEvento } from '@/app/(riservata)/eventi/azioni'
import { soldOut, type Evento, type Iscrizione } from '@/lib/eventi'

// Stato della pagina Eventi.
//
// Gli eventi e le iscrizioni arrivano dal SERVER (lib/eventi-db.ts): qui dentro non si decide
// più niente, si mostra. Iscriversi e annullare passano da due Server Action, perché il
// controllo dei posti deve farlo il database — un controllo scritto nel browser lo riscrive
// chiunque apra la console.
//
// La copia locale serve solo a far reagire la pagina subito, senza aspettare il giro completo
// sul server. Subito dopo si chiama router.refresh(), che rilegge i dati veri: se il server ha
// deciso diversamente da quello che abbiamo mostrato per un istante, vince il server.

type Dati = {
  eventi: Evento[]
  iscrizioni: Record<string, Iscrizione>
  // true = questi eventi sono finti (data/*-mock.ts), quindi non c'è niente da salvare:
  // iscriversi resta un cambiamento nella memoria del browser, com'era prima del database.
  // Lo decide chi carica i dati (lib/eventi-db.ts), non questa funzione.
  finti?: boolean
}

export function useEventi({ eventi: eventiIniziali, iscrizioni: iscrizioniIniziali, finti = false }: Dati) {
  const router = useRouter()
  const [iscrizioni, setIscrizioni] = useState<Record<string, Iscrizione>>(iscrizioniIniziali)
  const [errore, setErrore] = useState('')
  const [inCorso, setInCorso] = useState(false)

  // Quando il server rilegge i dati (router.refresh, o un cambio di pagina) le iscrizioni
  // arrivano aggiornate: la copia locale si riallinea invece di restare indietro.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setIscrizioni(iscrizioniIniziali)
  }, [iscrizioniIniziali])

  function iscritteTotali(e: Evento) {
    return e.iscritte + (iscrizioni[e.id] ? 1 : 0)
  }

  async function iscriviti(evento: Evento, dati: Iscrizione): Promise<boolean> {
    if (inCorso || iscrizioni[evento.id] || soldOut(evento, iscritteTotali(evento))) return false
    const pulito = { nome: dati.nome.trim(), cognome: dati.cognome.trim() }

    setInCorso(true)
    setErrore('')
    setIscrizioni((i) => ({ ...i, [evento.id]: pulito }))

    const risposta = finti ? { ok: true as const } : await iscrivitiEvento(evento.id, pulito.nome, pulito.cognome)
    setInCorso(false)
    if (finti) return true

    if (!risposta.ok) {
      // Il server ha detto di no (posti esauriti, evento iniziato…): si torna indietro.
      setIscrizioni((i) => {
        const copia = { ...i }
        delete copia[evento.id]
        return copia
      })
      setErrore(risposta.messaggio)
      return false
    }
    router.refresh()
    return true
  }

  async function annullaIscrizione(id: string): Promise<boolean> {
    if (inCorso) return false
    const prima = iscrizioni[id]
    if (!prima) return false

    setInCorso(true)
    setErrore('')
    setIscrizioni((i) => {
      const copia = { ...i }
      delete copia[id]
      return copia
    })

    const risposta = finti ? { ok: true as const } : await annullaIscrizioneEvento(id)
    setInCorso(false)
    if (finti) return true

    if (!risposta.ok) {
      setIscrizioni((i) => ({ ...i, [id]: prima }))
      setErrore(risposta.messaggio)
      return false
    }
    router.refresh()
    return true
  }

  return { eventi: eventiIniziali, iscrizioni, iscritteTotali, iscriviti, annullaIscrizione, errore, inCorso }
}
