// Avviso: la sessione live che vedi non viene dal database.
//
// Stesso principio dell'avviso sugli eventi: finché nella tabella events non c'è nessuna riga con
// tipo "sessione_live", in SVILUPPO mostriamo quelle di esempio di data/lezioni-mock.ts per poter
// lavorare sulla grafica. Ma allora dev'essere scritto in pagina, altrimenti un giorno si pubblica
// un percorso con sessioni inventate e nessuna se ne accorge.
//
// In produzione non compare mai: là nessuna sessione vuol dire nessuna sessione.
export default function AvvisoSessioniFinte({ mostra }: { mostra: boolean }) {
  if (!mostra) return null

  return (
    <p role="status" className="mb-6 rounded-lg border border-[#f0b35b]/50 bg-[#f0b35b]/10 px-4 py-2.5 text-sm">
      <span className="font-mono font-bold text-[#f0b35b]">⚠️ Sessioni live finte</span>{' '}
      <span className="text-text/70">
        — nessuna riga “sessione_live” nel database: queste vengono da{' '}
        <code className="font-mono text-text/90">data/lezioni-mock.ts</code> e le prenotazioni non si salvano. Se ne
        crea una vera dall’area admin.
      </span>
    </p>
  )
}
