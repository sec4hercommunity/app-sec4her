'use client'

import Link from 'next/link'
import { createContext, useContext, useState, type FormEvent, type ReactNode } from 'react'
import { inviaFlag, inviaQuiz, type RispostaQuiz } from '@/app/(riservata)/lezioni/azioni'
import { LINK, PULSANTE_PRIMARIO, PULSANTE_SECONDARIO } from '@/components/ctf/stili'
import { useLezioni } from '@/components/lezioni/LezioniProvider'
import { IconaLucchetto } from '@/components/lezioni/Stato'
import { PulsanteCompletata } from '@/components/lezioni/StatoLezioneClient'
import {
  basiDaCompletare,
  idLezione,
  lezioneSbloccata,
  risposteNecessarie,
  type DomandaQuiz,
  type Lezione,
  type Modulo,
} from '@/lib/lezioni'

// Quiz e flag si verificano SUL SERVER (app/(riservata)/lezioni/azioni.ts). Qui dentro non esistono
// né la risposta giusta né la flag: questo componente gira nel browser, e tutto ciò che riceve è
// leggibile da chiunque. Da qui partono le risposte, torna indietro solo l'esito.
//
// Resta invece nel browser il fatto che una lezione risulti "completata" (LezioniProvider): è un
// promemoria, non un vantaggio, e si azzera al ricaricamento. Diventerà lesson_progress sul
// database nella seconda metà della fase B3.

type Corrente = { modulo: Modulo; lezione: Lezione; id: string }

const ContestoLezione = createContext<{ modulo: string; slug: string } | null>(null)

// Dice ai componenti dentro la lezione (es. il SimulatoreProxy) quale lezione è aperta.
export function LezioneCorrenteProvider({
  modulo,
  slug,
  children,
}: {
  modulo: string
  slug: string
  children: ReactNode
}) {
  return <ContestoLezione.Provider value={{ modulo, slug }}>{children}</ContestoLezione.Provider>
}

export function useLezioneCorrente(): (Corrente & { superata: boolean }) | null {
  const c = useContext(ContestoLezione)
  const { moduli, completate } = useLezioni()
  const modulo = moduli.find((m) => m.slug === c?.modulo)
  const lezione = modulo?.lezioni.find((l) => l.slug === c?.slug)
  if (!modulo || !lezione) return null
  const id = idLezione(modulo.slug, lezione.slug)
  return { modulo, lezione, id, superata: completate.has(id) }
}

// Se la lezione è ancora bloccata (prova della precedente non superata) mostra il lucchetto al posto del contenuto.
export function LezioneProtetta({ children }: { children: ReactNode }) {
  const c = useLezioneCorrente()
  const { completate, anteprima } = useLezioni()
  if (!c || lezioneSbloccata(c.modulo, c.lezione.slug, completate, anteprima)) return <>{children}</>

  const i = c.modulo.lezioni.findIndex((l) => l.slug === c.lezione.slug)
  const precedente = c.modulo.lezioni[i - 1]
  const perLeBasi = c.lezione.avanzata && basiDaCompletare(c.modulo, completate)
  return (
    <section className="mx-auto my-10 max-w-xl rounded-2xl border border-dashed border-white/20 px-6 py-10 text-center">
      <IconaLucchetto className="mx-auto h-8 w-8 text-text/50" />
      <h2 className="mt-4 font-mono text-xl font-bold text-text">
        Lezione bloccata{c.lezione.avanzata && <span className="text-[#f0b35b]"> · Avanzato</span>}
      </h2>
      <p className="mt-2 text-text/70">
        {perLeBasi
          ? 'Completa prima le basi del modulo: questa è una lezione avanzata.'
          : `Si sblocca quando ${precedente?.prova?.tipo === 'quiz' ? 'superi il quiz' : 'completi la prova'} della lezione precedente.`}
      </p>
      {perLeBasi ? (
        <Link href={`/lezioni/${c.modulo.slug}`} className={`${PULSANTE_PRIMARIO} mt-6`}>
          ← Torna al Modulo {c.modulo.numero}
        </Link>
      ) : (
        precedente && (
          <Link href={`/lezioni/${c.modulo.slug}/${precedente.slug}`} className={`${PULSANTE_PRIMARIO} mt-6`}>
            ← Vai a “{precedente.titolo}”
          </Link>
        )
      )}
    </section>
  )
}

function Superata({ xp, testo }: { xp: number; testo: string }) {
  return (
    <div role="status" className="rounded-xl border border-hack bg-hack/15 px-5 py-4">
      <p className="font-mono text-lg font-bold text-hack">✓ {testo}</p>
      {xp > 0 && <p className="mt-1 font-mono text-sm text-text">+{xp} XP · la lezione è completata</p>}
    </div>
  )
}

