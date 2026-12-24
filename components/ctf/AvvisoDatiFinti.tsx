// Avviso: i CTF che stai guardando non vengono dal database.
//
// Stessa logica della pagina Eventi: finché la tabella ctfs è vuota, in SVILUPPO si mostrano i
// dati di esempio per poter lavorare sulla grafica, ma scritto in chiaro. In produzione questo
// caso non esiste (lib/ctf-db.ts): là una tabella vuota resta una pagina vuota.
export default function AvvisoDatiFinti({ mostra }: { mostra: boolean }) {
  if (!mostra) return null

  return (
    <div role="status" className="mb-8 rounded-xl border border-[#f0b35b]/60 bg-[#f0b35b]/10 px-4 py-3">
      <p className="font-mono text-sm font-bold text-[#f0b35b]">⚠️ CTF finti · la tabella del database è vuota</p>
      <p className="mt-1 text-sm text-text/70">
        Stai vedendo i dati di esempio di <code className="font-mono text-text/90">data/ctf-mock.ts</code>: gruppi e
        iscrizioni restano nella memoria del browser e spariscono ricaricando. Appena un CTF vero entra nella tabella{' '}
        <code className="font-mono text-text/90">ctfs</code>, questo avviso sparisce da solo.
      </p>
    </div>
  )
}
