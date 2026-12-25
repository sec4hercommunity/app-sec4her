# Sec4Her · I corsi

_Recap della sola parte formativa: cosa sono le lezioni, come sono fatte, con che metodo._
_Non parla dell'applicazione. Aggiornato al 25 dicembre 2026._

---

## 0. Cos'è questa cartella

`estratto-corsi/` è la parte **contenuti** staccata dal sito, in Markdown normale, leggibile
senza avviare niente e senza sapere cosa sia React.

| File | Cos'è | Chi lo scrive |
| --- | --- | --- |
| `RECAP-CORSI.md` | questo documento: il metodo e la forma | **a mano** |
| `INDICE.md` | la tabella delle lezioni, con durate, XP e prove | generato |
| `lezioni/<modulo>/<lezione>.md` | il testo di ogni lezione | generato |

Le lezioni vere vivono in `content/lezioni/` come file **MDX** — Markdown più componenti
(`<Passo>`, `<Bottino>`, `<DueGuardie>`…). Sul sito diventano riquadri, schemi e simulatori;
fuori dal sito sarebbero tag illeggibili. Il comando

```bash
npm run estrai:corsi
```

li traduce in Markdown e riscrive `INDICE.md` e `lezioni/`. **Non tocca mai questo file.**

> **La regola che tiene insieme tutto.** La fonte della verità resta `content/lezioni/`.
> Una lezione non si corregge qui: si corregge il file MDX e si rilancia il comando.
> Una copia modificabile a mano diventa una seconda verità, e dopo un mese nessuno
> sa più quale delle due vale.

**Cosa non esce da questa cartella:** le risposte corrette dei quiz e le flag. Le domande
si leggono, la soluzione no. Non è pudore: una soluzione copiata in un secondo posto è una
soluzione che prima o poi qualcuno gira senza pensarci. Nel sito la verifica avviene sul
server, e nel database la flag è solo un hash.

---

## 1. Cosa sono i corsi

> **Hacking made simple. By women, for women.**

**"Made simple" non vuol dire "facile".** L'hacking non è facile, e il corso non finge il
contrario. Vuol dire reso *accessibile*: la prima volta è difficile per tutte, ma con una
guida, un ordine e uno spazio dove chiedere, la difficoltà smette di essere solitudine.

Da qui viene la scelta che distingue questi corsi da mille altri gratis in giro:

> **Non si compete sul COSA — l'informazione è ovunque — ma sul COME:** l'ordine in cui
> arrivano le cose, la semplicità, la guida, il non sentirsi perse.

E la conseguenza pratica, che si vede riga per riga nelle lezioni: **non si danno le
soluzioni pronte dei lab, si insegna il ragionamento.** Quali domande farsi davanti a un
target. Un write-up copiato risolve un lab; il ragionamento risolve il prossimo.

### I quattro principi

| Principio | Cosa vuol dire in pratica |
| --- | --- |
| **Hands first** | prima si fa, poi si capisce. Il lab è il contenitore, la teoria entra quando serve |
| **Scenari reali** | target e vulnerabilità vere, non quiz astratti |
| **Si impara insieme** | nessuna resta bloccata da sola |
| **Risultati veri** | si finisce con competenze e portfolio (CTF, bug trovati), non con appunti |

---

## 2. Il percorso: sette moduli

Pensato per chi parte **da zero**, con spazio anche per chi ha esperienza e vuole condividere.

| # | Modulo | Contenuto | Approccio | Stato |
| --- | --- | --- | --- | --- |
| 1 | **Basi di rete e web** | protocolli, richieste e risposte HTTP, infrastruttura | schemi + esempi pratici: capire, non memorizzare | **2 lezioni scritte** |
| 2 | **Vulnerabilità web** (OWASP Top 10) | XSS, injection, IDOR, autenticazione | lezioni estratte dai lab e dai CTF veri, non da PDF generici | **6 lezioni scritte** |
| 3 | Lab pratici | PortSwigger Web Security Academy | fatti insieme, guidati passo per passo | da scrivere |
| 4 | CTF di gruppo | giornate di sfide in squadra | si impara mille volte di più che da sole | da scrivere |
| 5 | Bug bounty | piccoli team che cacciano vulnerabilità reali | quando si è pronte, ci si supporta a vicenda | da scrivere |
| 6 | Lab nostro | ambiente controllato per attacchi simulati, 100% legale | costruito insieme, come team | da scrivere |
| 7 | Eventi a tema | OSINT, social engineering, privacy | per allargare l'orizzonte oltre il web hacking | da scrivere |

I moduli 3-7 esistono già come **mappa del percorso** (si vedono sul sito, con il loro
titolo e la loro promessa) ma non hanno ancora lezioni dentro. È una scelta: la mappa
completa serve a far vedere dove si va, anche prima di averci costruito sopra.

