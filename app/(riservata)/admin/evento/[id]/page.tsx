import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { vetrinaAttiva } from '@/config/vetrina'
import { verificaAdmin } from '@/lib/dal'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'
import ModuloEvento, { type EventoDaCorreggere } from '../../ModuloEvento'

export const metadata: Metadata = { title: 'Correggi evento · Sec4Her' }

// Correggere un evento già pubblicato.
//
// Il link della call si crea quasi sempre DOPO aver fissato la data, l'orario cambia, un posto si
// aggiunge: senza questa pagina l'unico modo sarebbe cancellare e rifare, e cancellare porta via
// le iscrizioni di chi ci contava.
//
// Qui il link della call si legge: è l'unico posto del sito dove succede, e succede perché la
// policy su event_private lo concede anche alle admin. Per tutte le altre resta invisibile finché
// non si iscrivono — non nascosto nella pagina: proprio non spedito.

export default async function PaginaCorreggiEvento({ params }: { params: Promise<{ id: string }> }) {
  await verificaAdmin()
  const { id } = await params

  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) notFound()

  const supabase = await creaClientServer()
  const [riga, moduli] = await Promise.all([
    supabase
      .from('events')
      .select(
        'id, tipo, module_slug, titolo, tema, inizio, durata_minuti, modalita, piattaforma, luogo, posti_totali, descrizione, cosa_portare, in_evidenza, event_private(call_link)',
      )
      .eq('id', id)
      .maybeSingle(),
    supabase.from('modules').select('slug, numero, titolo').order('numero'),
  ])

  // Niente riga: o non esiste, o le policy non ce la fanno vedere. Per chi guarda è lo stesso,
  // e dire "esiste ma non puoi" racconterebbe qualcosa che non serve sapere.
  if (riga.error || !riga.data) notFound()
  const r = riga.data

  const privato = Array.isArray(r.event_private) ? r.event_private[0] : r.event_private
  const cosaPortare = Array.isArray(r.cosa_portare) ? r.cosa_portare.filter((x) => typeof x === 'string') : []

  const evento: EventoDaCorreggere = {
    id: String(r.id),
    tipo: r.tipo === 'sessione_live' ? 'sessione_live' : 'evento',
    modulo: typeof r.module_slug === 'string' ? r.module_slug : '',
    titolo: String(r.titolo ?? ''),
    tema: typeof r.tema === 'string' ? r.tema : 'web',
    inizioIso: String(r.inizio),
    durataMinuti: typeof r.durata_minuti === 'number' ? r.durata_minuti : 60,
    modalita: r.modalita === 'presenza' ? 'presenza' : 'online',
    piattaforma: typeof r.piattaforma === 'string' ? r.piattaforma : 'meet',
    linkCall: typeof privato?.call_link === 'string' ? privato.call_link : '',
    luogo: typeof r.luogo === 'string' ? r.luogo : '',
    postiTotali: typeof r.posti_totali === 'number' ? String(r.posti_totali) : '',
    descrizione: String(r.descrizione ?? ''),
    cosaPortare: cosaPortare.join('\n'),
    inEvidenza: r.in_evidenza === true,
  }

  const elencoModuli = (moduli.data ?? []).map((m) => ({ slug: String(m.slug), titolo: `${m.numero}. ${m.titolo}` }))

  return (
    <div className="pagina-scura mx-auto w-full max-w-3xl px-5 py-14">
      <Link href="/admin" className="font-mono text-sm text-brand underline underline-offset-4">
        ← Area admin
      </Link>
      <h1 className="mt-4 font-mono text-3xl font-bold break-words">{evento.titolo}</h1>
      <p className="mt-2 text-text/70">
        Chi si era già prenotata resta prenotata: qui cambia l’evento, non chi c’è.
      </p>

      <section className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <ModuloEvento moduli={elencoModuli} evento={evento} />
      </section>
    </div>
  )
}
