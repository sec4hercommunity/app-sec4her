/* Sec4Her · Tracker — la scena 3D.
   Al centro il motore (l'applicazione). Attorno, su orbite diverse, i sistemi;
   su ogni sistema, le sue voci come sferette colorate per stato.
   Se qualcosa non parte (niente WebGL, libreria non caricata) si passa
   automaticamente all'elenco di ripiego: la pagina non resta mai vuota. */

window.SCENA = (function () {
  'use strict';

  var P = window.PROGETTO;

  // Niente libreria o niente WebGL: si mostra l'elenco e si esce in silenzio.
  if (typeof THREE === 'undefined') { APP.mostraRipiego(); return {}; }

  var scena, camera, renderer, controlli, raggio, puntatore;
  var cliccabili = [];      // oggetti su cui si può cliccare
  var gruppiSistema = {};   // id sistema -> gruppo 3D
  var evidenziato = null;
  var tempo = 0;

  var COLORI = { fatto: 0x1f8a4c, corso: 0xcf8f30, manca: 0xe0587f };
  var BRAND = 0x6d44e0;

  /* ---------------- Etichette come sprite ---------------- */
  // Un'etichetta è un pezzetto di canvas trasformato in immagine: così guarda
  // sempre la telecamera e resta leggibile da qualsiasi angolo.
  function etichetta(testo, dimensione, colore) {
    var c = document.createElement('canvas');
    var ctx = c.getContext('2d');
    var font = 'bold ' + 48 + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.font = font;
    var larghezza = Math.ceil(ctx.measureText(testo).width) + 24;
    c.width = larghezza; c.height = 68;

    ctx = c.getContext('2d');
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colore || '#e2e8f0';
    ctx.fillText(testo, 12, 36);

    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    var scala = dimensione / 68;
    sp.scale.set(c.width * scala, c.height * scala, 1);
    return sp;
  }

  /* ---------------- Costruzione della scena ---------------- */

  function costruisci() {
    var canvas = document.getElementById('scena');

    scena = new THREE.Scene();
    scena.fog = new THREE.FogExp2(0x0b0b12, 0.0085);

    camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 46, 96);

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x0b0b12, 1);

    controlli = new THREE.OrbitControls(camera, renderer.domElement);
    controlli.enableDamping = true;
    controlli.dampingFactor = 0.07;
    controlli.minDistance = 30;
    controlli.maxDistance = 240;
    controlli.autoRotate = true;
    controlli.autoRotateSpeed = 0.32;

    scena.add(new THREE.AmbientLight(0xffffff, 0.75));
    var luce = new THREE.PointLight(BRAND, 1.5, 400);
    luce.position.set(0, 30, 0);
    scena.add(luce);

    creaStelle();
    creaMotore();
    creaSistemi();

    raggio = new THREE.Raycaster();
    raggio.params.Points = { threshold: 2 };
    puntatore = new THREE.Vector2(-999, -999);

    window.addEventListener('resize', ridimensiona);
    canvas.addEventListener('pointermove', muoviPuntatore);
    canvas.addEventListener('click', clicca);
    canvas.addEventListener('pointerdown', function () { controlli.autoRotate = false; });
  }

  // Sfondo: polvere di stelle, solo atmosfera.
  function creaStelle() {
    var g = new THREE.BufferGeometry();
    var n = 900, pos = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) {
      var r = 260 + Math.random() * 420;
      var t = Math.random() * Math.PI * 2;
      var f = Math.acos(2 * Math.random() - 1);
      pos[i * 3]     = r * Math.sin(f) * Math.cos(t);
      pos[i * 3 + 1] = r * Math.cos(f) * 0.55;
      pos[i * 3 + 2] = r * Math.sin(f) * Math.sin(t);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    scena.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x6d44e0, size: 1.3, transparent: true, opacity: 0.5 })));
  }

  var nucleo, alone;

  function creaMotore() {
    var g = new THREE.Group();
    g.userData = { tipo: 'motore' };

    nucleo = new THREE.Mesh(
      new THREE.IcosahedronGeometry(7, 1),
      new THREE.MeshStandardMaterial({ color: BRAND, emissive: BRAND, emissiveIntensity: 0.75, flatShading: true, roughness: 0.4 })
    );
    nucleo.userData = { tipo: 'motore' };
    g.add(nucleo);
    cliccabili.push(nucleo);

    alone = new THREE.Mesh(
      new THREE.IcosahedronGeometry(10.5, 1),
      new THREE.MeshBasicMaterial({ color: BRAND, wireframe: true, transparent: true, opacity: 0.22 })
    );
    g.add(alone);

    var et = etichetta(P.nome.toUpperCase(), 7, '#ffffff');
    et.position.set(0, 15, 0);
    g.add(et);

    scena.add(g);
  }

  function creaSistemi() {
    var perOrbita = {};
    P.sistemi.forEach(function (s) {
      perOrbita[s.orbita] = (perOrbita[s.orbita] || 0) + 1;
    });

    var visti = {};
    var RAGGI = { 1: 34, 2: 58, 3: 82 };

    P.sistemi.forEach(function (sis) {
      visti[sis.orbita] = (visti[sis.orbita] || 0);
      var quanti = perOrbita[sis.orbita];
      var indice = visti[sis.orbita]++;
      // Le orbite partono da angoli diversi, così i sistemi non si allineano tutti.
      var ang = (indice / quanti) * Math.PI * 2 + sis.orbita * 0.7;
      var R = RAGGI[sis.orbita] || 80;

      var gruppo = new THREE.Group();
      gruppo.position.set(Math.cos(ang) * R, (sis.orbita - 2) * 7, Math.sin(ang) * R);
      gruppo.userData = { tipo: 'sistema', id: sis.id };

      // Il mozzo del sistema
      var mozzo = new THREE.Mesh(
        new THREE.OctahedronGeometry(3.4, 0),
        new THREE.MeshStandardMaterial({ color: 0x8b6ff0, emissive: 0x3a2680, emissiveIntensity: 0.6, flatShading: true })
      );
      mozzo.userData = { tipo: 'sistema', id: sis.id };
      gruppo.add(mozzo);
      cliccabili.push(mozzo);

      var et = etichetta(sis.nome, 3.6, '#e2e8f0');
      et.position.set(0, 7.5, 0);
      gruppo.add(et);

      // Filo che lo lega al centro
      var filo = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(-gruppo.position.x, -gruppo.position.y, -gruppo.position.z)
        ]),
        new THREE.LineBasicMaterial({ color: BRAND, transparent: true, opacity: 0.22 })
      );
      gruppo.add(filo);

      // Le voci, a corona attorno al mozzo
      var n = sis.nodi.length;
      var rr = 8 + n * 0.62;
      sis.nodi.forEach(function (nodo, i) {
        var a = (i / n) * Math.PI * 2;
        var sfera = new THREE.Mesh(
          new THREE.SphereGeometry(1.5, 16, 16),
          new THREE.MeshStandardMaterial({
            color: COLORI[nodo.stato],
            emissive: COLORI[nodo.stato],
            emissiveIntensity: nodo.stato === 'fatto' ? 0.5 : 0.75,
            roughness: 0.35
          })
        );
        sfera.position.set(Math.cos(a) * rr, Math.sin(i * 1.7) * 2.2, Math.sin(a) * rr);
        sfera.userData = { tipo: 'nodo', nodo: nodo, sistema: sis.nome, id: sis.id };
        gruppo.add(sfera);
        cliccabili.push(sfera);

        gruppo.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), sfera.position.clone()]),
          new THREE.LineBasicMaterial({ color: COLORI[nodo.stato], transparent: true, opacity: 0.3 })
        ));
      });

      gruppiSistema[sis.id] = gruppo;
      scena.add(gruppo);
    });

    // Anelli delle orbite, come riferimento visivo
    [34, 58, 82].forEach(function (r) {
      var punti = [];
      for (var i = 0; i <= 128; i++) {
        var a = (i / 128) * Math.PI * 2;
        punti.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
      }
      scena.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(punti),
        new THREE.LineBasicMaterial({ color: 0x6d44e0, transparent: true, opacity: 0.12 })
      ));
    });
  }

  /* ---------------- Interazione ---------------- */

  function muoviPuntatore(e) {
    puntatore.x = (e.clientX / window.innerWidth) * 2 - 1;
    puntatore.y = -(e.clientY / window.innerHeight) * 2 + 1;

    var colpito = primoColpito();
    var tip = document.getElementById('tooltip');
    if (colpito) {
      var d = colpito.object.userData;
      var testo = d.tipo === 'motore' ? P.motore.titolo
                : d.tipo === 'sistema' ? nomeSistema(d.id)
                : APP.stato(d.nodo.stato).simbolo + ' ' + d.nodo.nome;
      tip.textContent = testo;
      tip.style.display = 'block';
      tip.style.left = (e.clientX + 14) + 'px';
      tip.style.top = (e.clientY + 14) + 'px';
      document.body.style.cursor = 'pointer';
    } else {
      tip.style.display = 'none';
      document.body.style.cursor = 'default';
    }
  }

  function nomeSistema(id) {
    var nome = id;
    P.sistemi.forEach(function (s) { if (s.id === id) nome = s.nome; });
    return nome;
  }

  function primoColpito() {
    raggio.setFromCamera(puntatore, camera);
    var tocchi = raggio.intersectObjects(cliccabili, false);
    return tocchi.length ? tocchi[0] : null;
  }

  function clicca() {
    var colpito = primoColpito();
    if (!colpito) return;
    var d = colpito.object.userData;

    if (d.tipo === 'motore') { APP.mostraMotore(); inquadra('motore'); }
    else if (d.tipo === 'sistema') { APP.mostraSistema(d.id); inquadra(d.id); }
    else if (d.tipo === 'nodo') { APP.mostraNodo(d.nodo, d.sistema); evidenzia(colpito.object); }
  }

  function evidenzia(oggetto) {
    if (evidenziato) evidenziato.scale.set(1, 1, 1);
    evidenziato = oggetto;
    oggetto.scale.set(1.9, 1.9, 1.9);
  }

  // Porta la telecamera su un sistema (o al centro).
  var bersaglio = null;

  function inquadra(id) {
    controlli.autoRotate = false;
    if (id === 'motore' || !gruppiSistema[id]) {
      bersaglio = { punto: new THREE.Vector3(0, 0, 0), distanza: 96 };
    } else {
      bersaglio = { punto: gruppiSistema[id].position.clone(), distanza: 42 };
    }
  }

  function muoviVersoBersaglio() {
    if (!bersaglio) return;
    controlli.target.lerp(bersaglio.punto, 0.06);

    var direzione = camera.position.clone().sub(controlli.target).normalize();
    var voluta = controlli.target.clone().add(direzione.multiplyScalar(bersaglio.distanza));
    camera.position.lerp(voluta, 0.06);

    if (controlli.target.distanceTo(bersaglio.punto) < 0.4) bersaglio = null;
  }

  function ridimensiona() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /* ---------------- Ciclo di disegno ---------------- */

  function anima() {
    requestAnimationFrame(anima);
    tempo += 0.01;

    nucleo.rotation.y += 0.0035;
    nucleo.rotation.x += 0.0014;
    alone.rotation.y -= 0.0022;
    var pulsa = 1 + Math.sin(tempo * 1.6) * 0.045;
    alone.scale.set(pulsa, pulsa, pulsa);

    // Ogni sistema ruota piano su sé stesso.
    var i = 0;
    for (var id in gruppiSistema) {
      if (Object.prototype.hasOwnProperty.call(gruppiSistema, id)) {
        gruppiSistema[id].rotation.y += 0.0014 + (i % 3) * 0.0004;
        i++;
      }
    }

    muoviVersoBersaglio();
    controlli.update();
    renderer.render(scena, camera);
  }

  /* ---------------- Avvio, con rete di sicurezza ---------------- */

  try {
    costruisci();
    anima();
  } catch (e) {
    // Qualsiasi cosa vada storta, l'utente deve comunque vedere i dati.
    if (window.console && console.error) console.error('Scena 3D non avviata:', e);
    APP.mostraRipiego();
  }

  return { inquadra: inquadra };
})();
