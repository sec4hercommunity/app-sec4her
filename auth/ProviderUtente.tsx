'use client'

import type { ReactNode } from 'react'
import type { Profilo } from '@/lib/dal'
import { ContestoUtente } from './contesto'

// Rende disponibile ai componenti del browser l'utente verificata dal server.
export default function ProviderUtente({ utente, children }: { utente: Profilo; children: ReactNode }) {
  return <ContestoUtente.Provider value={utente}>{children}</ContestoUtente.Provider>
}
