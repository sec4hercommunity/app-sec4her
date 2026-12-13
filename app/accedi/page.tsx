'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import { accedi } from '@/auth/azioni'
import { useModulo } from '@/auth/useModulo'
import AuthLayout from '@/components/AuthLayout'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import Pulsante from '@/components/Pulsante'
import { validaEmail, validaPassword } from '@/lib/validazione'

// Accedi: email e password verificate da Supabase Auth SUL SERVER (auth/azioni.ts).
// Dopo il login si torna alla pagina richiesta (?da=...), solo se è una pagina del sito.
function ModuloAccedi() {
  const parametri = useSearchParams()
  const { valori, aggiorna, onSubmit, errore, stato, inCorso } = useModulo(accedi, { email: '', password: '' }, (v) => ({
    email: validaEmail(v.email),
    password: validaPassword(v.password),
  }))
  const linkScaduto = parametri.get('errore') === 'link'

  return (
    <AuthLayout titolo="Accedi" sottotitolo="Bentornata nella community.">
      {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
      {linkScaduto && !stato.messaggio && (
        <Avviso tipo="errore">Il link non è valido o è scaduto. Accedi oppure richiedine uno nuovo.</Avviso>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <input type="hidden" name="da" value={parametri.get('da') ?? ''} />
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
        <Campo
          id="password"
          etichetta="Password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={valori.password}
          onChange={aggiorna}
          errore={errore('password')}
        />
        <p className="-mt-2 text-right text-sm">
          <Link href="/password-dimenticata" className="text-text/60 hover:text-text hover:underline">
            Password dimenticata?
          </Link>
        </p>
        <Pulsante disabled={inCorso}>{inCorso ? 'Accesso in corso…' : 'Accedi'}</Pulsante>
      </form>

      <p className="mt-6 text-center text-sm text-text/70">
        Non hai un account?{' '}
        <Link href="/registrati" className="font-bold text-brand hover:underline">
          Registrati
        </Link>
      </p>
    </AuthLayout>
  )
}

// useSearchParams richiede un confine <Suspense>.
export default function Accedi() {
  return (
    <Suspense>
      <ModuloAccedi />
    </Suspense>
  )
}
