'use client'

import { useState } from 'react'
import { completaLezione } from '@/app/(riservata)/lezioni/azioni'
import { PULSANTE_PRIMARIO } from '@/components/ctf/stili'
import { idLezione, statoLezione } from '@/lib/lezioni'
import { useLezioni } from './LezioniProvider'
import { BadgeStatoLezione } from './Stato'

type Props = { modulo: string; lezione: string }

// Badge con lo stato attuale della lezione (cambia quando la segni come completata).
export function BadgeLezioneAttuale({ modulo, lezione }: Props) {
  const { moduli, completate, anteprima } = useLezioni()
  const m = moduli.find((x) => x.slug === modulo)
  const l = m?.lezioni.find((x) => x.slug === lezione)
  if (!m || !l) return null
  return <BadgeStatoLezione stato={statoLezione(m, l, completate, anteprima)} />
}

// "Segna come completata", per le lezioni che non hanno una prova.
//
// Prima questo pulsante cambiava solo un valore in React: la spunta spariva al primo
// ricaricamento della pagina. Ora chiede al server di salvarla, e il database decide — rifiuta
// se la lezione ha una prova (una prova non si salta spuntandola) o se non è ancora sbloccata.
//
// Non c'è più "Segna come da fare": gli XP si assegnano una volta sola, quindi togliere la
// spunta renderebbe la pagina diversa dal database senza restituire niente. Una lezione si può
// sempre rileggere, e rifare la prova quando c'è.
export function PulsanteCompletata({ modulo, lezione }: Props) {
  const { completate, segnaCompletata } = useLezioni()
  const [salvando, setSalvando] = useState(false)
  const [errore, setErrore] = useState('')
  const id = idLezione(modulo, lezione)

  if (completate.has(id)) {
    return (
      <p
        className="inline-flex items-center rounded-lg border border-hack bg-hack/20 px-4 py-2.5 font-mono text-sm font-bold text-text"
        role="status"
      >
        Completata ✓
      </p>
    )
  }

  async function segna() {
    if (salvando) return
    setSalvando(true)
    setErrore('')
    const risposta = await completaLezione(modulo, lezione)
    setSalvando(false)
    if (risposta.ok) segnaCompletata(id, true)
    else setErrore(risposta.messaggio)
  }

  return (
    <div className="w-full sm:w-auto">
      <button
        type="button"
        onClick={segna}
        disabled={salvando}
        className={`${PULSANTE_PRIMARIO} w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto`}
      >
        {salvando ? 'Salvo…' : 'Segna come completata'}
      </button>
      {errore && (
        <p className="mt-2 font-mono text-sm text-crimson" role="alert">
          {errore}
        </p>
      )}
    </div>
  )
}
