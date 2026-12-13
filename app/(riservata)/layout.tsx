import type { ReactNode } from 'react'
import ProviderUtente from '@/auth/ProviderUtente'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import { verificaProfilo } from '@/lib/dal'

// Pagine riservate: la sessione si controlla SUL SERVER prima di mandare qualsiasi contenuto.
// Senza login la pagina non viene nemmeno generata: si va ad Accedi (proxy.ts fa già un primo filtro).
// Struttura: header scuro, contenuto su sfondo bianco (scuro per le sezioni con "pagina-scura", es. /ctf), footer scuro.
export default async function LayoutRiservato({ children }: { children: ReactNode }) {
  // verificaProfilo: sessione verificata sul server + dati della tabella profiles (ruolo, membership).
  const utente = await verificaProfilo()

  return (
    <ProviderUtente utente={utente}>
      <div className="flex min-h-svh flex-col">
        <Header />
        <main className="flex-1 bg-white text-ink-text has-[.pagina-scura]:bg-ink has-[.pagina-scura]:text-text">{children}</main>
        <Footer />
      </div>
    </ProviderUtente>
  )
}
