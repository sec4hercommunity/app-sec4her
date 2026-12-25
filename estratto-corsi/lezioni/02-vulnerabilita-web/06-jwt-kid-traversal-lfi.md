# JWT kid traversal + lettura file locale

**Modulo 02-vulnerabilita-web** · livello Avanzato · 30 min · 80 XP

_Estratto da `content/lezioni/02-vulnerabilita-web/06-jwt-kid-traversal-lfi.mdx`. Non modificare questo file: si rigenera._

---

_Lezione sec4her · Modulo 2 · livello avanzato · da un caso reale 🔓_

**Due bug che da soli sono «mezzi bug», concatenati diventano: forgi un token da admin E leggi qualsiasi file del server.**

> **Avanzato** _(attenzione)_
>
> Presuppone le basi (HTTP, cookie, autenticazione). Qui il valore non è il payload, è vedere **come si incatenano due debolezze**.

> **La promessa.** La seconda catena della serie. Dopo il parser differential, un altro modo in cui due crepe innocue si tengono per mano: una chiave scelta dal client e una validazione a metà. Impari a riconoscere l'input non fidato quando finisce in un percorso file, e a cercare la via che il controllo non copre.

**Mappa della lezione:** I concetti base · Due bug in catena · Bug 1: kid traversal · Bug 2: playlist abuse · La catena completa · La difesa

## Il filo

> **Il filo.** Il sistema si fida di qualcosa che il client controlla. Se lo scrivi tu, non è una prova.

### Passo 1 — I concetti che servono prima

#### Cos'è un JWT

Un **JWT** (JSON Web Token) è un «lasciapassare» che i siti danno dopo il login, al posto di tenere una sessione lato server. È una stringa in tre parti separate da punti: `header.payload.firma`.

- **header** — dice come è firmato il token (es. algoritmo `HS256`)
- **payload** — i dati (es. `{"isadmin": false}`)
- **firma** — un «sigillo» calcolato con una chiave segreta, che dovrebbe impedire di modificarlo

L'idea: se cambi il payload, la firma non torna più → il server rifiuta. **A meno che** tu non riesca a conoscere o controllare la chiave di firma. Ed è qui che nasce il bug.

#### HS256 e il punto debole

`HS256` è un algoritmo **simmetrico**: la *stessa* chiave serve sia per firmare sia per verificare. Conseguenza fondamentale: **se conosci la chiave, puoi forgiare token validi a piacere.** Normalmente la chiave è un segreto sul server. Ma se riesci a far usare al server una chiave che *tu* conosci... hai vinto.

#### Cos'è il path traversal

**Path traversal** = far leggere al programma un file diverso da quello previsto, infilando `../` (sali di una cartella) nel percorso. Se il codice fa `apri("/cartella/" + nome)` e tu metti `nome = ../../../../etc/passwd`, finisci a leggere file fuori dalla cartella prevista. La radice del problema è sempre la stessa: **input dell'utente usato in un percorso file senza sanificazione.**

### Passo 2 — Il quadro: due bug in catena

`Input attaccante (header 'kid' del JWT)  →  🔑 BUG 1: kid path traversal → forgia un token da admin  →  📄 BUG 2: playlist abuse → legge file locali  →  💥 Lettura di qualsiasi file (flag  →  segreti  →  chiavi)`

La catena completa: forgi un JWT da admin via il `kid` traversal → da admin invii una playlist malevola → il server legge un file locale arbitrario → il suo contenuto torna nella pagina.

### Passo 3 — Bug 1: kid path traversal → forgiare il token

Il `kid` («key id») è un campo dell'header JWT che dice al server *quale chiave* usare per verificare la firma. Il codice vulnerabile:

```python
kid = header.get("kid")      # l'attaccante controlla questo
key = load_key(kid)          # apre f"/tmp/keys/{kid}.txt"
```

Vedi il problema? Il `kid` viene dall'header del token — **non verificato, controllato dall'attaccante** — e finisce dritto in un percorso file, senza sanificazione. È **path traversal** applicato alla scelta della chiave di firma.

