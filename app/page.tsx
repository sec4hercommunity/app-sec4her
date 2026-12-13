import { redirect } from 'next/navigation'

// La radice porta alla Home; chi non è loggata viene mandata ad Accedi da proxy.ts.
export default function Radice() {
  redirect('/home')
}
