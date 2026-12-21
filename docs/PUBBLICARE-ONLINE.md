# Come si mette il sito su internet

> Nota scritta il 21 dicembre 2026. Serve a rispondere a una domanda sola:
> **come smetto di dare `localhost:3000` e do un indirizzo vero?**

---

## 1. Il concetto, in tre righe

`localhost:3000` esiste **solo dentro il tuo computer**. Nessun altro può aprirlo: non è un
indirizzo, è una porta di casa tua. Per darlo al mondo serve che il codice giri su un
computer sempre acceso e raggiungibile, con un indirizzo pubblico.

Quel computer non lo compriamo e non lo gestiamo: lo noleggiamo gratis da **Vercel**, che è
l'azienda che fa Next.js. Il meccanismo è questo:

```
il tuo PC            GitHub                  Vercel                  il mondo
─────────            ──────                  ──────                  ────────
git push      →   il codice arriva   →   compila e pubblica   →   https://....vercel.app
                   nel repo               (automatico)             (indirizzo pubblico)
```

**Ogni `git push` ripubblica il sito da solo.** Non c'è un pulsante "carica": pubblicare
diventa un effetto collaterale di salvare il lavoro.

Il database **non va pubblicato**: Supabase è già su internet, e il sito lo chiama da lì.
La cartella `tracker/` invece **non finisce online** (Next.js non la costruisce): resta una
cosa nostra, si apre con doppio clic sul tuo computer.

---

## 2. Prima di cominciare: tre cose già pronte

| Cosa | Stato |
| --- | --- |
| Codice su GitHub | ✅ `github.com/sec4hercommunity/app-sec4her` |
| Database su Supabase | ✅ progetto `sec4her`, regione Irlanda |
| `npm run build` passa senza errori | ✅ (Vercel fa esattamente questo: se fallisce qui, fallisce lì) |

---

## 3. I passi, in ordine

### Passo 1 · Il branch di produzione

Vercel pubblica **un branch** come sito ufficiale, di solito `main`. Oggi su `main` c'è un
commit solo: tutto il lavoro è su `backend-auth`.

👉 **Prima della pubblicazione va aperta e approvata la pull request** `backend-auth → main`.
Finché non è fatta, il sito pubblico sarebbe la versione vuota di settembre.

### Passo 2 · L'account Vercel

1. Vai su **vercel.com** → *Sign Up*
2. Scegli **Continue with GitHub** (così Vercel vede già i nostri repo: niente password nuove)
3. Piano **Hobby** → gratis. Nessuna carta di credito richiesta.

> Il piano gratuito vieta l'uso **commerciale**. Finché il sito è brand + lezioni va bene.
> Quando arriva Stripe (fase B7, gennaio) si passa a Pro, 20 $/mese.

### Passo 3 · Collegare il repo

1. *Add New…* → **Project**
2. *Import Git Repository* → scegli **app-sec4her**
3. Vercel riconosce Next.js da solo: **non toccare** Framework Preset, Build Command,
   Output Directory. Sono già giusti.
4. **Non premere Deploy ancora** → prima il passo 4.

Il nome che dai al progetto diventa l'indirizzo: progetto `app-sec4her` →
`https://app-sec4her.vercel.app`. Scegli il nome con cui vuoi vivere, es. **`sec4her`** →
`https://sec4her.vercel.app`.

### Passo 4 · Le variabili d'ambiente ⚠️

È il passo dove si sbaglia. Nella schermata di import apri **Environment Variables** e
inserisci **tre** variabili — gli stessi nomi del tuo `.env.local`:

| Nome | Valore |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://sec4her.vercel.app` ← **l'indirizzo nuovo, non localhost** |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://amentxvlfwsxybmxccbz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | la chiave `sb_publishable_…` |

Tre regole, e sono serie:

- ❌ **Mai** incollare qui la chiave `service_role` / "secret" di Supabase. Quella scavalca
  tutte le regole RLS: in una variabile `NEXT_PUBLIC_` finirebbe nel browser di chiunque,
  e sarebbe la fine. Noi non la usiamo da nessuna parte: non serve.
- ❌ Mai mettere segreti in variabili che iniziano con `NEXT_PUBLIC_`. Quel prefisso
  significa letteralmente "stampalo nel JavaScript che scarica il visitatore".
- ⚠️ `NEXT_PUBLIC_SITE_URL` è quella che costruisce i link nelle email di conferma. Se resta
  `http://localhost:3000`, chi si registra riceve un'email con un link che **non funziona**
  — e non te ne accorgi, perché a te funziona.

Poi **Deploy**. Due o tre minuti e il sito è online.

### Passo 5 · Dire a Supabase il nuovo indirizzo

