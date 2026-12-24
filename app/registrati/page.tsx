'use client'

import Link from 'next/link'
import { registrati } from '@/auth/azioni'
import { useModulo } from '@/auth/useModulo'
import AuthLayout from '@/components/AuthLayout'
import Avviso from '@/components/Avviso'
import Campo from '@/components/Campo'
import Pulsante from '@/components/Pulsante'
import { PASSWORD_MIN, validaCognome, validaConferma, validaEmail, validaNome, validaPassword } from '@/lib/validazione'

// Registrati: crea l'account su Supabase Auth (auth/azioni.ts) e manda l'email di conferma.
// L'account si usa solo dopo aver cliccato il link nell'email.
export default function Registrati() {
  const { valori, aggiorna, onSubmit, errore, stato, inCorso } = useModulo(
    registrati,
    { nome: '', cognome: '', email: '', password: '', conferma: '' },
    (v) => ({
      nome: validaNome(v.nome),
      cognome: validaCognome(v.cognome),
      email: validaEmail(v.email),
      password: validaPassword(v.password),
      conferma: validaConferma(v.password, v.conferma),
    }),
  )

  if (stato.fatto) {
    return (
      <AuthLayout titolo="Controlla la tua email">
        <Avviso tipo="ok">
          <p className="font-mono font-bold text-hack">[ok] Ci siamo quasi, {valori.nome.trim()}!</p>
          <p className="mt-2">
            Ti abbiamo mandato un link a <strong className="text-text">{valori.email.trim()}</strong>: aprilo per
            confermare l&apos;account. Poi potrai accedere.
          </p>
          <p className="mt-2 text-text/60">Non la trovi? Guarda anche nello spam.</p>
        </Avviso>
        <Link
          href="/accedi"
          className="mt-6 block w-full rounded-lg bg-brand px-4 py-3 text-center font-mono font-bold text-white transition hover:bg-[#7d58ea]"
        >
          Vai ad Accedi
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout titolo="Registrati" sottotitolo="Entra nella community. Nessuna impara da sola.">
      {stato.messaggio && <Avviso tipo="errore">{stato.messaggio}</Avviso>}

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo
            id="nome"
            etichetta="Nome"
            type="text"
            autoComplete="given-name"
            placeholder="Il tuo nome"
            value={valori.nome}
            onChange={aggiorna}
            errore={errore('nome')}
          />
          <Campo
            id="cognome"
            etichetta="Cognome"
            type="text"
            autoComplete="family-name"
            placeholder="Il tuo cognome"
            value={valori.cognome}
            onChange={aggiorna}
            errore={errore('cognome')}
          />
        </div>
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
        {/* GDPR art. 13: chi si iscrive deve poter sapere PRIMA che fine fanno i suoi dati.
            Messo sopra il pulsante, non in fondo alla pagina: dopo è troppo tardi. */}
        <p className="text-sm text-text/60">
          Creando l’account accetti la nostra{' '}
          <Link href="/privacy" className="font-bold text-brand hover:underline">
            informativa privacy
          </Link>
          : raccogliamo nome, cognome ed email, e puoi cancellare tutto quando vuoi.
        </p>

        <Pulsante disabled={inCorso}>{inCorso ? 'Creazione in corso…' : 'Crea account'}</Pulsante>
      </form>

      <p className="mt-6 text-center text-sm text-text/70">
        Hai già un account?{' '}
        <Link href="/accedi" className="font-bold text-brand hover:underline">
          Accedi
        </Link>
      </p>
    </AuthLayout>
  )
}
