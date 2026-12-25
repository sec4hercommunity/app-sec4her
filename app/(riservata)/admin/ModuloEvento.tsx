'use client'

import { useActionState, useState } from 'react'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import Pulsante from '@/components/Pulsante'
import { DESCRIZIONE_EVENTO_MAX, PIATTAFORME, TEMI } from '@/lib/eventi'
import { creaEvento, type StatoAdmin } from './azioni'

// Modulo per pubblicare un evento. Mostra e basta: a decidere se l'evento si crea è la Server
// Action, che rifà gli stessi controlli — qui servono solo a dire subito cosa manca.

const ETICHETTA = 'mb-1.5 block font-mono text-sm font-bold text-text/80'
const SELEZIONE =
  'w-full rounded-lg border border-white/15 bg-ink/80 px-4 py-3 text-text outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/40'

function Errore({ testo }: { testo?: string }) {
  if (!testo) return null
  return (
    <p role="alert" className="mt-1.5 text-sm text-[#e0587f]">
      {testo}
    </p>
  )
}

// moduli = gli slug e i titoli dei moduli del percorso, letti dal database dalla pagina: una
// sessione live si attacca a un modulo, e lo slug dev'essere uno di quelli veri.
export default function ModuloEvento({ moduli }: { moduli: { slug: string; titolo: string }[] }) {
  const [stato, azione, inCorso] = useActionState<StatoAdmin, FormData>(creaEvento, {})
  // La modalità cambia quali campi hanno senso: online vuole la piattaforma, in presenza il luogo.
  const [modalita, setModalita] = useState<'online' | 'presenza'>('online')
  // Evento della pagina Eventi, oppure sessione live di un modulo del percorso: stessa tabella.
  const [tipo, setTipo] = useState<'evento' | 'sessione_live'>('evento')

  return (
    <form action={azione} className="space-y-5">
      {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
      {stato.fatto && <Avviso tipo="ok">{stato.fatto} ✅</Avviso>}

      <fieldset>
        <legend className={ETICHETTA}>Che cosa stai creando</legend>
        <div className="flex flex-wrap gap-6 font-mono text-sm">
          {(
            [
              ['evento', 'Evento (pagina Eventi)'],
              ['sessione_live', 'Sessione live (di un modulo)'],
            ] as const
          ).map(([valore, nome]) => (
            <label key={valore} className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="tipo"
                value={valore}
                checked={tipo === valore}
                onChange={() => setTipo(valore)}
                className="accent-[#6D44E0]"
              />
              {nome}
            </label>
          ))}
        </div>
        <Errore testo={stato.errori?.tipo} />
      </fieldset>

      {tipo === 'sessione_live' && (
        <div>
          <label htmlFor="modulo" className={ETICHETTA}>
            Modulo del percorso
          </label>
          {moduli.length === 0 ? (
            <p className="text-sm text-text/60">
              Nessun modulo nel database: caricali con <code className="font-mono">npm run semina:lezioni</code>.
            </p>
          ) : (
            <select id="modulo" name="modulo" defaultValue={moduli[0]?.slug} className={SELEZIONE}>
              {moduli.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.titolo}
                </option>
              ))}
            </select>
          )}
          <Errore testo={stato.errori?.modulo} />
          <p className="mt-1.5 text-sm text-text/50">
            Comparirà in cima al percorso del modulo e nelle sue lezioni.
          </p>
        </div>
      )}

      <Campo
        id="titolo"
        etichetta="Titolo"
        required
        maxLength={140}
        placeholder="Workshop: intercettare il traffico HTTP"
        errore={stato.errori?.titolo}
      />

      <div>
        <label htmlFor="tema" className={ETICHETTA}>
          Tema
        </label>
        <select id="tema" name="tema" defaultValue="web" className={SELEZIONE}>
          {Object.entries(TEMI).map(([valore, nome]) => (
            <option key={valore} value={valore}>
              {nome}
            </option>
          ))}
        </select>
        <Errore testo={stato.errori?.tema} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id="inizio" etichetta="Inizio" type="datetime-local" required errore={stato.errori?.inizio} />
        <Campo
          id="durataMinuti"
          etichetta="Durata (minuti)"
          type="number"
          min={5}
          max={1440}
          step={5}
          defaultValue={90}
          required
          errore={stato.errori?.durataMinuti}
        />
      </div>

      <fieldset>
        <legend className={ETICHETTA}>Modalità</legend>
        <div className="flex gap-6 font-mono text-sm">
          {(['online', 'presenza'] as const).map((m) => (
            <label key={m} className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="modalita"
                value={m}
                checked={modalita === m}
                onChange={() => setModalita(m)}
                className="accent-[#6D44E0]"
              />
              {m === 'online' ? 'Online' : 'In presenza'}
            </label>
          ))}
        </div>
        <Errore testo={stato.errori?.modalita} />
      </fieldset>

      {modalita === 'online' ? (
        <>
          <div>
            <label htmlFor="piattaforma" className={ETICHETTA}>
              Piattaforma
            </label>
            <select id="piattaforma" name="piattaforma" defaultValue="meet" className={SELEZIONE}>
              {Object.entries(PIATTAFORME).map(([valore, nome]) => (
                <option key={valore} value={valore}>
                  {nome}
                </option>
              ))}
            </select>
            <Errore testo={stato.errori?.piattaforma} />
          </div>
          <div>
            <Campo
              id="linkCall"
              etichetta="Link della call (si può aggiungere dopo)"
              type="url"
              inputMode="url"
              placeholder="https://meet.google.com/..."
              errore={stato.errori?.linkCall}
            />
            {/* Non è un dettaglio grafico: il link finisce in una tabella a parte, che il database
                apre solo a chi è iscritta. Nasconderlo nella pagina non sarebbe servito a niente. */}
            <p className="mt-1.5 text-sm text-text/50">Il database lo mostrerà solo a chi si è iscritta.</p>
          </div>
        </>
      ) : (
        <Campo
          id="luogo"
          etichetta="Luogo"
          required
          maxLength={200}
          placeholder="Napoli, via … (indicazioni nella descrizione)"
          errore={stato.errori?.luogo}
        />
      )}

      <Campo
        id="postiTotali"
        etichetta="Posti (vuoto = illimitati)"
        type="number"
        min={1}
        placeholder=""
        errore={stato.errori?.postiTotali}
      />

      <div>
        <label htmlFor="descrizione" className={ETICHETTA}>
          Descrizione
        </label>
        <textarea
          id="descrizione"
          name="descrizione"
          rows={5}
          maxLength={DESCRIZIONE_EVENTO_MAX}
          className={SELEZIONE}
          placeholder="Che cosa si fa, per chi è, che cosa si porta a casa."
        />
        <Errore testo={stato.errori?.descrizione} />
      </div>

      <div>
        <label htmlFor="cosaPortare" className={ETICHETTA}>
          Cosa portare (una cosa per riga)
        </label>
        <textarea
          id="cosaPortare"
          name="cosaPortare"
          rows={3}
          className={SELEZIONE}
          placeholder={'Portatile\nBurp Suite installato'}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2 font-mono text-sm">
        <input type="checkbox" name="inEvidenza" className="accent-[#6D44E0]" />
        In evidenza nella pagina Eventi
      </label>

      <Pulsante disabled={inCorso}>
        {inCorso ? 'Pubblicazione…' : tipo === 'sessione_live' ? 'Pubblica sessione live' : 'Pubblica evento'}
      </Pulsante>
    </form>
  )
}
