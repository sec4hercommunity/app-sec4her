# Sec4Her

Web app di **Sec4Her**, una community sulla cybersecurity fatta da donne, per donne.
Slogan: **HACK THE FUTURE**. Tutti i testi dell'interfaccia sono in **italiano**.

## Missione

> **Hacking made simple. By women, for women.**

"Made simple" non vuol dire facile: vuol dire reso accessibile, con una guida, un sistema e uno spazio
dove condividere. Nessuna deve più imparare da sola. Il sito è **la porta e la scuola**
(brand + note/lezioni + membership); la community vive su **Discord**.

## Fase attuale: **Fase 1 – Fondamenta sito**

| Fase       | Obiettivo       | Deliverable                                                     |
| ---------- | --------------- | --------------------------------------------------------------- |
| 0 · subito | Community viva  | Server Discord strutturato (canali, ruoli, onboarding)          |
| **1** ⬅    | Fondamenta sito | Landing + brand + 2-3 note pubbliche (MDX) online su Vercel     |
| 2          | Account         | Supabase Auth + note gated per utenti registrati                |
| 3          | Monetizzazione  | Stripe subscription + webhook → membership + auto-ruolo Discord |
| 4          | Rifinitura      | Pagina eventi, polish UI, note che crescono, pentest finale     |

## Stack ufficiale

**Next.js (App Router) + TypeScript + Tailwind CSS + Supabase + Stripe + MDX + Vercel**
(community su Discord + bot). Dettagli in `docs/architettura.md`.

Già in uso: **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4** (tema in `app/globals.css` con `@theme`).
Prima di scrivere codice Next.js leggi `AGENTS.md`: questa versione può differire da quella che conosci.

Autenticazione (Fase B1, branch `backend-auth`): **Supabase Auth**. Server Actions in `auth/azioni.ts` (accedi,
registrati con conferma email, esci, password dimenticata/nuova), link delle email in `app/auth/conferma/route.ts`.
`proxy.ts` rinnova la sessione e fa un primo filtro; la verifica vera è **sul server** con `verificaSessione()` di
`lib/dal.ts`, chiamata da `app/(riservata)/layout.tsx` (le pagine riservate sono quindi dinamiche, mai HTML statico).
Nel browser l'utente verificata si legge con `useUtente()` (`auth/contesto.ts`), solo per mostrare. Configurazione:
`.env.local` (vedi `.env.example` e `docs/SUPABASE-SETUP.md`).

Sezione **CTF Groups** (`/ctf`, `/ctf/[id]`): solo grafica, dati finti in `data/ctf-mock.ts` gestiti con lo stato
React in `components/ctf/CtfProvider.tsx`; limiti in `config/ctf.ts`. Con Supabase si sostituiscono quei due file.

Pagine **Eventi** (`/eventi`) e **Meeting** (`/meeting`): solo grafica, dati finti in `data/eventi-mock.ts` e
`data/meeting-mock.ts`, stato degli eventi in `components/eventi/useEventi.ts`. Il sito non costruisce strumenti: prenotazioni su Cal.com, call su
Zoom/Meet/Discord, community su Discord. **Tutti i link esterni** stanno in `config/links.ts` (segnaposto `SOSTITUISCI`)
e si aprono in una nuova scheda con `rel="noopener noreferrer"` (usa `LINK_ESTERNO`).

Sezione **Lezioni** (`/lezioni`, `/lezioni/[modulo]`, `/lezioni/[modulo]/[lezione]`): solo grafica. Moduli e sessioni
live sono dati finti in `data/lezioni-mock.ts` (`MODULI_BASE`); le lezioni sono file **MDX** in
`content/lezioni/<modulo>/` (note da Obsidian) e `lib/catalogo.ts` le legge sul server dal frontmatter (titolo, durata,
xp, ordine, prova quiz/flag, prossima, sessioneLive). I moduli completi si ottengono con `caricaCatalogo()` (server) o
`useLezioni().moduli` (client), **mai** da `MODULI_BASE` direttamente. Stato della pagina in
`components/lezioni/LezioniProvider.tsx`; componenti MDX in `components/lezione/`, registrati in `mdx-components.tsx`.
Dal 23/12 moduli e lezioni stanno anche nelle tabelle Supabase: il SQL non si scrive a mano, si rigenera con
`npm run semina:lezioni` (`scripts/semina-lezioni.ts`), che legge i file MDX con le stesse funzioni del sito.
**Quiz e flag si verificano sul server** (`app/(riservata)/lezioni/azioni.ts` → `verifica_quiz` / `verifica_flag` di
Postgres, freno a 10 tentativi al minuto): le soluzioni non escono mai dal server e nel database la flag è solo un
hash bcrypt. I **progressi** si leggono da `lesson_progress` (`lib/progressi.ts`) e arrivano al provider come stato
iniziale: la memoria del browser serve solo ad aggiornare la pagina subito dopo una prova. Nei lab niente
soluzioni pronte; mai dettagli di bug reali. Un file MDX è codice: solo contenuti di founder e co-founder.

