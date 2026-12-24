import AvvisoDatiFinti from '@/components/eventi/AvvisoDatiFinti'
import PaginaEventi from '@/components/eventi/PaginaEventi'
import { caricaEventi } from '@/lib/eventi-db'

// Gli eventi si leggono SUL SERVER e si passano alla pagina già pronti.
//
// Non è solo ordine: il link della call di un evento arriva solo se chi guarda è davvero
// iscritta, perché è il database a filtrarlo (policy su event_private). Leggendo qui, per
// chi non è iscritta quel link non esiste proprio nella pagina — non c'è niente da nascondere
// nell'HTML, ed è una cosa diversa dal nasconderlo.
export default async function Eventi() {
  const dati = await caricaEventi()
  return (
    <>
      <AvvisoDatiFinti mostra={dati.finti} />
      <PaginaEventi dati={dati} />
    </>
  )
}
