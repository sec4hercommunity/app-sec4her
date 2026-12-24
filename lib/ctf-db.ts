import 'server-only'

import { FORMATI, LIVELLI } from '@/config/ctf'
import { vetrinaAttiva } from '@/config/vetrina'
import { CTF_INIZIALI, GRUPPI_INIZIALI } from '@/data/ctf-mock'
import { utenteCorrente } from '@/lib/dal'
import type { Ctf, Formato, Gruppo, Livello, Membro } from '@/lib/ctf'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

// CTF e gruppi letti dal database.
//
// I NOMI DELLE ALTRE, SENZA LE LORO EMAIL
// Le regole RLS di profiles lasciano leggere solo la propria riga, e deve restare così: in
// una community di donne nella sicurezza, l'elenco di chi c'è dentro è a sua volta un dato da
// proteggere. Per mostrare chi è in un gruppo si usa la vista ctf_membri, che espone il nome
// di battesimo più l'iniziale del cognome e NIENT'ALTRO. L'email non arriva mai nel browser:
// non è nascosta, proprio non esce dal database.
//
// Per questo un membro qui è identificato dall'id dell'account, non dall'email come prima.

export type CtfCaricati = {
  ctf: Ctf[]
  gruppi: Gruppo[]
  // true = stai guardando i dati finti di data/ctf-mock.ts, non il database.
  finti: boolean
}

const IN_SVILUPPO = process.env.NODE_ENV !== 'production'

const FINTI: CtfCaricati = { ctf: CTF_INIZIALI, gruppi: GRUPPI_INIZIALI, finti: true }
const VUOTI: CtfCaricati = { ctf: [], gruppi: [], finti: false }

function testo(v: unknown, max = 200): string {
  return typeof v === 'string' ? v.slice(0, max) : ''
}

function formato(v: unknown): Formato | null {
  return (FORMATI as readonly string[]).includes(v as string) ? (v as Formato) : null
}

function livello(v: unknown): Livello | null {
  return (LIVELLI as readonly string[]).includes(v as string) ? (v as Livello) : null
}

export async function caricaCtf(): Promise<CtfCaricati> {
  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) return FINTI

  const utente = await utenteCorrente()
  if (!utente) return VUOTI

  const supabase = await creaClientServer()
  const [righeCtf, righeGruppi, righeMembri] = await Promise.all([
    supabase.from('ctfs').select('id, nome, link_ctftime, inizio, fine, formato, livello, descrizione').order('inizio', { ascending: false }),
    supabase.from('ctf_groups').select('id, ctf_id, nome, nota').order('created_at'),
    supabase.from('ctf_membri').select('group_id, user_id, nome'),
  ])

  if (righeCtf.error || !righeCtf.data) return IN_SVILUPPO ? FINTI : VUOTI
  if (righeCtf.data.length === 0) return IN_SVILUPPO ? FINTI : VUOTI

  const ctf = righeCtf.data
    .map((r): Ctf | null => {
      const f = formato(r.formato)
      const l = livello(r.livello)
      if (!f || !l || typeof r.id !== 'string' || typeof r.inizio !== 'string' || typeof r.fine !== 'string') return null
      return {
        id: r.id,
        nome: testo(r.nome, 80),
        linkCtftime: testo(r.link_ctftime, 500),
        inizio: r.inizio,
        fine: r.fine,
        formato: f,
        livello: l,
        descrizione: testo(r.descrizione, 200),
      }
    })
    .filter((c): c is Ctf => c !== null)

  const membriPerGruppo = new Map<string, Membro[]>()
  for (const m of righeMembri.data ?? []) {
    if (typeof m.group_id !== 'string' || typeof m.user_id !== 'string') continue
    const elenco = membriPerGruppo.get(m.group_id) ?? []
    elenco.push({ id: m.user_id, nome: testo(m.nome, 80) || 'Socia' })
    membriPerGruppo.set(m.group_id, elenco)
  }

  const gruppi = (righeGruppi.data ?? [])
    .filter((g) => typeof g.id === 'string' && typeof g.ctf_id === 'string')
    .map(
      (g): Gruppo => ({
        id: g.id as string,
        ctfId: g.ctf_id as string,
        nome: testo(g.nome, 30),
        nota: testo(g.nota, 120),
        membri: membriPerGruppo.get(g.id as string) ?? [],
      }),
    )

  return { ctf, gruppi, finti: false }
}