// ---------- Quiz ----------
function Quiz({ domande, soglia, corrente }: { domande: DomandaQuiz[]; soglia: number; corrente: Corrente }) {
  const { completate, segnaCompletata } = useLezioni()
  const [risposte, setRisposte] = useState<(number | null)[]>(() => domande.map(() => null))
  const [esito, setEsito] = useState<RispostaQuiz | null>(null)
  const [inviando, setInviando] = useState(false)
  const necessarie = risposteNecessarie({ soglia, domande })
  const superata = completate.has(corrente.id)
  const tutteRisposte = risposte.every((r) => r !== null)
  // Finché il server non ha risposto non si sa niente: nessun ✓ e nessun ✗ accanto alle domande.
  const corretto = esito?.ok ? esito.esito : null

  async function verifica(e: FormEvent) {
    e.preventDefault()
    if (!tutteRisposte || inviando) return
    setInviando(true)
    const risposta = await inviaQuiz(corrente.modulo.slug, corrente.lezione.slug, risposte)
    setEsito(risposta)
    setInviando(false)
    if (risposta.ok && risposta.esito.superato) segnaCompletata(corrente.id, true)
  }

  function riprova() {
    setRisposte(domande.map(() => null))
    setEsito(null)
  }

  return (
    <form onSubmit={verifica} noValidate>
      <p className="text-sm text-text/70">
        {domande.length} domande · per superarlo servono almeno <strong className="text-text">{necessarie}</strong>{' '}
        risposte giuste ({soglia}%).
      </p>
      <ol className="mt-6 space-y-6">
        {domande.map((d, i) => {
          const giusta = corretto?.esiti[i]
          return (
            <li key={d.domanda}>
              <fieldset disabled={Boolean(esito) || inviando}>
                <legend className="font-bold text-text">
                  <span className="font-mono text-hack">{i + 1}.</span> {d.domanda}
                </legend>
                <div className="mt-3 space-y-2">
                  {d.opzioni.map((o, j) => {
                    const scelta = risposte[i] === j
                    const colore = !corretto
                      ? scelta
                        ? 'border-brand bg-brand/20'
                        : 'border-white/10 hover:border-white/30'
                      : scelta
                        ? giusta
                          ? 'border-hack bg-hack/20'
                          : 'border-crimson bg-crimson/20'
                        : 'border-white/10 opacity-60'
                    return (
                      <label
                        key={o}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${colore}`}
                      >
                        <input
                          type="radio"
                          name={`domanda-${i}`}
                          checked={scelta}
                          onChange={() => setRisposte((r) => r.map((x, k) => (k === i ? j : x)))}
                          className="mt-0.5 accent-[#6d44e0]"
                        />
                        <span className="text-text/90">{o}</span>
                      </label>
                    )
                  })}
                </div>
                {corretto && (
                  <p className={`mt-2 text-sm ${giusta ? 'text-hack' : 'text-[#e0587f]'}`}>
                    {giusta ? '✓ Giusto. ' : '✗ Non è questa. '}
                    {esito?.ok && esito.spiegazioni[i] && <span className="text-text/75">{esito.spiegazioni[i]}</span>}
                  </p>
                )}
              </fieldset>
            </li>
          )
        })}
      </ol>

      <div className="mt-8 space-y-4" aria-live="polite">
        {!esito ? (
          <button type="submit" disabled={!tutteRisposte || inviando} className={`${PULSANTE_PRIMARIO} w-full sm:w-auto`}>
            {inviando ? 'Verifico…' : 'Verifica le risposte'}
          </button>
        ) : !esito.ok ? (
          <>
            <p role="alert" className="rounded-xl border border-crimson bg-crimson/15 px-5 py-4 font-mono text-text">
              ✗ {esito.messaggio}
            </p>
            <button type="button" onClick={riprova} className={PULSANTE_PRIMARIO}>
              Riprova
            </button>
          </>
        ) : esito.esito.superato ? (
          <>
            <Superata xp={esito.xp} testo={`Quiz superato: ${esito.esito.giuste}/${esito.esito.totale}`} />
            <button type="button" onClick={riprova} className={PULSANTE_SECONDARIO}>
              Rifai il quiz
            </button>
          </>
        ) : (
          <>
            <p role="status" className="rounded-xl border border-crimson bg-crimson/15 px-5 py-4 font-mono text-text">
              {esito.esito.giuste}/{esito.esito.totale}: ne servono almeno {necessarie}. Rileggi le spiegazioni e
              riprova, nessuna fretta.
            </p>
            <button type="button" onClick={riprova} className={PULSANTE_PRIMARIO}>
              Riprova
            </button>
          </>
        )}
        {superata && !esito && <Superata xp={corrente.lezione.xp} testo="Quiz già superato" />}
      </div>
    </form>
  )
}

// ---------- Flag ----------
function ProvaFlag({ corrente }: { corrente: Corrente }) {
  const { completate, segnaCompletata } = useLezioni()
  const [valore, setValore] = useState('')
  const [errore, setErrore] = useState('')
  const [suggerimento, setSuggerimento] = useState<string | null>(null)
  const [inviando, setInviando] = useState(false)
  const superata = completate.has(corrente.id)

  async function verifica(e: FormEvent) {
    e.preventDefault()
    if (inviando) return
    if (!valore.trim()) {
      setErrore('Incolla la flag.')
      return
    }
    setInviando(true)
    // La flag giusta non sta in questo file: la conosce solo il server.
    const risposta = await inviaFlag(corrente.modulo.slug, corrente.lezione.slug, valore)
    setInviando(false)

    if (!risposta.ok) {
      setErrore(risposta.messaggio)
      return
    }
    if (risposta.superato) {
      setErrore('')
      setSuggerimento(null)
      segnaCompletata(corrente.id, true)
      return
    }
    setErrore('Flag non corretta. Controlla di averla copiata tutta, parentesi comprese.')
    setSuggerimento(risposta.suggerimento)
  }

  if (superata) return <Superata xp={corrente.lezione.xp} testo="Flag corretta! Missione compiuta 🏴" />

  return (
    <form onSubmit={verifica} noValidate className="space-y-4">
      <label htmlFor="flag" className="block text-sm text-text/80">
        Incolla qui la flag che trovi nella risposta del server (formato{' '}
        <code className="font-mono text-hack">sec4her{'{…}'}</code>).
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="flag"
          value={valore}
          onChange={(e) => {
            setValore(e.target.value)
            setErrore('')
          }}
          placeholder="sec4her{...}"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={errore ? true : undefined}
          aria-describedby={errore ? 'flag-errore' : undefined}
          className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#07070c] px-4 py-2.5 font-mono text-sm text-text caret-hack outline-none focus:border-brand focus:ring-2 focus:ring-brand/40"
        />
        <button type="submit" disabled={inviando} className={PULSANTE_PRIMARIO}>
          {inviando ? 'Verifico…' : 'Verifica la flag'}
        </button>
      </div>
      {errore && (
        <p id="flag-errore" role="alert" className="font-mono text-sm text-[#e0587f]">
          ✗ {errore}
        </p>
      )}
      {suggerimento && (
        <p className="rounded-lg border border-brand/40 bg-brand/10 px-4 py-3 text-sm text-text/85">💡 {suggerimento}</p>
      )}
    </form>
  )
}

// Prova finale della lezione (dal frontmatter "prova"): quiz, flag, oppure "Segna come completata" se non c'è.
export default function ProvaLezione() {
  const c = useLezioneCorrente()
  if (!c) return null
  const prova = c.lezione.prova

  return (
    <section
      id="prova"
      aria-labelledby="titolo-prova"
      className="my-14 scroll-mt-28 rounded-3xl border border-brand/50 border-t-2 border-t-crimson bg-white/[0.04] px-5 py-8 sm:px-10"
    >
      <p className="font-mono text-xs font-bold tracking-[0.3em] text-hack">
        {prova?.tipo === 'quiz'
          ? '🧠 PROVA FINALE · QUIZ'
          : prova?.tipo === 'flag'
            ? '🏴 PROVA FINALE · FLAG'
            : '✓ FINE LEZIONE'}
      </p>
      <h2 id="titolo-prova" className="mt-2 font-mono text-2xl font-bold text-text">
        {prova?.tipo === 'quiz'
          ? 'Metti alla prova quello che hai capito'
          : prova?.tipo === 'flag'
            ? 'Trova la flag'
            : 'Finito?'}
      </h2>
      {c.lezione.xp > 0 && (
        <p className="mt-1 font-mono text-sm text-[#a98bff]">
          ⚡ {c.lezione.xp} XP
          {prova ? ' e lo sblocco della lezione successiva' : ''}
        </p>
      )}
      <div className="mt-6">
        {prova?.tipo === 'quiz' ? (
          <Quiz domande={prova.domande} soglia={prova.soglia} corrente={c} />
        ) : prova?.tipo === 'flag' ? (
          <ProvaFlag corrente={c} />
        ) : (
          <PulsanteCompletata modulo={c.modulo.slug} lezione={c.lezione.slug} />
        )}
      </div>
      {c.superata && <FineModuloOProssima corrente={c} />}
    </section>
  )
}

// Dopo aver superato la prova: link alla lezione successiva, oppure al percorso.
function FineModuloOProssima({ corrente }: { corrente: Corrente }) {
  const prossima = corrente.lezione.prossima
    ? corrente.modulo.lezioni.find((l) => l.slug === corrente.lezione.prossima)
    : undefined
  return (
    <p className="mt-6 font-mono text-sm">
      {prossima ? (
        <Link href={`/lezioni/${corrente.modulo.slug}/${prossima.slug}`} className={LINK}>
          🔓 Sbloccata: {prossima.titolo} →
        </Link>
      ) : (
        <Link href="/lezioni" className={LINK}>
          ← Torna al percorso
        </Link>
      )}
    </p>
  )
}