### Quello che c'è scritto davvero, oggi

**8 lezioni · 4 ore di lettura · 470 XP · 35 domande di quiz · 1 prova a flag.**

Dettaglio e link in [INDICE.md](INDICE.md).

---

## 3. Il metodo

### Da dove viene il contenuto

```
lab e CTF risolti davvero  →  note in Obsidian  →  file MDX  →  pagina del sito
```

La materia prima **non è un libro**: sono i lab e i CTF risolti in prima persona da founder
e co-founder, e le note prese mentre li si risolveva. Per questo le lezioni contengono cose
che in un manuale non ci sono — per esempio un paragrafo intitolato *«Gli errori che ho
fatto (il vero apprendimento)»*, che è forse il pezzo più utile dell'intero modulo 2.

### Le tre regole del contenuto

1. **Ragionamento, non soluzioni.** Dai lab si estrae il metodo, mai il write-up pronto.
   Dove serve praticare, si manda al lab originale (PortSwigger) invece di riscriverlo.
2. **Riservatezza sui bug.** I bug trovati in bug bounty **non si divulgano mai** — lo impone
   l'etica del settore. Dall'esperienza si estrae la lezione e il metodo, mai il bug
   specifico né il target. Nelle lezioni avanzate infatti si legge *«da un caso reale,
   anonimizzato»* e i domini sono generici.
3. **Niente teoria per la teoria.** Quello che non serve ora viene **detto a voce alta** e
   rimandato, invece di essere taciuto: c'è un riquadro apposta, `Non ti serve ora`, che
   elenca OSI, subnet, VLAN, NAT, ARP e li mette da parte. *«Impararlo ora, tutto insieme,
   servirebbe solo a spaventarti.»*

### Il filo: una frase per lezione

La scelta di metodo più riconoscibile. **Ogni lezione ha una frase sola a cui tutto il resto
è appeso**, dichiarata all'inizio e ripresa alla fine. Non è decorazione: è il criterio con
cui si decide cosa entra nella lezione e cosa no.

| Lezione | Il filo |
| --- | --- |
| Networking: le basi | Tutto il web è uno scambio di messaggi. Tu chiedi, il sito risponde. Sempre. |
| Intercettiamo un login | Il web è uno scambio di messaggi. Oggi ci mettiamo in mezzo. |
| Controllo accessi | Nascondere non è proteggere. E il server deve fidarsi della sessione, non di quello che scrivi tu. |
| Autenticazione | Se lo scrivi tu, non è una prova. E ogni passo va legato all'identità vera, lato server. |
| XSS | Il contesto determina il payload. Sempre. Concetto maggiore del payload. |
| Injection, SSRF, secrets | Una vulnerabilità è reale solo se l'input arriva al sink E niente nel mezzo lo neutralizza. |
| Parser differential + SSTI | Input dell'utente trattato come codice invece che come dato. E il disaccordo tra due parser è una miniera. |
| JWT kid traversal | Il sistema si fida di qualcosa che il client controlla. Se lo scrivi tu, non è una prova. |

Messi in fila si legge il percorso intero: dal *«il web è uno scambio di messaggi»* al
*«se lo scrivi tu, non è una prova»*. E le lezioni **si citano a vicenda** — il parser
differential rimanda esplicitamente all'`X-Original-URL` del controllo accessi: *«stesso
principio, vestito nuovo»*. Il collegamento è il contenuto.

### La progressione

Il livello è dichiarato lezione per lezione e cresce, con gli XP che seguono la difficoltà:

| Livello | Lezioni | XP |
| --- | --- | --- |
| Da zero | 2 | 50 ciascuna |
| Base | 3 | 50 ciascuna |
| Intermedio | 1 | 60 |
| Avanzato | 2 | 80 ciascuna |

Le due avanzate non sono "più argomenti": sono **catene**. Due bug innocui da soli che
concatenati diventano esecuzione di codice. È il salto dichiarato apertamente — *«il livello
che separa chi risolve un lab da chi caccia davvero»*.

---

## 4. La forma: com'è fatta una lezione

Qui sta il lavoro meno visibile e più prezioso: **le lezioni non sono otto testi diversi,
sono otto volte la stessa impalcatura.** Chi ne ha letta una sa già muoversi nelle altre, e
chi ne scrive una nuova non parte dal foglio bianco.

### Lo scheletro, nell'ordine

