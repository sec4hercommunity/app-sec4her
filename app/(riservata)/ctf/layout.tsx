import type { ReactNode } from 'react'
import CtfProvider from '@/components/ctf/CtfProvider'
import AvvisoDatiFinti from '@/components/ctf/AvvisoDatiFinti'
import { caricaCtf } from '@/lib/ctf-db'

// Sezione CTF Groups: stato condiviso tra la lista (/ctf) e i dettagli (/ctf/[id]), su sfondo scuro.
// CTF, gruppi e membri si leggono SUL SERVER e si passano al browser già pronti: i limiti
// (5 gruppi, 5 persone, un gruppo a testa) li fa valere il database, non questa pagina.
export default async function LayoutCtf({ children }: { children: ReactNode }) {
  const dati = await caricaCtf()
  return (
    <CtfProvider dati={dati}>
      <div className="pagina-scura mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <AvvisoDatiFinti mostra={dati.finti} />
        {children}
      </div>
    </CtfProvider>
  )
}
