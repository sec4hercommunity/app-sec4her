# Sec4Her — Configurare Supabase (Fase B1: account veri)

Guida passo passo per collegare l'app a Supabase. Serve una volta sola per ogni progetto (sviluppo e, più avanti,
produzione: **due progetti separati**).

> 🔐 **Regola d'oro sulle chiavi.** Nel codice e in `.env.local` va **solo** la chiave **pubblica**
> ("publishable" o "anon"). La chiave **segreta** ("secret" / "service_role") **non** serve in questa fase: non
> copiarla da nessuna parte, non incollarla in chat, non metterla su GitHub.

---

## 1. Creare il progetto

1. Vai su [supabase.com](https://supabase.com) → **Start your project** → accedi (anche con GitHub).
2. **New project**:
   - **Name:** `sec4her-dev`
   - **Database password:** generane una forte e salvala in un password manager (non serve all'app).
   - **Region:** una regione **europea** (es. *Central EU (Frankfurt)*): i dati delle utenti restano in UE (GDPR).
   - Piano **Free**.
3. Aspetta un paio di minuti che il progetto sia pronto.

## 2. Copiare URL e chiave pubblica in `.env.local`

1. Nel progetto: pulsante **Connect** (in alto) oppure **Project Settings → API Keys / Data API**.
2. Copia:
   - **Project URL** (tipo `https://abcdefgh.supabase.co`)
   - la chiave **publishable** (`sb_publishable_…`) — se vedi solo le chiavi "legacy", usa la **anon public**.
3. Nella cartella del progetto copia `.env.example` in **`.env.local`** e compila:

   ```bash
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://abcdefgh.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

4. Controlla che **non** finisca su GitHub: `git status` **non** deve mostrare `.env.local` (è già nel `.gitignore`).
5. Riavvia `npm run dev`. Senza questi valori il sito mostra un messaggio che dice cosa manca.

## 3. Impostazioni di Authentication

In **Authentication → Sign In / Providers** (o *Providers → Email*):

- **Email** abilitato.
- **Confirm email: ON** (l'account si usa solo dopo aver cliccato il link).
- **Minimum password length: 8** (come il controllo del sito). Se disponibile, richiedi lettere + numeri.
- *(Piano Pro)* **Leaked password protection: ON** — blocca le password già trapelate online.

In **Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000`
- **Redirect URLs** → aggiungi: `http://localhost:3000/auth/conferma` e `http://localhost:3000/auth/conferma?**`

(Quando pubblicheremo su Vercel aggiungeremo qui anche l'indirizzo vero.)

## 4. Email in italiano

> ⛔ **Oggi non si possono cambiare.** Supabase blocca la modifica dei template sul piano gratuito finché si usa
> il suo servizio email: *"Email template modification is not available for free tier projects using the default
> email provider"*. Vale anche dal pannello, non solo dalla riga di comando.
>
> **Si sbloccano collegando un SMTP tuo** (Resend, 3.000 email/mese gratis) in **Authentication → Emails → SMTP
> Settings**. Serve comunque prima del lancio, quindi i due problemi si risolvono con la stessa mossa.

I template italiani sono **già scritti e versionati**: `supabase/templates/conferma-account.html` e
`nuova-password.html`, dichiarati in `supabase/config.jsonc`. Appena l'SMTP è collegato basta:

```bash
npx supabase config push
```

**Cosa cambia davvero avendoli.** Non è una questione di lingua. Il template standard manda a un indirizzo di
verifica di Supabase che poi rimbalza su `/auth/conferma` con un **codice legato al browser** da cui ti sei
registrata (PKCE). Se apri l'email **sul telefono** e ti eri registrata **dal computer**, quel codice non si può
usare e il link non apre la sessione. I nostri template usano invece `token_hash`, che funziona da qualsiasi
dispositivo — ed è così che la gente legge davvero la posta.

Finché restiamo sui template standard: **registrati e apri il link di conferma dallo stesso dispositivo.**

Per riferimento, il contenuto (lo stesso che sta nei file):

**Confirm signup** — oggetto: `Conferma il tuo account Sec4Her`

```html
<h2>Benvenuta in Sec4Her 💜</h2>
<p>Clicca qui sotto per confermare la tua email e attivare l'account:</p>
<p><a href="{{ .SiteURL }}/auth/conferma?token_hash={{ .TokenHash }}&type=email">Conferma il mio account</a></p>
<p>Se non ti sei registrata tu, ignora questa email.</p>
<p>— Sec4Her · Hack the future</p>
```

**Reset password** — oggetto: `Imposta una nuova password`

```html
<h2>Nuova password</h2>
<p>Hai chiesto di cambiare la password del tuo account Sec4Her. Il link vale per poco tempo:</p>
<p><a href="{{ .SiteURL }}/auth/conferma?token_hash={{ .TokenHash }}&type=recovery&prossima=/nuova-password">Scegli una nuova password</a></p>
<p>Se non sei stata tu, ignora questa email: la tua password resta quella di prima.</p>
```

> ⚠️ **Limite delle email gratuite.** Il servizio email incluso in Supabase manda **pochissime email all'ora** ed è
> pensato solo per i test. Prima del lancio va collegato un servizio SMTP vero (es. Resend, Brevo) in
> **Authentication → Emails → SMTP Settings**.

## 5. Provare che funziona

Con `npm run dev` avviato:

| # | Prova | Risultato atteso |
| --- | --- | --- |
| 1 | Apri `http://localhost:3000/home` senza login | Vai su `/accedi?da=/home` |
| 2 | **Registrati** con un'email vera tua | "Controlla la tua email" |
| 3 | Prova ad **Accedere** prima di confermare | "Devi ancora confermare la tua email" |
| 4 | Apri il link nell'email | Entri direttamente nella Home |
| 5 | **Esci** dal menu, poi riapri `/lezioni` | Torni ad Accedi |
| 6 | Accedi con password sbagliata | "Email o password non corretti." |
| 7 | Accedi da `/accedi?da=/eventi` | Dopo il login sei su `/eventi` |
| 8 | Accedi da `/accedi?da=//sito-esterno.com` | Finisci su `/home` (niente open redirect) |
| 9 | **Password dimenticata** → link nell'email → nuova password | Entri nella Home; la vecchia password non vale più |
| 10 | In Supabase: **Authentication → Users** | Vedi l'utente con nome e cognome nei "user metadata" |
| 11 | Terminale: `curl -s http://localhost:3000/lezioni/01-basi-rete-web/02-intercettiamo-un-login` | Nessun contenuto della lezione: solo il redirect ad Accedi |

## 6. Creare le tabelle (fase B2 — profili)

Finché non fai questo passo gli account funzionano, ma nessuno ha un profilo: l'app ripiega sui dati
dell'account e tratta tutte come `member` senza abbonamento.

Ci sono due strade. La prima volta va bene qualsiasi delle due; **dalla seconda migrazione in poi conviene
la CLI**, perché tiene allineati i database di tutte e due senza che nessuna debba ricordarsi cosa ha applicato.

### Strada A — la CLI (consigliata)

La CLI è già installata nel progetto (`npm install` la porta con sé). Serve **una volta sola**:

```bash
npx supabase login                                  # si apre il browser: autorizza
npx supabase link --project-ref amentxvlfwsxybmxccbz  # chiede la password del database
```

La password del database è quella generata alla creazione del progetto (quella salvata nel password manager).
Viene conservata in locale in `supabase/.temp/`, che è **già ignorata da git**.

Da lì in poi, per applicare tutte le migrazioni che mancano:

```bash
npx supabase migration list   # cosa è applicato e cosa no
npx supabase db push          # applica quelle mancanti
```

### Strada B — copiaincolla dal pannello

1. Nel progetto Supabase apri **SQL Editor** → **New query**.
2. Copia **tutto** il contenuto di `supabase/migrations/20261213120000_profiles.sql` e incollalo.
3. **Run**. Il file è scritto per poter essere rieseguito senza danni, quindi se lo lanci due volte non rompi niente.
4. Controlla in **Table Editor** che la tabella `profiles` ci sia, con il lucchetto **RLS enabled**.

> ⚠️ Se usi la strada B, la CLI non sa che quella migrazione è stata applicata. Per allinearla:
> `npx supabase migration repair --status applied 20261213120000`

Cosa crea: la tabella `profiles`, il trigger che crea il profilo da sola a ogni registrazione, la funzione
`is_admin()`, le regole RLS e i **permessi per colonna** che impediscono a un'utente di farsi `admin` o di
attivarsi la membership da sola.

> 🔐 In fondo al file SQL ci sono i 5 test da fare dalla console del browser con due account di prova (A e B):
> A non legge il profilo di B, A non riesce a cambiarsi `ruolo`, A riesce a cambiarsi il nome.

Per creare la **prima admin** (non si può fare dall'app, ed è voluto), dal SQL Editor:

```sql
update public.profiles set ruolo = 'admin' where id = '<id dell'utente>';
```

---

## Se Supabase non è ancora configurato: modalità vetrina

Senza `.env.local`, con `npm run dev` il sito **si apre lo stesso** e mostra tutta la grafica con i dati finti:
in cima compare una barra arancione *"Modalità vetrina · Supabase non configurato"*. Serve per lavorare sulla
grafica senza database. Login e registrazione in quella modalità rispondono che gli account non esistono ancora.

⚠️ Vale **solo in sviluppo**. In produzione (Vercel) se mancano le variabili il sito si blocca con un errore,
invece di aprire le pagine riservate a chiunque: si chiude in caso di guasto. Vedi `config/vetrina.ts`.

---

## Cosa c'è nel codice

| File | A cosa serve |
| --- | --- |
| `proxy.ts` | Gira prima di ogni pagina: rinnova la sessione e manda ad Accedi chi non è loggata (primo filtro) |
| `lib/dal.ts` | `verificaSessione()` / `utenteCorrente()`: l'unico posto che decide chi è l'utente, **sul server** |
| `lib/supabase/` | Client Supabase per il server e per `proxy.ts`, lettura delle variabili d'ambiente |
| `auth/azioni.ts` | Server Actions: accedi, registrati, esci, password dimenticata, nuova password |
| `app/auth/conferma/route.ts` | Arrivo dai link delle email: scambia il codice con una sessione |
| `app/(riservata)/layout.tsx` | Controlla la sessione sul server prima di mostrare qualsiasi pagina riservata |
| `supabase/migrations/` | Le migrazioni SQL: tabelle, trigger e regole RLS da incollare nel SQL Editor |
| `config/vetrina.ts` | Modalità vetrina: senza Supabase, in sviluppo, mostra la grafica con dati finti |
| `app/(riservata)/profilo/` | Pagina “Il mio profilo”: cambia nome e cognome (Server Action + RLS) |
