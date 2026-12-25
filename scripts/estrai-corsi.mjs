// ============================================================================
// Sec4Her · Estrae la parte CORSI in una cartella leggibile da sola
// ============================================================================
//   npm run estrai:corsi
//
// PERCHÉ ESISTE
//
// Le lezioni vivono in content/lezioni/ come file MDX: Markdown più componenti
// React (<Passo>, <Bottino>, <DueGuardie>…). Sul sito diventano riquadri,
// schemi e simulatori; fuori dal sito sono tag che nessuno legge volentieri.
// Questo script li TRADUCE in Markdown normale, così la parte corsi si può
// leggere, rileggere e far leggere senza aprire l'applicazione.
//
// LA REGOLA, SCRITTA QUI PERCHÉ NON SI DIMENTICHI
//
// La cartella estratto-corsi/ è una COPIA. La fonte della verità resta
// content/lezioni/. Non si corregge una lezione nell'estratto: si corregge il
// file MDX e si rilancia questo comando. Una copia che si può modificare a mano
// diventa una seconda verità, e dopo un mese nessuno sa più quale delle due vale.
// L'unico file scritto a mano è RECAP-CORSI.md, che lo script NON tocca mai.
//
// COSA NON ESCE DA QUI
//
// Le risposte corrette dei quiz e la flag NON finiscono nell'estratto. Non è
// pudore: è che una soluzione copiata in un secondo posto è una soluzione che
// qualcuno prima o poi condivide senza accorgersene. Le domande si vedono, la
// risposta sta sul server (verifica_quiz / verifica_flag su Postgres).
// ============================================================================

import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const SORGENTE = 'content/lezioni'
const USCITA = 'estratto-corsi'

// ---------------------------------------------------------------------------
// Lettura dei prop di un tag JSX
// ---------------------------------------------------------------------------
// Non è un parser JSX completo e non deve esserlo: riconosce le tre forme che
// usiamo davvero — nome="testo", nome={espressione}, nome da solo (booleano).
function leggiProp(testo) {
  const prop = {}
  let i = 0
  while (i < testo.length) {
    const resto = testo.slice(i)
    const nome = resto.match(/^\s*([a-zA-Z][a-zA-Z0-9]*)\s*/)
    if (!nome) break
    i += nome[0].length
    if (testo[i] !== '=') {
      prop[nome[1]] = true // prop booleano scritto senza valore (es. "importante")
      continue
    }
    i++
    if (testo[i] === '"') {
      const fine = testo.indexOf('"', i + 1)
      prop[nome[1]] = testo.slice(i + 1, fine)
      i = fine + 1
    } else if (testo[i] === '{') {
      // Conta le graffe per non fermarsi su quelle interne all'espressione.
      let liv = 0
      let j = i
      for (; j < testo.length; j++) {
        if (testo[j] === '{') liv++
        else if (testo[j] === '}' && --liv === 0) break
      }
      prop[nome[1]] = testo.slice(i + 1, j)
      i = j + 1
    } else break
  }
  return prop
}

// Le stringhe scritte dentro un'espressione, nell'ordine. Serve per i prop che
// sono elenchi (concetti={["a","b"]}) o oggetti (porte={[{nome:"HTTPS"}]}).
// Solo apici DOPPI, di proposito: nei file delle lezioni le stringhe dentro un
// prop-espressione sono sempre fra doppi, mentre gli apici singoli sono apostrofi
// («C'è una guardia…»). Trattarli da delimitatori tagliava le frasi a metà.
function stringheIn(espressione = '') {
  return [...espressione.matchAll(/"([^"]*)"/g)].map((m) => m[1]).filter(Boolean)
}

// Gli oggetti scritti dentro un'espressione, come coppie chiave→valore.
// I prop di colore non raccontano niente a chi legge il testo: via.
const SOLO_GRAFICA = new Set(['colore', 'tono', 'icona'])

