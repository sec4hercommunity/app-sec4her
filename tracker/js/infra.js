/* Sec4Her · Tracker — disegno dell'infrastruttura.
   Non contiene dati: legge tutto da window.INFRA (dati/infrastruttura.js).
   Niente librerie, niente moduli: funziona anche aperto con doppio clic. */

(function () {
  'use strict';

  var I = window.INFRA;

  var STATI = {
    fatto: { etichetta: 'Fatto',    simbolo: '✓' },
    corso: { etichetta: 'In corso', simbolo: '◐' },
    manca: { etichetta: 'Manca',    simbolo: '✕' }
  };

  var CHI = {
    nostro:   'nostro',
    servizio: 'noleggiato',
    utente:   'della persona'
  };

  function stato(s) { return STATI[s] || STATI.manca; }
  function elem(id) { return document.getElementById(id); }

  // Testo semplice: niente HTML dai dati, così una nota non può iniettare markup.
  function testo(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
  }

  /* ---------------- Indice dei pezzi ---------------- */

  var PEZZI = {};   // id -> pezzo
  var FASCIA_DI = {}; // id del pezzo -> nome della fascia

  I.fasce.forEach(function (f) {
    f.pezzi.forEach(function (p) {
      PEZZI[p.id] = p;
      FASCIA_DI[p.id] = f.nome;
    });
  });

  /* ---------------- Disegno ---------------- */

  function scatola(p) {
    var s = stato(p.stato);
    return (
      '<button class="pezzo ' + p.stato + '" data-pezzo="' + testo(p.id) + '">' +
        '<span class="pezzo-alto">' +
          '<span class="pezzo-icona">' + testo(p.icona || '·') + '</span>' +
          '<span class="pezzo-nome">' + testo(p.nome) + '</span>' +
        '</span>' +
        '<span class="pezzo-basso">' +
          '<span class="passo-n"></span>' +
          '<span class="pezzo-stato">' + s.simbolo + ' ' + s.etichetta + '</span>' +
          '<span class="pezzo-chi ' + testo(p.chi) + '">' + testo(CHI[p.chi] || p.chi) + '</span>' +
        '</span>' +
      '</button>'
    );
  }

  function fascia(f) {
    var corpo;
    if (f.tipo === 'catena') {
      // Scatole in fila, collegate da frecce.
      corpo = f.pezzi.map(function (p, i) {
        return (i ? '<div class="anello">→</div>' : '') + scatola(p);
      }).join('');
    } else {
      corpo = f.pezzi.map(scatola).join('');
    }

    return (
      '<section class="fascia" id="fascia-' + testo(f.id) + '">' +
        '<div class="fascia-testa">' +
          '<h2 class="fascia-nome">' + testo(f.nome) + '</h2>' +
          (f.sottotitolo ? '<p class="fascia-sotto">' + testo(f.sottotitolo) + '</p>' : '') +
        '</div>' +
        '<div class="fascia-corpo ' + (f.tipo === 'catena' ? 'catena' : 'pila') + '">' + corpo + '</div>' +
      '</section>'
    );
  }

  function disegna() {
    var html = '';
    I.fasce.forEach(function (f, i) {
      html += fascia(f);
      // Freccia verso la fascia successiva: si salta prima della catena,
      // che è un discorso a parte (come il codice arriva online).
      var prossima = I.fasce[i + 1];
      if (prossima && prossima.tipo !== 'catena') {
        html += '<div class="freccia-giu">▼</div>';
      } else if (prossima) {
        html += '<div class="freccia-giu">&nbsp;</div>';
      }
    });
    elem('fasce').innerHTML = html;

    Array.prototype.forEach.call(document.querySelectorAll('.pezzo'), function (b) {
      b.addEventListener('click', function () { mostraPezzo(b.getAttribute('data-pezzo')); });
    });
  }

  /* ---------------- Pannello ---------------- */

  function apri(titolo, descrizione, html) {
    elem('p-titolo').innerHTML = titolo;
    elem('p-desc').innerHTML = descrizione || '';
    elem('pannello-corpo').innerHTML = html;
    elem('pannello-corpo').scrollTop = 0;
    elem('pannello').classList.add('aperto');
  }

  function chiudi() { elem('pannello').classList.remove('aperto'); }

  function blocco(etichetta, contenuto, classe) {
    if (!contenuto || contenuto === '—') return '';
    return (
      '<div class="blocco ' + (classe || '') + '">' +
        '<div class="blocco-eti">' + etichetta + '</div>' +
        '<div class="blocco-testo">' + testo(contenuto) + '</div>' +
      '</div>'
    );
  }

  function mostraPezzo(id) {
    var p = PEZZI[id];
    if (!p) return;
    var s = stato(p.stato);

    var html =
      '<div class="voce ' + p.stato + '" style="margin-bottom:18px">' +
        '<div class="voce-testa">' +
          '<span class="voce-nome">' + testo(CHI[p.chi] || p.chi) + '</span>' +
          '<span class="voce-stato">' + s.simbolo + ' ' + s.etichetta + '</span>' +
        '</div>' +
      '</div>';

    html += blocco('Cos’è', p.cose);
    html += blocco('Cosa fa da noi', p.ruolo);
    html += blocco('Dove si tocca', p.dove);
    html += blocco('Attenzione', p.attenzione, 'attenzione');
    html += blocco('Costo', p.costo);

    // In quali percorsi compare questo pezzo.
    var dentro = I.percorsi.filter(function (pc) {
      return pc.passi.some(function (st) { return st.pezzo === id; });
    });
    if (dentro.length) {
      html += '<h3 class="sez">Compare in questi percorsi</h3>';
      html += dentro.map(function (pc) {
        return '<div class="voce ' + pc.stato + '"><div class="voce-testa">' +
               '<span class="voce-nome">' + testo(pc.nome) + '</span>' +
               '<span class="voce-stato">' + stato(pc.stato).simbolo + '</span></div></div>';
      }).join('');
    }

    apri(testo((p.icona ? p.icona + '  ' : '') + p.nome), testo(FASCIA_DI[id]), html);
  }

  function mostraPercorso(id) {
    var pc = null;
    I.percorsi.forEach(function (x) { if (x.id === id) pc = x; });
    if (!pc) return;

    var html = pc.passi.map(function (st, i) {
      var p = PEZZI[st.pezzo];
      return (
        '<div class="passo">' +
          '<div class="passo-num">' + (i + 1) + '</div>' +
          '<div class="passo-corpo">' +
            '<span class="passo-pezzo">' + testo(p ? p.nome : st.pezzo) + '</span>' +
            testo(st.testo) +
          '</div>' +
        '</div>'
      );
    }).join('');

    apri(
      testo(pc.nome),
      stato(pc.stato).simbolo + ' ' + stato(pc.stato).etichetta + ' · ' + pc.passi.length + ' passi',
      html
    );
    accendi(pc);
  }

  /* ---------------- Evidenziazione di un percorso ---------------- */

  function spegni() {
    elem('infra-corpo').classList.remove('percorso-attivo');
    Array.prototype.forEach.call(document.querySelectorAll('.pezzo'), function (b) {
      b.classList.remove('acceso');
      b.querySelector('.passo-n').textContent = '';
    });
    Array.prototype.forEach.call(document.querySelectorAll('.perc-b'), function (b) {
      b.classList.remove('attivo');
    });
  }

  function accendi(pc) {
    spegni();
    elem('infra-corpo').classList.add('percorso-attivo');

    // Un pezzo può comparire in più passi: si mostrano tutti i numeri (es. "2·5").
    var numeri = {};
    pc.passi.forEach(function (st, i) {
      (numeri[st.pezzo] = numeri[st.pezzo] || []).push(i + 1);
    });

    Object.keys(numeri).forEach(function (idPezzo) {
      var b = document.querySelector('.pezzo[data-pezzo="' + idPezzo + '"]');
      if (!b) return;
      b.classList.add('acceso');
      b.querySelector('.passo-n').textContent = numeri[idPezzo].join('·');
    });

    var bottone = document.querySelector('.perc-b[data-perc="' + pc.id + '"]');
    if (bottone) bottone.classList.add('attivo');
  }

  /* ---------------- Pulsanti dei percorsi ---------------- */

  function costruisciPercorsi() {
    var html = '<button class="perc-b" data-perc="">Tutto il disegno</button>';
    I.percorsi.forEach(function (pc) {
      html += '<button class="perc-b ' + pc.stato + '" data-perc="' + testo(pc.id) + '">' +
              '<span class="pb-stato">' + stato(pc.stato).simbolo + '</span>' + testo(pc.nome) + '</button>';
    });
    elem('percorsi-b').innerHTML = html;

    Array.prototype.forEach.call(document.querySelectorAll('.perc-b'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-perc');
        if (!id) { spegni(); chiudi(); return; }
        mostraPercorso(id);
      });
    });
  }

  /* ---------------- Avvio ---------------- */

  elem('intro').textContent = I.intro;
  elem('aggiornato').textContent = I.aggiornato;
  disegna();
  costruisciPercorsi();
  elem('chiudi').addEventListener('click', chiudi);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { chiudi(); spegni(); }
  });
})();
