# Sec4Her — Next steps

_Checklist operativa. Creata il 13 dicembre 2026, **riscritta il 21 dicembre**. Da spuntare passo per passo._
_Fonti: `docs/PIANO-BACKEND.md` (schema e fasi), `docs/SUPABASE-SETUP.md` (procedura Supabase), `docs/PUBBLICARE-ONLINE.md` (come si va online), `docs/TEST-CHECKLIST.md` (pentest)._

> **Obiettivo: entro il 31 dicembre le cose difficili sono finite** → restano **11 giorni**.
> Poi **1 → 11 gennaio** per pannello, rifinitura e contenuti. Ritmo dichiarato: **12 ore al giorno**.

---

## 0. I blocchi veri, al 21 dicembre 🔴

I tre blocchi di inizio dicembre sono **sciolti**: Supabase creato, `.env.local` in piedi, 48 commit
spinti su GitHub, 13 tabelle con RLS attiva, open redirect chiuso. Restano questi.

- [ ] **`main` ha ancora un solo commit.** 48 commit vivono su `backend-auth`, mai revisionati né uniti.
      **Blocca la pubblicazione**: Vercel pubblica `main`, quindi oggi il sito pubblico sarebbe la
      versione vuota di settembre.
- [x] ~~**Risposte dei quiz e flag viaggiano nel browser.**~~ **Chiuso il 22/12.** Misurato con `curl`
      prima di toccare il codice: una sola richiesta a `/lezioni` consegnava **35 risposte giuste e la
      flag**, non solo quelle della lezione aperta. Ora il browser manda le risposte e riceve solo
      l'esito (`app/(riservata)/lezioni/azioni.ts`). Riprovato con `curl` dopo: **0 e 0**.
- [x] ~~**Non esiste una landing pubblica.**~~ **Fatta il 22/12.** `/` è ora una vetrina vera e aperta:
      percorso dei 7 moduli, cosa si trova dentro, il metodo. Nessun suo link porta a una pagina
      riservata, così una visitatrice non sbatte contro la schermata di accesso.
- [ ] 🔴 **Il progetto Supabase si è messo in pausa da solo** (scoperto il 22/12). Sul piano gratuito
      succede dopo ~7 giorni senza traffico: il nome `…supabase.co` **sparisce dal DNS**. Si riattiva
      dal pannello in un clic — **solo tu puoi farlo**. Finché resta in pausa non si applicano
      migrazioni e non si lavora sulle tabelle.
- [ ] **Cancellazione account e pagina privacy**: obblighi di legge (GDPR art. 17 e art. 13) dal momento
      in cui si registra una persona vera. Mancano entrambe.

Più tre cose che **solo tu** puoi fare, nel pannello Supabase (io non ho accesso al pannello):

- [ ] Password minima → **8**
- [ ] Redirect URL → `http://localhost:3000/auth/conferma`
- [ ] **Template email in italiano** — *non facoltativo*: quelli standard non passano da `/auth/conferma`,
      quindi il link di conferma non apre la sessione. HTML pronto in `docs/SUPABASE-SETUP.md` §4.

---

## 1. Stato dell'app oggi

`npm run build` ✅ e `npm run lint` ✅ passano. 40 pagine, TypeScript pulito.

### ✅ Fatto — Frontend (completo, ma con dati finti)

| Sezione | Pagine |
| --- | --- |
| Pubbliche | `/` landing, `/accedi`, `/registrati`, `/password-dimenticata`, `/nuova-password` |
| Riservate | `/home` (scena 3D), `/about` (profili team), `/lezioni` (7 moduli, 2 aperti), `/note` (5 aree, costellazione 3D), `/ctf`, `/eventi`, `/meeting` |
| Contenuti | 8 lezioni MDX: 2 networking + 6 vulnerabilità web |
| Pezzo forte | `SimulatoreProxy` interattivo (intercept, forward, drop, flag) |

### ✅ Fatto — Fase B1: account veri (Supabase Auth)

Codice **scritto e fatto bene** (revisionato il 13/12): nessun rilievo.

- `lib/dal.ts` usa `getClaims()` → verifica la **firma** del token, non si fida del cookie così com'è
- `proxy.ts` è dichiarato esplicitamente come **primo filtro non sufficiente**
- Le Server Action in `auth/azioni.ts` rivalidano **tutto** lato server
- Messaggi d'errore che **non permettono l'enumerazione** degli account
- `percorsoInterno()` blocca gli **open redirect**
- Nessuna password gestita a mano

### ❌ Da fare — tutto il resto del backend (B2 → B9)

Zero tabelle create, zero RLS, zero SQL.

- `data/*-mock.ts` (497 righe) sono ancora la **fonte di verità**
- Quiz e flag verificati **nel browser** → oggi `curl` sulla lezione `02-intercettiamo-un-login` restituisce **la flag in chiaro nell'HTML**

---

## 2. La procedura (quella che non ricordavamo)

**Regola d'oro: il browser MOSTRA, il server DECIDE.**

### Procedura Supabase → `docs/SUPABASE-SETUP.md`

