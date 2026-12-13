/* Sec4Her · Tracker — conteggi, pannello laterale ed elenco di ripiego.
   Non contiene dati: legge tutto da window.PROGETTO (dati/progetto.js). */

var APP = (function () {
  'use strict';

  var P = window.PROGETTO;

  // Ogni stato porta SEMPRE un simbolo e una parola, non solo un colore:
  // chi non distingue i colori deve capire lo stesso.
  var STATI = {
    fatto: { etichetta: 'Fatto',    simbolo: '✓', colore: '#1F8A4C' },
    corso: { etichetta: 'In corso', simbolo: '◐', colore: '#cf8f30' },
    manca: { etichetta: 'Manca',    simbolo: '✕', colore: '#e0587f' }
  };

  function stato(s) { return STATI[s] || STATI.manca; }

  function elem(id) { return document.getElementById(id); }

  // Testo semplice: niente HTML dai dati, così una nota non può iniettare markup.
  function testo(s) {
    var d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
  }

  /* ---------------- Conteggi ---------------- */

  function tuttiINodi() {
    var out = [];
    P.sistemi.forEach(function (s) {
      s.nodi.forEach(function (n) { out.push(n); });
    });
    return out;
  }

  function conteggi() {
    var c = { fatto: 0, corso: 0, manca: 0 };
    tuttiINodi().forEach(function (n) { c[n.stato] = (c[n.stato] || 0) + 1; });
    return c;
  }

  // "In corso" vale mezzo punto: è iniziato ma non finito.
  function percentuale(c) {
    var tot = c.fatto + c.corso + c.manca;
    if (!tot) return 0;
    return Math.round(((c.fatto + c.corso * 0.5) / tot) * 100);
  }

  function giorniAllaScadenza() {
    var oggi = new Date(P.aggiornato + 'T00:00:00');
    var fine = new Date(P.scadenza + 'T00:00:00');
    return Math.max(0, Math.round((fine - oggi) / 86400000));
  }

  function disegnaIndicatori() {
    var c = conteggi();
    var p = percentuale(c);
    elem('n-fatto').textContent = c.fatto;
    elem('n-corso').textContent = c.corso;
    elem('n-manca').textContent = c.manca;
    elem('n-perc').textContent = p + '%';
    elem('n-giorni').textContent = giorniAllaScadenza();
    elem('barra-interna').style.width = p + '%';
  }

  /* ---------------- Pannello laterale ---------------- */

  function rigaVoce(n) {
    var s = stato(n.stato);
    var tag = n.fase
      ? '<span class="tag ' + testo(n.fase).toLowerCase() + '">' + testo(n.fase) + '</span>'
      : '';
    var nota = n.nota ? '<div class="voce-nota">' + testo(n.nota) + '</div>' : '';
    return (
      '<div class="voce ' + n.stato + '">' +
        '<div class="voce-testa">' +
          '<span class="voce-nome">' + testo(n.nome) + tag + '</span>' +
          '<span class="voce-stato">' + s.simbolo + ' ' + s.etichetta + '</span>' +
        '</div>' + nota +
      '</div>'
    );
  }

  function apriPannello(titolo, descrizione, html) {
    elem('p-titolo').innerHTML = titolo;
    elem('p-desc').innerHTML = descrizione || '';
    elem('pannello-corpo').innerHTML = html;
    elem('pannello-corpo').scrollTop = 0;
    elem('pannello').classList.add('aperto');
  }

  function chiudiPannello() {
    elem('pannello').classList.remove('aperto');
  }

  // Un sistema intero (es. "Accesso e utenti"), con tutte le sue voci.
  function mostraSistema(id) {
    var s = null;
    P.sistemi.forEach(function (x) { if (x.id === id) s = x; });
    if (!s) return;

    var c = { fatto: 0, corso: 0, manca: 0 };
    s.nodi.forEach(function (n) { c[n.stato] = (c[n.stato] || 0) + 1; });

    var riassunto =
      '<h3 class="sez">' + s.nodi.length + ' voci · ' +
      '✓ ' + c.fatto + ' fatte · ◐ ' + c.corso + ' in corso · ✕ ' + c.manca + ' da fare</h3>';

    var ordine = { manca: 0, corso: 1, fatto: 2 }; // prima quello che manca
    var nodi = s.nodi.slice().sort(function (a, b) { return ordine[a.stato] - ordine[b.stato]; });

    apriPannello(
      testo(s.icona + '  ' + s.nome),
      testo(s.descrizione),
      riassunto + nodi.map(rigaVoce).join('')
    );
    evidenziaNav(id);
  }

  // Una singola voce.
  function mostraNodo(nodo, nomeSistema) {
    apriPannello(testo(nodo.nome), testo(nomeSistema), rigaVoce(nodo));
  }

  // Il centro: motore, carburante, piano e prossimo passo.
  function mostraMotore() {
    var html = '';

    html += '<h3 class="sez">Prossimo passo</h3>';
    html += '<div class="voce corso"><div class="voce-testa"><span class="voce-nome">' +
            testo(P.prossimo.titolo) + '</span></div><div class="voce-nota"><ol style="margin:4px 0 0;padding-left:18px">' +
            P.prossimo.passi.map(function (p) { return '<li style="margin-bottom:5px">' + testo(p) + '</li>'; }).join('') +
            '</ol></div></div>';

    html += '<h3 class="sez">Carburante · cosa serve al motore per girare</h3>';
    html += P.carburante.map(rigaVoce).join('');

    html += '<h3 class="sez">Piano fino alla scadenza</h3>';
    P.piano.forEach(function (sett) {
      html += '<div class="voce" style="border-left-color:#6d44e0">' +
                '<div class="voce-testa"><span class="voce-nome">' + testo(sett.periodo) +
                '</span><span class="voce-stato" style="color:#b49bff">' + testo(sett.titolo) + '</span></div>' +
                '<div class="voce-nota">' +
                sett.voci.map(function (v) {
                  return stato(v.stato).simbolo + ' ' + testo(v.nome);
                }).join('<br>') +
                '</div></div>';
    });

    apriPannello(testo(P.motore.titolo), testo(P.motore.descrizione), html);
    evidenziaNav('motore');
  }

  /* ---------------- Pulsanti di navigazione ---------------- */

  function costruisciNav() {
    var nav = elem('navigazione');
    var html = '<button class="nav-b" data-id="motore">◉  Il motore</button>';
    P.sistemi.forEach(function (s) {
      html += '<button class="nav-b" data-id="' + s.id + '">' + testo(s.icona) + '  ' + testo(s.nome) + '</button>';
    });
    nav.innerHTML = html;

    Array.prototype.forEach.call(nav.querySelectorAll('.nav-b'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        if (id === 'motore') { mostraMotore(); } else { mostraSistema(id); }
        if (window.SCENA && window.SCENA.inquadra) window.SCENA.inquadra(id);
      });
    });
  }

  function evidenziaNav(id) {
    Array.prototype.forEach.call(document.querySelectorAll('.nav-b'), function (b) {
      b.classList.toggle('attivo', b.getAttribute('data-id') === id);
    });
  }

  /* ---------------- Elenco di ripiego (se il 3D non parte) ---------------- */

  function costruisciRipiego() {
    var html = '<div class="voce" style="border-left-color:#6d44e0"><div class="voce-testa">' +
               '<span class="voce-nome">' + testo(P.motore.titolo) + '</span></div>' +
               '<div class="voce-nota">' + testo(P.motore.descrizione) + '</div></div>';

    html += '<h3 class="sez">Carburante</h3>' + P.carburante.map(rigaVoce).join('');

    P.sistemi.forEach(function (s) {
      html += '<h3 class="sez">' + testo(s.icona + ' ' + s.nome) + '</h3>';
      html += s.nodi.map(rigaVoce).join('');
    });

    elem('ripiego-lista').innerHTML = html;
  }

  function mostraRipiego() {
    costruisciRipiego();
    elem('ripiego').classList.add('mostra');
    elem('aiuto').style.display = 'none';
  }

  /* ---------------- Avvio ---------------- */

  function avvia() {
    disegnaIndicatori();
    costruisciNav();
    elem('chiudi').addEventListener('click', chiudiPannello);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') chiudiPannello();
    });
  }

  return {
    avvia: avvia,
    STATI: STATI,
    stato: stato,
    mostraSistema: mostraSistema,
    mostraNodo: mostraNodo,
    mostraMotore: mostraMotore,
    mostraRipiego: mostraRipiego,
    evidenziaNav: evidenziaNav
  };
})();

APP.avvia();
