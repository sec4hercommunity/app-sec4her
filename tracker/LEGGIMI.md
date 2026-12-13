# Sec4Her · Tracker

Mappa visiva del progetto: al centro il motore (l'applicazione), attorno i sistemi che lo compongono.
Serve a rispondere a colpo d'occhio a tre domande, senza rileggere i documenti:

- **cosa è fatto**
- **cosa manca**
- **cosa serve al motore per girare** (il "carburante")

## Come si apre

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

## Regola di lavoro

**Ogni volta che si cambia qualcosa nell'applicazione, si aggiorna anche questo file.**

La regola è scritta anche in `CLAUDE.md`, alla radice del progetto, così vale anche quando il lavoro lo fa Claude:
una modifica all'app senza la riga corrispondente qui dentro è una modifica incompleta.

## File

```
index.html          la pagina (non si tocca per aggiornare lo stato)
dati/progetto.js    ← L'UNICO FILE DA MODIFICARE
css/stile.css       colori e impaginazione
js/scena.js         la scena 3D
js/pannello.js      conteggi, pannello laterale, elenco di ripiego
vendor/             libreria 3D, copia locale (serve per funzionare offline)
```

Questa cartella sta dentro il repo (così la vede tutto il team e resta versionata), ma **non fa parte
dell'applicazione**: Next.js non la costruisce e non finisce nel sito pubblicato. È uno strumento di lavoro.
