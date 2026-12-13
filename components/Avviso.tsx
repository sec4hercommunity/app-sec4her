import type { ReactNode } from 'react'

// Riquadro di messaggio per le pagine di accesso: "errore" (cremisi) oppure "ok" (verde).
export default function Avviso({ tipo, children }: { tipo: 'errore' | 'ok'; children: ReactNode }) {
  if (tipo === 'ok') {
    return (
      <div role="status" className="rounded-lg border border-hack/50 bg-hack/10 px-4 py-4 text-sm text-text/85">
        {children}
      </div>
    )
  }
  return (
    <div role="alert" className="mb-5 rounded-lg border border-crimson bg-crimson/15 px-4 py-3 text-sm">
      <span className="font-mono font-bold text-[#e0587f]">[errore]</span> {children}
    </div>
  )
}
