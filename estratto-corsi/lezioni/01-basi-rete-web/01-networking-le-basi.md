# Networking: le basi (quelle che servono davvero)

**Modulo 01-basi-rete-web** · livello Da zero · 15 min · 50 XP · sessione live `sessione-01-caido`

_Estratto da `content/lezioni/01-basi-rete-web/01-networking-le-basi.mdx`. Non modificare questo file: si rigenera._

---

_Lezione sec4her · giorno 1 · da zero 🔓_

**Non ti serve diventare esperta di reti. Ti serve capire UNA cosa: come il tuo browser e un sito si scambiano messaggi. Da lì, l'hacking diventa ovvio.**

> **La promessa.** Questa lezione è corta di proposito. Il networking è un oceano, ma per iniziare a fare hacking web **ti bastano 5 concetti**. Il resto lo imparerai quando ti servirà, un pezzo alla volta. Non devi sapere tutto. Devi solo iniziare.

**Mappa della lezione:** Rete · IP e porte · DNS · Messaggio HTTP · HTTP vs HTTPS

## Il filo di tutta la lezione

> **Il filo.** Tutto il web è uno scambio di messaggi. Tu chiedi, il sito risponde. Sempre.

> 🖼 **Scambio di messaggi** — richiesta e risposta, una accanto all’altra _(sul sito è interattivo)_

- **da:** TU (il browser)
- **a:** IL SITO (il server)
- **andata:** 1. una domanda (richiesta)
- **ritorno:** 2. una risposta

Tutto quello che vedi sotto serve solo a capire *come* viaggia quel messaggio. E l'hacking web, in fondo, è imparare a **leggere e cambiare** quei messaggi.

### Passo 1 — Cos'è una rete (in 30 secondi)

Una **rete** è semplicemente un insieme di dispositivi collegati che si scambiano informazioni: il tuo telefono, il computer, il router di casa, i server dei siti. Via cavo o via Wi-Fi, il concetto è uno solo: **dispositivi che si parlano.**

Ma non basta essere collegati: devono usare le stesse *regole*. Quelle regole si chiamano **protocolli**.

**Protocollo:** un accordo su come ci parliamo.

##### 🕶 Lato hacker

Se capisci le regole con cui due sistemi si parlano, puoi anche capire come *rompere* quella conversazione. Ma ci arriviamo.

### Passo 2 — Gli indirizzi: IP e porte

Perché un messaggio arrivi alla destinazione giusta, serve un **indirizzo**.

> 🖼 **Il palazzo e le porte** — IP e porte spiegati come indirizzo e appartamento _(sul sito è interattivo)_

- **ip:** 192.168.1.25
- 80 — HTTP — siti web non protetti
- 443 — HTTPS — siti web protetti
- 25 — Posta — invio email


- **L'indirizzo IP** = l'indirizzo del **palazzo**. Un numero tipo `192.168.1.25` che identifica un dispositivo sulla rete.
- **La porta** = il numero dell'**appartamento**. Un dispositivo fa tante cose insieme, e le porte servono a distinguerle.

Quindi `sito.com:443` vuol dire: *il palazzo sito.com, appartamento 443 (quello del web sicuro)*.

**Check rapido —** Un sito HTTPS risponde di solito su quale porta?

- [ ] 80
- [ ] 443
- [ ] 25

##### 🕶 Lato hacker

Sapere quali porte sono "aperte" su un server ti dice quali servizi sta facendo girare, e ogni servizio è una possibile porta d'ingresso. Questo è il primo passo del **recon**.

### Passo 3 — Il DNS: la rubrica del web

Tu digiti `google.com`, non un numero. Ma la rete lavora con gli **IP**. Chi traduce il nome nel numero? Il **DNS** (Domain Name System): la **rubrica telefonica del web**.

> 🖼 **La rubrica DNS** — dal nome al numero _(sul sito è interattivo)_

- google.com — 142.250.180.14
- sec4her.it — 76.76.21.21
- portswigger.net — 52.85.151.10


Prima ancora di collegarsi al sito, il browser chiede al DNS: *"qual è l'IP di google.com?"*. Il DNS risponde col numero, e **poi** il browser può mandare la richiesta.

##### 🕶 Lato hacker

Il DNS a volte "rivela" informazioni su un'azienda: sottodomini nascosti, server interni. È un'altra fonte di recon. E alcuni attacchi giocano proprio sul far risolvere un nome a un indirizzo diverso da quello giusto.

### Passo 4 — Il messaggio HTTP: la lettera vera

Ecco il **cuore di tutto**. La richiesta che il browser manda al server è come una **lettera**, con una struttura precisa. Passa il mouse (o tocca) su ogni parte:

> 🖼 **La lettera HTTP** — le parti di una richiesta, smontate _(sul sito è interattivo)_

**richiesta**

```http
POST /login HTTP/1.1
Host: sito.com
User-Agent: Mozilla/5.0
Cookie: session=abc123
Content-Type: application/x-www-form-urlencoded

username=giulia&password=segreta123
```

- metodo — POST — Che tipo di lettera è. GET = dammi, POST = ti mando.
- url — /login — A quale pagina va la lettera.
- header — Host … Content-Type — La busta: chi sei, che browser usi, il tuo 'biglietto' (cookie).
- body — username=…&password=… — Il contenuto. Nel login: username e password.