1. Crea progetto `sec4her-dev`, **regione europea** (GDPR), piano Free
2. Copia Project URL + chiave **publishable** in `.env.local` (⚠️ mai la chiave *secret/service_role* in questa fase)
3. Authentication → Email abilitato, **Confirm email ON**, min 8 caratteri
4. Incolla i template email in italiano (Confirm signup + Reset password)
5. Esegui gli **11 test di verifica** in fondo al documento — incluso il `curl` che prova che il contenuto riservato non esca senza login

### Schema e fasi → `docs/PIANO-BACKEND.md`

17 tabelle con diagramma ER, tabella RLS riga per riga, fasi B0→B9 ognuna con il suo "come testarla".

---

## 3. Il piano, 21 dicembre → 11 gennaio

> Tre settimane piene a 12 ore al giorno sono **circa 250 ore**. Con quel budget B2→B6 ci sta davvero:
> quello che resta fuori di proposito è solo la **monetizzazione** (Stripe + bot Discord), che in
> `CLAUDE.md` è già Fase 3 e **non serve per andare online**.
>
> L'ordine non è casuale: prima si va online (altrimenti si lavora al buio e nessuna può provare),
> poi si chiude il buco di sicurezza, poi si collega il resto, poi la legge, poi i contenuti.

### Blocco 1 — 21 → 23 dicembre · il sito esiste per il mondo

- [ ] **PR `backend-auth` → `main`**, revisionata dalla co-founder ← *sblocca tutto il resto*
- [x] **Landing pubblica** ✅ *22/12* — `/` è una porta d'ingresso, non più un rimando al login
      → due cose sistemate strada facendo: il titolo `<h1>` ora esiste nell'HTML (prima lo disegnava
        JavaScript, quindi Google e le anteprime dei link vedevano un titolo vuoto) e l'invito
        principale non si fa più aspettare 1,4 secondi
- [ ] **Pubblicazione su Vercel** → `docs/PUBBLICARE-ONLINE.md`, sette passi
- [ ] Le tre impostazioni nel pannello Supabase (sezione 0) + template email in italiano
- [x] **B3, prima metà**: quiz e flag verificati **sul server** ✅ *22/12*
      → le soluzioni restano nel frontmatter (comodo per chi scrive) ma non escono dal server: le legge
        `lib/prove.ts`, che ha `server-only` in cima
      → l'esito dice **quali** domande hai sbagliato, mai **quale** fosse la risposta giusta
      → 13 controlli sulla correzione + 6 chiamate vere all'azione via HTTP: tutti passati

### Blocco 2 — 24 → 27 dicembre · il cuore: l'app parla col database

- [ ] **B3, seconda metà**: `lesson_progress`, XP e sblocchi letti e scritti dal database
      → test: gli XP restano dopo F5 **e** su un altro browser; rifare un quiz non regala XP
- [ ] **Caricare moduli e lezioni veri** al posto di `data/lezioni-mock.ts`
- [ ] **B4 eventi**: iscrizioni, posti, link della call solo a chi è iscritta
- [ ] **B5 CTF**: gruppi e limiti presi dal database invece che da `CtfProvider`

### Blocco 3 — 28 → 31 dicembre · legge, difesa, collaudo

- [ ] **Cancellazione account** (GDPR art. 17) — funzione `security definer` che cancella solo `auth.uid()`
- [ ] **Pagina privacy + consenso alla registrazione** (GDPR art. 13)
- [ ] **B9-lite**: Content-Security-Policy e altri header, limiti di frequenza su login e flag
- [ ] **SMTP vero** (Resend, 3.000 email/mese gratis) al posto delle email di prova di Supabase
- [ ] **Pentest interno** con `docs/TEST-CHECKLIST.md`: RLS, IDOR, XSS, CSRF

**🎯 Il 31 dicembre, obiettivo centrato: le cose difficili sono finite.**

### Blocco 4 — 1 → 6 gennaio · pannello e rifinitura

- [ ] **B6 pannello admin**: caricare lezioni, eventi e CTF **senza scrivere SQL** ← è ciò che rende
      il sito mantenibile da chi non programma
- [ ] Rifinitura frontend, con prova vera **da telefono in 4G**
- [ ] I **7 segnaposto `SOSTITUISCI`** in `config/links.ts`

### Blocco 5 — 7 → 11 gennaio · contenuti e lancio

- [ ] Lezioni OWASP nuove: **A06 Insecure Design**, **A02 completata**, **CSRF**
- [ ] Note **Linux** e **CTF** dai PDF (le aree esistono in `config/note.ts` e sono vuote)
- [ ] Collaudo finale e **annuncio su Discord**

### 🗓️ Dopo l'11 gennaio, di proposito

- **B7 Stripe** · **B8 bot Discord** · progetto Supabase di produzione separato · lezioni OWASP rimanenti

Nel frattempo eventi e ruoli si gestiscono **a mano via Discord/Cal.com**, esattamente come previsto
dall'architettura.

---

## 4. Contenuti — OWASP Top 10

### ⚠️ Prima cosa: allinearsi alla Top 10:**2025**

