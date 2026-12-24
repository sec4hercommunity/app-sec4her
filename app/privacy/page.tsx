import type { Metadata } from 'next'
import Link from 'next/link'
import Footer from '@/components/Footer'
import IntestazionePubblica from '@/components/IntestazionePubblica'
import { CONTATTI } from '@/config/sito'

export const metadata: Metadata = {
  title: 'Informativa privacy · Sec4Her',
  description: 'Quali dati raccoglie Sec4Her, perché, dove stanno e come cancellarli.',
}

// Informativa privacy — GDPR art. 13.
//
// È obbligatoria dal momento in cui si raccoglie anche solo un'email: non dal lancio, non dal
// primo pagamento. Dice chi tratta i dati, quali, perché, per quanto, chi altro li vede e come
// ci si oppone.
//
// ⚠️ DA COMPLETARE PRIMA DI PUBBLICARE: le parti marcate SOSTITUISCI vogliono dati che solo
// voi potete dare (chi è il titolare del trattamento, l'indirizzo, l'email di contatto). Non li
// inventiamo: un'informativa con dentro un nome sbagliato è peggio di nessuna informativa,
// perché dichiara il falso a chi si fida.

const EMAIL = CONTATTI.find((c) => c.icona === 'email')?.testo ?? 'info@sec4her.it'

function Sezione({ titolo, children }: { titolo: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-mono text-xl font-bold text-text">
        <span className="text-hack">&gt;</span> {titolo}
      </h2>
      <div className="mt-3 space-y-3 text-text/80">{children}</div>
    </section>
  )
}

function DaCompletare({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded bg-[#f0b35b]/20 px-1.5 py-0.5 font-mono text-sm text-[#f0b35b]">{children}</mark>
  )
}

export default function Privacy() {
  return (
    <div className="flex min-h-dvh flex-col bg-ink">
      <IntestazionePubblica />

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-14">
        <p className="font-mono text-xs font-bold tracking-[0.3em] text-hack">~/privacy</p>
        <h1 className="mt-2 font-mono text-3xl font-bold text-text sm:text-4xl">Informativa privacy</h1>
        <div className="mt-3 h-1 w-24 bg-crimson" />
        <p className="mt-5 text-text/70">
          Siamo una community di cybersecurity: sarebbe assurdo chiederti dei dati e non dirti con precisione che fine
          fanno. Qui c’è tutto, in italiano e senza formule.
        </p>

        <Sezione titolo="Chi tratta i tuoi dati">
          <p>
            Il titolare del trattamento è <DaCompletare>SOSTITUISCI: nome e forma giuridica</DaCompletare>, con sede in{' '}
            <DaCompletare>SOSTITUISCI: indirizzo</DaCompletare>. Per qualsiasi cosa riguardi i tuoi dati puoi scrivere
            a <span className="font-mono text-text">{EMAIL}</span>.
          </p>
        </Sezione>

        <Sezione titolo="Quali dati raccogliamo">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-text">Nome, cognome ed email</strong>, quando ti registri. Il nome e il cognome
              servono a farti riconoscere quando ti iscrivi a un evento o entri in un gruppo CTF.
            </li>
            <li>
              <strong className="text-text">La tua password</strong>, che <em>non vediamo mai</em>: la custodisce
              Supabase Auth in forma cifrata e irreversibile. Nessuna di noi può leggerla, nemmeno volendo. Per questo
              non te la chiederemo mai per email o su Discord: se qualcuno lo fa, non siamo noi.
            </li>
            <li>
              <strong className="text-text">Il tuo percorso di studio</strong>: quali lezioni hai completato, gli XP,
              i tentativi fatti nelle prove.
            </li>
            <li>
              <strong className="text-text">Le tue iscrizioni</strong> a eventi e gruppi CTF.
            </li>
          </ul>
          <p>
            Non usiamo cookie di profilazione e non c’è nessuno strumento di analisi che ti segua. I soli cookie sono
            quelli che tengono aperta la tua sessione: senza, dovresti rifare il login a ogni pagina.
          </p>
        </Sezione>

        <Sezione titolo="Perché li raccogliamo">
          <p>
            Per darti quello che ti sei iscritta a ricevere: un account, il percorso delle lezioni, la possibilità di
            prenotare un posto a un evento. La base giuridica è l’esecuzione del servizio che hai chiesto (art. 6.1.b
            del Regolamento). Non li usiamo per altro e non li vendiamo a nessuno.
          </p>
        </Sezione>

        <Sezione titolo="Chi altro li vede">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-text">Le altre socie</strong> vedono il tuo nome e l’iniziale del cognome se sei
              in un gruppo CTF. <strong className="text-text">La tua email non la vede nessuna</strong>: non è una
              scelta grafica, non esce proprio dal database.
            </li>
            <li>
              <strong className="text-text">Supabase</strong> (database e account) e <strong className="text-text">Vercel</strong>{' '}
              (il sito), come fornitori tecnici. Il database è in Irlanda, quindi dentro l’Unione Europea.
            </li>
          </ul>
        </Sezione>

        <Sezione titolo="Per quanto tempo">
          <p>
            Finché hai un account. Se lo cancelli spariscono subito, insieme a progressi e iscrizioni — non li
            teniamo “per sicurezza” da qualche parte.
          </p>
        </Sezione>

        <Sezione titolo="I tuoi diritti">
          <p>
            Puoi chiedere di vedere i tuoi dati, correggerli, cancellarli, limitarne l’uso o riceverne una copia
            (articoli 15-22 del Regolamento). Scrivi a <span className="font-mono text-text">{EMAIL}</span>.
          </p>
          <p>
            La cancellazione <strong className="text-text">puoi farla da sola e subito</strong>, senza chiedere
            permesso a nessuna: sta in fondo alla pagina{' '}
            <Link href="/profilo" className="text-brand underline underline-offset-4 hover:text-text">
              Il mio profilo
            </Link>
            . Andarsene dev’essere facile quanto iscriversi.
          </p>
          <p className="text-text/60">
            Se pensi che stiamo sbagliando puoi rivolgerti al Garante per la protezione dei dati personali
            (garanteprivacy.it).
          </p>
        </Sezione>

        <Sezione titolo="Se qualcosa va storto">
          <p>
            Se mai ci fosse una violazione dei dati, lo diremo: alle persone coinvolte e al Garante, nei tempi previsti
            (72 ore). Lo scriviamo qui perché è l’unico momento in cui prometterlo vale qualcosa — cioè prima.
          </p>
        </Sezione>

        <p className="mt-12 border-t border-white/10 pt-6 font-mono text-sm text-text/50">
          Ultimo aggiornamento: <DaCompletare>SOSTITUISCI: data di pubblicazione</DaCompletare>
        </p>
      </main>

      <Footer />
    </div>
  )
}
