import type { Metadata } from 'next'
import Link from 'next/link'
import { verificaProfilo } from '@/lib/dal'
import CambiaEmail from './CambiaEmail'
import CancellaAccount from './CancellaAccount'
import ModuloProfilo from './ModuloProfilo'

export const metadata: Metadata = { title: 'Il mio profilo · Sec4Her' }

const ETICHETTA_MEMBERSHIP: Record<string, string> = {
  none: 'Nessun abbonamento',
  active: 'Socia attiva',
  past_due: 'Pagamento in sospeso',
  canceled: 'Abbonamento disdetto',
}

// Pagina del profilo: i dati arrivano dalla tabella "profiles", letti sul server.
export default async function PaginaProfilo() {
  const profilo = await verificaProfilo()

  return (
    <div className="pagina-scura mx-auto w-full max-w-xl px-5 py-14">
      <h1 className="font-mono text-3xl font-bold">Il mio profilo</h1>
      <p className="mt-2 text-text/70">Nome e cognome compaiono quando ti iscrivi a un evento o entri in un gruppo CTF.</p>

      <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <ModuloProfilo nome={profilo.nome} cognome={profilo.cognome} />
      </div>

      <dl className="mt-8 space-y-3 rounded-xl border border-white/10 p-6 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-text/60">Email</dt>
          <dd className="font-mono text-text/90">{profilo.email}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-text/60">Membership</dt>
          <dd className="font-mono text-text/90">
            <Link href="/membership" className="text-brand underline underline-offset-4">
              {ETICHETTA_MEMBERSHIP[profilo.membership] ?? profilo.membership}
            </Link>
          </dd>
        </div>
        {profilo.ruolo === 'admin' && (
          <div className="flex justify-between gap-4">
            <dt className="text-text/60">Ruolo</dt>
            <dd className="font-mono font-bold text-hack">admin</dd>
          </div>
        )}
      </dl>

      {/* Email e password restano in mano a Supabase Auth: noi non tocchiamo né hash né sessioni
          (vedi CLAUDE.md). Qui c'è solo il modulo che avvia il cambio: le conferme le manda lui. */}
      <div className="mt-6">
        <CambiaEmail attuale={profilo.email} />
      </div>
      <p className="mt-4 text-sm text-text/50">
        Per cambiare la password esci e usa “Password dimenticata”.
      </p>

      {/* GDPR art. 17. Sta in fondo, non nascosto: andarsene dev'essere facile quanto iscriversi. */}
      <div className="mt-12 border-t border-white/10 pt-8">
        <CancellaAccount />
      </div>
    </div>
  )
}