function oggettiIn(espressione = '') {
  const trovati = []
  for (let i = 0; i < espressione.length; i++) {
    if (espressione[i] !== '{') continue
    let liv = 0
    let j = i
    for (; j < espressione.length; j++) {
      if (espressione[j] === '{') liv++
      else if (espressione[j] === '}' && --liv === 0) break
    }
    const dentro = espressione.slice(i + 1, j)
    if (!dentro.includes('{')) {
      const coppie = {}
      for (const m of dentro.matchAll(/([a-zA-Z]+):\s*(?:"([^"]*)"|([^,}]+))/g)) {
        if (!SOLO_GRAFICA.has(m[1])) coppie[m[1]] = (m[2] ?? m[3] ?? '').trim()
      }
      if (Object.keys(coppie).length) trovati.push(coppie)
      i = j
    }
  }
  return trovati
}

// Il contenuto di un template literal: `...`. VisoreRichiesta ci mette dentro
// una richiesta HTTP vera, e quella va conservata com'è.
function testoLetterale(espressione = '') {
  const m = espressione.match(/`([\s\S]*)`/)
  return m ? m[1] : ''
}

// Le flag non si copiano in un secondo posto. Nei file MDX una compare dentro
// la risposta simulata del proxy — è il premio dell'esercizio — ma qui, in un
// file che gira per cartelle e allegati, resta oscurata.
const senzaFlag = (testo) => testo.replace(/sec4her\{[^}]*\}/g, 'sec4her{…}')

const elenco = (voci) => voci.map((v) => `- ${v}`).join('\n')
const citazione = (testo) =>
  testo
    .trim()
    .split('\n')
    .map((r) => (r.trim() ? `> ${r}` : '>'))
    .join('\n')

// ---------------------------------------------------------------------------
// Come diventa, in Markdown, ogni componente delle lezioni
// ---------------------------------------------------------------------------
// I componenti "figura" (simulatori, schemi animati) non si possono riprodurre
// in Markdown: di quelli resta una riga che dice cosa c'era e il testo che
// contenevano. Meglio un segnaposto onesto che un buco silenzioso.
function figura(nome, descrizione) {
  return (p) => {
    const righe = [`> 🖼 **${nome}** — ${descrizione} _(sul sito è interattivo)_`, '']
    for (const [chiave, valore] of Object.entries(p)) {
      if (typeof valore !== 'string' || SOLO_GRAFICA.has(chiave)) continue

      // Un prop scritto come template literal è testo su più righe (una richiesta,
      // una risposta): va in un blocco di codice, non schiacciato su una riga sola.
      const letterale = testoLetterale(valore)
      if (letterale.includes('\n')) {
        righe.push(`**${chiave}**`, '', '```http', letterale, '```', '')
        continue
      }
      const oggetti = oggettiIn(valore)
      if (oggetti.length) {
        righe.push(...oggetti.map((o) => `- ${Object.values(o).join(' — ')}`), '')
        continue
      }
      const testi = stringheIn(valore)
      righe.push(`- **${chiave}:** ${letterale || (testi.length ? testi.join(' · ') : valore.trim())}`)
    }
    return righe.join('\n')
  }
}

// Due colonne a confronto: è il cuore delle lezioni sui parser differential,
// quindi qui una tabella vera invece di un segnaposto.
function dueColonne(p) {
  const [sx] = oggettiIn(p.sinistra ?? '')
  const [dx] = oggettiIn(p.destra ?? '')
  if (!sx || !dx) return `> 🖼 **Due letture dello stesso input** _(sul sito è interattivo)_`
  const righe = [...new Set([...Object.keys(sx), ...Object.keys(dx)])].filter((k) => k !== 'nome')
  return [
    p.input ? `**Input:** \`${testoLetterale(p.input) || p.input.trim()}\`` : '',
    '',
    `| | ${sx.nome ?? 'A'} | ${dx.nome ?? 'B'} |`,
    '| --- | --- | --- |',
    ...righe.map((k) => `| **${k}** | ${sx[k] ?? ''} | ${dx[k] ?? ''} |`),
    '',
    p.conclusione ? `_${p.conclusione}_` : '',
  ].join('\n')
}

