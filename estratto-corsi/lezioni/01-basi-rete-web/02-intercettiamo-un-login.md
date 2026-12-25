# Intercettiamo un login (simulazione)

**Modulo 01-basi-rete-web** · livello Da zero · 20 min · 50 XP · sessione live `sessione-01-caido`

_Estratto da `content/lezioni/01-basi-rete-web/02-intercettiamo-un-login.mdx`. Non modificare questo file: si rigenera._

---

_Lezione sec4her · giorno 1 · si fa, poi si capisce 🔓_

**Nella lezione prima hai letto com'è fatta una lettera HTTP. Adesso ti metti in mezzo e la guardi passare. Poi provi a cambiarla.**

> **La promessa.** Questa è una **simulazione**: tutto succede nel tuo browser, su un sito finto creato da noi. Non rompi niente, non serve installare nulla. Nella **sessione live** rifaremo la stessa cosa con un proxy vero (Caido).

## Il filo

> **Il filo.** Il web è uno scambio di messaggi. Oggi ci mettiamo in mezzo.

> 🖼 **Scambio di messaggi** — richiesta e risposta, una accanto all’altra _(sul sito è interattivo)_

- **da:** TU (il browser)

Un **proxy** è come un postino curioso: ogni lettera che parte dal tuo browser passa prima da lui. Lui la può **leggere**, **fermare** e perfino **modificare** prima di consegnarla.

## Missione: entra come admin

> 🖼 **Simulatore di proxy** — una richiesta che si può modificare al volo _(sul sito è interattivo)_

- **sito:** Biblioteca Bug (sito finto)
- giulia — libri2026

- intercept — 1. Attiva l'intercettazione (Intercept ON).
- login — 2. Fai login nel sito con giulia / libri2026.
- leggi — 3. La richiesta è ferma nel proxy. Clicca su metodo, URL, header e body per capire cosa sono.
- inoltra — 4. Premi Forward e guarda la risposta: status 200, sei dentro come 'user'.
- modifica — 5. Rifai il login, ma prima di inoltrare cambia nel body role=user in role=admin.
- flag — 6. Inoltra di nuovo: nella risposta trovi la flag. Copiala qui sotto!

**richiesta**

```http
POST /login HTTP/1.1
Host: biblioteca-bug.sec4her.lab
User-Agent: Mozilla/5.0
Content-Type: application/x-www-form-urlencoded
Cookie: session=7f3a9c

username=giulia&password=libri2026&role=user
```

**rispostaUser**

```http
HTTP/1.1 200 OK
Content-Type: text/html
Set-Cookie: session=7f3a9c; HttpOnly

<h1>Ciao giulia! Ecco i tuoi libri.</h1>
```

**rispostaAdmin**

```http
HTTP/1.1 200 OK
Content-Type: text/html
Set-Cookie: session=7f3a9c; HttpOnly

<h1>Pannello ADMIN</h1>
<p>sec4her{…}</p>
```

**rispostaErrore**

```http
HTTP/1.1 401 Unauthorized

<h1>Username o password errati</h1>
```


#### 🕶 Lato hacker — il punto

Cosa è successo? Il sito si **fidava** di un valore che arrivava dal browser (`role=user`). Ma tutto quello che parte dal browser lo puoi cambiare. Regola d'oro: **mai fidarsi dell'input dell'utente**. Questo errore ha un nome che incontrerai nel modulo OWASP: *Broken Access Control*.

#### ❓ Domande da farti (il ragionamento da pentester)

- Quali valori nella richiesta posso cambiare io?
- Il server **controlla** davvero quei valori, o si fida?
- Cosa succede se cambio un valore in qualcosa che non dovrei avere?
- Come cambia lo **status code** quando sbaglio password?

#### 🎒 Il bottino

- Un proxy sta in mezzo tra browser e server e può leggere, fermare e modificare le richieste.
- Nel login i dati viaggiano nel BODY di una richiesta POST.
- Se il server si fida di un valore mandato dal browser, quel valore si può manipolare.

#### ✍️ Compito

Prenota la **sessione live**: rifaremo questa missione insieme con **Caido**, su un lab vero. Porta il tuo laptop!

> Hai appena modificato la tua prima richiesta HTTP. Ricordati questa sensazione: è così che inizia. 🔓

---

## La prova (flag)

Si consegna una flag. 

_La flag non sta qui: nel database è solo un hash bcrypt e la confronta il server._
