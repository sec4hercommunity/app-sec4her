import Link from 'next/link'
import { PULSANTE_PRIMARIO, PULSANTE_SECONDARIO } from '@/components/ctf/stili'

// Il riquadro che prende il posto di una lezione riservata alle socie.
//
// La differenza che conta: questo NON è la lezione nascosta con un velo sopra. Il server non
// legge nemmeno il file della lezione, quindi nel codice della pagina non c'è niente da
// trovare — né guardando il sorgente, né col tasto destro, né con curl. È la stessa differenza
// fra nascondere e proteggere di cui parla la prima lezione del modulo 2.
//
// E la differenza di tono: si dice cosa c'è dietro e quanto costa, senza conti alla rovescia,
// senza "offerta in scadenza", senza far sentire in difetto chi non se lo può permettere.
export default function RiquadroSoloSocie({
  modulo,
  numeroModulo,
  titoloLezione,
  descrizione,
}: {
  modulo: string
  numeroModulo: number
  titoloLezione: string
  descrizione?: string
}) {
  return (
    <section className="mx-auto my-10 max-w-xl rounded-2xl border border-brand/50 bg-white/[0.04] px-6 py-10 text-center">
      <p className="font-mono text-xs font-bold tracking-[0.3em] text-hack">RISERVATA ALLE SOCIE</p>
      <h2 className="mt-4 font-mono text-xl font-bold text-text">{titoloLezione}</h2>

      {descrizione && <p className="mt-3 text-text/70">{descrizione}</p>}

      <p className="mt-4 text-text/70">
        Questa lezione fa parte del percorso completo. La membership tiene in piedi il progetto: i lab, le sessioni
        live e il tempo per scrivere le note.
      </p>

      <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link href="/membership" className={PULSANTE_PRIMARIO}>
          Scopri la membership
        </Link>
        <Link href={`/lezioni/${modulo}`} className={PULSANTE_SECONDARIO}>
          ← Modulo {numeroModulo}
        </Link>
      </div>

      <p className="mt-6 text-sm text-text/50">
        Se la quota è un problema vero, scrivici su Discord: si trova una soluzione. Nessuna resta fuori per i soldi.
      </p>
    </section>
  )
}
