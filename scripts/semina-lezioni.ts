// Genera la migrazione SQL che carica moduli e lezioni nelle tabelle di Supabase.
//
//   npm run semina:lezioni
//
// PERCHÉ UN GENERATORE E NON UN FILE SQL SCRITTO A MANO
// I contenuti veri stanno nei file MDX (le note di Obsidian) e nei moduli di
// data/lezioni-mock.ts. Se il SQL si scrivesse a mano, da domani esisterebbero DUE verità:
// il titolo nel file e il titolo nel database, destinati a divergere al primo ritocco.
// Così invece la verità resta una sola — i file — e il SQL è una conseguenza che si
// rigenera con un comando.
//
// PERCHÉ USA IL CODICE DELL'APP
// Il frontmatter non lo interpreta questo script: lo interpretano leggiProva() e
// lezioneDaFrontmatter() di lib/lezioni.ts, le stesse funzioni che usa il sito. Se qui ci
// fosse una seconda lettura del frontmatter, una domanda scritta male potrebbe finire nel
// database con le risposte disallineate rispetto a quelle mostrate nella pagina: il quiz
// correggerebbe la domanda sbagliata.
//
// SULLA FLAG
// Nel SQL generato la flag compare in chiaro, perché è Postgres a doverne calcolare l'hash
// bcrypt (extensions.crypt). Non è una nuova esposizione: la flag sta già in chiaro nel file
// MDX dello stesso repository, e un file MDX è codice, visibile solo a founder e co-founder.
// Nel DATABASE invece finisce solo l'hash: nemmeno aprendo il database si risale alla flag.
// Il giorno in cui i contenuti arriveranno da fuori, la flag non dovrà più passare da git.

import fs from 'node:fs'
import path from 'node:path'
import { parse as parseYaml } from 'yaml'
import { MODULI_BASE } from '@/data/lezioni-mock'
import { leggiProva, lezioneDaFrontmatter, type SegretiProva } from '@/lib/lezioni'

const RADICE = process.cwd()
const CONTENUTI = path.join(RADICE, 'content', 'lezioni')
const MIGRAZIONI = path.join(RADICE, 'supabase', 'migrations')

/* -------------------------------------------------------------------------- */
/* Lettura dei file                                                            */
/* -------------------------------------------------------------------------- */

// Estrae il frontmatter (il blocco tra --- e --- in cima al file) e lo trasforma in oggetto.
function frontmatter(file: string): Record<string, unknown> {
  const testo = fs.readFileSync(file, 'utf8').replace(/^﻿/, '')
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(testo)
  if (!m) throw new Error(`${path.relative(RADICE, file)}: manca il frontmatter in cima al file`)
  const dati = parseYaml(m[1]) as unknown
  if (!dati || typeof dati !== 'object') throw new Error(`${path.relative(RADICE, file)}: frontmatter illeggibile`)
  return dati as Record<string, unknown>
}

function fileMdx(modulo: string): string[] {
  try {
    return fs
      .readdirSync(path.join(CONTENUTI, modulo))
      .filter((f) => f.endsWith('.mdx'))
      .sort()
  } catch {
    return []
  }
}

/* -------------------------------------------------------------------------- */
/* Scrittura del SQL                                                           */
/* -------------------------------------------------------------------------- */

// Una stringa per Postgres. Gli apici si raddoppiano: è l'unico modo corretto di farlo.
// null diventa la parola chiave null, non la stringa "null".
function sql(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'null'
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return `'${v.replace(/'/g, "''")}'`
}

// Un valore jsonb: si serializza in JSON e poi si passa come stringa con il cast.
function jsonb(v: unknown): string {
  return `${sql(JSON.stringify(v))}::jsonb`
}

/* -------------------------------------------------------------------------- */
/* Generazione                                                                 */
/* -------------------------------------------------------------------------- */

type Riga = { modulo: string; slug: string; titolo: string; segreti: SegretiProva | null }