Senza questo passo la registrazione si rompe: Supabase rifiuta di rimandare l'utente a un
indirizzo che non conosce (è una difesa contro gli open redirect, la stessa famiglia di
problemi che abbiamo chiuso il 19 dicembre).

Pannello Supabase → **Authentication → URL Configuration**:

- **Site URL** → `https://sec4her.vercel.app`
- **Redirect URLs** → aggiungi `https://sec4her.vercel.app/auth/conferma`
  (lascia anche quelli di `http://localhost:3000`, così continui a sviluppare in locale)

Gli stessi valori vivono anche in `supabase/config.jsonc` (righe `site_url` e
`additional_redirect_urls`): aggiornali, così non si perdono.

### Passo 6 · Provare che funziona davvero

Non fidarti della scritta verde "Deployed". Apri il sito e verifica:

- [ ] La pagina si apre e **non** dice "modalità vetrina" (se lo dice, le variabili non sono arrivate)
- [ ] Registri un indirizzo email nuovo → **l'email arriva** → il link **apre la sessione**
- [ ] Esci, rientri, e la sessione tiene
- [ ] Da telefono, in 4G: si vede bene (è il test che conta di più — metà della community userà il telefono)

---

## 4. Il dominio vero (quando vuoi)

`sec4her.vercel.app` è gratis e funziona. Un dominio tuo (`sec4her.it`, `sec4her.com`) costa
10-15 €/anno e si compra da un registrar (Namecheap, Cloudflare, Aruba).

Poi: Vercel → progetto → **Settings → Domains** → aggiungi il dominio → Vercel ti dà due
record DNS da incollare dal registrar. Il certificato HTTPS lo fa Vercel da solo, gratis,
e si rinnova da solo.

Quando cambi dominio, **rifai il passo 4 e il passo 5** con il nuovo indirizzo.

---

## 5. Come si lavora dopo, tutti i giorni

| Cosa fai | Cosa succede |
| --- | --- |
| `git push` su `main` | il sito pubblico si aggiorna da solo |
| `git push` su un altro branch | Vercel crea un **indirizzo di anteprima** solo per quel branch |
| apri una pull request | Vercel commenta la PR con il link dell'anteprima |

Gli indirizzi di anteprima sono la cosa più utile del servizio: la co-founder può **vedere e
provare** una modifica prima che diventi pubblica, senza installare niente.

> ⚠️ Un'anteprima è pubblica per chiunque abbia il link. Non è un posto dove provare cose con
> dati veri di persone vere.

---

## 6. Da sapere prima di dare il link in giro

Queste **non** bloccano la pubblicazione tecnica, ma bloccano l'annuncio:

- **Oggi il sito pubblico è una schermata di login.** L'indirizzo `/` rimanda a `/home`, che
  è riservata: chi arriva senza account vede solo "Accedi". Manca la **landing pubblica**, che
  è il deliverable della Fase 1. Da fare prima di dare il link a qualcuno.
- **Pagina privacy e cancellazione account**: obbligo di legge (GDPR art. 13 e art. 17) dal
  momento in cui una persona vera si registra. Oggi mancano entrambe.
- **Email**: Supabase gratis manda pochissime email all'ora, pensate per i test. Prima del
  lancio serve un SMTP vero (Resend, piano gratuito 3.000 email/mese).
- **Database di produzione separato**: oggi `sec4her` è il progetto di sviluppo, con dentro
  i nostri test. Prima del lancio vero conviene un secondo progetto Supabase pulito, così
  le prove non stanno nello stesso posto delle iscritte vere.

---

## 7. Se qualcosa va storto

| Sintomo | Causa quasi certa |
| --- | --- |
| Build fallita su Vercel | `npm run build` fallisce anche da te: leggi il log, l'errore è lo stesso |
| Il sito dice "modalità vetrina" | Le variabili d'ambiente non sono state inserite, o manca un redeploy |
| "Supabase non è configurato" (503) | Idem, ma in produzione la modalità vetrina è spenta apposta: il sito si blocca invece di fingere |
| L'email di conferma non arriva | Template email non ancora in italiano / limite orario di Supabase raggiunto |
| Il link dell'email dà errore | `NEXT_PUBLIC_SITE_URL` sbagliata (passo 4) o Redirect URL mancante (passo 5) |

Dopo aver cambiato una variabile d'ambiente su Vercel **serve un redeploy**: le variabili
vengono lette quando il sito viene compilato, non a ogni visita.
Vercel → **Deployments** → ultimo → menu `⋯` → **Redeploy**.

---

## Riferimenti

- Procedura Supabase completa → `docs/SUPABASE-SETUP.md`
- Cosa fare e in che ordine → `docs/NEXT-STEPS.md`
- Mappa visiva dello stato → `tracker/index.html`
