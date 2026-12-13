'use client'

import { impostaNuovaPassword } from '@/auth/azioni'
import { useModulo } from '@/auth/useModulo'
import AuthLayout from '@/components/AuthLayout'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import Pulsante from '@/components/Pulsante'
import { PASSWORD_MIN, validaConferma, validaPassword } from '@/lib/validazione'

// Nuova password: ci si arriva dal link dell'email "Password dimenticata" (che apre una sessione temporanea)
// oppure da loggate. Senza sessione proxy.ts manda ad Accedi.
export default function NuovaPassword() {
  const { valori, aggiorna, onSubmit, errore, stato, inCorso } = useModulo(
    impostaNuovaPassword,
    { password: '', conferma: '' },
    (v) => ({ password: validaPassword(v.password), conferma: validaConferma(v.password, v.conferma) }),
  )

  return (
    <AuthLayout titolo="Nuova password" sottotitolo="Scegline una che non usi da nessun'altra parte.">
      {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <Campo
          id="password"
          etichetta="Nuova password"
          type="password"
          autoComplete="new-password"
          placeholder={`Almeno ${PASSWORD_MIN} caratteri`}
          value={valori.password}
          onChange={aggiorna}
          errore={errore('password')}
        />
        <Campo
          id="conferma"
          etichetta="Conferma password"
          type="password"
          autoComplete="new-password"
          placeholder="Ripeti la password"
          value={valori.conferma}
          onChange={aggiorna}
          errore={errore('conferma')}
        />
        <Pulsante disabled={inCorso}>{inCorso ? 'Salvataggio…' : 'Salva la nuova password'}</Pulsante>
      </form>
    </AuthLayout>
  )
}
