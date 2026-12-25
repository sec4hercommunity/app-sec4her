# Injection, SSRF e secrets nel codice

**Modulo 02-vulnerabilita-web** · livello Intermedio · 35 min · 60 XP · sessione live `sessione-02-owasp`

_Estratto da `content/lezioni/02-vulnerabilita-web/04-injection-ssrf-secrets.mdx`. Non modificare questo file: si rigenera._

---

_Lezione sec4her · Modulo 2 · dalla sedia dell'attaccante e di chi difende 🔓_

**La maggior parte delle vulnerabilità web è la stessa storia: un input non attendibile viaggia fino a un punto dove viene «fidato» — e lì fa danni.**

> **La promessa.** Tre nomi che spaventano — injection, SSRF, secret leak — sono in realtà **la stessa forma**. Quando l'avrai vista una volta, la riconoscerai ovunque. E imparerai la domanda che decide ogni caso: non «fa paura?», ma «l'input raggiunge il sink senza essere neutralizzato?».

**Mappa della lezione:** Injection · SSRF · Secrets nel codice · La domanda

## Il filo rosso: SOURCE → SINK

> **Il filo.** Una vulnerabilità è reale solo se l'input arriva al sink E niente nel mezzo lo neutralizza.

> 🖼 **Source → Sink** — il viaggio dell'input fino all'operazione pericolosa _(sul sito è interattivo)_

- **source:** form / URL / header
- **sink:** operazione pericolosa
- **guardia:** un sanitizer
- **sicuro:** C'è una guardia tra source e sink (parametrizzazione, allowlist): il taint si interrompe, l'input resta un dato.
- **vulnerabile:** L'input attraversa l'app e raggiunge l'operazione pericolosa senza che niente lo neutralizzi.

- **Source** = dove l'input entra (form, URL, header, file).
- **Sink** = l'operazione pericolosa dove il dato «detona» (query, richiesta HTTP, comando).
- Le tre vulnerabilità qui sotto sono tre istanze della stessa idea.

### Passo 1 — Injection (SQL / NoSQL)

**Il concetto in una frase:** il tuo input **smette di essere un dato e diventa un'istruzione**, perché l'hai mischiato nella stessa stringa del comando. Il motore non distingue più «cosa cercare» da «cosa fare».

```
input:    ' OR '1'='1
l'app concatena:   SELECT * FROM users WHERE name = ' + input + '
risultato:         ...WHERE name = '' OR '1'='1'
→ '1'='1' è SEMPRE vero → ritorna TUTTE le righe → auth bypass
```

L'apice `'` dell'attaccante **chiude** la tua stringa. Tutto ciò che viene dopo non è più un nome: è **logica di query** che il motore esegue.

> 🖼 **Source → Sink** — il viaggio dell'input fino all'operazione pericolosa _(sul sito è interattivo)_

- **source:** campo username / password
- **sink:** query SQL al database
- **guardia:** query parametrizzata
- **sicuro:** Il dato viaggia separato dal comando (name = ?): resta un VALORE, non può diventare sintassi.
- **vulnerabile:** L'input è concatenato nella stringa della query: diventa SINTASSI e cambia ciò che la query fa.

#### NoSQL è la stessa idea, forma diversa

MongoDB non interpreta SQL — ma l'input può diventare **logica di query** se arriva a un **filtro** come oggetto invece che come valore.

```
db.users.find({ "user": input_user, "pass": input_pass })
input malevolo:  pass = { "$ne": null }   → "password diversa da niente" → combacia con tutti
```

Il pericolo sono gli **operatori** (`$ne`, `$gt`, `$where`) dentro un filtro di `find()`/`update()`.

> **Punto chiave:** l'injection NoSQL vive nei **filtri di query**. Un `insert_one()` che scrive un documento con chiavi fisse e input solo come *valori* NON valuta logica di query → i valori sono salvati come dati, non eseguiti.

#### Come si prova (ottica attaccante)

##### 🕶 Lato hacker

- Lancia un singolo apice `'` su ogni campo. Errore 500 o messaggio SQL = la stringa si è rotta = iniettabile.
- `' OR '1'='1` sui login per rendere il `WHERE` sempre vero.
- **Blind time-based:** un payload che forza un ritardo (`WAITFOR DELAY`). Se la pagina si blocca 5 secondi, controllo la query anche senza vederne l'output.
- NoSQL: invia `{"$ne": null}` o `{"$gt": ""}` dove ci si aspetta una stringa.