const TRADUZIONE = {
  // --- apertura e filo conduttore ---
  Intro: (p) => `_${p.etichetta ?? ''}_\n\n**${p.sottotitolo ?? ''}**`,
  Promessa: (p, c) => citazione(`**La promessa.** ${c.trim()}`),
  Filo: (p, c) => citazione(`**Il filo.** ${c.trim()}`),
  FraseChiave: (p, c) => citazione(`🔑 **${c.trim()}**`),
  MappaConcetti: (p) => `**Mappa della lezione:** ${stringheIn(p.concetti).join(' · ')}`,

  // --- corpo ---
  // Il titolo del passo è già un ### : i titoli scritti dentro scendono di un
  // livello, se no nell'indice del file sembrano fratelli del passo invece che figli.
  Passo: (p, c) =>
    `### Passo ${p.numero?.trim() ?? ''} — ${p.titolo ?? ''}\n\n${c.trim().replace(/^(#{3,5}) /gm, '#$1 ')}`,
  Definizione: (p, c) => `**${p.termine ?? ''}:** ${c.trim()}`,
  Callout: (p, c) => citazione(`**${p.titolo ?? 'Nota'}** _(${p.tipo ?? 'nota'})_\n\n${c.trim()}`),
  Schema: (p, c) => `**${p.titolo ?? 'Schema'}**\n\n${c.trim()}`,
  LatoHacker: (p, c) => `#### 🕶 Lato hacker${p.importante ? ' — il punto' : ''}\n\n${c.trim()}`,
  NonTiServeOra: (p, c) =>
    `#### Non ti serve ora\n\n${stringheIn(p.elenco)
      .map((v) => `\`${v}\``)
      .join(' · ')}\n\n${c.trim()}`,
  Domande: (p, c) => `#### ❓ ${p.titolo ?? 'Domande da farti'}\n\n${c.trim()}`,
  CheckRapido: (p) =>
    `**Check rapido —** ${p.domanda ?? ''}\n\n${stringheIn(p.opzioni)
      .map((o) => `- [ ] ${o}`)
      .join('\n')}`,
  Flusso: (p) => {
    const passi = (p.passi ?? '').split(',').map((s) => s.trim()).filter(Boolean)
    return `\`${passi.join('  →  ')}\``
  },

  // --- chiusura ---
  Bottino: (p) => `#### 🎒 Il bottino\n\n${elenco(stringheIn(p.punti))}`,
  Compito: (p, c) => `#### ✍️ Compito\n\n${c.trim()}`,
  ProssimaLezione: (p) => `---\n\n**Prossima lezione — ${p.titolo ?? ''}**\n\n${p.anteprima ?? ''}`,
  Chiusura: (p, c) => citazione(c.trim()),

  // --- figure: restano come segnaposto con dentro il loro testo ---
  VisoreRichiesta: (p) => {
    const note = oggettiIn(p.evidenzia ?? '')
    return [
      `**${p.titolo ?? 'La richiesta'}**`,
      '',
      '```http',
      testoLetterale(p.richiesta),
      '```',
      ...(note.length
        ? ['', 'Da guardare:', '', ...note.map((n) => `- \`${n.testo ?? ''}\` — ${n.spiegazione ?? ''}`)]
        : []),
    ].join('\n')
  },
  DueGuardie: dueColonne,
  SourceSink: figura('Source → Sink', "il viaggio dell'input fino all'operazione pericolosa"),
  SimulatoreProxy: figura('Simulatore di proxy', 'una richiesta che si può modificare al volo'),
  ScambioMessaggi: figura('Scambio di messaggi', 'richiesta e risposta, una accanto all’altra'),
  PalazzoPorte: figura('Il palazzo e le porte', 'IP e porte spiegati come indirizzo e appartamento'),
  DnsRubrica: figura('La rubrica DNS', 'dal nome al numero'),
  LetteraHTTP: figura('La lettera HTTP', 'le parti di una richiesta, smontate'),
  StatusCodes: figura('Gli status code', 'cosa risponde il server'),
  CartolinaVsBusta: figura('Cartolina o busta', 'HTTP in chiaro contro HTTPS'),
  ViaggioCompleto: figura('Il viaggio completo', 'dal tasto Invio alla pagina a schermo'),
  RichiestaHttp: (p) => '```http\n' + testoLetterale(p.codice) + '\n```',
}

