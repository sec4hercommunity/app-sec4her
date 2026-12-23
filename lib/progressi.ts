import 'server-only'

import { vetrinaAttiva } from '@/config/vetrina'
import { utenteCorrente } from '@/lib/dal'
import { idLezione } from '@/lib/lezioni'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

// Le lezioni già completate da chi sta guardando, lette dal database.
//
// PERCHÉ ESISTE QUESTO FILE
// Fino a oggi i progressi vivevano nella memoria del browser: bastava ricaricare la pagina per
// tornare a zero. Chi completava tre lezioni la sera, la mattina dopo ripartiva da capo. Per una
// scuola è il difetto peggiore possibile: il percorso è tutto il senso del prodotto.
//
// Si legge SUL SERVER, dentro il layout della sezione, e si passa al browser come stato
// iniziale. La riga di un'altra persona non è raggiungibile: la policy RLS di lesson_progress
// lascia leggere solo le righe con user_id = auth.uid(). Il filtro "eq" qui sotto è una
// conferma, non la difesa.

export type Progressi = {
  completate: string[] // id "modulo/lezione"
}

const VUOTI: Progressi = { completate: [] }

export async function progressiUtente(): Promise<Progressi> {
  // Modalità vetrina (solo sviluppo, senza Supabase): nessun progresso salvato, si riparte da zero.
  if (vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()) return VUOTI

  const utente = await utenteCorrente()
  if (!utente) return VUOTI

  const supabase = await creaClientServer()
  const { data, error } = await supabase
    .from('lesson_progress')
    .select('lessons!inner(module_slug, slug)')
    .eq('user_id', utente.id)

  // Se la lettura fallisce non si rompe la pagina: si mostra il percorso da zero. È il
  // comportamento meno dannoso — al massimo una lezione risulta da rifare, e rifarla è
  // permesso; il contrario (sbloccare per errore) no.
  if (error || !data) return VUOTI

  const completate: string[] = []
  for (const riga of data) {
    // PostgREST annida la lezione collegata. A seconda della versione arriva come oggetto o
    // come elenco di uno: si accettano entrambe le forme invece di fidarsi di una sola.
    const l = riga.lessons as unknown
    const voce = (Array.isArray(l) ? l[0] : l) as { module_slug?: unknown; slug?: unknown } | null
    if (typeof voce?.module_slug === 'string' && typeof voce.slug === 'string') {
      completate.push(idLezione(voce.module_slug, voce.slug))
    }
  }

  return { completate }
}
