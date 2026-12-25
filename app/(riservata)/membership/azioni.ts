'use server'

// Diventare socia, e gestire l'abbonamento già attivo.
//
// QUELLO CHE QUESTO FILE NON FA, ed è il punto:
//   · non vede un numero di carta. Mai. La carta si scrive sulle pagine di Stripe, non sulle
//     nostre: è il motivo per cui si usa Checkout ospitato invece di un modulo nostro;
//   · non scrive la membership. Da qui si apre solo una sessione di pagamento. A dire "ha
//     pagato" è il webhook, dopo aver verificato la firma del messaggio di Stripe. Se fosse
//     questo file a scriverla, basterebbe tornare indietro dal pagamento al momento giusto;
//   · non tocca la chiave segreta di Supabase. Legge con la chiave pubblica, come tutto il
//     resto del sito, quindi passa dalle regole RLS come qualunque altra pagina.

import { redirect } from 'next/navigation'
import { verificaProfilo } from '@/lib/dal'
import { configStripe, pagamentiAttivi } from '@/lib/stripe/config'
import { stripe } from '@/lib/stripe/server'
import { urlSito } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

export type StatoMembership = { messaggio?: string }

const NON_ATTIVI =
  'I pagamenti non sono ancora configurati su questo sito. Riprova fra qualche giorno, o scrivici su Discord.'

// Il "customer" Stripe di chi sta guardando, se esiste già.
//
// Lo legge con la chiave pubblica: l'RLS lascia vedere solo la propria riga, quindi anche
// volendo non si può chiedere il cliente di un'altra. E SCRIVERLO non si può affatto: quella
// colonna è vietata in scrittura al browser dal 13/12, e deve restarlo — chi potesse scriverla
// potrebbe puntare il proprio profilo all'abbonamento di qualcun altro.
async function clienteEsistente(idUtente: string): Promise<string | null> {
  const supabase = await creaClientServer()
  const { data } = await supabase.from('profiles').select('stripe_customer_id').eq('id', idUtente).maybeSingle()
  const id = data?.stripe_customer_id
  return typeof id === 'string' && id ? id : null
}

export async function vaiAlCheckout(_prima: StatoMembership, _dati: FormData): Promise<StatoMembership> {
  const profilo = await verificaProfilo()
  if (!pagamentiAttivi()) return { messaggio: NON_ATTIVI }
  const config = configStripe()
  if (!config) return { messaggio: NON_ATTIVI }

  // Già socia: non si apre un secondo abbonamento. Senza questo controllo, due clic distratti
  // diventano due addebiti al mese, e la persona se ne accorge dall'estratto conto.
  if (profilo.membership === 'active') {
    return { messaggio: 'Risulti già socia attiva. Se non è così, scrivici: lo sistemiamo noi.' }
  }

  const cliente = await clienteEsistente(profilo.id)
  let indirizzo: string | null = null

  try {
    const sessione = await stripe().checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: config.prezzoId, quantity: 1 }],
      // Chi è: lo diciamo noi, dal server, leggendolo dalla sessione verificata. È questo che
      // permette al webhook di sapere a chi assegnare l'abbonamento senza fidarsi di niente
      // che arrivi dal browser.
      client_reference_id: profilo.id,
      // Se un cliente Stripe esiste già si riusa, altrimenti lo crea Stripe partendo
      // dall'email. Senza, ogni pagamento creerebbe una persona nuova per Stripe, e lo
      // storico degli abbonamenti si spezzerebbe in tanti pezzi scollegati.
      ...(cliente ? { customer: cliente } : { customer_email: profilo.email }),
      // L'id dell'utente anche nei metadati dell'abbonamento: serve il giorno in cui un
      // evento arriva senza passare da una sessione di Checkout.
      subscription_data: { metadata: { user_id: profilo.id } },
      success_url: `${urlSito()}/membership?pagamento=ok`,
      cancel_url: `${urlSito()}/membership?pagamento=annullato`,
      allow_promotion_codes: true,
    })
    indirizzo = sessione.url
  } catch {
    // L'errore di Stripe non si mostra così com'è: può contenere identificativi interni.
    return { messaggio: 'Non è stato possibile aprire il pagamento. Riprova fra poco.' }
  }

  if (!indirizzo) return { messaggio: 'Non è stato possibile aprire il pagamento. Riprova fra poco.' }

  // redirect() lancia un'eccezione per sua natura: va fuori dal try, altrimenti il catch qui
  // sopra la scambierebbe per un errore di Stripe e la persona resterebbe ferma sulla pagina.
  redirect(indirizzo)
}

// "Gestisci abbonamento": manda al portale di Stripe, dove si cambia carta, si scarica una
// ricevuta e si disdice. Disdire deve essere facile quanto iscriversi — vale per l'account
// (GDPR art. 17) e vale per i soldi.
export async function gestisciAbbonamento(_prima: StatoMembership, _dati: FormData): Promise<StatoMembership> {
  const profilo = await verificaProfilo()
  if (!pagamentiAttivi()) return { messaggio: NON_ATTIVI }

  const cliente = await clienteEsistente(profilo.id)
  if (!cliente) return { messaggio: 'Non risulta nessun abbonamento da gestire.' }

  let indirizzo: string | null = null
  try {
    const sessione = await stripe().billingPortal.sessions.create({
      customer: cliente,
      return_url: `${urlSito()}/membership`,
    })
    indirizzo = sessione.url
  } catch {
    return { messaggio: 'Non è stato possibile aprire la gestione dell’abbonamento. Riprova fra poco.' }
  }

  if (!indirizzo) return { messaggio: 'Non è stato possibile aprire la gestione dell’abbonamento. Riprova fra poco.' }
  redirect(indirizzo)
}
