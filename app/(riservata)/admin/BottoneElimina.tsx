'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { eliminaEvento } from './azioni'

// Eliminare un evento cancella anche le iscrizioni di chi ci contava: due clic, non uno.
export default function BottoneElimina({ id, titolo }: { id: string; titolo: string }) {
  const [conferma, setConferma] = useState(false)
  const [errore, setErrore] = useState('')
  const [inCorso, avvia] = useTransition()
  const router = useRouter()

  if (!conferma) {
    return (
      <button
        type="button"
        onClick={() => setConferma(true)}
        className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 font-mono text-xs text-text/70 transition hover:border-crimson hover:text-[#e0587f]"
      >
        Elimina
      </button>
    )
  }

  return (
    <div className="text-right">
      <p className="mb-1.5 text-xs text-text/70">
        Eliminare «{titolo}»? Spariscono anche le iscrizioni.
      </p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setConferma(false)}
          className="cursor-pointer rounded-lg border border-white/15 px-3 py-1.5 font-mono text-xs text-text/70 transition hover:bg-white/5"
        >
          Annulla
        </button>
        <button
          type="button"
          disabled={inCorso}
          onClick={() =>
            avvia(async () => {
              const esito = await eliminaEvento(id)
              if (esito.ok) router.refresh()
              else setErrore(esito.messaggio ?? 'Non è stato possibile eliminare l’evento.')
            })
          }
          className="cursor-pointer rounded-lg bg-crimson px-3 py-1.5 font-mono text-xs font-bold text-white transition hover:bg-[#b03459] disabled:cursor-wait disabled:opacity-60"
        >
          {inCorso ? 'Elimino…' : 'Sì, elimina'}
        </button>
      </div>
      {errore && (
        <p role="alert" className="mt-1.5 text-xs text-[#e0587f]">
          {errore}
        </p>
      )}
    </div>
  )
}