| | Pezzo | A cosa serve | Presente in |
| --- | --- | --- | --- |
| 1 | **Intro** | etichetta (modulo, livello) e una frase che dice perché questa lezione esiste | 8 su 8 |
| 2 | **Promessa** | cosa saprai fare dopo, e il permesso di non sapere tutto | 8 su 8 |
| 3 | **Mappa della lezione** | i concetti che stanno per arrivare, in fila | 7 su 8 |
| 4 | **Il filo** | la frase a cui è appesa tutta la lezione | 8 su 8 |
| 5 | **Passi numerati** | il corpo: un concetto per passo, 4-7 passi | 40 passi in tutto |
| 6 | **Lato hacker** | lo stesso concetto visto da chi attacca | 14 riquadri |
| 7 | **Il bottino** | 3 righe: cosa ti porti via | 8 su 8 |
| 8 | **Domande da farti** | il ragionamento da pentester, in forma di domande | 7 su 8 |
| 9 | **Prossima lezione** | un'anteprima, perché il percorso non si interrompa | 7 su 8 |
| 10 | **Chiusura** | sempre due parole: **«Non sei sola. 🔓»** | 8 su 8 |

Le due eccezioni sono volute: la lezione-simulazione *Intercettiamo un login* non ha passi
numerati perché è una **missione** (si fa, non si legge), e *Networking: le basi* non ha le
domande da pentester perché non c'è ancora un target su cui farsele.

### I mattoni dentro il testo

Oltre allo scheletro, la lezione ha a disposizione un vocabolario di riquadri. Non sono
abbellimenti: ciascuno dice al lettore **che tipo di cosa sta leggendo**.

| Riquadro | Cosa segnala |
| --- | --- |
| `Definizione` | una parola nuova, spiegata prima di usarla |
| `Frase chiave` | la riga da ricordare se si ricorda una riga sola |
| `Callout` | attenzione, suggerimento, nota a margine |
| `Schema` | tre concetti messi a confronto |
| `Flusso` | una catena di passaggi: `A → B → C` |
| `Check rapido` | una domanda al volo, per non andare avanti a vuoto |
| `Non ti serve ora` | quello che si sta deliberatamente rimandando |
| `Compito` | una cosa da fare col proprio browser, oggi |

### Le figure interattive

Alcuni concetti sono **cose che si muovono**, e in un PDF sarebbero morti. Sul sito sono
interattivi; in questo estratto restano come segnaposto con dentro il loro testo.

| Figura | Spiega |
| --- | --- |
| **Scambio messaggi** | richiesta e risposta, affiancate |
| **Palazzo e porte** | IP e porte come indirizzo e appartamento |
| **Rubrica DNS** | dal nome al numero |
| **Lettera HTTP** | le parti di una richiesta, smontate |
| **Status code** | cosa risponde il server |
| **Cartolina o busta** | HTTP in chiaro contro HTTPS |
| **Viaggio completo** | dal tasto Invio alla pagina a schermo |
| **Simulatore di proxy** | una richiesta vera che si modifica al volo, con la flag come premio |
| **Visore di richiesta** | una richiesta HTTP con le righe che contano evidenziate |
| **Due guardie** | lo stesso input letto da due componenti con regole diverse |
| **Source → Sink** | il viaggio dell'input fino all'operazione pericolosa |

Le ultime tre sono nate per il modulo 2 e sono la traduzione visiva di tre concetti che a
parole non entrano: il *disaccordo tra parser*, il *taint* e il *contesto*.

---

## 5. Le prove

Ogni lezione finisce con una prova. Due tipi soli:

**Quiz** — 5 domande a risposta multipla, si passa al 70%. Non sono domande di memoria:
quasi tutte chiedono *perché*, non *cosa*. («Il sito blocca l'IP leggendo `X-Forwarded-For`.
Perché è un errore?»)

**Flag** — si consegna una stringa trovata facendo l'esercizio. Una sola, oggi, nella
lezione-simulazione.

Come funzionano, in breve, perché riguarda anche il contenuto:

- Le risposte **non arrivano mai nel browser**: la verifica avviene sul server. Un quiz
  corretto nel browser sarebbe un quiz con le soluzioni nel codice sorgente della pagina.
- La flag nel database è un **hash**: nemmeno aprendo il database si risale alla flag.
- Gli XP si assegnano **una volta sola**: rifare un quiz non ne regala altri.
- Il quiz sbagliato dice *quali* domande hai sbagliato, **non la risposta giusta**.

---

## 6. Le sessioni live

Le lezioni non vivono da sole: alcune sono legate a una **sessione live** settimanale, dove
si fa insieme quello che la lezione ha preparato. Il modello della prima sessione, che vale
da schema per le altre:

