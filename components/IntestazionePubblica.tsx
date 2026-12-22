import Link from 'next/link'
import IconaDiscord from '@/components/IconaDiscord'
import Logo from '@/components/Logo'
import { LINK_ESTERNO, LINKS } from '@/config/links'

// Intestazione della landing, cioè della sola pagina che vede chi NON ha un account.
// È volutamente diversa da components/Header.tsx: quello ha il menu delle sezioni riservate
// e il pulsante Esci, che per una visitatrice non vogliono dire niente (e la manderebbero
// solo a sbattere contro la schermata di accesso). Qui ci sono due strade e basta:
// entrare, o iscriversi.
export default function IntestazionePubblica() {
  return (
    <header className="sticky top-0 z-20 border-b-2 border-crimson bg-ink/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" aria-label="Sec4Her · torna in cima" className="flex items-center">
          <Logo src="/logo-header.svg" className="block h-10 w-auto md:h-12" />
        </Link>

        <nav aria-label="Accesso" className="flex items-center gap-1.5 sm:gap-2">
          <a
            href={LINKS.discord}
            {...LINK_ESTERNO}
            className="hidden cursor-pointer items-center gap-2 rounded-lg px-3 py-2 font-mono text-sm font-bold text-text/75 transition hover:bg-white/10 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:inline-flex"
          >
            <IconaDiscord className="h-4 w-4" />
            Discord ↗
          </a>
          <Link
            href="/accedi"
            className="cursor-pointer rounded-lg px-3 py-2 font-mono text-sm font-bold text-text/85 transition hover:bg-white/10 hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            Accedi
          </Link>
          <Link
            href="/registrati"
            className="cursor-pointer rounded-lg bg-brand px-3 py-2 font-mono text-sm font-bold text-white transition hover:bg-brand/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-ink sm:px-4"
          >
            Iscriviti
          </Link>
        </nav>
      </div>
    </header>
  )
}
