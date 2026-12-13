'use client'

import { createContext, useContext } from 'react'
import type { Profilo } from '@/lib/dal'

// L'utente loggata, letta e VERIFICATA sul server (lib/dal.ts) dal layout delle pagine riservate e passata
// ai componenti del browser. Serve solo a MOSTRARE (es. nome precompilato): ogni decisione resta al server.
export const ContestoUtente = createContext<Profilo | null>(null)

export function useUtente(): Profilo {
  const utente = useContext(ContestoUtente)
  if (!utente) throw new Error('useUtente va usato dentro le pagine riservate (app/(riservata)/layout.tsx)')
  return utente
}