#### Dove vive (il sink) e cosa lo uccide

Qualsiasi chiamata al DB dove l'input è **concatenato**. **Sink sicuro:** l'input entra solo come *valore* (parametro bound, o valore di campo in un insert).

- **Query parametrizzate / prepared statement** — il fix numero 1. Il dato viaggia *separato* dal comando, non può mai diventare sintassi.
- NoSQL: valida i tipi, forza le stringhe, rifiuta i dizionari.

> 🔑 **Se l'input può cambiare ciò che la query FA, non solo ciò che CERCA, è iniettabile.**

### Passo 2 — SSRF — Server-Side Request Forgery

**Il concetto in una frase:** costringi **il server** a fare una richiesta *al posto tuo*. Ora bussi dall'**interno** della rete — oltre il firewall, con i privilegi del server.

**Dove punta il server, se controlli tu la URL**

- `169.254.169.254` → metadata cloud (AWS/Azure/GCP) → **credenziali temporanee** dell'istanza
- `10.0.0.5:8080` → admin panel interno, non esposto a internet
- `localhost:6379` → redis / db senza autenticazione

L'obiettivo più ambito è l'endpoint dei **metadati cloud** `169.254.169.254`: restituisce credenziali temporanee. Da lì l'attaccante si muove nel cloud.

#### La domanda che decide tutto: l'attaccante controlla l'HOST?

```
url = user_input                        → SSRF REALE (possiede l'host)
url = "https://api.fidato.com/" + path  → vincolato (solo path, host fisso)
url = "https://fidato.com/?q=" + enc(x) → NON sfruttabile (host fisso + guardia)
```

Se l'host è fisso e validato, l'input finisce solo nella query string — e **non è SSRF**, perché la destinazione non cambia.

#### Come si prova + il sacchetto dei bypass

##### 🕶 Lato hacker

- Ogni campo che accetta una URL è un candidato: webhook, «importa da link», avatar-da-URL, «genera PDF da URL».
- Puntalo a un server che controllo → se ricevo la chiamata, il server fa richieste che dirigo io. Poi pivot verso l'interno.
- Blocchi «localhost»? Provo `127.0.0.1`, `0.0.0.0`, `[::1]`, o l'IP in decimale.
- **Redirect:** la mia URL passa il controllo, poi fa un 302 verso l'IP interno.
- **DNS rebinding:** l'hostname risolve «sicuro» al controllo, «interno» alla richiesta.

#### Cosa lo uccide

- **Allowlist** di host + scheme: rifiuta tutto ciò che non è *esattamente* consentito — e ricontrolla *dopo* la risoluzione DNS.
- Non far mai fornire all'utente scheme + host; solo un path vincolato su una base hardcoded.
- Blocca i range privati; disabilita il following dei redirect.

> 🔑 **L'SSRF riguarda la DESTINAZIONE. Se non posso spostare l'host, non posso forgiare la richiesta — qualunque cosa metta nella query string.**

### Passo 3 — Hardcoded secrets (password/chiavi nel codice)

**Il concetto in una frase:** una password scritta nel sorgente non è nascosta — è **pubblicata**. E Git la ricorda *per sempre*, anche dopo che cancelli la riga.

**Dove finisce un segreto scritto nel codice**

- la **git history** (per sempre, anche dopo la delete)
- ogni **fork** e **clone**
- i **log** di CI / i backup
- i **laptop** di ogni dev

