import 'server-only'

import Stripe from 'stripe'
import { configStripe } from './config'

// Il client di Stripe, per il server e basta.
//
// NON fissiamo una apiVersion a mano. Sembra il contrario della prudenza, e invece è prudenza:
// l'SDK porta con sé la versione dell'API su cui sono stati generati i suoi tipi TypeScript
// (oggi 2026-12-16). Scrivendone un'altra a mano, i tipi direbbero una cosa e il server di
// Stripe ne farebbe un'altra, e il compilatore non se ne accorgerebbe. Si cambia versione
// aggiornando il pacchetto, che è l'unico modo in cui tipi e realtà restano d'accordo.
let client: Stripe | null = null

export function stripe(): Stripe {
  if (client) return client
  const config = configStripe()
  if (!config) throw new Error('Stripe non è configurato: mancano STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET o STRIPE_PRICE_ID.')
  client = new Stripe(config.chiaveSegreta)
  return client
}
