'use server'

// CTF Groups: aggiungere un CTF, creare un gruppo, unirsi, uscire.
//
// I limiti — 5 gruppi per CTF, 5 persone per gruppo, un solo gruppo a testa per CTF — stavano
// in components/ctf/CtfProvider.tsx, cioè nel browser: bastava la console per scavalcarli.
// Ora sono regole del database, difese due volte: vincoli unici contro i doppioni simultanei,
// e funzioni che bloccano la riga prima di contare. Un vincolo unico non sa contare fino a 5;
// un conteggio da solo perde la corsa fra due clic nello stesso istante. Servono entrambi.

import { vetrinaAttiva } from '@/config/vetrina'
import { verificaProfilo } from '@/lib/dal'
import { NOTA_MAX, validaNomeGruppo, validaNuovoCtf, type DatiNuovoCtf } from '@/lib/ctf'
import { configSupabase } from '@/lib/supabase/config'
import { creaClientServer } from '@/lib/supabase/server'

export type RispostaCtf = { ok: true; id?: string } | { ok: false; messaggio: string }

const MESSAGGI: Record<string, string> = {
  non_autenticata: 'La sessione è scaduta: entra di nuovo e riprova.',
  dati_mancanti: 'Mancano dei dati obbligatori.',
  dati_non_validi: 'Mancano dei dati obbligatori, o non sono validi.',
  date_incoerenti: 'La data di fine deve essere dopo quella di inizio.',
  link_non_valido: 'Il link deve essere di ctftime.org.',
  nome_non_valido: 'Il nome del gruppo deve avere fra 2 e 30 caratteri.',
  ctf_inesistente: 'Questo CTF non esiste più.',
  ctf_concluso: 'Questo CTF è già finito: non si creano più gruppi.',
  troppi_gruppi: 'Questo CTF ha già il numero massimo di gruppi.',
  gia_in_un_gruppo: 'Sei già in un gruppo per questo CTF: esci da quello prima di cambiarne.',
  nome_gia_usato: 'C’è già un gruppo con questo nome in questo CTF.',
  gruppo_inesistente: 'Questo gruppo non esiste più.',
  gruppo_pieno: 'Il gruppo è pieno: qualcuna ha preso l’ultimo posto mentre guardavi.',
  non_eri_nel_gruppo: 'Non eri in questo gruppo.',
}

function messaggio(codice: unknown): string {
  return (typeof codice === 'string' && MESSAGGI[codice]) || 'Non è stato possibile completare l’operazione. Riprova.'
}

function senzaDatabase(): boolean {
  return vetrinaAttiva(Boolean(configSupabase())) || !configSupabase()
}

// Tutte le funzioni SQL rispondono con lo stesso formato: { errore } oppure il risultato.
async function chiama(nome: string, parametri: Record<string, unknown>): Promise<RispostaCtf> {
  const supabase = await creaClientServer()
  const { data, error } = await supabase.rpc(nome, parametri)
  if (error) return { ok: false, messaggio: 'Non è stato possibile completare l’operazione. Riprova.' }
  const esito = (data ?? {}) as Record<string, unknown>
  if (esito.errore) return { ok: false, messaggio: messaggio(esito.errore) }
  return { ok: true, id: typeof esito.id === 'string' ? esito.id : undefined }
}

export async function aggiungiCtf(dati: DatiNuovoCtf): Promise<RispostaCtf> {
  await verificaProfilo()
  if (senzaDatabase()) return { ok: true }

  // Le stesse regole del modulo, rifatte qui: quelle del browser si aggirano.
  const errori = validaNuovoCtf(dati)
  const primo = Object.values(errori).find(Boolean)
  if (primo) return { ok: false, messaggio: primo }

  return chiama('aggiungi_ctf', {
    p_nome: dati.nome,
    p_link: dati.linkCtftime,
    // L'input datetime-local dà un orario senza fuso: lo si interpreta come ora locale,
    // che è quella che la persona ha in mente mentre lo scrive.
    p_inizio: new Date(dati.inizio).toISOString(),
    p_fine: new Date(dati.fine).toISOString(),
    p_formato: dati.formato,
    p_livello: dati.livello,
    p_descrizione: dati.descrizione,
  })
}

export async function creaGruppo(ctfId: string, nome: string, nota: string): Promise<RispostaCtf> {
  await verificaProfilo()
  if (senzaDatabase()) return { ok: true }

  // Il controllo "nome già usato" qui non si fa: lo fa il database con un vincolo unico,
  // perché è l'unico posto che vede anche il gruppo creato un millesimo di secondo fa.
  const erroreNome = validaNomeGruppo(nome, [])
  if (erroreNome) return { ok: false, messaggio: erroreNome }
  if (nota.trim().length > NOTA_MAX) return { ok: false, messaggio: `La nota può avere al massimo ${NOTA_MAX} caratteri.` }

  return chiama('crea_gruppo', { p_ctf_id: ctfId, p_nome: nome, p_nota: nota })
}

export async function unisciti(gruppoId: string): Promise<RispostaCtf> {
  await verificaProfilo()
  if (senzaDatabase()) return { ok: true }
  return chiama('unisciti_gruppo', { p_group_id: gruppoId })
}

export async function esciDalGruppo(gruppoId: string): Promise<RispostaCtf> {
  await verificaProfilo()
  if (senzaDatabase()) return { ok: true }
  return chiama('esci_gruppo', { p_group_id: gruppoId })
}