- Una connection string di produzione trapelata = lettura/scrittura diretta sui dati. Nessuna catena di exploit necessaria.
- Difficile da ruotare → nessuno lo fa → lo stesso segreto vive per anni.
- **Raggio d'impatto:** copiato in fork, log, backup, CI che non controlli.

#### Caso speciale: la chiave di firma delle sessioni

Una chiave che **firma i cookie di sessione** (es. `SECRET_KEY` in Flask) è ancora più critica: chi la conosce può **forgiare sessioni valide** — fabbricarsi un cookie «sono l'admin» che l'app accetta come autentico. È game over per l'autenticazione (collega questo a [Authentication](/lezioni/02-vulnerabilita-web/02-autenticazione): «se lo scrivi tu, non è una prova» — qui l'attaccante *diventa* chi firma). Ruotarla invalida tutte le sessioni attive.

#### Come si cercano (ottica attaccante)

##### 🕶 Lato hacker

- Clona il repo e fai grep di **tutta la history** (con tool come `trufflehog`, `gitleaks`).
- Cerca su GitHub pubblico pattern come `mongodb://`, `password=`, chiavi API.
- Un segreto cancellato è ancora in `git log` → **cancellare ≠ rimuovere**.
- Dove vive: file di config, `Dockerfile`, YAML di CI, messaggi di commit, fixture di test, e vecchi valori **commentati** — gli scanner leggono anche i commenti.

#### Cosa lo uccide

`Secret store (Vault / K8s Secret) — l'unica copia reale  →  iniettato a runtime come variabile d'ambiente  →  il codice legge un RIFERIMENTO (os.environ) mai il valore`

- Il segreto vive in un **Secret store** → iniettato come env var → il codice legge `os.environ`. Il valore non è mai nel sorgente.
- **Ruota** qualunque segreto abbia mai toccato il repo — trattalo come compromesso. Spostarlo è *cleanup*; la rotazione lo neutralizza davvero.
- `.gitignore` + scanner di segreti pre-commit, così non rientra più.

> 🔑 **Non puoi de-pubblicare un segreto. La rotazione è il fix; spostarlo fuori dal codice è solo pulizia.**

### Passo 4 — La domanda dietro tutte e tre

Quando valuti una segnalazione, non chiederti «fa paura?» — chiediti la domanda specifica che decide il caso:

| Vulnerabilità | La domanda che decide | Sicuro se… |
|---|---|---|
| **Injection** | l'input diventa *logica* di query o resta *valore*? | resta valore (parametro / valore di campo) |
| **SSRF** | l'attaccante può controllare l'*host*? | host fisso e validato |
| **Secret hardcoded** | il valore ha mai toccato il repo? | mai nel repo (Secret store + rotazione) |

> **Il principio unico — SOURCE → SINK.** Ognuna è la stessa forma: input non attendibile (source) attraversa l'app e raggiunge un'operazione pericolosa (sink). È reale solo se l'input arriva al sink *e* niente in mezzo lo neutralizza. Gli scanner automatici (SAST) **vedono il flusso** ma spesso **non vedono la protezione in mezzo** → falsi positivi. Il giudizio umano verifica *cosa c'è tra source e sink*.

## Glossario rapido

> **Le parole che useremo** _(nota)_
>
> - **Taint (dato «sporco»):** input non attendibile di cui si tiene traccia mentre attraversa il codice.
> - **Sanitizer:** operazione che «pulisce» il dato e interrompe il taint (parametrizzazione, allowlist).
> - **Source:** punto d'ingresso dell'input non attendibile.
> - **Sink:** operazione pericolosa dove il dato può causare danno.
> - **Allowlist:** elenco chiuso di valori permessi; tutto il resto è rifiutato (più sicuro di una blocklist).
> - **Rotazione:** sostituire un segreto con uno nuovo, rendendo inutile quello vecchio esposto.

## Il collegamento con le altre lezioni

Il filo **source → sink** è lo stesso di tutto il percorso:

