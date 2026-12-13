# Sec4Her — Next steps

_Checklist operativa, 13 dicembre 2026. Da spuntare passo per passo._
_Fonti: `docs/PIANO-BACKEND.md` (schema e fasi), `docs/SUPABASE-SETUP.md` (procedura Supabase), `docs/TEST-CHECKLIST.md` (pentest)._

> **Scadenza: 31 dicembre 2026** → restano **18 giorni** per sviluppo **e** contenuti.

---

## 0. I 3 blocchi da sciogliere subito 🔴

Finché questi tre restano aperti, non si va avanti: l'app **non si apre nemmeno in locale**.

- [ ] **`main` ha un solo commit.** I 39 commit di `backend-auth` (lezioni, home, CTF, eventi, about, note…) non sono mai stati mergiati. Nessuna PR mai aperta. **Se si rompe il portatile, si perde tutto.**
- [ ] **`.env.local` non esiste.** Il progetto Supabase non è mai stato creato → **serve il tuo account, non posso farlo io**: è il passo 2 qui sotto.
      ✅ *Il 503 su ogni pagina però è risolto*: ora in sviluppo parte la **modalità vetrina** e la grafica si vede lo stesso (`config/vetrina.ts`).
- [ ] **Fase B1 non committata.** 31 file tra modificati e nuovi, solo sul disco.

Più uno arancione:

- [x] ~~**Next.js 16.4.2 → 7 advisory di sicurezza**~~ → **risolto il 13/12**: aggiornato a **16.5.1** + tutte le altre librerie all'ultima versione. `npm audit` → **0 vulnerabilità**.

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

## 3. Piano fino al 31 dicembre

> **La verità sui tempi:** B2→B9 completo + i contenuti in 18 giorni **non ci sta**. Stripe + webhook + bot Discord + pannello admin da soli valgono più di due settimane.
> **Il taglio giusto è la monetizzazione**: in `CLAUDE.md` è già Fase 3 e **non serve per andare online**.

### Settimana 1 — 13→20 dicembre · sbloccare e mettere in sicurezza

- [x] **1.** ~~`npm audit fix` → Next.js aggiornato~~ **fatto il 13/12** (16.4.2 → 16.5.1, 0 vulnerabilità)
- [ ] **2.** Crea il progetto Supabase + `.env.local` + esegui gli 11 test
- [ ] **3.** **Commit + PR di `backend-auth` su `main`** ← *la cosa più urgente in assoluto*
- [ ] **4.** Deploy su Vercel (per smettere di lavorare al buio)
- [x] **5.** **Fase B2 — profiles**: trigger alla registrazione + RLS → **codice scritto il 13/12**
      → `supabase/migrations/20261213120000_profiles.sql` (tabella, trigger, `is_admin()`, RLS, permessi per colonna)
      → `lib/dal.ts`: `profiloCorrente()`, `verificaProfilo()`, `verificaAdmin()`
      → pagina `/profilo` con Server Action per cambiare nome e cognome
      - [ ] **resta da fare da te:** applicare il file SQL nel SQL Editor di Supabase (passo 6 di `docs/SUPABASE-SETUP.md`)
      - [ ] **resta da fare da te:** i 5 test con due account A e B (in fondo al file SQL)

### Settimana 2 — 21→27 dicembre · il cuore

- [ ] **6.** **Fase B3 — lezioni**: `lesson_progress`, quiz e flag verificati **sul server**, flag **fuori** dal frontmatter, XP persistenti
      → *è la fase che trasforma il sito da demo a scuola vera*
      → test: `curl … | grep sec4her{` non trova niente; XP restano dopo F5 e su un altro browser
- [ ] **7.** **Fase B9-lite**: security headers (Content-Security-Policy) + rate limit su login e flag

### Settimana 3 — 28→31 dicembre · chiudere

- [ ] **8.** **B4 eventi _oppure_ B5 CTF** — una sola delle due, **non entrambe**
      → *suggerita: **B5 CTF**, più legata alla community*
- [ ] **9.** **Pentest interno** con `docs/TEST-CHECKLIST.md` (RLS, IDOR, XSS, CSRF)

### 🗓️ Rimandato a gennaio

- B6 admin · B7 Stripe · B8 Discord

Nel frattempo gli eventi si gestiscono **a mano via Discord/Cal.com**, esattamente come previsto dall'architettura.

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

- [OWASP Top 10:2025 — Introduction](https://owasp.org/Top10/2025/0x00_2025-Introduction/)
- [Two New Web Application Risk Categories Added to OWASP Top 10](https://www.securityweek.com/two-new-web-application-risk-categories-added-to-owasp-top-10/)
- [OWASP Top 10: Broken access control still tops app security list](https://www.theregister.com/2025/11/11/new_owasp_top_ten_broken/)
- [What Changed in OWASP Top 10 2025](https://blog.qualys.com/qualys-insights/2026/06/15/what-changed-in-owasp-top-10-2025-and-recommendations-for-each-category)
