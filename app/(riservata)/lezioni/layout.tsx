import type { ReactNode } from 'react'
import AvvisoSessioniFinte from '@/components/lezioni/AvvisoSessioniFinte'
import LezioniProvider from '@/components/lezioni/LezioniProvider'
import { caricaCatalogo } from '@/lib/catalogo'
import { caricaSessioniLive } from '@/lib/eventi-db'
import { progressiUtente } from '@/lib/progressi'

// Sezione Lezioni: stato condiviso tra percorso (/lezioni), moduli e lezioni, su sfondo scuro come CTF Groups.
// Il catalogo (moduli + lezioni dai file MDX) è letto sul server e passato allo stato del browser.
export default async function LayoutLezioni({ children }: { children: ReactNode }) {
  // Catalogo, progressi e sessioni live si leggono in parallelo: sono letture indipendenti, non
  // ha senso aspettare la prima per iniziare le altre.
  const [moduli, progressi, sessioni] = await Promise.all([
    caricaCatalogo(),
    progressiUtente(),
    caricaSessioniLive(),
  ])
  return (
    <LezioniProvider moduli={moduli} completateIniziali={progressi.completate} sessioni={sessioni}>
      <div className="pagina-scura mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <AvvisoSessioniFinte mostra={sessioni.finti} />
        {children}
      </div>
    </LezioniProvider>
  )
}
