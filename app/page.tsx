import type { Metadata } from 'next'
import Link from 'next/link'
import Footer from '@/components/Footer'
import IconaDiscord from '@/components/IconaDiscord'
import IntestazionePubblica from '@/components/IntestazionePubblica'
import { CardInclinata, Rivela } from '@/components/home/Effetti'
import ReteViva from '@/components/home/ReteViva'
import { PILASTRI, PRINCIPI } from '@/components/home/contenuti'
import { LINK_ESTERNO, LINKS } from '@/config/links'
import { caricaCatalogo } from '@/lib/catalogo'

// LANDING · l'unica pagina aperta a chiunque, senza account.
//
// Fino al 22 dicembre "/" rimandava a /home, che è riservata: chi arrivava senza account
// vedeva solo la schermata di accesso. Un sito che chiede di entrare prima di dire cosa è
// non lo si può mandare a nessuno, ed era il deliverable della Fase 1 rimasto scoperto.
//
// Qui non c'è niente di riservato: dei moduli si mostrano titolo, stato e quante lezioni
// hanno — cioè quello che serve per capire se il percorso fa per te. Le prove delle lezioni
// non entrano in questa pagina (e, dal 22/12, non entrano in nessuna pagina).
// Chi è già entrata non la vede: proxy.ts la manda a /home.

export const metadata: Metadata = {
  title: 'Sec4Her · Hacking made simple. By women, for women.',
  description:
    'Community e academy di cybersecurity fatta da donne, per donne. Si parte da zero: lezioni guidate, lab veri, CTF in squadra, sessioni live. Nessuna deve più imparare da sola.',
  openGraph: {
    title: 'Sec4Her · HACK THE FUTURE',
    description: 'Hacking made simple. By women, for women. Community e academy di cybersecurity: si parte da zero.',
    locale: 'it_IT',
    type: 'website',
  },
}