// ---------------------------------------------------------------------------
// Il traduttore vero e proprio
// ---------------------------------------------------------------------------
function traduci(testo) {
  let fuori = ''
  let i = 0
  while (i < testo.length) {
    const apertura = testo.slice(i).search(/<[A-Z]/)
    if (apertura === -1) {
      fuori += testo.slice(i)
      break
    }
    fuori += testo.slice(i, i + apertura)
    i += apertura

    const nome = testo.slice(i + 1).match(/^[A-Za-z0-9]+/)?.[0]
    if (!nome) {
      fuori += testo[i++]
      continue
    }

    // Fine del tag di apertura, saltando le graffe e gli apici interni.
    let j = i + 1 + nome.length
    let liv = 0
    let apice = ''
    for (; j < testo.length; j++) {
      const ch = testo[j]
      if (apice) {
        if (ch === apice) apice = ''
        continue
      }
      if (ch === '"' || ch === '`') apice = ch
      else if (ch === '{') liv++
      else if (ch === '}') liv--
      else if (liv === 0 && ch === '>') break
    }
    const autoChiuso = testo[j - 1] === '/'
    const prop = leggiProp(testo.slice(i + 1 + nome.length, autoChiuso ? j - 1 : j))

    let dentro = ''
    let dopo = j + 1
    if (!autoChiuso) {
      // Chiusura corrispondente, contando i tag annidati con lo stesso nome.
      let profondita = 1
      let k = j + 1
      const re = new RegExp(`<${nome}[\\s/>]|</${nome}>`, 'g')
      re.lastIndex = k
      let m
      while ((m = re.exec(testo))) {
        profondita += m[0].startsWith('</') ? -1 : 1
        if (profondita === 0) break
      }
      if (m) {
        dentro = traduci(testo.slice(j + 1, m.index))
        dopo = m.index + m[0].length
      } else {
        dentro = traduci(testo.slice(j + 1))
        dopo = testo.length
      }
    }

    const regola = TRADUZIONE[nome]
    fuori += regola ? regola(prop, dentro) : dentro || `_[${nome}]_`
    i = dopo
  }
  return fuori.replace(/\n{4,}/g, '\n\n\n')
}

// ---------------------------------------------------------------------------
// Frontmatter: i dati della lezione
// ---------------------------------------------------------------------------
function leggiFrontmatter(mdx) {
  const m = mdx.match(/^---\n([\s\S]*?)\n---\n/)
  if (!m) throw new Error('frontmatter mancante')
  const testa = m[1]
  const campo = (nome) => {
    const r = testa.match(new RegExp(`^${nome}:\\s*"?([^"\\n]*)"?`, 'm'))
    return r ? r[1].trim() : ''
  }
  const domande = [...testa.matchAll(/- domanda: "([^"]*)"\n([\s\S]*?)(?=\n {4}- domanda:|\n {2}[a-z]|$)/g)].map((d) => ({
    domanda: d[1],
    opzioni: stringheIn(d[2].split('corretta:')[0]),
  }))
  return {
    titolo: campo('titolo'),
    slug: campo('slug'),
    ordine: Number(campo('ordine') || 0),
    livello: campo('livello'),
    durata: campo('durata'),
    xp: Number(campo('xp') || 0),
    sessioneLive: campo('sessioneLive'),
    tipoProva: /tipo: "flag"/.test(testa) ? 'flag' : /tipo: "quiz"/.test(testa) ? 'quiz' : '',
    soglia: campo('soglia'),
    suggerimento: campo('suggerimento'),
    domande,
    corpo: mdx.slice(m[0].length),
  }
}

