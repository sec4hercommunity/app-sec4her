'use client'

import { useActionState, useState } from 'react'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import { cancellaAccount, type StatoProfilo } from './azioni'

// "Cancella il mio account": GDPR art. 17, il diritto di andarsene.
//
// Tre attriti voluti, perché è l'unica cosa del sito che non si può annullare:
//   1. il bottone non apre un modulo, apre una spiegazione di cosa sparisce;
//   2. serve la PASSWORD, non una spunta — un computer lasciato aperto e una persona di
//      passaggio basterebbero a cancellare l'account di un'altra;
//   3. il pulsante finale dice cosa fa ("Cancella per sempre"), non "Conferma".
//
// Quello che NON facciamo: trucchi per trattenere, passaggi nascosti, un modulo da compilare
// per scrivere a qualcuno. Rendere difficile andarsene è un dark pattern, ed è anche contrario
// al Regolamento, che chiede che sia facile quanto iscriversi.
export default function CancellaAccount() {
  const [aperto, setAperto] = useState(false)
  const [stato, azione, inCorso] = useActionState<StatoProfilo, FormData>(cancellaAccount, {})

  if (!aperto) {
    return (
      <button
        type="button"
        onClick={() => setAperto(true)}
        className="cursor-pointer rounded-lg px-2 py-2 font-mono text-sm font-bold text-[#e0587f] transition hover:bg-crimson/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-crimson"
      >
        Cancella il mio account
      </button>
    )
  }

  return (
    <div className="rounded-xl border border-crimson bg-crimson/10 p-5">
      <h3 className="font-mono text-lg font-bold text-text">Cancellare l’account</h3>
      <p className="mt-2 text-sm text-text/80">
        Spariscono <strong className="text-text">per sempre</strong>, subito: il tuo profilo, i progressi e gli XP
        delle lezioni, le iscrizioni agli eventi e la tua presenza nei gruppi CTF. Non c’è un cestino e non possiamo
        rimetterli.
      </p>
      <p className="mt-2 text-sm text-text/60">
        Restano online i CTF e i gruppi che hai creato per le altre, ma senza più il tuo nome: cancellare una persona
        non vuol dire cancellare il lavoro fatto insieme. Puoi sempre iscriverti di nuovo, ripartendo da zero.
      </p>

      <form action={azione} className="mt-5 space-y-4">
        {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}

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
            className="cursor-pointer rounded-lg bg-crimson px-5 py-2.5 font-mono text-sm font-bold text-white transition hover:bg-crimson/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-crimson disabled:cursor-not-allowed disabled:opacity-60"
          >
            {inCorso ? 'Cancellazione…' : 'Cancella per sempre'}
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
