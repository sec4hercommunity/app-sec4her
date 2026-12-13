// Regole di validazione condivise tra le pagine di accesso e registrazione.

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const PASSWORD_MIN = 8

export function validaEmail(email: string): string {
  if (!email.trim()) return "Inserisci l'indirizzo email."
  if (!EMAIL_REGEX.test(email.trim())) return 'Inserisci un indirizzo email valido (es. nome@esempio.it).'
  return ''
}

export function validaPassword(password: string): string {
  if (!password) return 'Inserisci la password.'
  if (password.length < PASSWORD_MIN) return `La password deve contenere almeno ${PASSWORD_MIN} caratteri.`
  // Stessa regola impostata su Supabase (password_requirements: letters_digits): se qui fossimo piu'
  // permissive, il browser direbbe "ok" e poi il server rifiuterebbe la password come debole.
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return 'La password deve contenere almeno una lettera e un numero.'
  }
  return ''
}

export function validaConferma(password: string, conferma: string): string {
  if (!conferma) return 'Conferma la password.'
  if (password !== conferma) return 'Le due password non coincidono.'
  return ''
}

export function validaNome(nome: string): string {
  if (!nome.trim()) return 'Inserisci il tuo nome.'
  if (nome.trim().length < 2) return 'Il nome deve contenere almeno 2 caratteri.'
  return ''
}

// Accetta solo percorsi interni al sito (es. "/eventi") per il ritorno dopo il login:
// blocca "//sito.com", "https://..." e simili (open redirect).
export function percorsoInterno(percorso: string | null | undefined, ripiego = '/home'): string {
  if (!percorso || !percorso.startsWith('/') || percorso.startsWith('//') || percorso.startsWith('/\\')) return ripiego
  return percorso
}

export function validaCognome(cognome: string): string {
  if (!cognome.trim()) return 'Inserisci il tuo cognome.'
  if (cognome.trim().length < 2) return 'Il cognome deve contenere almeno 2 caratteri.'
  return ''
}
