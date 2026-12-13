'use client'

import { startTransition, useActionState, useState, type ChangeEvent, type FormEvent } from 'react'
import type { StatoModulo } from './azioni'

// Gestione comune dei moduli di accesso (Accedi, Registrati, password):
// 1. controlla i campi nel browser per dare subito i messaggi (comodità);
// 2. manda i dati all'azione sul SERVER, che rifà gli stessi controlli (sicurezza) e risponde.
// I valori restano nei campi anche se il server risponde con un errore.
export function useModulo<C extends string>(
  azione: (prima: StatoModulo, dati: FormData) => Promise<StatoModulo>,
  iniziali: Record<C, string>,
  valida: (v: Record<C, string>) => Partial<Record<C, string>>,
) {
  const [valori, setValori] = useState(iniziali)
  const [erroriLocali, setErroriLocali] = useState<Partial<Record<C, string>>>({})
  const [stato, invia, inCorso] = useActionState(azione, {})

  function aggiorna(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target
    setValori((v) => ({ ...v, [name]: value }))
    setErroriLocali((er) => ({ ...er, [name]: '' }))
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const errori = valida(valori)
    setErroriLocali(errori)
    if (Object.values(errori).some(Boolean)) return
    const dati = new FormData(e.currentTarget)
    startTransition(() => invia(dati))
  }

  // Errore di un campo: prima quello del browser, poi quello del server.
  function errore(nome: C): string | undefined {
    return erroriLocali[nome] || stato.errori?.[nome] || undefined
  }

  return { valori, aggiorna, onSubmit, errore, stato, inCorso }
}
