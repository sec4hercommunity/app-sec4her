import { vetrinaAttiva } from '@/config/vetrina'
import { configSupabase } from '@/lib/supabase/config'

// Barra d'avviso in cima alla pagina quando Supabase non è configurato (modalità vetrina, SOLO sviluppo).
// Se la configurazione c'è, oppure siamo in produzione, non disegna niente.
export default function AvvisoVetrina() {
  if (!vetrinaAttiva(Boolean(configSupabase()))) return null

  return (
    <div
      role="status"
      className="sticky top-0 z-[60] border-b border-[#f0b35b]/60 bg-[#f0b35b]/15 px-4 py-2 text-center backdrop-blur"
    >
      <p className="font-mono text-xs font-bold tracking-[0.1em] text-[#f0b35b] sm:text-sm">
        ⚠️ Modalità vetrina · Supabase non configurato
      </p>
      <p className="mt-0.5 text-xs text-text/70">
        Stai vedendo solo la grafica con dati finti: niente account, niente salvataggi. Per attivare gli account
        veri copia <code className="font-mono text-text/90">.env.example</code> in{' '}
        <code className="font-mono text-text/90">.env.local</code> e segui{' '}
        <code className="font-mono text-text/90">docs/SUPABASE-SETUP.md</code>.
      </p>
    </div>
  )
}