Stiamo lavorando sulla lista **2021**. La **OWASP Top 10:2025** è uscita a novembre 2025 e finalizzata a gennaio 2026: due categorie nuove e, soprattutto, **SSRF non è più A10** — è stata assorbita in A01.

**Conviene allinearsi ora** che il contenuto è ancora da scrivere, non dopo.

### Mappatura delle 6 lezioni esistenti

| Categoria 2025 | Stato | Dove |
| --- | --- | --- |
| **A01** Broken Access Control | ✅ | `01-controllo-accessi` + path traversal in `06` + SSRF in `04` |
| **A02** Security Misconfiguration | 🟡 parziale | solo "secrets nel codice" in `04` |
| **A03** Software Supply Chain Failures | ❌ | — |
| **A04** Cryptographic Failures | 🟡 parziale | solo HS256/JWT in `06` |
| **A05** Injection | ✅ forte | `03-xss`, `04-injection`, `05-ssti` |
| **A06** Insecure Design | ❌ | — |
| **A07** Authentication Failures | ✅ | `02-autenticazione` |
| **A08** Software or Data Integrity Failures | ❌ | — |
| **A09** Logging & Alerting Failures | ❌ | — |
| **A10** Mishandling of Exceptional Conditions *(nuova)* | ❌ | — |

**Da scrivere: 5 lezioni nuove + 2 da completare.**

La parte **attacco** (A01/A05/A07) è coperta bene. Manca tutta la parte **difesa e processo** (A03, A06, A08, A09, A10) — che è anche quella meno insegnata in giro: **è lì che possiamo differenziarci**.

### Bonus non-OWASP che una community CTF si aspetta

- [ ] CSRF
- [ ] Business logic flaws
- [ ] Race condition
- [ ] File upload
- [ ] CORS
- [ ] Information disclosure

### Contenuti realistici entro dicembre

5 lezioni nuove in 18 giorni = ~1 ogni 3 giorni **oltre al codice**. Realisticamente **2-3 entro dicembre**:

- [ ] **A06 Insecure Design** (nuova)
- [ ] **A02 Security Misconfiguration** (completare quella parziale)
- [ ] **CSRF**

Le altre a gennaio. I moduli 3-7 sono già `aperto: false`, quindi **non si vede nessun buco**.

---

## 5. Modulo 1 — Networking: verdetto

Letta per intero il 13/12. **Didatticamente molto buona, tecnicamente corretta.**

- Taglia l'oceano del networking a **5 concetti** (rete/protocollo, IP+porte, DNS, messaggio HTTP, HTTP vs HTTPS)
- Il blocco `NonTiServeOra` ("OSI, subnet, VLAN, NAT non ti servono ora") è **la scelta giusta**
- Il "Lato hacker" aggancia ogni concetto al **recon**

### Un solo rilievo (una riga di lavoro)

- [ ] Nel quiz, **401 e 403 hanno la stessa spiegazione** ("non sei autorizzata"). Ma nel modulo 2 la lezione `01-controllo-accessi` insegna proprio la differenza: **401 = chi sei** (autenticazione), **403 = cosa puoi fare** (autorizzazione). Distinguerli già qui.

### Materiale grezzo non ancora convertito

PDF ancora da trasformare in MDX:

- [ ] `Appunti Introduzione al networking/` → area `/note` **rete-web** (approfondimento)
- [ ] `Appunti Linux/` → area `/note` **linux** *(oggi vuota)*
- [ ] `Introduzione_CTF/` → area `/note` **ctf** *(oggi vuota)*

Le aree `/note` **Linux**, **CTF** e **OSINT** esistono in `config/note.ts` ma **non hanno ancora contenuti**.

---

## 6. Varie da non dimenticare

- [ ] `config/links.ts` — **7 segnaposto `SOSTITUISCI`** ancora da compilare: invito Discord, canale domande, Cal.com call 1:1, link Zoom/Meet/Discord degli eventi
- [ ] `CLAUDE.md` non menziona le sezioni `/note` e `/about` (aggiunte dopo): da aggiornare
- [ ] Prima del lancio: collegare un **SMTP vero** (Resend o Brevo). Le email gratuite di Supabase sono pochissime all'ora e servono solo ai test
- [ ] Creare il progetto Supabase **di produzione**, separato da `sec4her-dev`

---

## Riferimenti

- **Come si va online** → `docs/PUBBLICARE-ONLINE.md`
- **Mappa visiva dello stato** → `tracker/index.html` (doppio clic)

- [OWASP Top 10:2025 — Introduction](https://owasp.org/Top10/2025/0x00_2025-Introduction/)
- [Two New Web Application Risk Categories Added to OWASP Top 10](https://www.securityweek.com/two-new-web-application-risk-categories-added-to-owasp-top-10/)
- [OWASP Top 10: Broken access control still tops app security list](https://www.theregister.com/2025/11/11/new_owasp_top_ten_broken/)
- [What Changed in OWASP Top 10 2025](https://blog.qualys.com/qualys-insights/2026/06/15/what-changed-in-owasp-top-10-2025-and-recommendations-for-each-category)
