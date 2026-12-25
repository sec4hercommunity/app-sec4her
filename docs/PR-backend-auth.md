# Pull request `backend-auth` → `main`

**Come aprirla:** vai su
<https://github.com/sec4hercommunity/app-sec4her/compare/main...backend-auth?expand=1>,
incolla il testo qui sotto nella descrizione e premi *Create pull request*.
Poi aggiungi la co-founder come reviewer.

Questo file serve solo a quello: non fa parte dell'app e si può cancellare dopo il merge.

---

## Titolo

```
Backend: account, database protetto, le sezioni collegate e l'area admin
```

## Descrizione (da incollare)

```markdown
Questa PR porta su `main` tutto il lavoro fatto finora su `backend-auth`: una settantina di commit.
`main` oggi ha un solo commit, quindi di fatto è il primo vero arrivo del progetto.

È tanta roba in una volta sola, e me ne rendo conto. Sotto c'è un ordine di lettura
che non richiede di guardare tutto.

## Cosa c'è dentro, in breve

- **Account veri** con Supabase Auth: registrazione con conferma via email, login,
  logout, password dimenticata. Le password non le gestiamo noi.
- **Tredici tabelle** su Postgres, tutte con Row Level Security attiva *e* forzata.
- **Lezioni, Eventi, CTF Groups e sessioni live** collegati al database: non c'è più
  nessuna regola di sicurezza che viva nel browser, e non c'è più nessun dato finto in
  produzione.
- **Landing pubblica**: la radice del sito non chiede più le credenziali all'ingresso.
- **Cancellazione account, cambio email e informativa privacy** (GDPR art. 17 e 13).
- **Area admin** (`/admin`): eventi e sessioni live si pubblicano, si correggono e si
  tolgono dal sito, senza aprire il pannello di Supabase.
- **Header di sicurezza**: CSP con nonce e `strict-dynamic` sulle pagine riservate.

## Come revisionarla senza impazzire

Non serve leggere 199 file. Questi sei bastano a capire se l'impianto regge:

| File | Perché guardarlo |
|---|---|
| `lib/dal.ts` | L'unico posto dove si decide chi è l'utente. Usa `getClaims()`, cioè verifica la **firma** del token invece di fidarsi del cookie. |
| `proxy.ts` | Primo filtro delle pagine riservate. Non è la difesa: è il portiere. La difesa vera è `lib/dal.ts`, chiamato da ogni pagina. |
| `supabase/migrations/20261213120000_profiles.sql` | I permessi **per colonna**: RLS protegge le righe, non le colonne. Senza questo, un'utente poteva modificare la propria riga e scriversi `ruolo = admin`. |
| `supabase/migrations/20261213130000_lezioni.sql` | Il "forziere": `lesson_secrets` non è leggibile da nessun ruolo del browser. La flag è un hash bcrypt. |
| `app/(riservata)/lezioni/azioni.ts` | Come il server corregge quiz e flag senza mai far uscire le soluzioni. |
| `lib/validazione.ts` | `percorsoInterno()`, la difesa contro gli open redirect. |
| `app/(riservata)/admin/azioni.ts` | La parte nuova: l'unica dove una persona scrive cose che tutte le altre vedranno. Due serrature — `verificaAdmin()` sul server **e** le policy RLS che pretendono `is_admin()`. |
| `lib/intestazioni.ts` | Gli header di sicurezza. Il nonce viaggia anche sulla **richiesta**: senza quel passaggio Next non lo mette sui propri script e la CSP li blocca tutti. |

## Le tre cose di cui vorrei un parere

**1. Il bug che abbiamo chiuso il 22/12.** Prima una singola richiesta a `/lezioni`
restituiva **35 risposte di quiz e una flag** in chiaro: il catalogo intero finiva nel
browser. Misurato con `curl`, non dedotto. Ora le soluzioni restano sul server e il
browser riceve solo l'esito. Mi interessa sapere se vedi una strada che ho lasciato
aperta.

**2. L'ultimo posto di un evento.** `iscriviti_evento` blocca la riga (`for update`)
prima di contare: senza, due persone che cliccano nello stesso istante entrano
entrambe. **Non l'ho mai provato sotto carico vero** — è il test che mi manca.

**3. Le email delle socie.** Nei gruppi CTF finiva l'email di ogni partecipante nella
pagina di chiunque guardasse. Ora c'è una vista che espone solo nome e iniziale del
cognome. Guarda se ti convince come confine.

**4. L'area admin, che è nuova di oggi.** È l'unica parte del sito dove si scrive per
tutte le altre, quindi è quella dove un errore si vede subito. Il controllo che conta è
`verificaAdmin()` sul server; la voce nel menù compare solo alle admin, ma nascondere un
link non è una difesa e non la conto come tale. Prova ad aprire `/admin` da un account
normale scrivendolo nella barra degli indirizzi: deve mandarti su `/home`.

## Cosa NON c'è, di proposito

- **Stripe e membership** (fase B7): rimandati a gennaio, non servono per andare online.
- **Bot Discord** (B8): i ruoli si assegnano a mano nel frattempo.
- **Eventi, sessioni live e CTF veri**: le tabelle sono vuote. In sviluppo le pagine
  mostrano dati di esempio *con un avviso giallo che lo dichiara*; in produzione una
  tabella vuota resta una pagina vuota. Ora però si riempiono da `/admin`, non più dal
  pannello di Supabase.
- **Area admin per moduli e lezioni**: quelli nascono dai file MDX e si caricano con
  `npm run semina:lezioni`. Un file MDX è codice: resta in mano a chi scrive il codice.
- **CAPTCHA sul login**: i freni ci sono (30 tentativi ogni 5 minuti per IP, impostati
  in `supabase/config.jsonc`), il CAPTCHA no — vuole un account da un terzo e uno script
  esterno in pagina.

## Prove già fatte

- `npm run build`, `npm run lint`, `npx tsc --noEmit`: puliti.
- `npm run prova:lezioni` con un account vero: **11 prove su 11**. Verifica da loggata
  che le soluzioni restino illeggibili (403), che non ci si possa regalare XP scrivendo
  nei progressi (403) e che il freno a 10 tentativi al minuto scatti davvero.
- Open redirect: 13 varianti d'attacco riprovate dopo la correzione, tutte bloccate.

## Prove che mancano, e che vorrei facessi tu

Sono quelle che richiedono **due account diversi**, quindi non posso farle da sola:

- [ ] A non riesce a leggere il profilo di B
- [ ] A non riesce a scriversi `ruolo = admin`
- [ ] Due browser sullo stesso ultimo posto di un evento: deve entrare **una** sola
- [ ] I limiti dei CTF (5 gruppi, 5 persone) tengono anche forzandoli dalla console
- [ ] Il link della call: da un account **non** iscritto non deve comparire né in pagina
      né nel sorgente; dopo l'iscrizione sì
- [ ] Il cambio email: clicca **solo** la prima delle due conferme e prova a entrare col
      nuovo indirizzo. Non deve funzionare: se funzionasse, le due conferme sarebbero una

C'è una checklist completa in `docs/TEST-CHECKLIST.md`.

## Dopo il merge

Il sito va su Vercel: la procedura passo-passo è in `docs/PUBBLICARE-ONLINE.md`.
Finché questa PR non è unita, pubblicare metterebbe online la versione vuota.

Una cosa va fatta a mano, e prima di tutto il resto: **la prima admin**. Supabase →
Table Editor → `profiles` → la propria riga → `ruolo` da `member` ad `admin`. Nessuna
può promuoversi da sola — è voluto, ed è esattamente per questo che la prima va messa a
mano. Senza, `/admin` non si apre per nessuna.
```