E il server risponde con la **sua** lettera, che ha uno **status code**: il suo "sì / no". Gira le carte:

> 🖼 **Gli status code** — cosa risponde il server _(sul sito è interattivo)_

- 200 — Ok, ecco la pagina
- 302 — Spostati, vai altrove (redirect)
- 401 — Non sei autorizzata
- 403 — Non sei autorizzata
- 404 — Non trovato
- 500 — Errore del server


##### 🕶 Lato hacker — il punto

**Questa è la parte più importante di tutte.** Quasi tutto l'hacking web consiste nel leggere queste lettere e scriverne di "strane" per vedere come reagisce il server. Metodo, header, body, status code: imparerai a riconoscerli a colpo d'occhio. Quando apri un proxy (Caido/Burp), sono **esattamente** queste lettere che vedi passare.

### Passo 5 — HTTP vs HTTPS: la cartolina e la busta chiusa

> 🖼 **Cartolina o busta** — HTTP in chiaro contro HTTPS _(sul sito è interattivo)_

- **messaggio:** username=giulia&password=segreta123

- **HTTP** (porta 80) = una **cartolina**: il messaggio viaggia in chiaro, chiunque lo intercetti lo legge.
- **HTTPS** (porta 443) = una **busta chiusa e sigillata**: il messaggio è cifrato con **TLS**. Chi lo intercetta vede solo roba illeggibile.

Oggi quasi tutti i siti usano HTTPS: è quello con il lucchetto 🔒 nel browser.

##### 🕶 Lato hacker

Errore comune: HTTPS protegge il messaggio **in viaggio**, ma non rende il sito "sicuro". Un sito HTTPS può comunque avere XSS, SQL injection e tutte le vulnerabilità che studierai. Il lucchetto dice "la lettera è in una busta chiusa", non "il destinatario è onesto".

## Il viaggio completo

Quando digiti un sito e premi invio, in meno di un secondo succede questo. Premi ▶ e guardalo passo per passo:

> 🖼 **Il viaggio completo** — dal tasto Invio alla pagina a schermo _(sul sito è interattivo)_

- **passi:** Digiti sito.com · Il DNS traduce il nome in un IP · Il browser manda una richiesta HTTPS all'IP, porta 443 · Il server legge la richiesta · Il server risponde (status 200 + la pagina) · Il browser ti mostra la pagina

Questo è il networking che ti serve per iniziare. Non le topologie, non il modello OSI a sette livelli, non quindici protocolli. Questi 5 concetti sono le fondamenta su cui costruirai tutto il resto.

#### Non ti serve ora

`Topologie` · `Modello OSI` · `Subnet` · `VLAN` · `NAT` · `ARP` · `SMTP, SNMP, LDAP…`

Tutto questo esiste ed è interessante, ma **non ti serve per iniziare l'hacking web**. Lo incontrerai quando ti servirà, nel contesto di un attacco concreto. Impararlo ora, tutto insieme, servirebbe solo a spaventarti.

📖 Vuoi approfondire? C'è un documento di riferimento completo, "Introduzione al Networking". Usalo come enciclopedia: ci torni quando una cosa specifica ti incuriosisce.

#### 🎒 Il bottino

- Il web è uno scambio di messaggi: richiesta → risposta.
- IP = il palazzo, porta = l'appartamento (80 HTTP, 443 HTTPS). Il DNS traduce i nomi in IP.
- Una richiesta HTTP ha metodo, URL, header e body. La risposta ha uno status code. HTTPS cifra il viaggio, non rende il sito sicuro.

#### ✍️ Compito

Apri un sito qualsiasi, premi **F12** → scheda **Rete (Network)** e ricarica la pagina. Clicca su una riga: riesci a trovare il **metodo**, lo **status code** e qualche **header**? Non serve capire tutto: guarda e basta.

---

**Prossima lezione — Intercettiamo un login**

Ci mettiamo in mezzo tra browser e server e leggiamo le lettere dal vivo. Tutto quello che hai letto qui diventa concreto.

> La prima volta è sempre difficile. Ma con una guida, un sistema e un passo alla volta, diventa affrontabile. **Non sei sola.** 🔓

---

## La prova (quiz · si passa con 70%)

_Le risposte corrette non stanno qui: le verifica il server. Qui ci sono le domande._

**1. Cos'è un protocollo?**

- [ ] Un tipo di cavo di rete
- [ ] Un accordo su come due sistemi si parlano
- [ ] Un programma antivirus

**2. Cosa fa il DNS?**

- [ ] Cifra i messaggi
- [ ] Traduce un nome (google.com) in un indirizzo IP
- [ ] Blocca i siti pericolosi

**3. Vuoi inviare username e password in un login. Quale metodo usa di solito il browser?**

- [ ] GET
- [ ] POST
- [ ] 404

**4. Il server risponde 403. Cosa significa?**

- [ ] Tutto ok, ecco la pagina
- [ ] Pagina non trovata
- [ ] Non sei autorizzata

**5. Un sito usa HTTPS (lucchetto 🔒). Quindi…**

- [ ] È sicuro al 100%, non può avere vulnerabilità
- [ ] Il messaggio viaggia cifrato, ma il sito può comunque avere vulnerabilità
- [ ] Usa la porta 80

