'use client'

import { useRouter } from 'next/navigation'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import * as azioni from '@/app/(riservata)/ctf/azioni'
import { useUtente } from '@/auth/contesto'
import type { CtfCaricati } from '@/lib/ctf-db'
import { nomeDaEmail, nuovoId, type Ctf, type DatiNuovoCtf, type Gruppo, type Membro } from '@/lib/ctf'

type StatoCtfGroups = {
  ctf: Ctf[]
  gruppi: Gruppo[]
  utenteAttuale: Membro | null
  aggiungiCtf: (dati: DatiNuovoCtf) => Promise<Ctf | null>
  creaGruppo: (ctfId: string, nome: string, nota: string) => Promise<boolean>
  unisciti: (gruppoId: string) => Promise<boolean>
  esciDalGruppo: (gruppoId: string) => Promise<boolean>
  errore: string
  inCorso: boolean
}

const CtfContext = createContext<StatoCtfGroups | null>(null)

export function useCtf(): StatoCtfGroups {
  const valore = useContext(CtfContext)
  if (!valore) throw new Error('useCtf va usato dentro <CtfProvider>')
  return valore
}

// Il gruppo dell'utente per un certo CTF (al massimo uno).
// Si confronta l'ID dell'account, non l'email: l'email delle altre non arriva mai nel browser,
// perché la vista ctf_membri non la espone. Vedi la migrazione del 25/12.
export function gruppoDellUtente(gruppi: Gruppo[], ctfId: string, idUtente: string | undefined): Gruppo | undefined {
  if (!idUtente) return undefined
  return gruppi.find((g) => g.ctfId === ctfId && g.membri.some((m) => m.id === idUtente))
}

// Stato della sezione CTF Groups.
//
// CTF e gruppi arrivano dal SERVER (lib/ctf-db.ts). I limiti — 5 gruppi per CTF, 5 persone per
// gruppo, un solo gruppo a testa — non si controllano più qui: stavano nel browser, cioè nel
// posto che chiunque può riscrivere dalla console. Ora li fa valere il database, e questo file
// si limita a mostrare il risultato e a rimettere a posto la pagina se il server dice di no.
export default function CtfProvider({ dati, children }: { dati: CtfCaricati; children: ReactNode }) {
  const router = useRouter()
  const utente = useUtente()
  const [ctf, setCtf] = useState<Ctf[]>(dati.ctf)
  const [gruppi, setGruppi] = useState<Gruppo[]>(dati.gruppi)
  const [errore, setErrore] = useState('')
  const [inCorso, setInCorso] = useState(false)

  // Quando il server rilegge i dati (router.refresh, o un cambio di pagina) la copia locale si
  // riallinea: è il server ad avere ragione, sempre.
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setCtf(dati.ctf)
    // oxlint-disable-next-line react/set-state-in-effect
    setGruppi(dati.gruppi)
  }, [dati])

  const nomeCompleto = `${utente.nome} ${utente.cognome}`.trim()
  const utenteAttuale: Membro = { id: utente.id, nome: nomeCompleto || nomeDaEmail(utente.email) }

  // Avvia un'operazione sul server; se va male rimette la pagina com'era e mostra il perché.
  async function esegui(azione: () => Promise<azioni.RispostaCtf>, annulla: () => void): Promise<boolean> {
    if (inCorso) return false
    setInCorso(true)
    setErrore('')
    const risposta = await azione()
    setInCorso(false)
    if (!risposta.ok) {
      annulla()
      setErrore(risposta.messaggio)
      return false
    }
    if (!dati.finti) router.refresh()
    return true
  }

  async function aggiungiCtf(d: DatiNuovoCtf): Promise<Ctf | null> {
    const nuovo: Ctf = {
      id: nuovoId(d.nome),
      nome: d.nome.trim(),
      linkCtftime: d.linkCtftime.trim(),
      inizio: new Date(d.inizio).toISOString(),
      fine: new Date(d.fine).toISOString(),
      formato: d.formato as Ctf['formato'],
      livello: d.livello as Ctf['livello'],
      descrizione: d.descrizione.trim(),
    }
    setCtf((lista) => [nuovo, ...lista])

    const ok = await esegui(
      () => azioni.aggiungiCtf(d),
      () => setCtf((lista) => lista.filter((c) => c.id !== nuovo.id)),
    )
    return ok ? nuovo : null
  }

  async function creaGruppo(ctfId: string, nome: string, nota: string): Promise<boolean> {
    const provvisorio: Gruppo = {
      id: nuovoId(nome),
      ctfId,
      nome: nome.trim(),
      nota: nota.trim(),
      membri: [utenteAttuale],
    }
    setGruppi((lista) => [...lista, provvisorio])

    return esegui(
      () => azioni.creaGruppo(ctfId, nome, nota),
      () => setGruppi((lista) => lista.filter((g) => g.id !== provvisorio.id)),
    )
  }

  async function unisciti(gruppoId: string): Promise<boolean> {
    const prima = gruppi
    setGruppi((lista) =>
      lista.map((g) => (g.id === gruppoId ? { ...g, membri: [...g.membri, utenteAttuale] } : g)),
    )
    return esegui(
      () => azioni.unisciti(gruppoId),
      () => setGruppi(prima),
    )
  }

  async function esciDalGruppo(gruppoId: string): Promise<boolean> {
    const prima = gruppi
    setGruppi((lista) =>
      lista
        .map((g) => (g.id === gruppoId ? { ...g, membri: g.membri.filter((m) => m.id !== utenteAttuale.id) } : g))
        // Un gruppo rimasto senza nessuna viene eliminato, così libera il posto: è la stessa
        // cosa che fa esci_gruppo dentro il database.
        .filter((g) => g.membri.length > 0),
    )
    return esegui(
      () => azioni.esciDalGruppo(gruppoId),
      () => setGruppi(prima),
    )
  }

  return (
    <CtfContext.Provider
      value={{ ctf, gruppi, utenteAttuale, aggiungiCtf, creaGruppo, unisciti, esciDalGruppo, errore, inCorso }}
    >
      {errore && (
        <p
          role="alert"
          className="mb-6 rounded-xl border border-crimson bg-crimson/15 px-4 py-3 font-mono text-sm text-text"
        >
          {errore}
        </p>
      )}
      {children}
    </CtfContext.Provider>
  )
}
