'use client'

import { useActionState, useState } from 'react'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import { cambiaEmail, type StatoProfilo } from './azioni'

// Cambiare l'indirizzo email.
//
// Sta chiuso dietro un bottone, come la cancellazione, e per la stessa ragione: l'email è la
// chiave di riserva dell'account — chi la controlla può chiedere "password dimenticata" ed
// entrare. Non è un campo da riempire per sbaglio mentre si corregge il cognome.
//
// Serve la password, e il cambio non è immediato: Supabase chiede conferma su ENTRAMBI gli
// indirizzi, il vecchio e il nuovo. Finché non si clicca su tutti e due non cambia niente —
// quindi se qualcuno ci provasse, la proprietaria lo scopre da un'email che non ha chiesto.
export default function CambiaEmail({ attuale }: { attuale: string }) {
  const [aperto, setAperto] = useState(false)
  const [stato, azione, inCorso] = useActionState<StatoProfilo, FormData>(cambiaEmail, {})

  if (!aperto) {
    return (
      <button
        type="button"
        onClick={() => setAperto(true)}
        className="cursor-pointer font-mono text-sm font-bold text-brand underline underline-offset-4 transition hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        Cambia indirizzo email
      </button>
    )
  }

  // Partita la richiesta, non c'è altro da fare qui: le due conferme si danno dalla posta.
  if (stato.fatto) {
    return (
      <Avviso tipo="ok">
        <strong className="text-text">Controlla la posta, su tutti e due gli indirizzi.</strong> Abbiamo mandato una
        conferma a <span className="font-mono">{attuale}</span> e al nuovo indirizzo: l’email cambia solo dopo che hai
        cliccato su entrambi i link. Finché non lo fai, si entra ancora con quello di adesso.
      </Avviso>
    )
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
      <h3 className="font-mono text-lg font-bold">Cambiare l’indirizzo email</h3>
      <p className="mt-2 text-sm text-text/70">
        Con l’email si entra e si recupera la password: per questo il cambio va confermato{' '}
        <strong className="text-text">da tutti e due gli indirizzi</strong>, il vecchio e il nuovo. Fino ad allora non
        cambia niente.
      </p>

      <form action={azione} className="mt-5 space-y-4">
        {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}

        <Campo
          id="email"
          etichetta="Nuovo indirizzo email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          maxLength={120}
          errore={stato.errori?.email}
        />
        <Campo
          id="password"
          etichetta="La tua password, per confermare che sei tu"
          type="password"
          autoComplete="current-password"
          required
          errore={stato.errori?.password}
        />

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={inCorso}
            className="cursor-pointer rounded-lg bg-brand px-5 py-2.5 font-mono text-sm font-bold text-white transition hover:bg-[#7d58ea] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-wait disabled:opacity-60"
          >
            {inCorso ? 'Invio…' : 'Manda le conferme'}
          </button>
          <button
            type="button"
            onClick={() => setAperto(false)}
            className="cursor-pointer rounded-lg px-3 py-2.5 font-mono text-sm font-bold text-text/70 transition hover:bg-white/10 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Lascia stare
          </button>
        </div>
      </form>
    </div>
  )
}