export default async function Landing() {
  // Dal catalogo esce SOLO quello che si può mostrare a chiunque.
  const moduli = (await caricaCatalogo()).map((m) => ({
    numero: m.numero,
    slug: m.slug,
    titolo: m.titolo,
    contenuto: m.contenuto,
    aperto: m.aperto,
    lezioni: m.lezioni.length,
  }))
  const aperti = moduli.filter((m) => m.aperto)
  const lezioniPronte = aperti.reduce((somma, m) => somma + m.lezioni, 0)

  return (
    <div className="flex min-h-svh flex-col bg-ink text-text">
      <IntestazionePubblica />

      <main className="flex-1 overflow-x-clip">
        {/* 1 · Chi siamo, in dieci parole */}
        <section className="relative isolate flex min-h-[calc(100svh-4.5rem)] items-center">
          <div className="absolute inset-0 -z-10">
            <ReteViva />
            <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent md:via-ink/40" />
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink to-transparent" />
          </div>

          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="comparsa font-mono text-xs font-bold tracking-[0.3em] text-hack">
                ~/sec4her · community &amp; academy
              </p>
              {/* Niente effetto macchina da scrivere qui, al contrario della home riservata:
                  quello disegna il titolo da JavaScript, quindi nell'HTML l'h1 arriva VUOTO.
                  Su una pagina riservata non cambia niente, su una landing sì: è il titolo che
                  legge Google, che finisce nell'anteprima quando qualcuna incolla il link in
                  chat, e che vede chi ha una connessione lenta. Resta il cursore, che è
                  decorativo. */}
              <h1 className="mt-4 font-mono text-4xl leading-tight font-bold text-text sm:text-6xl">
                HACK THE FUTURE
                <span aria-hidden="true" className="cursor-blink text-hack">
                  _
                </span>
              </h1>
              <div className="mt-4 h-1 w-24 bg-crimson" />
              <p
                className="comparsa mt-6 font-mono text-lg font-bold text-brand sm:text-xl"
                style={{ animationDelay: '0.15s' }}
              >
                Hacking made simple. By women, for women.
              </p>
              <p
                className="comparsa mt-5 text-base leading-relaxed text-text/80 sm:text-lg"
                style={{ animationDelay: '0.25s' }}
              >
                <strong className="font-bold text-text">Made simple non vuol dire facile.</strong> Vuol dire reso
                accessibile: una guida, un metodo e uno spazio dove chiedere senza sentirsi fuori posto. Si parte da
                zero — da come funziona davvero il web — e si arriva ai bug veri, con i lab e una community accanto.
              </p>
              <p className="comparsa mt-3 text-base text-text/70" style={{ animationDelay: '0.3s' }}>
                Nessuna deve più imparare da sola.
              </p>

              <div className="comparsa mt-8 flex flex-wrap gap-3" style={{ animationDelay: '0.35s' }}>
                <Link
                  href="/registrati"
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand px-6 py-3 font-mono text-sm font-bold text-white transition hover:bg-brand/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  Crea il tuo account →
                </Link>
                <a
                  href={LINKS.discord}
                  {...LINK_ESTERNO}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 px-6 py-3 font-mono text-sm font-bold text-text transition hover:border-brand hover:bg-brand/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <IconaDiscord className="h-4 w-4" />
                  Entra nella community ↗
                </a>
              </div>

              <p className="comparsa mt-5 font-mono text-xs text-text/50" style={{ animationDelay: '0.45s' }}>
                Iscriversi è gratuito · {lezioniPronte} lezioni già online · la community vive su Discord
              </p>
            </div>
          </div>

          <a
            href="#percorso"
            aria-label="Scopri il percorso"
            className="scendi absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-xs text-text/50 hover:text-text"
          >
            scorri ↓
          </a>
        </section>

        {/* 2 · Il percorso */}
        <section id="percorso" className="relative scroll-mt-20 border-y border-white/5 bg-white/[0.02] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Rivela>
              <p className="font-mono text-xs font-bold tracking-[0.3em] text-hack">~/percorso</p>
              <h2 className="mt-2 font-mono text-3xl font-bold text-text sm:text-4xl">Da zero, step by step</h2>
              <p className="mt-4 max-w-2xl text-text/70">
                Sette moduli in fila: si comincia da come viaggia un messaggio in rete e si finisce sulle vulnerabilità
                vere. Chi ha già esperienza trova le lezioni avanzate dentro ogni modulo, senza rifare le basi.
              </p>
            </Rivela>

            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {moduli.map((m, i) => (
                <li key={m.slug}>
                  <Rivela ritardo={i * 80} className="h-full">
                    {/* Non è un link: le lezioni stanno dietro l'accesso. Meglio dire cosa c'è
                        che far sbattere una visitatrice contro una schermata di login. */}
                    <div
                      className={`flex h-full flex-col rounded-2xl border p-5 ${
                        m.aperto ? 'border-brand/40 bg-brand/10' : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <span className="flex items-center justify-between">
                        <span className={`font-mono text-3xl font-bold ${m.aperto ? 'text-brand' : 'text-text/30'}`}>
                          {String(m.numero).padStart(2, '0')}
                        </span>
                        <span className={`font-mono text-xs font-bold ${m.aperto ? 'text-hack' : 'text-text/40'}`}>
                          {m.aperto ? `● ${m.lezioni} lezioni` : '🔒 in arrivo'}
                        </span>
                      </span>
                      <span className="mt-3 font-mono font-bold text-text">{m.titolo}</span>
                      <span className="mt-1 text-sm text-text/60">{m.contenuto}</span>
                    </div>
                  </Rivela>
                </li>
              ))}
              <li>
                <Rivela ritardo={moduli.length * 80} className="h-full">
                  <div className="flex h-full flex-col justify-center rounded-2xl border border-dashed border-crimson/50 p-5">
                    <span className="font-mono text-xs font-bold tracking-widest text-crimson">TRAGUARDO</span>
                    <span className="mt-2 font-mono font-bold text-text">Skill + portfolio</span>
                    <span className="mt-1 text-sm text-text/60">
                      CTF giocati, bug trovati, una community al tuo fianco.
                    </span>
                  </div>
                </Rivela>
              </li>
            </ol>
          </div>
        </section>

        {/* 3 · Cosa trovi dentro */}
        <section id="dentro" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
          <Rivela className="text-center">
            <p className="font-mono text-xs font-bold tracking-[0.3em] text-hack">~/dentro</p>
            <h2 className="mt-2 font-mono text-3xl font-bold text-text sm:text-4xl">Non un corso. Un ecosistema.</h2>
            <p className="mx-auto mt-4 max-w-2xl text-text/70">
              Tutto gira intorno a una cosa sola: crescere insieme, senza doverci arrivare da sole.
            </p>
          </Rivela>

          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PILASTRI.map((p, i) => (
              <li key={p.id}>
                <Rivela ritardo={i * 70} className="h-full">
                  <div className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                    <span className="text-2xl" aria-hidden="true">
                      {p.icona}
                    </span>
                    <h3 className="mt-3 font-mono font-bold text-text">{p.titolo}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-text/65">{p.breve}</p>
                  </div>
                </Rivela>
              </li>
            ))}
          </ul>
        </section>

        {/* 4 · Il metodo */}
        <section id="metodo" className="scroll-mt-20 border-y border-white/5 bg-white/[0.02] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Rivela className="text-center">
              <p className="font-mono text-xs font-bold tracking-[0.3em] text-hack">~/metodo</p>
              <h2 className="mt-2 font-mono text-3xl font-bold text-text sm:text-4xl">Come si impara, qui dentro</h2>
              <p className="mx-auto mt-4 max-w-2xl text-text/70">
                Non competiamo sul <em>cosa</em> si insegna, ma sul <em>come</em>.
              </p>
            </Rivela>
            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PRINCIPI.map((p, i) => (
                <Rivela key={p.titolo} ritardo={i * 90} className="h-full">
                  <CardInclinata className="h-full rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                    <span className="font-mono text-2xl font-bold text-brand" aria-hidden="true">
                      {p.simbolo}
                    </span>
                    <h3 className="mt-4 font-mono text-lg font-bold text-text">{p.titolo}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-text/70">{p.testo}</p>
                  </CardInclinata>
                </Rivela>
              ))}
            </div>
          </div>
        </section>

        {/* 5 · L'invito */}
        <section id="vieni" className="relative isolate scroll-mt-20 overflow-hidden px-4 py-24 text-center sm:px-6">
          <div aria-hidden="true" className="aurora absolute inset-0 -z-10" />
          <Rivela>
            <p className="font-mono text-xs font-bold tracking-[0.3em] text-hack">~/vieni</p>
            <h2 className="mx-auto mt-3 max-w-3xl font-mono text-3xl leading-tight font-bold text-text sm:text-5xl">
              Una stanza piena di donne che amano questo mondo.
            </h2>
            <p className="mx-auto mt-6 max-w-xl text-text/75">
              Da community digitale ad academy, fino agli incontri dal vivo. Se stai pensando “non sono abbastanza
              tecnica per entrare”: è esattamente per te che esiste il modulo 1.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                href="/registrati"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand px-6 py-3 font-mono text-sm font-bold text-white transition hover:bg-brand/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Crea il tuo account →
              </Link>
              <a
                href={LINKS.discord}
                {...LINK_ESTERNO}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 px-6 py-3 font-mono text-sm font-bold text-text transition hover:border-brand hover:bg-brand/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <IconaDiscord className="h-4 w-4" />
                Prima dai un'occhiata su Discord ↗
              </a>
            </div>
            <p className="mt-6 font-mono text-xs text-text/50">
              Hai già un account?{' '}
              <Link href="/accedi" className="text-brand underline underline-offset-4 hover:text-text">
                Accedi
              </Link>
            </p>
          </Rivela>
        </section>
      </main>

      <Footer />
    </div>
  )
}
