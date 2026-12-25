'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { esci } from '@/auth/azioni'
import { useUtente } from '@/auth/contesto'
import { VOCI_MENU } from '@/config/sito'
import Logo from './Logo'

export default function Header() {
  // Il ruolo arriva dal server (tabella profiles, lib/dal.ts): qui serve SOLO a mostrare la voce.
  // Chi se la aggiungesse a mano nel browser troverebbe comunque verificaAdmin() all'arrivo.
  const utente = useUtente()
  const [aperto, setAperto] = useState(false)
  const contenitore = useRef<HTMLDivElement>(null)

  // Chiude il menu cliccando fuori o premendo Esc.
  useEffect(() => {
    if (!aperto) return
    function clickFuori(e: MouseEvent | TouchEvent) {
      if (contenitore.current && !contenitore.current.contains(e.target as Node)) setAperto(false)
    }
    function tasto(e: KeyboardEvent) {
      if (e.key === 'Escape') setAperto(false)
    }
    document.addEventListener('mousedown', clickFuori)
    document.addEventListener('touchstart', clickFuori)
    document.addEventListener('keydown', tasto)
    return () => {
      document.removeEventListener('mousedown', clickFuori)
      document.removeEventListener('touchstart', clickFuori)
      document.removeEventListener('keydown', tasto)
    }
  }, [aperto])


  return (
    <header className="sticky top-0 z-20 border-b-2 border-crimson bg-ink">
      <div className="flex w-full items-center justify-between px-6 py-3">
        <Link href="/home" aria-label="Vai alla home" className="flex items-center">
          <Logo src="/logo-header.svg" className="block h-11 w-auto md:h-14" />
        </Link>

        <div ref={contenitore} className="relative">
          <button
            type="button"
            onClick={() => setAperto((a) => !a)}
            aria-expanded={aperto}
            aria-controls="menu-principale"
            aria-label={aperto ? 'Chiudi il menu' : 'Apri il menu'}
            className="-mr-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-2xl text-text transition hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {aperto ? '✕' : '☰'}
          </button>

          {aperto && (
            <nav
              id="menu-principale"
              className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-white/10 bg-ink shadow-2xl shadow-black/50"
            >
              <ul className="py-2">
                {VOCI_MENU.map((voce) => (
                  <li key={voce.percorso}>
                    <Link
                      href={voce.percorso}
                      onClick={() => setAperto(false)}
                      className="block px-5 py-2.5 font-mono text-sm font-bold text-text transition hover:bg-brand/20 hover:text-white"
                    >
                      <span className="text-hack">&gt;</span> {voce.titolo}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="border-t border-white/10 p-2">
                {utente.ruolo === 'admin' && (
                  <Link
                    href="/admin"
                    onClick={() => setAperto(false)}
                    className="block rounded-lg px-3 py-2.5 font-mono text-sm font-bold text-hack transition hover:bg-hack/15 hover:text-white"
                  >
                    ★ Area admin
                  </Link>
                )}
                <Link
                  href="/membership"
                  onClick={() => setAperto(false)}
                  className="block rounded-lg px-3 py-2.5 font-mono text-sm font-bold text-text transition hover:bg-brand/20 hover:text-white"
                >
                  ✦ Membership
                </Link>
                {/* Il mio profilo: nome e cognome dalla tabella profiles (fase B2) */}
                <Link
                  href="/profilo"
                  onClick={() => setAperto(false)}
                  className="block rounded-lg px-3 py-2.5 font-mono text-sm font-bold text-text transition hover:bg-brand/20 hover:text-white"
                >
                  ⚙ Il mio profilo
                </Link>
                {/* Esci: chiude la sessione sul server (auth/azioni.ts) e torna ad Accedi */}
                <form action={esci}>
                <button
                  type="submit"
                  className="w-full cursor-pointer rounded-lg px-3 py-2.5 text-left font-mono text-sm font-bold text-[#e0587f] transition hover:bg-crimson/20"
                >
                  ⏻ Esci
                </button>
                </form>
              </div>
            </nav>
          )}
        </div>
      </div>
    </header>
  )
}
