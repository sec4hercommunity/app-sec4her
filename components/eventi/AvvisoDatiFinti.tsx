// Avviso: quello che stai guardando non viene dal database.
//
// Serve a non confondere "la pagina funziona" con "ci sono eventi veri". Finché la tabella
// events è vuota, in SVILUPPO mostriamo i dati finti di data/eventi-mock.ts per poter lavorare
// sulla grafica — ma allora deve essere scritto in pagina, grande, altrimenti un giorno si
// pubblica un sito pieno di eventi inventati senza che nessuna se ne accorga.
//
// In produzione questo caso non esiste: là una tabella vuota resta una pagina vuota
// (lib/eventi-db.ts), perché un evento inventato è molto peggio di nessun evento.
export default function AvvisoDatiFinti({ mostra }: { mostra: boolean }) {
  if (!mostra) return null

  return (
    <div role="status" className="mb-8 rounded-xl border border-[#f0b35b]/60 bg-[#f0b35b]/10 px-4 py-3">
      <p className="font-mono text-sm font-bold text-[#f0b35b]">⚠️ Eventi finti · la tabella del database è vuota</p>
      <p className="mt-1 text-sm text-text/70">
        Stai vedendo i dati di esempio di <code className="font-mono text-text/90">data/eventi-mock.ts</code>: le
        iscrizioni restano nella memoria del browser e spariscono ricaricando. Appena un evento vero entra nella
        tabella <code className="font-mono text-text/90">events</code>, questo avviso sparisce da solo. In produzione
        non compare mai: là una tabella vuota resta una pagina vuota.
      </p>
    </div>
  )
}