```
app/          pagine (App Router); app/(riservata)/ = pagine che richiedono il login
components/   AuthLayout, Campo, Pulsante, Header, Footer, Logo, Segnaposto, RiquadroDiscord; ctf/, eventi/, meeting/, lezioni/ per le sezioni
content/      lezioni/ in MDX (una cartella per modulo)
auth/         azioni.ts (Server Actions di login), ProviderUtente + useUtente(), useModulo (moduli di accesso)
config/       sito.ts (voci menu e contatti), ctf.ts (limiti CTF Groups), links.ts (link esterni)
data/         ctf-mock.ts, eventi-mock.ts, meeting-mock.ts, lezioni-mock.ts (dati finti, da sostituire con Supabase)
lib/          validazione.ts (regole dei campi, percorsoInterno contro gli open redirect), dal.ts (sessione sul server), supabase/ (client)
proxy.ts      primo filtro delle pagine riservate + rinnovo della sessione Supabase
public/       loghi SVG
tracker/      due pagine da aprire a parte (non fanno parte dell'app): index.html = mappa 3D dello stato,
              infrastruttura.html = disegno dei componenti (dati in dati/progetto.js e dati/infrastruttura.js)
```

## Sicurezza — priorità assoluta

Siamo un brand di cybersecurity: un breach sarebbe fatale per la credibilità.

- **Mai gestire password a mano** → usare Supabase Auth (hashing e sessioni gestite).
- **Mai toccare dati carta** → Stripe Checkout.
- **Secrets solo in variabili d'ambiente** (`.env.local`, già ignorato da git), **mai su GitHub**.
- **Row Level Security** su Supabase: ogni utente vede solo i propri dati.
- **Validazione input lato server** su ogni endpoint (quella lato client non basta).
- **Webhook Stripe firmati e verificati** (niente spoofing dello stato membership).
- HTTPS ovunque; pentest interno prima del lancio.

## Colori del brand

| Uso                            | Colore    | Classe Tailwind           |
| ------------------------------ | --------- | ------------------------- |
| Sfondo (quasi nero)            | `#0B0B12` | `bg-ink`                  |
| Testo principale               | `#E2E8F0` | `text-text`               |
| Principale: pulsanti e link    | `#6D44E0` | `bg-brand` / `text-brand` |
| Linea / accento                | `#9B2C4F` | `border-crimson`          |
| Piccoli dettagli               | `#1F8A4C` | `text-hack`               |

Titoli: font **monospace in grassetto** (`font-mono font-bold`), stile terminale/hacker.
Layout moderno, centrato e responsive (deve funzionare anche da telefono).

## Comandi

```bash
npm install       # installa le dipendenze (la prima volta)
npm run dev       # avvia l'app in sviluppo → http://localhost:3000
npm run build     # build di produzione in .next/ (controlla anche i tipi TypeScript)
npm run start     # avvia la build di produzione
npm run lint      # controllo del codice (oxlint)

npm run semina:lezioni   # rigenera la migrazione che carica moduli e lezioni su Supabase
                         # (legge i file MDX; poi: npx supabase db push --remote)
npm run prova:lezioni    # prova le difese delle lezioni con un account vero
                         # (SEC4HER_EMAIL e SEC4HER_PASSWORD come variabili d'ambiente)

npm run estrai:corsi     # rigenera estratto-corsi/: le lezioni MDX tradotte in Markdown
                         # leggibile fuori dal sito (non tocca RECAP-CORSI.md, scritto a mano)
```

## Regole di lavoro

- **Tracker sempre aggiornato**: il progetto ha una mappa visiva in `tracker/` (si apre con doppio clic
  su `tracker/index.html`; non fa parte dell'app e Next.js non la costruisce). A ogni modifica che cambia
  lo stato di qualcosa — una fase chiusa, una tabella creata, una lezione scritta, un pezzo che diventa
  obsoleto — si aggiorna **`tracker/dati/progetto.js`** (l'unico file da toccare: tutto il resto si
  ricalcola) e la data in `aggiornato`. Una modifica all'app senza la riga corrispondente nel tracker è
  una modifica incompleta. Istruzioni in `tracker/LEGGIMI.md`.
- **Un modulo alla volta**: si finisce e si **testa** un modulo prima di passare al successivo.
- **Commit e push alla fine di ogni attività.**
- Lavoriamo in due, ognuna sul proprio branch separato. Mai committare direttamente su `main`.
- Ogni modifica arriva su `main` tramite **pull request**, revisionata dall'altra prima del merge.
- Branch con nomi brevi e descrittivi (es. `login`, `landing`, `note-mdx`).
- Prima di aprire una PR: `npm run build` e `npm run lint` devono passare.

## Documenti di riferimento (`docs/`)

Leggerli quando serve, invece di indovinare:

- `docs/architettura.md` — principio guida, flusso utente, stack, data model, sicurezza, fasi, costi.
- `docs/struttura-corsi.md` — filosofia, percorso formativo (moduli 1-7), modello di sessione, formato dei contenuti.
- `docs/PUBBLICARE-ONLINE.md` — come il sito va su internet: Vercel, variabili d’ambiente, Redirect URL, dominio.
- I PDF originali sono nella stessa cartella.