| Fase | Durata | Cosa succede |
| --- | --- | --- |
| Apertura | 5' | il filo: *«il web è uno scambio di messaggi, oggi ci mettiamo in mezzo»* |
| Setup proxy | 10' | Caido come «chi legge le lettere che passano» |
| Intercettazione | 15' | un login vero → si legge la richiesta: metodo, URL, header, body, status |
| Aggancio hacking | 15' | *«e se cambio il messaggio prima che arrivi?»* → il seme della vulnerabilità |
| Chiusura | 10' | bottino + compito + anteprima della prossima |

Il networking viene coperto senza spaventare nessuna: GET/POST, richiesta/risposta, header,
body, status, cookie di sessione — **visti dal vivo**. OSI, TCP/UDP e subnetting restano
rimandati a quando serviranno.

---

## 7. Cosa manca

### La copertura OWASP

Il modulo 2 è stato scritto sulla **Top 10:2021**. La **Top 10:2025** è uscita a novembre 2025
e finalizzata a gennaio 2026: ha due categorie nuove, e l'SSRF non è più una voce a sé (è
confluita in A01). Conviene allineare le lezioni adesso, finché il grosso del contenuto è
ancora da scrivere. Stato rispetto alla lista nuova:

| Voce 2025 | Stato | Dove sta oggi |
| --- | --- | --- |
| A01 Broken Access Control | **coperta** | lezione *Controllo accessi*, più il path traversal in *JWT* e l'SSRF in *Injection* |
| A02 Security Misconfiguration | parziale | solo «secrets nel codice», dentro la lezione *Injection*. Serve una lezione sua |
| A03 Software Supply Chain | da scrivere | categoria riscritta nel 2025 (prima: componenti obsoleti) |
| A04 Cryptographic Failures | parziale | HS256 e JWT nella lezione *JWT kid traversal* |
| A05 Injection | **coperta bene** | tre lezioni: *XSS*, *Injection*, *SSTI* |
| A06 Insecure Design | da scrivere | **consigliata come prima lezione nuova** |
| A07 Authentication Failures | **coperta** | lezione *Autenticazione* |
| A08 Data Integrity Failures | da scrivere | |
| A09 Logging & Alerting | da scrivere | |
| A10 Exceptional Conditions | da scrivere | categoria nuova nel 2025: errori e condizioni anomale gestiti male |
| Extra · CSRF | da scrivere | fuori dalla Top 10, ma una community CTF se l'aspetta: tra le prime da fare |

Altri extra previsti e non ancora scritti: business logic, race condition, file upload, CORS.

**In una riga:** il modulo 2 copre bene **la parte attacco**; manca **la parte difesa e
processo**. Sono 6 lezioni su una decina previste.

### Il resto

- **Moduli 3-7:** mappa senza lezioni. Sono segnati `aperto: false`, quindi nel sito non si
  vede nessun buco — si vede dove si andrà.
- **Note · Linux** e **Note · CTF:** le aree esistono ma sono vuote. Il materiale grezzo c'è
  già sotto forma di PDF («Appunti Linux», «Introduzione CTF»): va convertito in MDX.
- **Note · OSINT:** area vuota e nessun materiale ancora.
- **Zona condivisione:** lo spazio dove le socie contribuiscono con le proprie note,
  organizzate per argomento invece che sparse, è previsto dal progetto ma non esiste ancora.

### Un rilievo puntuale sul contenuto

Nel quiz di *Networking: le basi*, **401 e 403 hanno la stessa spiegazione** — ma la
differenza tra i due è esattamente una delle cose che il modulo 2 insegna (401 = *chi sei*,
403 = *cosa puoi fare*). Vale la pena correggere la spiegazione lì, così le due lezioni non
si contraddicono.

---

## 8. Scrivere una lezione nuova

1. Crea `content/lezioni/<modulo>/<NN>-<slug>.mdx`.
2. Nel frontmatter: `titolo`, `modulo`, `slug`, `ordine`, `livello`, `durata`, `xp`, la
   `prova` (quiz o flag), e `prossima` per incatenarla alla successiva.
3. Scrivi il corpo seguendo lo scheletro della sezione 4. Parti dal **filo**: se non riesci
   a scrivere quella frase, la lezione non è ancora pronta per essere scritta.
4. Rigenera il database delle lezioni: `npm run semina:lezioni`.
5. Rigenera questa cartella: `npm run estrai:corsi`.

> **Un file MDX è codice**, non un documento: finisce dentro l'applicazione e può contenere
> componenti. Per questo le lezioni le scrivono solo founder e co-founder. I contributi delle
> socie passeranno dalla zona condivisione, non da qui.

E le due regole che valgono più di tutte, da non rompere mai:

- **Nei lab niente soluzioni pronte.** Si insegna a ragionare, si manda al lab originale.
- **Mai il dettaglio di un bug reale.** Dall'esperienza si estrae il metodo, mai il target.
