'use client'

import Link from 'next/link'
import { richiediNuovaPassword } from '@/auth/azioni'
import { useModulo } from '@/auth/useModulo'
import AuthLayout from '@/components/AuthLayout'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import Pulsante from '@/components/Pulsante'
import { validaEmail } from '@/lib/validazione'

// Password dimenticata: Supabase manda un link per sceglierne una nuova.
// La risposta è sempre la stessa, così non si scopre quali email sono registrate.
export default function PasswordDimenticata() {
  const { valori, aggiorna, onSubmit, errore, stato, inCorso } = useModulo(richiediNuovaPassword, { email: '' }, (v) => ({
    email: validaEmail(v.email),
  }))

  return (
    <AuthLayout titolo="Password dimenticata" sottotitolo="Ti mandiamo un link per sceglierne una nuova.">
      {stato.fatto ? (
        <Avviso tipo="ok">
          <p className="font-mono font-bold text-hack">[ok] Controlla la tua email</p>
          <p className="mt-2">
            Se <strong className="text-text">{valori.email.trim()}</strong> è registrata, riceverai a breve un link per
            impostare una nuova password.
          </p>
        </Avviso>
      ) : (
        <>
          {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
          <form onSubmit={onSubmit} noValidate className="space-y-5">
            <Campo
              id="email"
              etichetta="Email"
              type="email"
              autoComplete="email"
              placeholder="nome@esempio.it"
              value={valori.email}
              onChange={aggiorna}
              errore={errore('email')}
            />
            <Pulsante disabled={inCorso}>{inCorso ? 'Invio in corso…' : 'Mandami il link'}</Pulsante>
          </form>
        </>
      )}

      <p className="mt-6 text-center text-sm text-text/70">
        <Link href="/accedi" className="font-bold text-brand hover:underline">
          ← Torna ad Accedi
        </Link>
      </p>
    </AuthLayout>
  )
}