#### Il ragionamento (questo è l'oro)

Niente vieta che `kid` sia `../../../../qualche/file`. E qui scatta l'intuizione che lega i due concetti del passo 1:

1. HS256 è simmetrico → se controllo la chiave, forgio token validi.
2. Posso puntare `kid` a **un file di cui conosco/prevedo il contenuto**.
3. Quindi: punto `kid` a un file dal contenuto noto o vuoto → **conosco la chiave di firma** → firmo io stessa un token con `{"isadmin": true}` che verifica perfettamente.

Il trucco classico: puntare `kid` a un file **vuoto o prevedibile** (es. un README noto, o un path che dà contenuto vuoto). Se la chiave è «vuoto», firmo con chiave vuota. Il controllo `isadmin` è completamente aggirato.

> 🔑 **La firma del JWT doveva garantire «questo token è autentico». Ma se l'attaccante sceglie con quale chiave lo verifichi, la firma non garantisce più niente. Non far mai scegliere al client la chiave di verifica.**

### Passo 4 — Bug 2: playlist abuse → lettura file locale

Ora che sei admin, c'è una funzione che accetta una **playlist** (formato HLS/m3u8 — quello dello streaming video). Il codice valida il *nome* del file (una regex blocca il traversal sul filename), **ma non limita mai il `content`** della playlist.

#### Il ragionamento

Una playlist m3u8 è un file di testo che elenca «segmenti» (pezzi di video) da caricare. Ma i segmenti si possono riferire a file locali con lo schema `file://`:

```
#EXTM3U
#EXTINF:10,
file:///etc/passwd
```

Il player risolve diligentemente la playlist, legge il «segmento» referenziato via `file://`, e il gestore ti restituisce il primo megabyte nella risposta. **Questo è un primitivo di lettura file locale arbitraria** — esattamente ciò che useresti per leggere un file sensibile, o per leggere `/tmp/keys/*` e rendere il Bug 1 ancora più facile.

`La regex controlla il FILENAME (blocca il traversal lì)  →  ma NON controlla il CONTENT  →  playlist malevola con file:///percorso/file/sensibile  →  il player legge il file locale → il contenuto torna nella risposta`

> **Il difetto:** hanno protetto *una* via d'ingresso (il filename) ma ne hanno lasciata aperta un'altra (il contenuto). È lo stesso pattern dell'`X-Original-URL` (controlli una cosa, l'azione ne usa un'altra) e del parser differential: *la protezione guarda nel posto sbagliato.*

### Passo 5 — La catena completa

`1. kid traversal → chiave nota  →  2. forgio JWT isadmin:true  →  3. da admin invio playlist malevola  →  4. file:// legge il file che voglio  →  5. il contenuto torna nella pagina`

Due bug che da soli sarebbero limitati (un file read senza privilegi, o un token forge senza niente da fare) **insieme** danno accesso completo ai file del server.

### Passo 6 — Come difendersi

- **JWT `kid`:** non usare mai un valore controllato dal client come percorso file. Il `kid` va validato contro una **lista chiusa** di chiavi conosciute (allowlist), mai concatenato in un path. E in generale: non far scegliere al client l'algoritmo o la chiave di verifica.
- **Playlist / file read:** validare **tutto** l'input, non solo il filename. Bloccare lo schema `file://` nei contenuti; limitare il player a schemi sicuri (solo `http`/`https` verso domini permessi). *Se validi solo una parte dell'input, l'altra è la falla.*
- **Principio generale:** quando proteggi un input, chiediti *«quali altri modi ha questo dato di influenzare il sistema?»* — il filename era protetto, il contenuto no.

## Cosa portarti dietro (il metodo)

#### 🕶 Lato hacker — il punto