- [XSS](/lezioni/02-vulnerabilita-web/03-xss): l'input (source) raggiunge l'HTML (sink) e viene eseguito invece che mostrato.
- [Controllo accessi](/lezioni/02-vulnerabilita-web/01-controllo-accessi): il parametro che controlli tu decide i permessi senza verifica.
- [Authentication](/lezioni/02-vulnerabilita-web/02-autenticazione): «se lo scrivi tu, non è una prova» — input non fidato trattato come fidato.
- [Parser differential + SSTI](/lezioni/02-vulnerabilita-web/05-parser-differential-ssti): l'input raggiunge il template come codice invece che come dato.

*Lingue diverse, stesso peccato originale: input trattato come fidato quando non lo è.*

#### 🎒 Il bottino

- Injection, SSRF e secret leak sono la stessa forma: input non fidato (source) che raggiunge un'operazione pericolosa (sink) senza essere neutralizzato.
- Injection = valore vs sintassi; SSRF = chi controlla l'host; secret = la rotazione, non lo spostamento, è il fix.
- Gli scanner vedono il flusso ma non la guardia in mezzo: il giudizio umano verifica cosa c'è tra source e sink.

> **Allenati sul lab** _(suggerimento)_
>
> Qui hai imparato la **forma comune**. La pratica si fa sui lab gratuiti e legali della Web Security Academy di PortSwigger: [SQL injection](https://portswigger.net/web-security/sql-injection), [NoSQL injection](https://portswigger.net/web-security/nosql-injection) e [SSRF](https://portswigger.net/web-security/ssrf). *Lezione dalla sedia dell'attaccante e di chi difende: il valore è la domanda che decide ogni caso.*

#### ❓ Domande da farti davanti a un input

- Dov'è il **source** e dov'è il **sink**? Cosa c'è **in mezzo**?
- In una query: l'input resta un **valore** o può diventare **sintassi**?
- In una URL fornita dall'utente: posso spostare l'**host**, o solo il path/la query?
- Questo segreto ha **mai toccato** il repo? È stato **ruotato**, o solo spostato?
- C'è davvero una **guardia** tra source e sink, o lo scanner ha segnalato un flusso già protetto?

---

**Prossima lezione — Parser differential + SSTI → RCE**

Da qui in poi si sale di livello: due bug piccoli, innocui da soli, che concatenati diventano Remote Code Execution. Il livello del bug bounty vero. (Si sblocca quando finisci le basi del modulo.)

> Tre nomi spaventosi, una sola domanda: *l'input raggiunge il sink senza che niente lo neutralizzi?* Quando la vedi una volta, la vedi ovunque. **Non sei sola.** 🔓

---

## La prova (quiz · si passa con 70%)

_Le risposte corrette non stanno qui: le verifica il server. Qui ci sono le domande._

**1. Qual è il principio unico dietro injection, SSRF e secrets?**

- [ ] Usano tutti lo stesso payload
- [ ] SOURCE → SINK: input non fidato attraversa l'app e raggiunge un'operazione pericolosa; è reale solo se niente in mezzo lo neutralizza
- [ ] Colpiscono solo i database

**2. Quando un input è davvero «iniettabile» in una query?**

- [ ] Quando è molto lungo
- [ ] Quando può cambiare ciò che la query FA, non solo ciò che CERCA
- [ ] Sempre, se contiene un apice

**3. Cosa decide se un endpoint che scarica una URL è vulnerabile a SSRF?**

- [ ] Se l'attaccante può controllare l'HOST di destinazione
- [ ] Se l'URL è lunga
- [ ] Se usa HTTP invece di HTTPS

**4. Hai trovato una password nel codice e l'hai cancellata dal file. Basta?**

- [ ] Sì, non è più nel codice
- [ ] No: Git la ricorda per sempre; va RUOTATA. Spostarla è solo pulizia, la rotazione la neutralizza
- [ ] Basta aggiungerla a .gitignore

**5. Perché gli scanner automatici (SAST) danno spesso falsi positivi su questi bug?**

- [ ] Perché sono lenti
- [ ] Perché vedono il flusso source→sink ma spesso non vedono la protezione in mezzo
- [ ] Perché non leggono il codice