function genera(): { sql: string; righe: Riga[] } {
  const parti: string[] = []
  const righe: Riga[] = []

  parti.push(`-- ============================================================================
-- Sec4Her · Caricamento di moduli e lezioni nelle tabelle
-- ============================================================================
-- FILE GENERATO: non modificarlo a mano.
--   Si rigenera con:  npm run semina:lezioni
--   La verità sta nei file MDX di content/lezioni/ e nei moduli di data/lezioni-mock.ts.
--
-- Si applica con:  npx supabase db push --remote
-- Riapplicarlo non fa danni: ogni istruzione aggiorna la riga se c'è già (upsert), e i
-- progressi delle utenti non vengono toccati da nessuna parte.
--
-- COSA CAMBIA PER CHI USA IL SITO
-- Finché queste tabelle erano vuote, la verifica delle prove passava dal frontmatter letto
-- sul server: sicura, ma senza freno sui tentativi e senza memoria dei progressi. Da qui in
-- avanti correggono verifica_quiz e verifica_flag dentro Postgres, che frenano a 10 tentativi
-- al minuto e assegnano gli XP una volta sola.
-- ============================================================================

begin;
`)

  /* ---- Moduli ---- */
  parti.push(`
-- ----------------------------------------------------------------------------
-- Moduli del percorso (la mappa è pubblica: si legge anche senza login)
-- ----------------------------------------------------------------------------`)

  for (const m of MODULI_BASE) {
    parti.push(`
insert into public.modules (slug, numero, titolo, sottotitolo, contenuto, approccio, descrizione, aperto)
values (${sql(m.slug)}, ${sql(m.numero)}, ${sql(m.titolo)}, ${sql(m.sottotitolo ?? null)},
        ${sql(m.contenuto)}, ${sql(m.approccio)}, ${sql(m.descrizione)}, ${sql(m.aperto)})
on conflict (slug) do update set
  numero = excluded.numero, titolo = excluded.titolo, sottotitolo = excluded.sottotitolo,
  contenuto = excluded.contenuto, approccio = excluded.approccio,
  descrizione = excluded.descrizione, aperto = excluded.aperto;`)
  }

  /* ---- Lezioni ---- */
  parti.push(`

-- ----------------------------------------------------------------------------
-- Lezioni: solo i METADATI. Il testo resta nei file MDX, serviti da Next.js.
-- ----------------------------------------------------------------------------`)

  let conPubblicate = 0

  for (const m of MODULI_BASE) {
    const nomi = fileMdx(m.slug)
    if (nomi.length === 0) continue

    parti.push(`\n-- Modulo ${m.numero} · ${m.titolo}`)

    for (const nome of nomi) {
      const slugFile = nome.slice(0, -'.mdx'.length)
      const raw = frontmatter(path.join(CONTENUTI, m.slug, nome))

      // Il frontmatter dichiara anche modulo e slug: se non combaciano col percorso del file,
      // qualcosa è stato copiato e non rinominato. Meglio fermarsi che caricare dati sbagliati.
      if (typeof raw.modulo === 'string' && raw.modulo !== m.slug) {
        throw new Error(`${m.slug}/${nome}: il frontmatter dice modulo "${raw.modulo}"`)
      }
      if (typeof raw.slug === 'string' && raw.slug !== slugFile) {
        throw new Error(`${m.slug}/${nome}: il frontmatter dice slug "${raw.slug}"`)
      }

      // Stessa lettura che fa il sito: niente seconda interpretazione del frontmatter.
      const lez = lezioneDaFrontmatter(raw, slugFile)
      const prova = leggiProva(raw.prova)
      const tipo = prova?.pubblica.tipo ?? 'nessuna'

      conPubblicate++
      righe.push({ modulo: m.slug, slug: lez.slug, titolo: lez.titolo, segreti: prova?.segreti ?? null })

      parti.push(`
insert into public.lessons
  (module_slug, slug, titolo, ordine, durata_minuti, xp, livello, avanzata, prova_tipo, prossima_slug, published_at)
values
  (${sql(m.slug)}, ${sql(lez.slug)}, ${sql(lez.titolo)}, ${sql(lez.ordine)},
   ${sql(lez.durataMinuti)}, ${sql(lez.xp)}, ${sql(lez.livello ?? null)}, ${sql(Boolean(lez.avanzata))},
   ${sql(tipo)}, ${sql(lez.prossima ?? null)}, now())
on conflict (module_slug, slug) do update set
  titolo = excluded.titolo, ordine = excluded.ordine, durata_minuti = excluded.durata_minuti,
  xp = excluded.xp, livello = excluded.livello, avanzata = excluded.avanzata,
  prova_tipo = excluded.prova_tipo, prossima_slug = excluded.prossima_slug,
  published_at = coalesce(public.lessons.published_at, excluded.published_at);`)

      /* ---- Domande del quiz (SENZA la risposta giusta) ---- */
      if (prova?.pubblica.tipo === 'quiz') {
        const domande = prova.pubblica.domande
        parti.push(`
-- ${domande.length} domande: testo e opzioni. Quale sia quella giusta NON sta in questa tabella.`)
        domande.forEach((d, i) => {
          parti.push(`
insert into public.quiz_questions (lesson_id, ordine, domanda, opzioni)
select id, ${i}, ${sql(d.domanda)}, ${jsonb(d.opzioni)}
from public.lessons where module_slug = ${sql(m.slug)} and slug = ${sql(lez.slug)}
on conflict (lesson_id, ordine) do update set
  domanda = excluded.domanda, opzioni = excluded.opzioni;`)
        })
        // Se una domanda viene tolta dal file, va tolta anche dal database.
        parti.push(`
delete from public.quiz_questions q
using public.lessons l
where q.lesson_id = l.id and l.module_slug = ${sql(m.slug)} and l.slug = ${sql(lez.slug)}
  and q.ordine >= ${domande.length};`)
      }

      /* ---- Le soluzioni: il forziere ---- */
      if (prova?.segreti.tipo === 'quiz') {
        const s = prova.segreti
        parti.push(`
-- Soluzioni: in una tabella che nessun ruolo del browser può leggere, nemmeno una colonna.
insert into public.lesson_secrets (lesson_id, soglia, risposte_corrette, spiegazioni)
select id, ${sql(s.soglia)}, ${jsonb(s.corrette)}, ${jsonb(s.spiegazioni)}
from public.lessons where module_slug = ${sql(m.slug)} and slug = ${sql(lez.slug)}
on conflict (lesson_id) do update set
  soglia = excluded.soglia, risposte_corrette = excluded.risposte_corrette,
  spiegazioni = excluded.spiegazioni, flag_hash = null, suggerimento = null;`)
      } else if (prova?.segreti.tipo === 'flag') {
        const s = prova.segreti
        parti.push(`
-- La flag NON si salva: si salva il suo hash bcrypt, calcolato qui da Postgres.
-- Dal database non si risale alla flag; il confronto lo fa verifica_flag ricalcolando l'hash.
insert into public.lesson_secrets (lesson_id, flag_hash, suggerimento)
select id, extensions.crypt(${sql(s.flag)}, extensions.gen_salt('bf', 10)), ${sql(s.suggerimento)}
from public.lessons where module_slug = ${sql(m.slug)} and slug = ${sql(lez.slug)}
on conflict (lesson_id) do update set
  flag_hash = excluded.flag_hash, suggerimento = excluded.suggerimento,
  risposte_corrette = null, spiegazioni = null;`)
      }
    }
  }

  parti.push(`

commit;

-- ============================================================================
-- Riepilogo di questo caricamento: ${MODULI_BASE.length} moduli, ${conPubblicate} lezioni.
-- ============================================================================`)

  return { sql: parti.join('\n'), righe }
}