1. **I bug gravi sono catene.** Un file-read + un token-forge, da soli, sono mezze cose. Insieme = compromissione. Il hunter vede le connessioni.
2. **Input in un percorso file = sospetto immediato.** Ogni volta che un valore controllato dall'utente finisce in `open()`, `load()`, un path → pensa path traversal.
3. **«Hanno validato il filename ma non il contenuto.»** La protezione parziale è il nemico: cerca sempre la via d'ingresso che il controllo *non* copre.
4. **Il filo di sempre:** il sistema si fida di qualcosa che il client controlla (il `kid`, il contenuto della playlist). *Se lo scrivi tu, non è una prova.* — lo stesso principio della lezione [Authentication](/lezioni/02-vulnerabilita-web/02-autenticazione).

#### 🎒 Il bottino

- HS256 è simmetrico: chi controlla la chiave forgia token validi. Non far mai scegliere al client la chiave di verifica.
- Input in un percorso file = path traversal: sospetto immediato ogni volta che un valore utente finisce in un open()/load().
- La protezione parziale è il nemico: se validi solo una parte dell'input (il filename, non il contenuto), l'altra è la falla.

> **Allenati sul lab** _(suggerimento)_
>
> Questa catena nasce da un caso reale (anonimizzato). I singoli concetti li pratichi sui lab gratuiti e legali della Web Security Academy di PortSwigger: [JWT attacks](https://portswigger.net/web-security/jwt) e [Path traversal](https://portswigger.net/web-security/file-path-traversal). *Il valore è il ragionamento: vedere la catena, riconoscere l'input non fidato in un percorso, cercare la via che il controllo non copre.*

#### ❓ Domande da farti davanti a una catena

- Il client può scegliere la **chiave** o l'**algoritmo** di verifica? (Non dovrebbe mai.)
- C'è un valore controllato dall'utente che finisce in un **percorso file** (`open`, `load`, `kid`)?
- La validazione copre **tutto** l'input, o solo una parte (il filename ma non il contenuto)?
- «Quali **altri modi** ha questo dato di influenzare il sistema?»
- Due mezzi bug: cosa ottengo se li **concateno**?

---

**Prossima lezione — Hai finito il Modulo 2!**

Hai visto le vulnerabilità web dal lato di chi attacca — e di chi difende. Il prossimo passo è la pratica guidata sui lab di PortSwigger e le sessioni live. Ci vediamo lì.

> Due catene, un solo insegnamento: le crepe piccole, da sole, non fanno paura. Il mestiere è vedere come si tengono per mano. **Non sei sola.** 🔓

---

## La prova (quiz · si passa con 70%)

_Le risposte corrette non stanno qui: le verifica il server. Qui ci sono le domande._

**1. HS256 è un algoritmo simmetrico. Qual è la conseguenza per la sicurezza?**

- [ ] Nessuna, è sempre sicuro
- [ ] La stessa chiave firma e verifica: se conosci (o controlli) la chiave, puoi forgiare token validi a piacere
- [ ] Serve una chiave diversa per ogni utente

**2. Il campo «kid» del JWT viene usato per aprire un file (es. la chiave). Qual è il difetto?**

- [ ] Il kid è troppo corto
- [ ] Il kid è controllato dall'attaccante e finisce in un percorso file senza sanificazione: path traversal sulla scelta della chiave
- [ ] Il kid non serve a niente

**3. Cos'è il path traversal?**

- [ ] Un modo per velocizzare l'app
- [ ] Infilare ../ in un percorso per far leggere al programma un file fuori dalla cartella prevista
- [ ] Un tipo di cifratura

**4. La funzione playlist valida il nome del file ma non il contenuto. Cosa insegna?**

- [ ] Che validare il filename basta
- [ ] Che la protezione parziale è il nemico: se validi solo una parte dell'input, l'altra è la falla
- [ ] Che le playlist sono sempre sicure

**5. Qual è il filo che lega kid traversal e playlist abuse?**

- [ ] Usano lo stesso linguaggio
- [ ] Il sistema si fida di qualcosa che il client controlla (il kid, il contenuto della playlist): se lo scrivi tu, non è una prova
- [ ] Sono entrambi attacchi al browser

