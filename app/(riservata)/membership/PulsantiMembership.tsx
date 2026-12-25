'use client'

import { useActionState } from 'react'
import Avviso from '@/components/Avviso'
import { gestisciAbbonamento, vaiAlCheckout, type StatoMembership } from './azioni'

// I due pulsanti della pagina Membership. Sono moduli, non link: il percorso verso Stripe lo
// costruisce il server, perché contiene chi sei — e chi sei non lo decide il browser.

function Pulsante({ inCorso, children, classe }: { inCorso: boolean; children: string; classe: string }) {
  return (
    <button type="submit" disabled={inCorso} className={classe}>
      {inCorso ? 'Un attimo…' : children}
    </button>
  )
}

const PRINCIPALE =
  'w-full cursor-pointer rounded-lg bg-brand px-5 py-3 font-mono font-bold text-white shadow-lg shadow-brand/25 transition hover:bg-[#7d58ea] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-wait disabled:opacity-60 sm:w-auto'
const SECONDARIO =
  'w-full cursor-pointer rounded-lg border border-white/20 px-5 py-3 font-mono font-bold text-text transition hover:border-brand hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-wait disabled:opacity-60 sm:w-auto'

export function PulsanteDiventaSocia() {
  const [stato, azione, inCorso] = useActionState<StatoMembership, FormData>(vaiAlCheckout, {})
  return (
    <form action={azione}>
      {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
      <Pulsante inCorso={inCorso} classe={PRINCIPALE}>
        Diventa socia
      </Pulsante>
      <p className="mt-3 text-sm text-text/50">
        Si paga sulle pagine di Stripe: il numero della carta non passa dal nostro sito e noi non lo vediamo mai.
      </p>
    </form>
  )
}

export function PulsanteGestisci() {
  const [stato, azione, inCorso] = useActionState<StatoMembership, FormData>(gestisciAbbonamento, {})
  return (
    <form action={azione}>
      {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
      <Pulsante inCorso={inCorso} classe={SECONDARIO}>
        Gestisci abbonamento
      </Pulsante>
      <p className="mt-3 text-sm text-text/50">
        Cambiare carta, scaricare le ricevute, disdire. Disdire è di lì, in due clic: non c’è da scrivere a nessuna.
      </p>
    </form>
  )
}