/* -------------------------------------------------------------------------- */

function main() {
  const { sql: testo, righe } = genera()

  // Nome della migrazione: la data di oggi, nel formato che si aspetta la CLI di Supabase.
  const ora = new Date()
  const p = (n: number, l = 2) => String(n).padStart(l, '0')
  const stampo = `${ora.getFullYear()}${p(ora.getMonth() + 1)}${p(ora.getDate())}${p(ora.getHours())}${p(ora.getMinutes())}${p(ora.getSeconds())}`

  // Se esiste già una semina, si sovrascrive quella invece di accumularne una al giorno:
  // è un file rigenerabile, non la cronaca di un cambiamento.
  const esistente = fs.readdirSync(MIGRAZIONI).find((f) => f.endsWith('_semina_lezioni.sql'))
  const nome = esistente ?? `${stampo}_semina_lezioni.sql`
  fs.writeFileSync(path.join(MIGRAZIONI, nome), testo.replace(/\r?\n/g, '\n'), 'utf8')

  console.log(`Scritto supabase/migrations/${nome}`)
  console.log(`Moduli: ${MODULI_BASE.length} · Lezioni: ${righe.length}`)
  for (const r of righe) {
    const prova = r.segreti ? r.segreti.tipo : 'nessuna prova'
    const extra = r.segreti?.tipo === 'quiz' ? ` (${r.segreti.corrette.length} domande)` : ''
    console.log(`  ${r.modulo}/${r.slug} · ${prova}${extra}`)
  }
  console.log('\nApplicala con:  npx supabase db push --remote')
}

main()
