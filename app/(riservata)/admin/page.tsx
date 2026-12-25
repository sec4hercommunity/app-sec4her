import type { Metadata } from 'next'
import Link from 'next/link'
import { vetrinaAttiva } from '@/config/vetrina'
import { verificaAdmin } from '@/lib/dal'
import { TEMI, dataEvento, durataTesto, oraEvento } from '@/lib/eventi'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'
import BottoneElimina from './BottoneElimina'
import ModuloEvento from './ModuloEvento'

export const metadata: Metadata = { title: 'Area admin · Sec4Her' }

// Chi non è admin non arriva qui: verificaAdmin() lo decide sul server, leggendo il ruolo dalla
// tabella profiles. E anche se ci arrivasse, le policy RLS di "events" pretendono comunque
// is_admin() per scrivere: il pulsante nascosto non è mai stata una difesa.

type RigaEvento = {
  id: string
  titolo: string
  tema: string | null
  inizio: string
  durata_minuti: number
  modalita: string
  piattaforma: string | null
  luogo: string | null
  posti_totali: number | null
  pubblicato: boolean
  tipo: string
  iscritte: number
}

type Modulo = { slug: string; titolo: string }

async function eventiAdmin(): Promise<{ righe: RigaEvento[]; moduli: Modulo[]; senzaDatabase: boolean }> {
  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) {
    return { righe: [], moduli: [], senzaDatabase: true }
  }

  const supabase = await creaClientServer()
  const [eventi, conteggi, moduli] = await Promise.all([
    supabase
      .from('events')
      .select('id, titolo, tema, inizio, durata_minuti, modalita, piattaforma, luogo, posti_totali, pubblicato, tipo')
      .order('inizio', { ascending: false }),
    supabase.from('event_counts').select('event_id, iscritte'),
    supabase.from('modules').select('slug, numero, titolo').order('numero'),
  ])

  const iscritte = new Map<string, number>()
  for (const c of conteggi.data ?? []) iscritte.set(String(c.event_id), Number(c.iscritte) || 0)

  const righe = (eventi.data ?? []).map((r) => ({ ...r, iscritte: iscritte.get(r.id) ?? 0 }) as RigaEvento)
  const elencoModuli = (moduli.data ?? []).map((m) => ({
    slug: String(m.slug),
    titolo: `${m.numero}. ${m.titolo}`,
  }))
  return { righe, moduli: elencoModuli, senzaDatabase: false }
}

export default async function PaginaAdmin() {
  await verificaAdmin()
  const { righe, moduli, senzaDatabase } = await eventiAdmin()
  const ora = Date.now()

  return (
    <div className="pagina-scura mx-auto w-full max-w-3xl px-5 py-14">
      <h1 className="font-mono text-3xl font-bold">Area admin</h1>
      <p className="mt-2 text-text/70">
        Da qui si pubblicano gli eventi e le sessioni live vere, senza aprire il pannello di Supabase. Compaiono
        subito in{' '}
        <Link href="/eventi" className="text-brand underline underline-offset-4">
          Eventi
        </Link>{' '}
        e nel{' '}
        <Link href="/lezioni" className="text-brand underline underline-offset-4">
          percorso
        </Link>
        .
      </p>

      {senzaDatabase && (
        <p className="mt-6 rounded-lg border border-crimson bg-crimson/10 px-4 py-3 text-sm">
          <span className="font-mono font-bold text-[#e0587f]">[vetrina]</span> Senza Supabase configurato non c’è
          nessuna tabella: qui non si salva niente.
        </p>
      )}

      <section className="mt-10 rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="mb-6 font-mono text-xl font-bold">Nuovo evento o sessione live</h2>
        <ModuloEvento moduli={moduli} />
      </section>

      <section className="mt-12">
        <h2 className="font-mono text-xl font-bold">
          Già pubblicati <span className="text-text/40">({righe.length})</span>
        </h2>

        {righe.length === 0 ? (
          <p className="mt-4 text-text/60">Niente ancora. Il primo si crea qui sopra.</p>
        ) : (
          <ul className="mt-5 space-y-3">
            {righe.map((r) => {
              const passato = Date.parse(r.inizio) + r.durata_minuti * 60_000 <= ora
              return (
                <li
                  key={r.id}
                  className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border border-white/10 p-4 ${
                    passato ? 'opacity-55' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-mono font-bold break-words">
                      {r.titolo}
                      {r.tipo === 'sessione_live' && <span className="ml-2 text-xs text-hack">sessione live</span>}
                      {!r.pubblicato && <span className="ml-2 text-xs text-[#e0587f]">bozza</span>}
                    </p>
                    <p className="mt-1 text-sm text-text/60">
                      {dataEvento(r.inizio)} · {oraEvento(r.inizio)} · {durataTesto(r.durata_minuti)} ·{' '}
                      {r.modalita === 'online' ? (r.piattaforma ?? 'online') : (r.luogo ?? 'in presenza')}
                      {r.tema && r.tema in TEMI && ` · ${TEMI[r.tema as keyof typeof TEMI]}`}
                    </p>
                    <p className="mt-1 font-mono text-xs text-text/50">
                      {r.iscritte} iscritte{r.posti_totali ? ` su ${r.posti_totali} posti` : ' · posti illimitati'}
                    </p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Link
                      href={`/admin/evento/${r.id}`}
                      className="rounded-lg border border-white/15 px-3 py-1.5 font-mono text-xs text-text/80 transition hover:border-brand hover:text-white"
                    >
                      Correggi
                    </Link>
                    <BottoneElimina id={r.id} titolo={r.titolo} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
