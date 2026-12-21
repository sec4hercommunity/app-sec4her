# Sec4Her · Tracker

Due pagine, due domande diverse. Si passa dall'una all'altra con il pulsante in alto a destra.

| Pagina | Risponde a | Dati in |
| --- | --- | --- |
| **`index.html`** · mappa 3D | **a che punto siamo**: cosa è fatto, cosa manca, cosa serve al motore per girare | `dati/progetto.js` |
| **`infrastruttura.html`** · il disegno | **di cosa è fatta l'app**: ogni componente, cosa fa, dove si tocca, cosa succede se manca | `dati/infrastruttura.js` |

La prima cambia spesso (ogni volta che una voce passa di stato). La seconda cambia solo quando
cambia davvero l'architettura: un servizio nuovo, un pezzo in meno, un flusso diverso.

## Come si aprono

**Doppio clic su `index.html`.** Non serve installare niente, non serve un server, e funziona anche
senza internet: la libreria 3D è in `vendor/`, in copia locale.

Se il 3D non parte (capita su computer senza accelerazione grafica) la pagina **non resta vuota**:
compare automaticamente lo stesso contenuto in forma di elenco.

## Come si legge

| Simbolo | Colore | Stato |
| --- | --- | --- |
| ✓ | verde | **Fatto** — finito e verificato |
| ◐ | ambra | **In corso** — iniziato, non finito |
| ✕ | rosa | **Manca** — non ancora iniziato |

I colori sono stati scelti e **verificati con uno strumento** per restare distinguibili sul fondo scuro
anche da chi non distingue bene i colori. Per questo ogni stato porta sempre anche un **simbolo** e la
**parola scritta**: il colore non è mai l'unico modo per capire.

- **trascina** per ruotare · **rotella** per lo zoom
- **clicca il centro** → carburante, piano e prossimo passo
- **clicca un sistema** (l'ottaedro viola) → tutte le sue voci, con quelle che mancano in cima
- **clicca una sferetta** → il dettaglio di quella singola voce
- i pulsanti in alto a sinistra fanno la stessa cosa, senza cercare col mouse
- `Esc` chiude il pannello

La percentuale in alto conta le voci "in corso" come **mezze fatte**.

---

## ⚠️ Come si aggiorna — si modifica UN SOLO FILE

Tutto quello che vedi nasce da **`dati/progetto.js`**. Conteggi, percentuali, colori, posizioni nello
spazio e pannelli si ricalcolano da soli. Non si tocca mai l'HTML, il CSS o il JavaScript per aggiornare
lo stato del progetto.

### Cambiare lo stato di una voce

Cerca la voce e cambia una parola:

```js
{ nome: 'Pubblicazione su Vercel', stato: 'manca', nota: '...' },
//                                         ↓
{ nome: 'Pubblicazione su Vercel', stato: 'fatto', nota: 'Online dal 20/12.' },
```

Gli stati possibili sono **solo tre**: `'fatto'`, `'corso'`, `'manca'`.

### Aggiungere una voce

Copia una riga dentro il sistema giusto:

```js
{ nome: 'Come si chiama', stato: 'manca', fase: 'B3', nota: 'A cosa serve e perché manca.' },
```

- `fase` è facoltativo: è l'etichetta viola (`B3`, `B7`…). Scrivendo `urgente` o `legale` diventa rossa.
- `nota` è facoltativa ma **conviene sempre**: è quello che ti servirà fra tre settimane, quando non
  ricorderai più perché quella voce era lì.

### Aggiungere un sistema intero

Copia un blocco `{ id, nome, icona, orbita, descrizione, nodi: [...] }` dentro `sistemi`.
`orbita` vale `1` (vicino al centro, fondamentale), `2` o `3` (esterno). I pulsanti di navigazione,
le posizioni 3D e i conteggi si aggiornano da soli.

### Dopo ogni modifica

Aggiorna la data in cima:

```js
aggiornato: '2026-12-13',
```

I "giorni alla scadenza" si calcolano da lì.

---

## La seconda pagina: `infrastruttura.html`

È la radiografia dell'applicazione, pensata per chi usa Vercel o Supabase per la prima volta e non
vuole andare al buio. Si legge dall'alto verso il basso: in cima la persona che arriva, in fondo i
suoi dati.

- **clicca una scatola** → cos'è (spiegato a chi non lo ha mai usato), cosa fa da noi, dove si tocca
  nel repo, cosa succede se manca o se lo sbagli, e quanto costa
- **scegli un percorso** (in alto) → le scatole coinvolte si accendono e si numerano, e il pannello
  elenca i passi in ordine. Cinque percorsi: entrare, registrarsi, aprire una pagina riservata,
  mandare una flag, pubblicare una modifica
- **"Tutto il disegno"** toglie l'evidenziazione · `Esc` chiude tutto

Ogni scatola dice anche **di chi è**: `nostro` (lo scriviamo e manuteniamo noi) oppure `noleggiato`
(è un servizio: Supabase, Vercel, Discord). È la distinzione che conta di più quando qualcosa si
rompe: metà di questi pezzi non si aggiustano dal codice.

Il percorso **"Mando la flag di un lab"** è l'unico che mostra due tempi, *oggi* e *domani*: è lì
che c'è ancora un buco di sicurezza vero, e serve ricordarselo.

### Come si aggiorna

Si modifica **solo `dati/infrastruttura.js`**. Un pezzo nuovo è un blocco dentro la fascia giusta:

```js
{
  id: 'resend',               // deve essere unico: i percorsi lo usano per puntarci
  nome: 'Resend',
  icona: '✉',
  chi: 'servizio',            // nostro | servizio | utente
  stato: 'manca',             // fatto | corso | manca
  cose: 'Cos\'è, per chi non lo ha mai sentito nominare.',
  ruolo: 'Cosa fa esattamente DA NOI.',
  dove: 'Dove si tocca: file del repo, o pannello del servizio.',
  attenzione: 'Cosa succede se manca o se lo sbagli.',
  costo: 'Gratis fino a 3.000 email/mese.',
},
```

Un campo che vale `'—'` o che manca non viene disegnato: meglio ometterlo che scrivere "nessuno".
I passi di un percorso puntano a un pezzo con il suo `id`: se l'id non esiste, quel passo non si
accende (il nome resta scritto, quindi non si rompe niente, ma conviene correggerlo).

---

## Regola di lavoro

**Ogni volta che si cambia qualcosa nell'applicazione, si aggiorna anche questo file.**

La regola è scritta anche in `CLAUDE.md`, alla radice del progetto, così vale anche quando il lavoro lo fa Claude:
una modifica all'app senza la riga corrispondente qui dentro è una modifica incompleta.

## File

```
index.html               mappa 3D dello stato
infrastruttura.html      disegno dei componenti

dati/progetto.js         ← STATO: l'unico file da modificare per la mappa 3D
dati/infrastruttura.js   ← ARCHITETTURA: l'unico file da modificare per il disegno

css/stile.css            colori, pannello laterale, voci (comune alle due pagine)
css/infra.css            impaginazione del solo disegno
js/scena.js              la scena 3D
js/pannello.js           conteggi, pannello laterale, elenco di ripiego
js/infra.js              disegna le fasce e accende i percorsi
vendor/                  libreria 3D, copia locale (serve per funzionare offline)
```

Le pagine non si toccano per aggiornare i contenuti: tutto nasce dai due file in `dati/`.

Questa cartella sta dentro il repo (così la vede tutto il team e resta versionata), ma **non fa parte
dell'applicazione**: Next.js non la costruisce e non finisce nel sito pubblicato. È uno strumento di lavoro.