// ---------------------------------------------------------------------------
// Scrittura
// ---------------------------------------------------------------------------
const moduli = readdirSync(SORGENTE, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()

rmSync(join(USCITA, 'lezioni'), { recursive: true, force: true })

const tutte = []

for (const modulo of moduli) {
  const cartella = join(SORGENTE, modulo)
  const lezioni = readdirSync(cartella)
    .filter((f) => f.endsWith('.mdx'))
    .sort()
    .map((f) => leggiFrontmatter(readFileSync(join(cartella, f), 'utf8')))
    .sort((a, b) => a.ordine - b.ordine)

  mkdirSync(join(USCITA, 'lezioni', modulo), { recursive: true })

  for (const l of lezioni) {
    const prova =
      l.tipoProva === 'quiz'
        ? [
            `## La prova (quiz · si passa con ${l.soglia || 70}%)`,
            '',
            '_Le risposte corrette non stanno qui: le verifica il server. Qui ci sono le domande._',
            '',
            ...l.domande.map(
              (d, n) => `**${n + 1}. ${d.domanda}**\n\n${d.opzioni.map((o) => `- [ ] ${o}`).join('\n')}\n`
            ),
          ].join('\n')
        : l.tipoProva === 'flag'
          ? [
              '## La prova (flag)',
              '',
              `Si consegna una flag. ${l.suggerimento ? `Suggerimento dato in pagina: _${l.suggerimento}_` : ''}`,
              '',
              '_La flag non sta qui: nel database è solo un hash bcrypt e la confronta il server._',
            ].join('\n')
          : ''

    const testa = [
      `# ${l.titolo}`,
      '',
      `**Modulo ${modulo}** · livello ${l.livello || '—'} · ${l.durata || '—'} · ${l.xp} XP` +
        (l.sessioneLive ? ` · sessione live \`${l.sessioneLive}\`` : ''),
      '',
      `_Estratto da \`${SORGENTE}/${modulo}/${l.slug}.mdx\`. Non modificare questo file: si rigenera._`,
      '',
      '---',
      '',
      '',
    ].join('\n')

    writeFileSync(
      join(USCITA, 'lezioni', modulo, `${l.slug}.md`),
      senzaFlag(`${testa}${traduci(l.corpo).trim()}\n\n---\n\n${prova}\n`).replace(/\n{4,}/g, '\n\n\n')
    )
    tutte.push({ ...l, modulo })
  }
}

// --- INDICE.md: i numeri, sempre ricalcolati -------------------------------
const minuti = tutte.reduce((s, l) => s + Number((l.durata.match(/\d+/) || [0])[0]), 0)
const xp = tutte.reduce((s, l) => s + l.xp, 0)
const domande = tutte.reduce((s, l) => s + l.domande.length, 0)

const indice = [
  '# Indice delle lezioni scritte',
  '',
  `_Rigenerato da \`npm run estrai:corsi\` il ${new Date().toISOString().slice(0, 10)}. Non si scrive a mano._`,
  '',
  `**${tutte.length} lezioni** in ${moduli.length} moduli · **${Math.round((minuti / 60) * 10) / 10} ore** di lettura · **${xp} XP** · ${domande} domande di quiz`,
  '',
  '| # | Lezione | Modulo | Livello | Durata | XP | Prova |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...tutte.map(
    (l, n) =>
      `| ${n + 1} | [${l.titolo}](lezioni/${l.modulo}/${l.slug}.md) | ${l.modulo} | ${l.livello} | ${l.durata} | ${l.xp} | ${l.tipoProva === 'quiz' ? `quiz (${l.domande.length} dom.)` : l.tipoProva || '—'} |`
  ),
  '',
  '## Per modulo',
  '',
  ...moduli.flatMap((m) => {
    const sue = tutte.filter((l) => l.modulo === m)
    return [
      `**${m}** — ${sue.length} lezioni, ${sue.reduce((s, l) => s + l.xp, 0)} XP`,
      '',
      ...sue.map((l) => `- ${l.ordine}. ${l.titolo} _(${l.livello}, ${l.durata})_`),
      '',
    ]
  }),
].join('\n')

writeFileSync(join(USCITA, 'INDICE.md'), `${indice}\n`)

console.log(`Estratte ${tutte.length} lezioni da ${moduli.length} moduli in ${USCITA}/`)
console.log(`  ${minuti} minuti · ${xp} XP · ${domande} domande`)
console.log(`  RECAP-CORSI.md non è stato toccato: quello si scrive a mano.`)
