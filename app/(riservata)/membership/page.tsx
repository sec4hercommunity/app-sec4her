import type { Metadata } from 'next'
import Link from 'next/link'
import { verificaProfilo, type Membership } from '@/lib/dal'
import { pagamentiAttivi } from '@/lib/stripe/config'
import { creaClientServer } from '@/lib/supabase/server'
import { PulsanteDiventaSocia, PulsanteGestisci } from './PulsantiMembership'

export const metadata: Metadata = { title: 'Membership · Sec4Her' }

// Lo stato dell'abbonamento si legge dal DATABASE, non da quello che dice Stripe al ritorno dal
// pagamento. Al ritorno il browser passa da un indirizzo che chiunque può scriversi a mano:
// "?pagamento=ok" non prova niente, e infatti qui serve solo a scegliere una frase.

const DESCRIZIONE: Record<Membership, { titolo: string; testo: string; colore: string }> = {
  none: {
    titolo: 'Non sei ancora socia',
    testo:
      'Oggi tutte le lezioni sono aperte a chi ha un account: la membership non toglie niente a nessuna, tiene in piedi il progetto. Serve a pagare i lab, gli strumenti e il tempo per scrivere le note.',
    colore: 'text-text/70',
  },
  active: {
    titolo: 'Sei socia attiva',
    testo: 'Grazie: il tuo abbonamento è quello che tiene aperta la porta anche a chi arriva adesso.',
    colore: 'text-hack',
  },
  past_due: {
    titolo: 'Pagamento in sospeso',
    testo:
      'L’ultimo pagamento non è andato a buon fine — di solito è una carta scaduta. Stripe riproverà da solo, ma puoi sistemare la carta adesso e non pensarci più.',
    colore: 'text-[#f0b35b]',
  },
  canceled: {
    titolo: 'Abbonamento disdetto',
    testo: 'Resti nella community e il percorso di base è sempre tuo. Puoi tornare socia quando vuoi.',
    colore: 'text-text/70',
  },
}

function data(iso: string | null): string {
  if (!iso) return ''
  return new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
}

export default async function PaginaMembership({
  searchParams,
}: {
  searchParams: Promise<{ pagamento?: string }>
}) {
  const profilo = await verificaProfilo()
  const { pagamento } = await searchParams

  // L'abbonamento: la policy lascia vedere solo il proprio, quindi non c'è niente da filtrare
  // a mano oltre a quello che fa già il database.
  const supabase = await creaClientServer()
  const { data: abbonamento } = await supabase
    .from('subscriptions')
    .select('stato, periodo_fine, annulla_a_fine_periodo')
    .order('evento_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  const stato = DESCRIZIONE[profilo.membership]
  const attiva = profilo.membership === 'active'

  return (
    <div className="pagina-scura mx-auto w-full max-w-2xl px-5 py-14">
      <h1 className="font-mono text-3xl font-bold">Membership</h1>
      <p className="mt-2 text-text/70">Sostieni Sec4Her: è quello che tiene in piedi il percorso.</p>

      {/* Il ritorno dal pagamento. Lo diciamo senza esagerare: il pagamento lo conferma Stripe
          al nostro server con un messaggio firmato, e quel messaggio può metterci qualche
          secondo. Scrivere "sei socia!" prima di saperlo sarebbe una bugia a tempo. */}
      {pagamento === 'ok' && !attiva && (
        <div role="status" className="mt-6 rounded-xl border border-hack/50 bg-hack/10 px-4 py-4 text-sm">
          <p className="font-mono font-bold text-hack">Pagamento ricevuto da Stripe.</p>
          <p className="mt-1 text-text/80">
            Stiamo aspettando la conferma firmata: di solito arriva in pochi secondi. Ricarica fra poco — se dopo
            qualche minuto questa pagina non dice ancora “socia attiva”, scrivici e controlliamo noi.
          </p>
        </div>
      )}
      {pagamento === 'annullato' && (
        <div role="status" className="mt-6 rounded-xl border border-white/15 px-4 py-3 text-sm text-text/70">
          Pagamento annullato. Non è stato addebitato niente.
        </div>
      )}

      <section className="mt-8 rounded-xl border border-white/10 bg-white/[0.03] p-6">
        <p className={`font-mono text-xl font-bold ${stato.colore}`}>{stato.titolo}</p>
        <p className="mt-2 text-text/80">{stato.testo}</p>

        {abbonamento?.periodo_fine && (
          <p className="mt-4 font-mono text-sm text-text/60">
            {abbonamento.annulla_a_fine_periodo
              ? `Resti socia fino al ${data(abbonamento.periodo_fine)}, poi l’abbonamento si chiude.`
              : `Prossimo rinnovo: ${data(abbonamento.periodo_fine)}.`}
          </p>
        )}

        <div className="mt-6 space-y-6">
          {!attiva && <PulsanteDiventaSocia />}
          {(attiva || profilo.membership === 'past_due' || abbonamento) && <PulsanteGestisci />}
        </div>
      </section>

      {!pagamentiAttivi() && (
        <p className="mt-6 rounded-lg border border-[#f0b35b]/50 bg-[#f0b35b]/10 px-4 py-3 text-sm">
          <span className="font-mono font-bold text-[#f0b35b]">⚠️ Pagamenti non configurati</span>{' '}
          <span className="text-text/70">
            — mancano le chiavi di Stripe fra le variabili d’ambiente. I pulsanti qui sopra lo dicono invece di
            lasciare la pagina a metà. Istruzioni in <code className="font-mono">.env.example</code>.
          </span>
        </p>
      )}

      <p className="mt-8 text-sm text-text/50">
        Dubbi su cosa comprende? Scrivici su Discord, o guarda{' '}
        <Link href="/about" className="text-brand underline underline-offset-4">
          chi siamo
        </Link>
        . La membership si disdice in due clic e non chiediamo perché.
      </p>
    </div>
  )
}
