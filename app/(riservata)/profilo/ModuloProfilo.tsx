'use client'

import { useActionState } from 'react'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import Pulsante from '@/components/Pulsante'
import { aggiornaProfilo, type StatoProfilo } from './azioni'

// Modulo per cambiare nome e cognome. I valori di partenza arrivano dal server (tabella profiles):
// qui si MOSTRANO soltanto, il salvataggio lo decide la Server Action.
export default function ModuloProfilo({ nome, cognome }: { nome: string; cognome: string }) {
  const [stato, azione, inCorso] = useActionState<StatoProfilo, FormData>(aggiornaProfilo, {})

  return (
    <form action={azione} className="space-y-5">
      {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
      {stato.fatto && <Avviso tipo="ok">Profilo aggiornato. ✅</Avviso>}

      <Campo id="nome" etichetta="Nome" defaultValue={nome} autoComplete="given-name" required maxLength={60} errore={stato.errori?.nome} />
      <Campo id="cognome" etichetta="Cognome" defaultValue={cognome} autoComplete="family-name" required maxLength={60} errore={stato.errori?.cognome} />

      <Pulsante disabled={inCorso}>{inCorso ? 'Salvataggio…' : 'Salva'}</Pulsante>
    </form>
  )
}
