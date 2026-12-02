/* Chi conta le librerie - scrollytelling con d3.
   Tutti i numeri vengono da data.js (generato da scripts/10_export_sito.py). */
(function () {
  'use strict';

  const D = window.SITE_DATA;
  if (!D || !window.d3) {
    document.body.insertAdjacentHTML('afterbegin',
      '<p class="errore">Non riesco a caricare i dati o la libreria d3. Controlla la connessione e ricarica la pagina.</p>');
    return;
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loc = d3.formatLocale({ decimal: ',', thousands: '.', grouping: [3], currency: ['', ''] });
  const f0 = loc.format(',.0f'), f1 = loc.format(',.1f'), f2 = loc.format(',.2f');
  const last = a => a[a.length - 1];
  const signed1 = v => (v < 0 ? '−' : '+') + f1(Math.abs(v));
  const signed2 = v => (v < 0 ? '−' : '+') + f2(Math.abs(v));
  const lista = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + last(a));
  const dur = animate => (animate && !reduce ? 550 : 0);
  // dissolvenza; senza animazione lo stato si applica subito (le transizioni a durata zero partono solo al frame successivo)
  const fade = (sel, v, d) => { if (d) sel.transition().duration(d).style('opacity', v); else sel.interrupt().style('opacity', v); };
  const rbar = (x, y, w, h, r) => {  // barra con angoli arrotondati solo sul lato del dato
    r = Math.max(0, Math.min(r, w, h / 2));
    return `M${x},${y}h${w - r}a${r},${r} 0 0 1 ${r},${r}v${h - 2 * r}a${r},${r} 0 0 1 ${-r},${r}h${-(w - r)}z`;
  };

  /* ---------- numeri citati nel testo ---------- */
  const MSN = 'Massa-Carrara';
  const ST = D.storia, IS = D.istat, N = D.nasce;
  const prima = ST.serie.filter(s => s.anno <= 2001), dopo = ST.serie.filter(s => s.anno >= 2012);
  const n_di = a => D.conteggi.find(c => c.anno === a);
  const V = {
    edizioni: f0(dopo.length), 'ms25.rate': f1(last(dopo).valore), med25: f1(last(dopo).mediana), n_prov: f0(D.qdv.n),
    'st.min': f0(d3.min(prima, s => s.rango)), 'st.max': f0(d3.max(prima, s => s.rango)), 'st.v2001': f1(ST.salto.ms_2001),
    'st.v2012': f1(ST.salto.ms_2012), 'st.n': f0(ST.salto.province), 'st.diff': signed1(ST.salto.ms_differenza), 'st.med': signed1(ST.salto.differenza_mediana),
    n21: f0(n_di(2021).n), n25: f0(n_di(2025).n),
    'is.unita': f0(IS.ms.unita), 'is.per100k': f0(IS.ms.per100k), 'is.mediana': f1(IS.ms.mediana), 'is.posto': f0(IS.ms.posto), 'is.n': f0(IS.province.length),
    'is.sc_med': f0(IS.scarto.mediana) + '%', 'is.sc_ms': f0(IS.scarto.ms) + '%', 'is.cens': f0(IS.censimento.unita), 'is.cens100k': f0(IS.censimento.per100k),
    'is.ultimo': f0(IS.ultimo.unita), 'is.addetti': f0(IS.ms.addetti), 'is.per_unita': f1(IS.ms.per_unita), 'is.it_per_unita': f1(IS.ms.italia_per_unita),
    'is.posto_addetti': f0(IS.ms.posto_addetti), 'is.min': f0(IS.posti_serie[0]), 'is.max': f0(IS.posti_serie[1]),
    'is.amin': f0(IS.posti_addetti_serie[0]), 'is.amax': f0(IS.posti_addetti_serie[1]), ver: f0(N.verificate), dubbi: f0(N.dubbie), osm: f0(N.osm),
    tos: f1(D.lettura.toscana.pct), n_int: f0(D.lettura.toscana.n),
    'on.ms_onl': f1(D.online.ms), 'on.onl': f1(D.online.tosc),
    'q.rango': f0(D.qdv.rango), 'q.rho': signed2(D.qdv.rho),
    'tur.rango': f0(D.turismo.rango), 'tur.n': f0(D.turismo.n),
  };
  {
    const R = D.ricette, di = id => R.ricette.find(r => r.id === id);
    const volte = ['cartolerie', 'edicole_cartolerie'].map(id => 1 / di(id).rapporto_mediano);
    Object.assign(V, {
      'ric.n': f0(R.province), 'ric.med_usati': f2(di('usati').rapporto_mediano), 'ric.ms_usati': f2(di('usati').ms_rapporto),
      'ric.ms_editori': f2(di('editori').ms_rapporto), 'ric.stima': f1(R.pesata.ms_stima_per_100k), 'ric.sole': f1(R.pesata.ms_sole_per_100k),
      'ric.volte_min': f0(d3.min(volte)), 'ric.volte_max': f0(d3.max(volte)), 'ric.cartolerie': f0(R.ms.cartolerie),
    });
  }
  const TERR = D.territorio;
  const TERR_ID = {
    'Librerie': 'lib', 'Ristoranti': 'rist', 'Negozi al dettaglio': 'neg', 'Banchi ambulanti': 'amb', 'Persone per impresa': 'pers',
    'Reddito disponibile': 'redd', 'Tasso di occupazione': 'occ', 'Lavoratori in proprio': 'prop', 'Laureati': 'laur', 'Almeno il diploma': 'dipl',
    'Spettacoli': 'spett', 'Musei': 'musei', 'Case non occupate': 'case', 'Saldo dei pendolari': 'saldo', 'Notti dei turisti': 'notti',
  };
  const fmtDec = (v, dec) => loc.format(`,.${dec}f`)(v);
  TERR.voci.forEach(v => {
    const k = 't.' + TERR_ID[v.nome];
    V[k + '.v'] = fmtDec(v.valore, v.dec); V[k + '.m'] = fmtDec(v.mediana, v.dec); V[k + '.p'] = f0(v.posto);
  });
  Object.assign(V, {
    'terr.abitanti': f0(Math.round(TERR.abitanti / 1000) * 1000), 'terr.comuni': f0(TERR.comuni),
    'terr.neg_piu': f0(Math.round(TERR.negozi_in_piu / 10) * 10), 'terr.amb_piu': f0(Math.round(TERR.ambulanti_in_piu / 10) * 10),
    'can.ms': f1(D.canali.libreria_ms), 'can.tosc': f1(D.canali.libreria_tosc),
    'st.r2001': f0(ST.serie.find(s => s.anno === 2001).rango),
  });
  D.lettura.reti.forEach(r => { V['lett.' + r.nome] = f1(r.pct); });
  {
    const S = D.lunigiana.stats, P = D.lunigiana.pontremoli;
    Object.assign(V, {
      'lun.pont_n': f0(P.librerie), 'lun.resto_n': f0(P.resto_librerie),
      'lun.far_osm_q': f0(S.lontani_osm.quota * 100) + '%', 'lun.far_ver_q': f0(S.lontani_ver.quota * 100) + '%',
    });
  }
  {
    const B = D.biblioteche, ms = B.reti.find(r => r.nome === MSN);
    Object.assign(V, {
      'bib.ms.imp': f1(ms.impatto), 'bib.tos.imp': f1(B.toscana.impatto), 'bib.ms.pre': f2(ms.prestito), 'bib.tos.pre': f2(B.toscana.prestito),
    });
  }
  document.querySelectorAll('[data-v]').forEach(el => { el.textContent = V[el.dataset.v] ?? '???'; });

  /* ---------- copertina: un quadrato per libreria; scorrendo restano pieni solo quelli che conta Istat ---------- */
  (function hero() {
    const box = document.getElementById('segni'), sec = document.getElementById('top');
    if (!box || !sec) return;
    const tutti = n_di(2021).n, istat = IS.ms.unita;
    for (let i = 0; i < tutti; i++) {
      const q = document.createElement('i'), resta = i < istat;
      q.className = resta ? 'pieno' : 'pieno esce';
      q.style.setProperty('--n', i);
      q.style.setProperty('--m', resta ? 0 : i - istat);
      box.appendChild(q);
    }
    box.setAttribute('aria-label', `${f0(tutti)} quadrati, uno per ogni libreria contata nel 2021 con il dato del Sole 24 Ore. ${f0(istat)} restano pieni: sono quelle che nello stesso anno conta Istat. Gli altri ${f0(tutti - istat)} diventano contorni.`);
    // chiamata diretta allo scroll, come nei capitoli
    const pick = () => {
      const due = sec.getBoundingClientRect().top < -window.innerHeight * 0.12;
      sec.classList.toggle('due', due);
      if (due) sec.classList.add('visto');  // chi scorre durante l'apertura vede subito tutti i quadrati
    };
    window.addEventListener('scroll', pick, { passive: true });
    window.addEventListener('resize', pick);
    pick();
  })();

  /* ---------- tema chiaro / scuro ---------- */
  (function theme() {
    const root = document.documentElement, btn = document.getElementById('theme');
    try { const s = localStorage.getItem('tema'); if (s) root.setAttribute('data-theme', s); } catch (e) { /* ignora */ }
    const current = () => root.getAttribute('data-theme') || 'dark';  // il tema scuro è quello di default
    const label = () => { btn.textContent = current() === 'dark' ? 'Tema chiaro' : 'Tema scuro'; };
    label();
    btn.addEventListener('click', () => {
      const next = current() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('tema', next); } catch (e) { /* ignora */ }
      label();
    });
  })();

  /* ---------- utilità ---------- */
  function makeTip(host) {
    const el = document.createElement('div');
    el.className = 'tip'; el.hidden = true; host.appendChild(el);
    return {
      show(html, x, y) {
        el.innerHTML = html; el.hidden = false;
        const hw = host.clientWidth, tw = el.offsetWidth, th = el.offsetHeight;
        el.style.left = Math.min(Math.max(6, x + 12), hw - tw - 6) + 'px';
        el.style.top = Math.max(4, y - th - 12) + 'px';
      },
      hide() { el.hidden = true; },
    };
  }

  function setLegend(el, items) {
    el.innerHTML = items.map(i => `<span class="lg"><i class="sw ${i.cls}"></i>${i.text}</span>`).join('');
    el.style.visibility = items.length ? 'visible' : 'hidden';
  }

  /* monta un grafico che si ridisegna al ridimensionamento e conserva il passo corrente */
  function mountChart(scrolly, build) {
    const canvas = scrolly.querySelector('.canvas'), legend = scrolly.querySelector('.legend');
    let api = null, step = 0, W = 0, H = 0;
    function render() {
      const r = canvas.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
      if (w < 60 || h < 60 || (api && w === W && h === H)) return;
      W = w; H = h; canvas.textContent = '';
      const svg = d3.select(canvas).append('svg').attr('width', w).attr('height', h).attr('role', 'img');
      api = build(svg, w, h, { legend, tip: makeTip(canvas) });
      api.update(step, false);
    }
    new ResizeObserver(render).observe(canvas);
    render();
    return { set(s) { step = s; if (api) api.update(s, true); } };
  }

  /* ---------- pezzi comuni ai grafici ---------- */
  function righello(g, scala, valori, lungo, fmt) {  // griglia orizzontale con etichette a sinistra
    valori.forEach(v => {
      g.append('line').attr('class', 'grid').attr('x1', 0).attr('x2', lungo).attr('y1', scala(v)).attr('y2', scala(v));
      g.append('text').attr('class', 't').attr('x', -8).attr('y', scala(v) + 4).attr('text-anchor', 'end').text(fmt ? fmt(v) : v);
    });
  }
  function testo(g, cls, x, y, s, ancora) {
    return g.append('text').attr('class', cls).attr('x', x).attr('y', y).attr('text-anchor', ancora || 'start').text(s);
  }
  function suggerimento(sel, ui, svg, html) {
    sel.on('pointermove', (ev, d) => { const [sx, sy] = d3.pointer(ev, svg.node()); ui.tip.show(html(d), sx, sy); })
      .on('pointerleave', () => ui.tip.hide());
    return sel;
  }
  // barre orizzontali con titolo e sottotitolo sopra ogni barra; usate nei confronti a pochi valori
  function barreNominate(g, righe, larghezza, altezza, max, ui, svg) {
    const x = d3.scaleLinear().domain([0, max]).range([0, larghezza - 54]);
    const passo = Math.min(96, altezza / righe.length), y0 = Math.max(0, (altezza - passo * righe.length) / 2);
    righe.forEach((r, i) => {
      const gr = g.append('g').attr('transform', `translate(0,${y0 + i * passo})`);
      testo(gr, 'tl', 0, 12, r.l);
      if (r.sub) testo(gr, 't', 0, 27, r.sub);
      const by = r.sub ? 36 : 22;
      gr.append('path').attr('class', r.cls).attr('d', rbar(0, by, Math.max(2, x(r.v)), 20, 4));
      let fine = x(r.v);
      if (r.extra) {
        gr.append('path').attr('class', 'bar-ns').style('stroke', 'var(--c2)').attr('d', rbar(fine + 2, by, x(r.extra), 20, 4));
        fine += x(r.extra) + 2;
      }
      testo(gr, 'tl val', fine + 8, by + 15, r.val);
    });
  }

  /* ---------- ritratto della provincia: il posto di Massa-Carrara su quindici indicatori ---------- */
  function buildTerritorio(svg, w, h, ui) {
    const voci = D.territorio.voci, gruppi = ['negozi', 'soldi', 'cultura', 'case'];
    const stretto = w < 520;
    // sul telefono il margine segue il nome piu' lungo, cosi' nessuno esce dal bordo
    const prova = testo(svg, 'rowname', 0, 0, '');
    const lungo = d3.max(voci, v => prova.text(v.nome).node().getComputedTextLength());
    prova.remove();
    const m = { l: stretto ? Math.ceil(lungo) + 12 : 178, r: stretto ? 34 : 78, t: 34, b: 8 };
    const iw = w - m.l - m.r;
    const stacco = Math.max(6, Math.min(14, h * 0.025));
    const passo = Math.min(34, (h - m.t - m.b - stacco * (gruppi.length - 1)) / voci.length);
    const alto = passo * voci.length + stacco * (gruppi.length - 1);
    const y0 = m.t + Math.max(0, (h - m.t - m.b - alto) / 2);
    const g = svg.append('g').attr('transform', `translate(${m.l},${y0})`);
    const x = d3.scaleLinear().domain([0, 1]).range([6, iw - 6]);

    // il centro della riga di fondo e' la posizione mediana
    g.append('line').attr('class', 'nat').attr('x1', x(0.5)).attr('x2', x(0.5)).attr('y1', -6).attr('y2', alto);
    testo(g, 't', x(0), -18, stretto ? 'più basso' : 'valore più basso');
    testo(g, 't', x(1), -18, stretto ? 'più alto' : 'valore più alto', 'end');
    testo(g, 't', x(0.5), -18, 'metà', 'middle');

    const righe = voci.map((v, i) => {
      const y = i * passo + gruppi.indexOf(v.gruppo) * stacco, cy = y + passo / 2;
      const gr = g.append('g').datum(v);
      testo(gr, 'rowname', -10, cy + 3.5, v.nome, 'end');
      gr.append('line').attr('class', 'filo').attr('x1', 0).attr('x2', iw).attr('y1', cy).attr('y2', cy);
      const px = x((v.n - v.posto) / (v.n - 1));
      gr.append('line').attr('class', 'conn2').attr('x1', x(0.5)).attr('x2', px).attr('y1', cy).attr('y2', cy);
      gr.append('circle').attr('class', 'dot dot-ms').attr('r', stretto ? 5 : 6).attr('cx', px).attr('cy', cy);
      testo(gr, 'tl', iw + 8, cy + 4, stretto ? `${v.posto}ª` : `${v.posto}ª su ${v.n}`);
      suggerimento(gr.append('rect').datum(v).attr('x', -m.l).attr('y', y).attr('width', w).attr('height', passo).attr('fill', 'transparent'), ui, svg,
        d => `<b>${d.nome}</b><br>Massa-Carrara: ${fmtDec(d.valore, d.dec)} ${d.unita}<br>Provincia mediana: ${fmtDec(d.mediana, d.dec)}<br>${d.posto}ª su ${d.n} dal valore più alto<br>${d.fonte}`);
      return gr;
    });

    const frasi = [
      'Commercio: Massa-Carrara è in alto per librerie, ristoranti, negozi e banchi ambulanti, in basso per persone per impresa.',
      'Soldi e lavoro: reddito sotto la metà, occupazione a metà classifica, lavoratori in proprio un poco sopra.',
      'Cultura: laureati e diplomati sopra la metà, spettacoli e musei sotto.',
      'Case e spostamenti: case non occupate sopra la metà, saldo dei pendolari in fondo, notti dei turisti a metà.',
      'La posizione di Massa-Carrara su quindici indicatori: alcuni molto in alto, altri molto in basso.',
    ];
    return {
      update(s, animate) {
        const d = dur(animate);
        righe.forEach(gr => fade(gr, s >= 4 || gr.datum().gruppo === gruppi[s] ? 1 : 0.25, d));
        svg.attr('aria-label', frasi[s]);
        setLegend(ui.legend, [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-line med', text: 'Metà classifica' }]);
      },
    };
  }

  /* ---------- scena 6: cinque ricette di codici, nessuna torna ---------- */
  function buildRicette(svg, w, h, ui) {
    const R = D.ricette, righe = R.ricette;
    const gA = svg.append('g'), gB = svg.append('g');
    const stretto = w < 430;
    const m = { l: 8, r: stretto ? 30 : 44, t: 34, b: 40 }, iw = w - m.l - m.r;
    const passo = Math.min(84, (h - m.t - m.b) / righe.length), alto = passo * righe.length;
    const y0 = Math.max(m.t, (h - alto - m.b + m.t) / 2);
    const g = gA.append('g').attr('transform', `translate(${m.l},${y0})`);
    // scala logaritmica: 0,5 e 2 stanno alla stessa distanza da 1
    const x = d3.scaleLog().domain([stretto ? 0.07 : 0.1, 2.6]).range([0, iw]);
    testo(g, 't', 0, -18, stretto ? 'Numero del Sole diviso la ricetta' : 'Numero del Sole 2012 diviso la ricetta (scala logaritmica)');
    [0.1, 0.25, 0.5, 2].forEach(v => {
      g.append('line').attr('class', 'grid').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 0).attr('y2', alto);
      testo(g, 't', x(v), alto + 16, loc.format('~g')(v), 'middle');
    });
    g.append('line').attr('class', 'nat-forte').attr('x1', x(1)).attr('x2', x(1)).attr('y1', -6).attr('y2', alto);
    testo(g, 'tl', x(1), alto + 16, '1', 'middle');
    testo(g, 't', x(1), alto + 30, 'stesso numero', 'middle');

    const gMed = g.append('g'), gMs = g.append('g');
    righe.forEach((r, i) => {
      const y = i * passo, cy = y + passo * 0.66;
      testo(g, 'rowname', 0, y + passo * 0.32, r.nome);
      g.append('line').attr('class', 'filo').attr('x1', 0).attr('x2', iw).attr('y1', cy).attr('y2', cy);
      const info = () => `<b>${r.nome}</b><br>Massa-Carrara: ${f2(r.ms_rapporto)}<br>Provincia mediana: ${f2(r.rapporto_mediano)}`;
      const vicini = Math.abs(x(r.ms_rapporto) - x(r.rapporto_mediano)) < 66;
      const msADestra = r.ms_rapporto >= r.rapporto_mediano;
      suggerimento(gMed.append('circle').datum(r).attr('class', 'dot-anello').attr('r', 6).attr('cx', x(r.rapporto_mediano)).attr('cy', cy), ui, svg, info);
      testo(gMed, 't val-med', x(r.rapporto_mediano) + (vicini && msADestra ? -10 : 10), cy + 4, f2(r.rapporto_mediano), vicini && msADestra ? 'end' : 'start');
      suggerimento(gMs.append('circle').datum(r).attr('class', 'dot dot-ms').attr('r', 6).attr('cx', x(r.ms_rapporto)).attr('cy', cy), ui, svg, info);
      testo(gMs, 'tl', x(r.ms_rapporto) + (vicini && !msADestra ? -10 : 10), cy + 4, f2(r.ms_rapporto), vicini && !msADestra ? 'end' : 'start');
    });

    // ultimo passo: la combinazione pesata che va meglio per le altre province
    barreNominate(gB.append('g').attr('transform', `translate(8,${Math.max(0, h * 0.12)})`), [
      { l: 'Previsto dai codici', sub: 'pesi scelti sulle altre province', v: R.pesata.ms_stima_per_100k, val: f1(R.pesata.ms_stima_per_100k), cls: 'bar-ns' },
      { l: 'Il Sole 24 Ore, 2012', sub: 'Massa-Carrara, ogni 100 mila abitanti', v: R.pesata.ms_sole_per_100k, val: f1(R.pesata.ms_sole_per_100k), cls: 'dot-ms' },
    ], w - 16, h * 0.76, R.pesata.ms_sole_per_100k, ui, svg);

    return {
      update(s, animate) {
        const d = dur(animate);
        fade(gA, s <= 2 ? 1 : 0, d); fade(gB, s === 3 ? 1 : 0, d);
        gA.style('pointer-events', s <= 2 ? null : 'none');
        fade(gMed, s >= 1 ? 1 : 0, d); fade(gMs, s >= 2 ? 1 : 0, d);
        svg.attr('aria-label', s === 3
          ? `Per Massa-Carrara la combinazione di codici prevede ${f1(R.pesata.ms_stima_per_100k)} librerie ogni 100 mila abitanti, Il Sole ne dava ${f1(R.pesata.ms_sole_per_100k)}.`
          : 'Rapporto tra il numero del Sole e cinque combinazioni di codici, per Massa-Carrara e per la provincia mediana. Nessuna combinazione porta entrambi a 1.');
        setLegend(ui.legend, s === 3 ? [] : s === 2 ? [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-anello', text: 'Provincia mediana' }]
          : s === 1 ? [{ cls: 'sw-anello', text: 'Provincia mediana' }] : []);
      },
    };
  }

  /* ---------- scena 1: il primato 2012-2025 ---------- */
  function buildRank(svg, w, h, ui) {
    const m = { t: 30, r: Math.max(100, Math.min(120, w * 0.2)), b: 30, l: 34 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const x = d3.scaleLinear().domain([2012, 2025]).range([0, iw]);
    const y = d3.scaleLinear().domain([0, 20]).range([ih, 0]);
    const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
    righello(g, y, [0, 5, 10, 15, 20], iw);
    const stretto = iw < 430;
    dopo.forEach((d, i) => {
      if (stretto && ![2012, 2015, 2018, 2021, 2025].includes(d.anno)) return;
      testo(g, 't', x(d.anno), ih + 20, d.anno, 'middle');
    });
    testo(g, 't', -m.l + 2, -14, 'Librerie ogni 100 mila abitanti');
    const line = k => d3.line().x(d => x(d.anno)).y(d => y(d[k]))(dopo);
    const gMed = g.append('g'), gMs = g.append('g'), gPrime = g.append('g'), u = last(dopo);

    gMed.append('path').attr('class', 'ln ln-med').attr('d', line('mediana'));
    testo(gMed, 't', iw + 10, y(u.mediana) - 2, 'Mediana');
    testo(gMed, 'tl', iw + 10, y(u.mediana) + 13, f1(u.mediana));

    gMs.append('path').attr('class', 'ln ln-ms').attr('d', line('valore'));
    gMs.selectAll('circle').data(dopo).join('circle').attr('class', 'dot dot-ms').attr('r', stretto ? 4 : 5)
      .attr('cx', d => x(d.anno)).attr('cy', d => y(d.valore));
    dopo.forEach(d => testo(gPrime, 'tl', x(d.anno), y(d.valore) - 12, '1ª', 'middle'));
    testo(gMs, 'tl', iw + 10, y(u.valore) - 2, MSN);
    testo(gMs, 'tl val', iw + 10, y(u.valore) + 15, f1(u.valore));

    // un'area per anno: il valore si legge con il puntatore
    const passo = iw / (dopo.length - 1);
    suggerimento(g.append('g').selectAll('rect').data(dopo).join('rect').attr('fill', 'transparent')
      .attr('x', d => x(d.anno) - passo / 2).attr('y', 0).attr('width', passo).attr('height', ih), ui, svg,
    d => `<b>${d.anno}</b><br>${MSN}: ${f1(d.valore)} (${d.rango}ª)<br>provincia mediana: ${f1(d.mediana)}`);

    const labels = [
      `Grafico a linee: librerie ogni 100 mila abitanti a Massa-Carrara dal 2012 al 2025, da ${f1(dopo[0].valore)} a ${f1(u.valore)}.`,
      'Come sopra: Massa-Carrara è prima in tutte le 14 edizioni.',
      `Come sopra, con la mediana delle province: nel 2025 ${f1(u.mediana)} contro ${f1(u.valore)}.`,
    ];
    function update(s, animate) {
      const d = dur(animate);
      fade(gPrime, s >= 1 ? 1 : 0, d);
      fade(gMed, s >= 2 ? 1 : 0, d);
      setLegend(ui.legend, s >= 2 ? [{ cls: 'sw-line c1', text: MSN }, { cls: 'sw-line med', text: 'Provincia mediana' }] : []);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- scena 2: la posizione in classifica 1991-2025, con il vuoto 2002-2011 ---------- */
  function buildStoria(svg, w, h, ui) {
    const m = { t: 36, r: 16, b: 28, l: 34 }, sotto = 108;
    const iw = w - m.l - m.r, ih = h - m.t - m.b - sotto;
    const x = d3.scaleLinear().domain([1990.4, 2025.6]).range([0, iw]);
    const y = d3.scaleLinear().domain([1, 30]).range([0, ih]);
    const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
    const gBuio = g.append('g');
    gBuio.append('rect').attr('class', 'buio').attr('x', x(2001.5)).attr('width', x(2011.5) - x(2001.5)).attr('y', -6).attr('height', ih + 12);
    righello(g, y, [1, 10, 20, 30], iw, v => v + 'ª');
    testo(g, 't', -m.l + 2, -18, 'Posizione di Massa-Carrara per librerie');
    [1991, 2001, 2012, 2025].forEach(a => testo(g, 't', x(a), ih + 20, a, 'middle'));
    const xm = (x(2001.5) + x(2011.5)) / 2;
    testo(gBuio, 'tl halo', xm, ih * 0.5, '2002-2011', 'middle');
    const stretto = iw < 430;  // su telefono la fascia e' sottile: parole piu' corte
    testo(gBuio, 't halo', xm, ih * 0.5 + 16, stretto ? 'niente' : 'Il Sole non conta', 'middle');
    testo(gBuio, 't halo', xm, ih * 0.5 + 29, stretto ? 'librerie' : 'le librerie', 'middle');

    function tratto(dati) {
      const gt = g.append('g');
      gt.append('path').attr('class', 'ln ln-ms').attr('d', d3.line().x(d => x(d.anno)).y(d => y(d.rango))(dati));
      suggerimento(gt.selectAll('circle').data(dati).join('circle').attr('class', 'dot dot-ms').attr('r', 5)
        .attr('cx', d => x(d.anno)).attr('cy', d => y(d.rango)), ui, svg,
      d => `<b>${d.anno}</b><br>${d.rango}ª su ${d.n} province<br>${f1(d.valore)} librerie ogni 100 mila abitanti<br>mediana: ${f1(d.mediana)}`);
      return gt;
    }
    const gPrima = tratto(prima), gDopo = tratto(dopo);
    const lab = (gr, anno, s, dy, ancora) => {
      const d = ST.serie.find(q => q.anno === anno);
      return testo(gr, 'tl halo', x(anno), y(d.rango) + dy, s || d.rango + 'ª', ancora || 'middle');
    };
    lab(gPrima, 1991, null, 20, 'middle'); lab(gPrima, 1995, null, -11);
    lab(gDopo, 2025, null, 20);
    const gVal = g.append('g');
    const d01 = prima[prima.length - 1], d12 = dopo[0];
    // l'etichetta del 2001 va sotto la linea, in una zona libera, con un filo che la collega al punto
    gVal.append('line').attr('class', 'conn').attr('x1', x(2001)).attr('x2', x(2001)).attr('y1', y(d01.rango) + 8).attr('y2', y(24.6) - 13);
    testo(gVal, 'tl halo', x(2001) + 4, y(24.6), `2001: ${d01.rango}ª`, 'end');
    testo(gVal, 't halo', x(2001) + 4, y(24.6) + 14, stretto ? f1(d01.valore) : `${f1(d01.valore)} per 100 mila`, 'end');
    testo(gVal, 'tl halo', x(2012) - 4, y(d12.rango) + 22, `2012: ${d12.rango}ª`);
    testo(gVal, 't halo', x(2012) - 4, y(d12.rango) + 36, `${f1(d12.valore)} per 100 mila`);

    // sotto: l'aumento 2001-2012 contro quello della provincia mediana
    const gInc = svg.append('g').attr('transform', `translate(${m.l},${h - sotto + 14})`);
    testo(gInc, 't', -m.l + 2, 0, 'Aumento 2001-2012, librerie ogni 100 mila abitanti');
    const xi = d3.scaleLinear().domain([0, ST.salto.ms_differenza]).range([0, Math.max(60, iw - 150)]);
    [[MSN, ST.salto.ms_differenza, 'fill-c1'], ['Provincia mediana', ST.salto.differenza_mediana, 'fill-g']].forEach(([n, v, cls], i) => {
      const yy = 16 + i * 30;
      testo(gInc, 'tl', 88, yy + 13, i === 0 ? n : 'Mediana', 'end');
      gInc.append('path').attr('class', cls).attr('d', rbar(96, yy, xi(v), 18, 4));
      testo(gInc, 'tl val', 96 + xi(v) + 8, yy + 14, signed1(v));
    });

    const labels = [
      `Grafico a linee: dal 1991 al 2001 Massa-Carrara è tra il ${V['st.min']}° e il ${V['st.max']}° posto per librerie.`,
      'Come sopra, con una fascia oscurata dal 2002 al 2011: in quegli anni il Sole non conta le librerie.',
      `Come sopra: dal 2012 Massa-Carrara è prima. Il valore passa da ${V['st.v2001']} a ${V['st.v2012']} librerie ogni 100 mila abitanti.`,
      `Come sopra, con due barre: aumento di ${V['st.diff']} per Massa-Carrara e di ${V['st.med']} per la provincia mediana tra 2001 e 2012.`,
    ];
    function update(s, animate) {
      const d = dur(animate);
      fade(gBuio, s >= 1 ? 1 : 0, d);
      fade(gDopo, s >= 2 ? 1 : 0, d);
      fade(gVal, s >= 2 ? 1 : 0, d);
      fade(gInc, s >= 3 ? 1 : 0, d);
      setLegend(ui.legend, []);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- scena 3: assorbimento libri 2002-2011, media italiana = 100 ---------- */
  function buildAssorb(svg, w, h, ui) {
    const A = D.assorbimento, m = { t: 34, r: 12, b: 30, l: 34 };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const x = d3.scaleBand().domain(A.map(a => a.anno)).range([0, iw]).paddingInner(0.28).paddingOuter(0.1);
    const y = d3.scaleLinear().domain([0, 110]).range([ih, 0]);
    const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);
    righello(g, y, [0, 25, 50, 75, 100], iw);
    testo(g, 't', -m.l + 2, -18, 'Libri assorbiti da Massa-Carrara, indice');
    g.append('line').attr('class', 'nat-forte').attr('x1', 0).attr('x2', iw).attr('y1', y(100)).attr('y2', y(100));
    testo(g, 'tl halo', iw, y(100) - 8, 'Media italiana = 100', 'end');
    A.forEach(a => testo(g, 't', x(a.anno) + x.bandwidth() / 2, ih + 20, iw < 430 ? "'" + String(a.anno).slice(2) : a.anno, 'middle'));
    suggerimento(g.append('g').selectAll('path').data(A).join('path').attr('class', a => (a.anomalo ? 'barra-anomala' : 'fill-c1'))
      .attr('d', a => {
        const bw = x.bandwidth(), r = 4, top = y(a.indice), base = ih;
        return `M${x(a.anno)},${base}v${-(base - top - r)}a${r},${r} 0 0 1 ${r},${-r}h${bw - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${base - top - r}z`;
      }), ui, svg, a => `<b>${a.anno}</b><br>${f0(a.indice)}, con la media italiana uguale a 100${a.anomalo ? '<br><i>valori anomali in quell\'anno</i>' : ''}`);

    const gGruppi = g.append('g'), gFine = g.append('g');
    [[2002, 2005, 'circa metà'], [2006, 2010, 'circa 30%']].forEach(([a, b, t]) => {
      const media = d3.mean(A.filter(q => q.anno >= a && q.anno <= b), q => q.indice);
      const alto = y(d3.max(A.filter(q => q.anno >= a && q.anno <= b), q => q.indice)) - 16;
      const x0 = x(a), x1 = x(b) + x.bandwidth();
      gGruppi.append('path').attr('class', 'graffa').attr('d', `M${x0},${alto + 8}v-8H${x1}v8`);
      testo(gGruppi, 'tl halo', (x0 + x1) / 2, alto - 8, t, 'middle');
      testo(gGruppi, 't halo', (x0 + x1) / 2, alto - 22, `media ${f0(media)}`, 'middle');
    });
    const u = last(A);
    testo(gFine, 'tl halo', x(u.anno) + x.bandwidth(), y(u.indice) - 24, `${u.anno}: ${f0(u.indice)}`, 'end');
    testo(gFine, 't halo', x(u.anno) + x.bandwidth(), y(u.indice) - 10, 'poi non esce più', 'end');

    const labels = [
      'Grafico a barre: assorbimento di libri di Massa-Carrara dal 2002 al 2011, con la media italiana uguale a 100. Tutte le barre stanno sotto la media.',
      'Come sopra: tra 2002 e 2005 circa metà della media, tra 2006 e 2010 circa il 30%.',
      `Come sopra: il ${u.anno}, tratteggiato, ha valori anomali ed è l'ultimo anno pubblicato.`,
    ];
    function update(s, animate) {
      const d = dur(animate);
      fade(gGruppi, s === 1 ? 1 : 0, d);
      fade(gFine, s === 2 ? 1 : 0, d);
      setLegend(ui.legend, [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-line med', text: 'Media italiana' }, { cls: 'sw-outline-c1', text: '2011, anomalo' }]);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- scena 4: come nasce il numero ---------- */
  function buildNasce(svg, w, h, ui) {
    const m = { t: 8, r: 10, b: 8, l: 10 }, iw = w - m.l - m.r, ih = h - m.t - m.b;
    const gA = svg.append('g'), gC = svg.append('g');
    const nodi = [
      { t: 'Impresa', s: ['dichiara l\'attività prevalente:', 'codice 47.61 (libri nuovi)'] },
      { t: 'Registro delle imprese', s: ['tenuto dalle Camere di commercio,', 'infrastruttura di InfoCamere'] },
      { t: 'Fotografia al 30 settembre', s: ['InfoCamere la dà al Sole;', 'non è un dataset pubblico'] },
      { t: 'Popolazione', s: ['residenti al 1° gennaio (Istat):', `${f0(N.pop)} nel 2025`] },
      { t: 'Tasso pubblicato', s: ['librerie ogni 100 mila abitanti:', `${f1(N.rate)} nel 2025`] },
    ];
    const gap = 14, nh = Math.min(66, (ih - 4 * gap) / 5), y0 = m.t + Math.max(0, (ih - (5 * nh + 4 * gap)) / 2);
    const box = nodi.map((n, i) => {
      const y = y0 + i * (nh + gap), g = gA.append('g').attr('transform', `translate(${m.l},${y})`);
      const rect = g.append('rect').attr('class', 'nd').attr('width', iw).attr('height', nh).attr('rx', 8);
      testo(g, 'tl', 14, nh * 0.36, n.t);
      n.s.forEach((riga, k) => testo(g, 't', 14, nh * (0.62 + k * 0.23), riga));
      if (i < 4) gA.append('path').attr('class', 'arrow').attr('d', `M${w / 2 - 5},${y + nh + 3}L${w / 2},${y + nh + gap - 3}L${w / 2 + 5},${y + nh + 3}`);
      return { g, rect };
    });
    const tag = box[4].g.append('g').attr('transform', `translate(${iw - 186},-9)`);
    tag.append('rect').attr('class', 'tagbox').attr('width', 180).attr('height', 18).attr('rx', 9);
    testo(tag, 't', 90, 12.5, 'definizione non pubblicata', 'middle');

    const gc = gC.append('g').attr('transform', `translate(${m.l},${m.t})`);
    testo(gc, 't', 0, 14, 'Imprese ricostruite dal tasso, Massa-Carrara');
    barreNominate(gc.append('g').attr('transform', 'translate(0,24)'),
      [2021, 2025].map(a => ({ l: String(a), v: n_di(a).n, val: f0(n_di(a).n), cls: 'fill-c1' })), iw, ih - 24, n_di(2021).n, ui, svg);

    const labels = [
      'Schema: l\'impresa dichiara il codice della sua attività prevalente.',
      'Schema: le Camere di commercio tengono il Registro delle imprese e InfoCamere ne estrae una fotografia al 30 settembre.',
      'Schema: il Sole divide per la popolazione e pubblica il tasso. La definizione non è pubblicata.',
      `Barre: imprese ricostruite a Massa-Carrara, ${V.n21} nel 2021 e ${V.n25} nel 2025.`,
    ];
    const ACCESI = [[0], [1, 2], [3, 4]], FINO = [0, 2, 4];
    function update(s, animate) {
      const d = dur(animate);
      fade(gA, s < 3 ? 1 : 0, d); fade(gC, s === 3 ? 1 : 0, d);
      if (s < 3) box.forEach((b, i) => {
        b.rect.classed('on', ACCESI[s].includes(i));
        fade(b.g, i <= FINO[s] ? 1 : 0.25, d);
      });
      fade(tag, s === 2 ? 1 : 0, d);
      setLegend(ui.legend, []);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- scena 5: lo stesso anno con Istat ---------- */
  function buildIstat(svg, w, h, ui) {
    const P = IS.province, ms = P.find(p => p.nome === MSN);
    const gS = svg.append('g'), gD = svg.append('g'), gT = svg.append('g'), gQ = svg.append('g');

    /* A: due colonne di posizioni, una linea per provincia */
    const m = { t: 46, b: 14 }, ih = h - m.t - m.b, xa = w * 0.3, xb = w * 0.7;
    const y = d3.scaleLinear().domain([1, P.length]).range([0, ih]);
    const g = gS.append('g').attr('transform', `translate(0,${m.t})`);
    testo(g, 'tl', xa, -28, 'Con Il Sole', 'middle');
    testo(g, 't', xa, -14, 'imprese, 2021', 'middle');
    const hB = g.append('g');
    testo(hB, 'tl', xb, -28, 'Con Istat', 'middle');
    testo(hB, 't', xb, -14, 'sedi, 2021', 'middle');
    testo(g, 't', 2, 4, '1ª'); testo(g, 't', 2, ih, P.length + 'ª');
    const altri = P.filter(p => p.nome !== MSN);
    const linee = g.append('g'), colA = g.append('g'), colB = g.append('g');
    linee.selectAll('line').data(altri).join('line').attr('class', 'filo').attr('x1', xa).attr('x2', xb)
      .attr('y1', p => y(p.r_sole)).attr('y2', p => y(p.r_istat));
    colA.selectAll('circle').data(altri).join('circle').attr('class', 'pt').attr('r', 2.6).attr('cx', xa).attr('cy', p => y(p.r_sole));
    colB.selectAll('circle').data(altri).join('circle').attr('class', 'pt').attr('r', 2.6).attr('cx', xb).attr('cy', p => y(p.r_istat));
    const msLinea = g.append('line').attr('class', 'ln ln-ms').attr('x1', xa).attr('x2', xb).attr('y1', y(ms.r_sole)).attr('y2', y(ms.r_istat));
    g.append('circle').attr('class', 'dot dot-ms').attr('r', 6).attr('cx', xa).attr('cy', y(ms.r_sole));
    testo(g, 'tl halo val', xa - 11, y(ms.r_sole) + 5, ms.r_sole + 'ª', 'end');
    testo(g, 't halo', xa - 11, y(ms.r_sole) + 20, f1(ms.sole), 'end');
    const msB = g.append('g');
    msB.append('circle').attr('class', 'dot dot-ms').attr('r', 6).attr('cx', xb).attr('cy', y(ms.r_istat));
    testo(msB, 'tl halo val', xb + 11, y(ms.r_istat) + 5, ms.r_istat + 'ª');
    testo(msB, 't halo', xb + 11, y(ms.r_istat) + 20, f1(ms.istat));
    const mediane = g.append('g');
    const meta = y((P.length + 1) / 2);
    [[xa, 'sole', -1], [xb, 'istat', 1]].forEach(([cx, k, verso]) => {
      const gm = mediane.append('g').attr('class', 'med-' + k);
      gm.append('line').attr('class', 'nat').attr('x1', cx - 9).attr('x2', cx + 9).attr('y1', meta).attr('y2', meta);
      testo(gm, 't halo', cx + verso * 13, meta - 2, 'mediana', verso < 0 ? 'end' : 'start');
      testo(gm, 'tl halo', cx + verso * 13, meta + 12, f1(d3.median(P, p => p[k])), verso < 0 ? 'end' : 'start');
    });
    let conB = false;
    const punti = P.map(p => [xa, y(p.r_sole), p]).concat(P.map(p => [xb, y(p.r_istat), p]));
    const del = d3.Delaunay.from(punti, d => d[0], d => d[1]);
    const anello = g.append('circle').attr('class', 'focus-ring').attr('r', 7).style('display', 'none');
    const via = () => { anello.style('display', 'none'); ui.tip.hide(); };
    const indica = ev => {
      const [px, py] = d3.pointer(ev, g.node()), q = punti[del.find(px, py)];
      if (Math.hypot(px - q[0], py - q[1]) > 26 || (!conB && q[0] === xb)) return via();
      anello.style('display', null).attr('cx', q[0]).attr('cy', q[1]);
      const p = q[2], [sx, sy] = d3.pointer(ev, svg.node());
      ui.tip.show(`<b>${p.nome}</b><br>Sole: ${f1(p.sole)} (${p.r_sole}ª)<br>Istat: ${f1(p.istat)} (${p.r_istat}ª)<br>ogni 100 mila abitanti, 2021`, sx, sy);
    };
    gS.on('pointermove', indica).on('pointerdown', indica).on('pointerleave', via);

    /* B: quanto il dato del Sole supera quello di Istat */
    const lw = w - 24;
    const gd = gD.append('g').attr('transform', 'translate(12,12)');
    testo(gd, 't', 0, 12, 'Quanto il dato del Sole supera quello di Istat, 2021');
    barreNominate(gd.append('g').attr('transform', 'translate(0,24)'), [
      { l: 'Provincia mediana', v: IS.scarto.mediana, val: '+' + V['is.sc_med'], cls: 'fill-g' },
      { l: MSN, v: IS.scarto.ms, val: '+' + V['is.sc_ms'], cls: 'fill-c1' },
    ], lw, h - 60, IS.scarto.ms, ui, svg);

    /* C: la stessa provincia nel tempo, con le due fonti */
    {
      const mt = { t: 30, r: 16, b: 28, l: 34 }, tw = w - mt.l - mt.r, th = h - mt.t - mt.b;
      const x = d3.scaleLinear().domain([1990.4, 2025.6]).range([0, tw]);
      const yy = d3.scaleLinear().domain([0, 20]).range([th, 0]);
      const gt = gT.append('g').attr('transform', `translate(${mt.l},${mt.t})`);
      righello(gt, yy, [0, 5, 10, 15, 20], tw);
      testo(gt, 't', -mt.l + 2, -14, 'Librerie ogni 100 mila abitanti, Massa-Carrara');
      [1991, 2001, 2012, 2025].forEach(a => testo(gt, 't', x(a), th + 20, a, 'middle'));
      const linea = d3.line().x(d => x(d.anno)).y(d => yy(d.v));
      const sole = ST.serie.map(s => ({ anno: s.anno, v: s.valore, f: 'Il Sole 24 Ore' }));
      const asia = IS.serie.filter(s => s.fonte === 'asia').map(s => ({ anno: s.anno, v: s.per100k, f: 'Istat, registro ASIA', u: s.unita }));
      const cens = IS.serie.filter(s => s.fonte === 'censimento').map(s => ({ anno: s.anno, v: s.per100k, f: 'Istat, censimento', u: s.unita }));
      gt.append('path').attr('class', 'ln ln-ms').attr('d', linea(sole.filter(s => s.anno <= 2001)));
      gt.append('path').attr('class', 'ln ln-ms').attr('d', linea(sole.filter(s => s.anno >= 2012)));
      gt.append('path').attr('class', 'ln ln-istat').attr('d', linea(asia));
      const info = d => `<b>${d.anno}, ${d.f}</b><br>${f1(d.v)} ogni 100 mila abitanti${d.u ? '<br>' + d.u + ' librerie' : ''}`;
      suggerimento(gt.append('g').selectAll('circle').data(sole).join('circle').attr('class', 'dot dot-ms').attr('r', 4.5)
        .attr('cx', d => x(d.anno)).attr('cy', d => yy(d.v)), ui, svg, info);
      suggerimento(gt.append('g').selectAll('circle').data(asia).join('circle').attr('class', 'dot dot-istat').attr('r', 4)
        .attr('cx', d => x(d.anno)).attr('cy', d => yy(d.v)), ui, svg, info);
      suggerimento(gt.append('g').selectAll('path').data(cens).join('path').attr('class', 'dia dia-ver').attr('d', 'M0,-6L6,0L0,6L-6,0Z')
        .attr('transform', d => `translate(${x(d.anno)},${yy(d.v)})`), ui, svg, info);
      const s01 = sole.find(s => s.anno === 2001), c = cens[0];
      testo(gt, 'tl halo', x(2001), yy(s01.v) - 12, `Sole 2001: ${f1(s01.v)}`, 'end');
      testo(gt, 'tl halo', x(c.anno) - 2, yy(c.v) + 24, `censimento 2011: ${f1(c.v)}`, 'middle');
      testo(gt, 't halo', x(2018.5), yy(sole.find(s => s.anno === 2018).v) - 12, 'Il Sole', 'middle');
      testo(gt, 't halo', x(2022), yy(asia.find(s => s.anno === 2022).v) + 24, 'Istat', 'middle');
    }

    /* D: quattro conteggi */
    const gq = gQ.append('g').attr('transform', 'translate(12,4)');
    barreNominate(gq, [
      { l: 'Il Sole 24 Ore', sub: 'imprese ricostruite dal tasso, 2025', v: N.sole, val: f0(N.sole), cls: 'fill-c2' },
      { l: 'Verifica a mano', sub: 'negozi trovati con più fonti, 2026', v: N.verificate, extra: N.dubbie, val: `${N.verificate} + ${N.dubbie} dubbi`, cls: 'fill-c2' },
      { l: 'Istat', sub: 'sedi con attività prevalente libri, 2024', v: IS.ultimo.unita, val: f0(IS.ultimo.unita), cls: 'fill-c2' },
      { l: 'OpenStreetMap', sub: 'punti mappati da volontari, 2026', v: N.osm, val: f0(N.osm), cls: 'fill-c2' },
    ], w - 24 - 46, h - 8, N.verificate + N.dubbie, ui, svg);

    const labels = [
      `Posizione delle ${P.length} province per librerie nel 2021 secondo il Sole: Massa-Carrara è prima.`,
      `Accanto, la posizione secondo Istat: ${V['is.unita']} librerie, ${f1(ms.istat)} ogni 100 mila abitanti contro una mediana di ${V['is.mediana']}.`,
      `Una linea unisce le due posizioni di ogni provincia: Massa-Carrara passa da ${ms.r_sole}ª a ${ms.r_istat}ª.`,
      `Barre: il dato del Sole supera quello di Istat del ${V['is.sc_med']} nella provincia mediana e del ${V['is.sc_ms']} a Massa-Carrara.`,
      'Linee nel tempo: i valori del Sole saltano tra 2001 e 2012, quelli di Istat dal 2011 restano vicini a 10.',
      `Quattro conteggi della provincia: ${N.sole} imprese, ${N.verificate} negozi più ${N.dubbie} dubbi, ${V['is.ultimo']} sedi Istat, ${N.osm} punti OpenStreetMap.`,
    ];
    function update(s, animate) {
      const d = dur(animate);
      fade(gS, s <= 2 ? 1 : 0, d); fade(gD, s === 3 ? 1 : 0, d); fade(gT, s === 4 ? 1 : 0, d); fade(gQ, s === 5 ? 1 : 0, d);
      [[gS, s <= 2], [gD, s === 3], [gT, s === 4], [gQ, s === 5]].forEach(([gr, on]) => gr.style('pointer-events', on ? null : 'none'));
      conB = s >= 1;
      fade(hB, s >= 1 ? 1 : 0, d); fade(colB, s >= 1 ? 1 : 0, d); fade(msB, s >= 1 ? 1 : 0, d);
      fade(linee, s >= 2 ? 1 : 0, d); fade(msLinea, s >= 2 ? 1 : 0, d);
      fade(mediane, s === 1 ? 1 : 0, d);
      if (s <= 2) setLegend(ui.legend, [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-dot gray', text: 'Altre province (1ª in alto)' }]);
      else if (s === 4) setLegend(ui.legend, [{ cls: 'sw-line c1', text: 'Il Sole 24 Ore' }, { cls: 'sw-line c2', text: 'Istat, registro' }, { cls: 'sw-dia hollow-o', text: 'Istat, censimento' }]);
      else setLegend(ui.legend, []);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- scena 6: le persone ---------- */
  function buildPersone(svg, w, h, ui) {
    const M = IS.ms, P = IS.province;
    const gA = svg.append('g'), gB = svg.append('g'), gC = svg.append('g');
    // figura stilizzata: testa e busto, dentro un quadrato di lato s
    const figura = (g, x, y, s, cls) => {
      const f = g.append('g').attr('class', cls).attr('transform', `translate(${x},${y})`);
      f.append('circle').attr('cx', s / 2).attr('cy', s * 0.24).attr('r', s * 0.2);
      f.append('path').attr('d', `M${s * 0.14},${s}v${-s * 0.2}a${s * 0.36},${s * 0.32} 0 0 1 ${s * 0.72},0v${s * 0.2}z`);
      return f;
    };

    /* A: 19 librerie e 32 persone, contate separatamente */
    {
      const col = 10, lato = Math.min(36, (w - 24) / (col * 1.34)), passo = lato * 1.34;
      const n = M.unita, p = Math.round(M.addetti);
      const alt = 22 + Math.ceil(n / col) * passo + 34 + Math.ceil(p / col) * passo;
      const g = gA.append('g').attr('transform', `translate(${(w - col * passo) / 2},${Math.max(4, (h - alt) / 2)})`);
      testo(g, 'tl', 0, 12, `${n} librerie`);
      d3.range(n).forEach(i => g.append('rect').attr('class', 'bottega').attr('width', lato).attr('height', lato)
        .attr('x', (i % col) * passo).attr('y', 22 + Math.floor(i / col) * passo));
      const y1 = 22 + Math.ceil(n / col) * passo + 22;
      testo(g, 'tl', 0, y1, `${p} persone, titolari compresi`);
      d3.range(p).forEach(i => figura(g, (i % col) * passo, y1 + 10 + Math.floor(i / col) * passo, lato, 'persona'));
    }

    /* B: la libreria media, qui e in Italia */
    {
      const meta = w / 2, s = Math.min(54, (meta - 30) / 3.3);
      const defs = gB.append('defs');
      [[MSN, M.per_unita, 'persona', 0], ['Italia', M.italia_per_unita, 'persona grigia', 1]].forEach(([nome, v, cls, k]) => {
        const g = gB.append('g').attr('transform', `translate(${meta * k + meta / 2},${h / 2})`);
        const quanti = Math.ceil(v), larg = quanti * s * 1.1;
        g.append('rect').attr('class', 'bottega vuota').attr('x', -larg / 2 - 10).attr('y', -s / 2 - 12).attr('width', larg + 20).attr('height', s + 24);
        d3.range(quanti).forEach(i => {
          const quota = Math.min(1, v - i), px = -larg / 2 + i * s * 1.1 + s * 0.05, id = `quota-${k}-${i}`;
          figura(g, px, -s / 2, s, 'persona sagoma');
          defs.append('clipPath').attr('id', id).append('rect').attr('x', 0).attr('y', 0).attr('width', s * quota).attr('height', s);
          figura(g, px, -s / 2, s, cls).attr('clip-path', `url(#${id})`);
        });
        testo(g, 'numero', 0, -s / 2 - 28, f1(v), 'middle');
        testo(g, 'tl', 0, s / 2 + 34, nome, 'middle');
        testo(g, 't', 0, s / 2 + 50, 'persone per libreria', 'middle');
      });
    }

    /* C: la stessa classifica, contando negozi e contando persone */
    {
      const m = { l: 14, r: 14 }, iw = w - m.l - m.r, meta = h / 2;
      const fila = (k, top, titolo, rango, mediana, valMs) => {
        const base = top + meta - 30;
        const g = gC.append('g').attr('transform', `translate(${m.l},0)`);
        const x = d3.scaleLinear().domain([0, d3.max(P, p => p[k])]).nice().range([0, iw]);
        testo(g, 'tl', 0, top + 14, titolo);
        testo(g, 't', 0, top + 29, `${MSN}: ${f1(valMs)}, ${rango}ª su ${P.length}`);
        g.append('line').attr('class', 'axis').attr('x1', 0).attr('x2', iw).attr('y1', base).attr('y2', base);
        x.ticks(5).forEach(v => testo(g, 't', x(v), base + 16, v, 'middle'));
        // punti impilati senza sovrapporsi
        const r = Math.max(2.2, Math.min(3.6, iw / 170)), messi = [];
        const punti = [...P].sort((a, b) => (b.nome === MSN) - (a.nome === MSN) || a[k] - b[k]).map(p => {
          const px = x(p[k]);
          let py = base - r - 1;
          while (messi.some(q => (q[0] - px) ** 2 + (q[1] - py) ** 2 < (2 * r + 0.4) ** 2)) py -= 1;
          messi.push([px, py]);
          return { p, px, py };
        });
        g.append('line').attr('class', 'nat').attr('x1', x(mediana)).attr('x2', x(mediana)).attr('y1', top + 40).attr('y2', base);
        testo(g, 't halo', x(mediana) + 5, top + 46, `mediana ${f1(mediana)}`);
        suggerimento(g.selectAll('circle').data(punti).join('circle').attr('class', q => 'pt' + (q.p.nome === MSN ? ' ms' : ''))
          .attr('cx', q => q.px).attr('cy', q => q.py).attr('r', q => (q.p.nome === MSN ? r + 2.5 : r)).raise(), ui, svg,
        q => `<b>${q.p.nome}</b><br>${f1(q.p[k])} ogni 100 mila abitanti`);
        g.selectAll('circle.ms').raise();
      };
      fila('istat', 0, 'Librerie ogni 100 mila abitanti', M.posto, M.mediana, M.per100k);
      fila('addetti', meta, 'Persone che ci lavorano ogni 100 mila', M.posto_addetti, M.mediana_addetti, M.addetti_per100k);
    }

    const labels = [
      `Disegno: ${V['is.unita']} quadrati per le librerie e ${V['is.addetti']} figure per le persone che ci lavorano.`,
      `La libreria media: ${V['is.per_unita']} persone a Massa-Carrara, ${V['is.it_per_unita']} in Italia.`,
      `Due distribuzioni delle province: per librerie Massa-Carrara è ${V['is.posto']}ª, per persone che ci lavorano ${V['is.posto_addetti']}ª su ${V['is.n']}.`,
    ];
    function update(s, animate) {
      const d = dur(animate);
      [gA, gB, gC].forEach((gr, i) => { fade(gr, s === i ? 1 : 0, d); gr.style('pointer-events', s === i ? null : 'none'); });
      setLegend(ui.legend, s === 2 ? [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-dot gray', text: 'Altre province' }] : []);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- scena 8: librerie e qualità della vita ---------- */
  function buildQdv(svg, w, h, ui) {
    const Q = D.qdv, S = Q.scatter, ms = S.find(d => d.nome === MSN);
    const gS = svg.append('g'), gB = svg.append('g');
    {
      const m = { t: 34, r: 14, b: 46, l: 34 }, iw = w - m.l - m.r, ih = h - m.t - m.b;
      const x = d3.scaleLinear().domain(d3.extent(S, d => d.punteggio)).nice().range([0, iw]);
      const y = d3.scaleLinear().domain([0, 16]).range([ih, 0]);
      const g = gS.append('g').attr('transform', `translate(${m.l},${m.t})`);
      righello(g, y, [0, 4, 8, 12, 16], iw);
      x.ticks(5).forEach(v => testo(g, 't', x(v), ih + 18, v, 'middle'));
      testo(g, 't', iw / 2, ih + 38, 'Punteggio di qualità della vita (più alto, meglio)', 'middle');
      testo(g, 't', -m.l + 2, -16, 'Librerie ogni 100 mila abitanti');
      const rho = testo(g, 'tl halo', iw, ih - 10, `correlazione di rango ${signed2(Q.rho)}`, 'end').attr('class', 'tl halo rho');
      const ord = [...S].sort((a, b) => (a.nome === MSN) - (b.nome === MSN));
      g.append('g').selectAll('circle').data(ord).join('circle').attr('class', d => 'pt' + (d.nome === MSN ? ' ms' : ''))
        .attr('cx', d => x(d.punteggio)).attr('cy', d => y(d.librerie)).attr('r', d => (d.nome === MSN ? 6 : 4));
      const destra = x(ms.punteggio) < iw * 0.55;
      testo(g, 'tl halo', x(ms.punteggio) + (destra ? 11 : -11), y(ms.librerie) + 2, MSN, destra ? 'start' : 'end');
      testo(g, 't halo', x(ms.punteggio) + (destra ? 11 : -11), y(ms.librerie) + 16, iw < 430 ? `${ms.rango}ª su ${Q.n} per QdV` : `${ms.rango}ª su ${Q.n} per qualità della vita`, destra ? 'start' : 'end');
      const xy = S.map(d => [x(d.punteggio), y(d.librerie)]), del = d3.Delaunay.from(xy);
      const anello = g.append('circle').attr('class', 'focus-ring').attr('r', 8).style('display', 'none');
      const via = () => { anello.style('display', 'none'); ui.tip.hide(); };
      const indica = ev => {
        const [px, py] = d3.pointer(ev, g.node()), i = del.find(px, py), d = S[i];
        if (Math.hypot(px - xy[i][0], py - xy[i][1]) > 28) return via();
        anello.style('display', null).attr('cx', xy[i][0]).attr('cy', xy[i][1]);
        const [sx, sy] = d3.pointer(ev, svg.node());
        ui.tip.show(`<b>${d.nome}</b><br>${f1(d.librerie)} librerie ogni 100 mila abitanti<br>${d.rango}ª per qualità della vita (${f1(d.punteggio)} punti)`, sx, sy);
      };
      gS.on('pointermove', indica).on('pointerdown', indica).on('pointerleave', via);
      gS.datum({ rho });
    }
    {
      const m = { t: 40, r: 48, b: 32, l: Math.max(132, Math.min(150, w * 0.34)) }, iw = w - m.l - m.r;
      const ih = Math.min(h - m.t - m.b, 360), off = Math.max(0, (h - m.t - m.b - ih) / 2);
      const x = d3.scaleLinear().domain([0, 0.7]).range([0, iw]);
      const y = d3.scaleBand().domain(Q.barre.map(b => b.nome)).range([0, ih]).paddingInner(0.4);
      const g = gB.append('g').attr('transform', `translate(${m.l},${m.t + off})`);
      testo(g, 't', -m.l + 2, -22, 'Quanto crescono insieme alle librerie (0 = per niente)');
      [0, 0.2, 0.4, 0.6].forEach(v => {
        g.append('line').attr('class', v === 0 ? 'axis' : 'grid').attr('x1', x(v)).attr('x2', x(v)).attr('y1', -4).attr('y2', ih);
        testo(g, 't', x(v), ih + 18, v === 0 ? '0' : f1(v), 'middle');
      });
      Q.barre.forEach(b => {
        const cy = y(b.nome) + y.bandwidth() / 2, bh = Math.min(22, y.bandwidth());
        testo(g, 'tl', -10, cy + 4, b.nome, 'end');
        suggerimento(g.append('path').datum(b).attr('class', b.p < 0.05 ? 'fill-g' : 'bar-ns').attr('d', rbar(0, cy - bh / 2, Math.max(2, x(b.rho)), bh, 4)), ui, svg,
          d => `<b>${d.completo}</b><br>correlazione di rango ${signed2(d.rho)}<br>Massa-Carrara: ${d.rango_ms}ª su ${Q.n}`);
        testo(g, 'tl', x(b.rho) + 8, cy + 4, signed2(b.rho));
      });
    }
    const labels = [
      `Grafico a dispersione: qualità della vita e librerie nelle ${Q.n} province. Massa-Carrara è prima per librerie e ${ms.rango}ª per qualità della vita.`,
      `Come sopra: tra librerie e qualità della vita la correlazione di rango è ${signed2(Q.rho)}.`,
      `Barre: le librerie crescono insieme ai ristoranti (${signed2(Q.barre[0].rho)}) molto più che insieme a cultura e istruzione.`,
    ];
    function update(s, animate) {
      const d = dur(animate);
      fade(gS, s <= 1 ? 1 : 0, d); fade(gB, s === 2 ? 1 : 0, d);
      gS.style('pointer-events', s <= 1 ? null : 'none'); gB.style('pointer-events', s === 2 ? null : 'none');
      fade(gS.select('.rho'), s === 1 ? 1 : 0, d);
      setLegend(ui.legend, s <= 1 ? [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-dot gray', text: 'Una provincia' }]
        : [{ cls: 'sw-dot gray', text: 'Relazione significativa' }, { cls: 'sw-dot hollow-g', text: 'Non significativa' }]);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- scena 9: Pontremoli e la Lunigiana ---------- */
  function buildLunigiana(svg, w, h, ui) {
    const Lg = D.lunigiana, C = Lg.comuni, S = Lg.stats;
    const byCode = new Map(C.map(c => [c.code, c]));
    const DIA = 'M0,-5.5L5.5,0L0,5.5L-5.5,0Z';
    const gMap = svg.append('g');
    const proj = d3.geoMercator().fitExtent([[8, 8], [w - 8, h - 8]], Lg.geo), gp = d3.geoPath(proj);
    const bins = [2, 5, 10, 15], pcts = [10, 28, 48, 70, 92];
    const binOf = v => bins.filter(b => v >= b).length;
    const mix = p => `color-mix(in oklab, var(--c2) ${p}%, var(--surface))`;
    const shapes = gMap.append('g').selectAll('path').data(Lg.geo.features).join('path').attr('class', 'com').attr('d', gp)
      .on('pointermove', (ev, f) => {
        const c = byCode.get(f.properties.code), [sx, sy] = d3.pointer(ev, svg.node());
        ui.tip.show(`<b>${c.nome}</b><br>${f0(c.pop)} abitanti<br>librerie: ${c.osm} su OpenStreetMap, ${c.ver} con la verifica<br>libreria più vicina: ${f1(c.d_osm)} km (OSM), ${f1(c.d_ver)} km (verificata)`, sx, sy);
      }).on('pointerleave', () => ui.tip.hide());
    // fuori dalla Lunigiana (Massa, Carrara, Montignoso) i comuni restano in secondo piano
    shapes.classed('fuori', f => !byCode.get(f.properties.code).lunigiana);
    const mulazzo = Lg.geo.features.find(f => f.properties.nome === 'Mulazzo');
    const gHi = gMap.append('g').style('pointer-events', 'none');
    gHi.append('path').attr('class', 'com-hi').attr('d', gp(mulazzo));
    const gPts = gMap.append('g').style('pointer-events', 'none');
    const gOsm = gPts.append('g'), gVer = gPts.append('g');
    Lg.punti.librerie_osm.forEach(p => gOsm.append('path').attr('class', 'dia dia-osm').attr('d', DIA).attr('transform', `translate(${proj(p)})`));
    C.filter(c => c.ver > 0).forEach(c => {
      const [x, y] = proj([c.lon, c.lat]);
      gVer.append('path').attr('class', 'dia dia-ver').attr('d', DIA).attr('transform', `translate(${x},${y}) scale(1.3)`);
      testo(gVer, 'tl halo val', x + 10, y - 7, c.ver);
      gVer.selectAll(':scope > :nth-last-child(-n+2)').classed('fuori', !c.lunigiana);
    });
    const gLab = gMap.append('g').style('pointer-events', 'none');
    const labs = ['Pontremoli', 'Aulla', 'Fivizzano', 'Licciana Nardi'].map(n => {
      const f = Lg.geo.features.find(q => q.properties.nome === n), [x, y] = gp.centroid(f);
      const t = gLab.append('text').attr('text-anchor', 'middle').attr('x', x).attr('y', y + 16);
      t.append('tspan').attr('class', 'tl halo').text(n);
      return { n, t, c: byCode.get(f.properties.code), k: t.append('tspan').attr('class', 't halo').attr('x', x).attr('dy', 13) };
    });
    {
      const [x, y] = gp.centroid(mulazzo);
      testo(gHi, 'tl halo', x, y - 2, 'Mulazzo', 'middle');
      testo(gHi, 't halo', x, y + 12, '(Montereggio)', 'middle');
    }
    const gKey = gMap.append('g').attr('transform', `translate(10,${h - 40})`);
    testo(gKey, 't', 0, -6, 'Distanza dalla libreria più vicina');
    pcts.forEach((p, i) => gKey.append('rect').attr('x', i * 34).attr('width', 32).attr('height', 9).attr('rx', 2).style('fill', mix(p)));
    bins.forEach((t, i) => testo(gKey, 't', (i + 1) * 34 - 1, 22, t, 'middle'));
    testo(gKey, 't', 5 * 34 + 2, 22, 'km');

    function paint(osm) {
      shapes.style('fill', f => { const c = byCode.get(f.properties.code); return mix(pcts[binOf(osm ? c.d_osm : c.d_ver)]); });
      labs.forEach(({ n, t, c, k }) => {
        const v = osm ? c.d_osm : c.d_ver;
        k.text(v < 0.05 ? 'in comune' : `${f1(v)} km`);
        t.style('display', n === 'Licciana Nardi' && !osm ? 'none' : null);
      });
    }
    const labels = [
      `Mappa della provincia di Massa-Carrara con le librerie verificate a mano: ${Lg.pontremoli.librerie} a Pontremoli, ${Lg.pontremoli.resto_librerie} nel resto della Lunigiana.`,
      'Come sopra, con il comune di Mulazzo, dove si trova Montereggio, messo in evidenza.',
      `Mappa colorata per distanza dalla libreria più vicina secondo OpenStreetMap: ${V['lun.far_osm_q']} degli abitanti della Lunigiana a più di 10 km.`,
      `Come sopra con la verifica a mano: ${V['lun.far_ver_q']} degli abitanti a più di 10 km (${S.lontani_ver.comuni} comuni).`,
    ];
    function update(s, animate) {
      const d = dur(animate), osm = s === 2;
      paint(osm);
      fade(gHi, s === 1 ? 1 : 0, d);
      fade(gLab, s === 1 ? 0 : 1, d);
      fade(gOsm, osm ? 1 : 0, d);
      fade(gVer, osm ? 0 : 1, d);
      setLegend(ui.legend, osm ? [{ cls: 'sw-dia o', text: 'Libreria su OpenStreetMap' }] : [{ cls: 'sw-dia hollow-o', text: 'Librerie verificate a mano (numero)' }]);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- grafico 4: quota di lettori per rete, con incertezza ---------- */
  function buildReading(svg, w, h, ui) {
    const m = { t: 44, r: 40, b: 34, l: Math.max(108, Math.min(116, w * 0.3)) };
    const iw = w - m.l - m.r, ih = h - m.t - m.b;
    const reti = [...D.lettura.reti].sort((a, b) => b.pct - a.pct), tos = D.lettura.toscana.pct;
    const x = d3.scaleLinear().domain([40, 80]).range([0, iw]);
    const y = d3.scaleBand().domain(reti.map(r => r.nome)).range([0, ih]).paddingInner(0.2);
    const g = svg.append('g').attr('transform', `translate(${m.l},${m.t})`);

    [40, 50, 60, 70, 80].forEach(v => {
      g.append('line').attr('class', 'grid').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 0).attr('y2', ih);
      g.append('text').attr('class', 't').attr('x', x(v)).attr('y', ih + 18).attr('text-anchor', 'middle').text(v + '%');
    });
    g.append('line').attr('class', 'axis').attr('x1', 0).attr('x2', iw).attr('y1', ih).attr('y2', ih);
    g.append('text').attr('class', 't').attr('x', -m.l + 2).attr('y', -28).text('Adulti che hanno letto almeno un libro in un anno');
    g.append('line').attr('class', 'nat').attr('x1', x(tos)).attr('x2', x(tos)).attr('y1', -4).attr('y2', ih);
    g.append('text').attr('class', 'tl halo').attr('x', x(tos)).attr('y', -9).attr('text-anchor', 'middle').text(`Toscana ${f1(tos)}%`);

    const gCi = g.append('g'), gDot = g.append('g'), gVal = g.append('g');
    reti.forEach(r => {
      const cy = y(r.nome) + y.bandwidth() / 2;
      const cls = r.nome === MSN ? 'ms' : (r.distinta ? 'out' : '');
      g.append('text').attr('class', 'tl').attr('x', -10).attr('y', cy + 4).attr('text-anchor', 'end')
        .style('font-weight', r.nome === MSN ? 700 : 500).text(r.nome);
      gCi.append('line').attr('class', 'ci ' + cls).attr('x1', x(r.lo)).attr('x2', x(r.hi)).attr('y1', cy).attr('y2', cy);
      [r.lo, r.hi].forEach(v => gCi.append('line').attr('class', 'ci ' + cls).attr('x1', x(v)).attr('x2', x(v)).attr('y1', cy - 5).attr('y2', cy + 5));
      gDot.append('circle').attr('class', 'pt rd').attr('data-n', r.nome).attr('cx', x(r.pct)).attr('cy', cy).attr('r', 5);
      if (r.nome === MSN) {
        gVal.append('text').attr('class', 'tl halo').attr('x', x(r.hi) + 8).attr('y', cy + 4).text(f1(r.pct) + '%');
      }
      g.append('rect').attr('x', -m.l).attr('y', y(r.nome) - 2).attr('width', iw + m.l + m.r).attr('height', y.bandwidth() + 4)
        .attr('fill', 'transparent')
        .on('pointermove', ev => {
          const [sx, sy] = d3.pointer(ev, svg.node());
          ui.tip.show(`<b>${r.nome}</b><br>${f1(r.pct)}% di lettori<br>${r.n} interviste<br>intervallo al 95%: ${f1(r.lo)}-${f1(r.hi)}%`, sx, sy);
        })
        .on('pointerleave', () => ui.tip.hide());
    });
    const dots = gDot.selectAll('circle');

    const ms = reti.find(r => r.nome === MSN);
    const labels = [
      `Grafico a punti: quota di adulti che ha letto almeno un libro in un anno nelle 12 reti bibliotecarie toscane. Massa-Carrara ${f1(ms.pct)}%, Toscana ${f1(tos)}%.`,
      'Come sopra, con l\'intervallo di incertezza al 95% di ogni rete: quello di Massa-Carrara comprende la media toscana.',
    ];
    function update(s, animate) {
      const d = dur(animate);
      fade(gCi, s >= 1 ? 1 : 0, d);
      dots.classed('ms', function () { return this.getAttribute('data-n') === MSN; })
        .attr('r', function () { return this.getAttribute('data-n') === MSN ? 6 : 5; });
      g.selectAll('.ci').classed('on', s >= 1);
      g.selectAll('.ci.out').classed('out', false);
      const items = [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-dot gray', text: 'Altre reti' }];
      if (s >= 1) items.push({ cls: 'sw-line lim', text: 'Incertezza al 95%' });
      setLegend(ui.legend, items);
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- grafico 5: uso delle biblioteche (reti e comuni) ---------- */
  function buildLibraries(svg, w, h, ui) {
    const B = D.biblioteche, T = B.toscana;
    const m = { t: 46, r: 48, b: 34 };
    const ih = h - m.t - m.b;
    const root = svg.append('g').attr('transform', `translate(0,${m.t})`);

    // una "pagina" del grafico: righe ordinate, asse, linea della media toscana
    function page(rows, o) {
      const L = o.l, iw = w - L - m.r;
      const g = root.append('g').attr('transform', `translate(${L},0)`);
      const x = d3.scaleLinear().domain([0, o.max]).range([0, iw]);
      const y = d3.scaleBand().domain(rows.map(r => r.nome)).range([0, ih]).paddingInner(0.22);
      g.append('text').attr('class', 't').attr('x', -L + 8).attr('y', -32).text(o.title);
      o.ticks.forEach(v => {
        g.append('line').attr('class', 'grid').attr('x1', x(v)).attr('x2', x(v)).attr('y1', 0).attr('y2', ih);
        g.append('text').attr('class', 't').attr('x', x(v)).attr('y', ih + 18).attr('text-anchor', 'middle').text(o.tick(v));
      });
      g.append('line').attr('class', 'axis').attr('x1', 0).attr('x2', iw).attr('y1', ih).attr('y2', ih);
      g.append('line').attr('class', 'nat').attr('x1', x(o.tos)).attr('x2', x(o.tos)).attr('y1', -4).attr('y2', ih);
      g.append('text').attr('class', 'tl halo').attr('x', x(o.tos)).attr('y', -9).attr('text-anchor', 'middle').text(o.tosLabel);
      rows.forEach(r => {
        const cy = y(r.nome) + y.bandwidth() / 2, hot = o.hot(r);
        g.append('text').attr('class', 'tl').attr('x', -10).attr('y', cy + 4).attr('text-anchor', 'end')
          .style('font-weight', hot ? 700 : 500).text(r.nome);
        if (o.bars) {
          const bh = Math.min(22, y.bandwidth());
          g.append('path').attr('class', hot ? 'fill-c1' : 'fill-g').attr('d', rbar(0, cy - bh / 2, Math.max(2, x(r.v)), bh, 4));
          g.append('text').attr('class', 'tl').attr('x', x(r.v) + 8).attr('y', cy + 4).text(o.val(r.v));
        } else {
          g.append('line').attr('class', 'stem' + (hot ? ' hot' : '')).attr('x1', 0).attr('x2', x(r.v)).attr('y1', cy).attr('y2', cy);
          g.append('circle').attr('class', 'dot ' + (r.anomalo ? 'dot-hollow-g' : hot ? 'dot-ms' : 'dot-sec'))
            .attr('r', hot ? 6 : 5).attr('cx', x(r.v)).attr('cy', cy);
          if (hot || r.anomalo || r.nome === o.best) {
            g.append('text').attr('class', 'tl halo').attr('x', x(r.v) + 11).attr('y', cy + 4).text(o.val(r.v));
          }
        }
        g.append('rect').attr('x', -L).attr('y', y(r.nome) - 2).attr('width', iw + L + m.r).attr('height', y.bandwidth() + 4)
          .attr('fill', 'transparent')
          .on('pointermove', ev => { const [sx, sy] = d3.pointer(ev, svg.node()); ui.tip.show(o.tip(r), sx, sy); })
          .on('pointerleave', () => ui.tip.hide());
      });
      return g;
    }

    const base = D.biblioteche.reti.map(r => ({ ...r }));
    // il marcatore «anomalo» riguarda solo l'indice di impatto di Grosseto, non i suoi prestiti
    const reti = k => [...base].sort((a, b) => b[k] - a[k]).map(r => ({ nome: r.nome, v: r[k], anomalo: k === 'impatto' && r.anomalo, src: r }));
    const gImp = page(reti('impatto'), {
      l: 108, max: 20, ticks: [0, 5, 10, 15, 20], tick: v => v, tos: T.impatto, tosLabel: `Toscana ${f2(T.impatto)}`, val: f2,
      title: 'Utenti attivi del prestito ogni 100 abitanti, 2024', hot: r => r.nome === MSN, best: 'SDIMM',
      tip: r => `<b>${r.nome}</b><br>${f2(r.v)} utenti attivi ogni 100 abitanti<br>${r.src.con_dato} comuni su ${r.src.comuni} con dato${r.anomalo ? '<br><i>valore anomalo, fuori scala</i>' : ''}`,
    });
    const gPre = page(reti('prestito'), {
      l: 108, max: 1.2, ticks: [0, 0.4, 0.8, 1.2], tick: f1, tos: T.prestito, tosLabel: `Toscana ${f2(T.prestito)}`, val: f2,
      title: 'Prestiti pro capite, 2024', hot: r => r.nome === MSN, best: 'SDIMM',
      tip: r => `<b>${r.nome}</b><br>${f2(r.v)} prestiti pro capite`,
    });
    const ms = base.find(r => r.nome === MSN);
    const labels = [
      `Grafico a lecca-lecca: la rete di Massa-Carrara è ultima su 12 per utenti attivi del prestito ogni 100 abitanti, ${f2(ms.impatto)} contro ${f2(T.impatto)} in Toscana.`,
      `Come sopra per i prestiti pro capite: ${f2(ms.prestito)} contro ${f2(T.prestito)}, di nuovo ultima.`,
    ];
    function update(s, animate) {
      const d = dur(animate);
      fade(gImp, s === 0 ? 1 : 0, d);
      fade(gPre, s === 1 ? 1 : 0, d);
      gImp.style('pointer-events', s === 0 ? null : 'none'); gPre.style('pointer-events', s === 1 ? null : 'none');
      setLegend(ui.legend, [{ cls: 'sw-dot c1', text: MSN }, { cls: 'sw-dot gray', text: 'Altre reti' }]
        .concat(s === 0 ? [{ cls: 'sw-dot hollow-g', text: 'Valore anomalo (Grosseto)' }] : [])
        .concat([{ cls: 'sw-line med', text: 'Media toscana' }]));
      svg.attr('aria-label', labels[s]);
    }
    return { update };
  }

  /* ---------- tabelle dei dati ---------- */
  function table(id, head, rows) {
    const el = document.getElementById(id);
    el.innerHTML = '<table><thead><tr>' + head.map(h => `<th scope="col">${h}</th>`).join('') + '</tr></thead><tbody>' +
      rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
  }
  table('tbl-rank', ['Anno', 'Posizione', MSN, 'Mediana delle province'], dopo.map(s => [s.anno, s.rango + 'ª', f2(s.valore), f2(s.mediana)]));
  table('tbl-storia', ['Anno', 'Posizione', 'Province', MSN, 'Mediana delle province'],
    ST.serie.map(s => [s.anno, s.rango + 'ª', s.n, f2(s.valore), f2(s.mediana)]));
  table('tbl-assorb', ['Anno', 'Massa-Carrara (media italiana = 100)', 'Nota'],
    D.assorbimento.map(a => [a.anno, f1(a.indice), a.anomalo ? 'valori anomali' : '']));
  table('tbl-nasce', ['Anno', 'Imprese ricostruite', 'Tipo', 'Popolazione Istat', 'Tasso per 100 mila'],
    D.conteggi.map(c => [c.anno, c.n, c.esatto ? 'numero intero esatto' : 'stima', f0(c.pop), f2(c.rate)]));
  table('tbl-istat', ['Provincia (2021)', 'Sole, per 100 mila', 'Posizione', 'Istat, per 100 mila', 'Posizione'],
    [...IS.province].sort((a, b) => a.r_istat - b.r_istat).map(p => [p.nome, f2(p.sole), p.r_sole + 'ª', f2(p.istat), p.r_istat + 'ª']));
  table('tbl-istat2', ['Anno (Istat, Massa-Carrara)', 'Fonte', 'Librerie', 'Per 100 mila'],
    IS.serie.map(s => [s.anno, s.fonte === 'asia' ? 'registro ASIA' : 'censimento', s.unita, f2(s.per100k)]));
  table('tbl-persone', ['Provincia (Istat, 2021)', 'Librerie per 100 mila', 'Persone per 100 mila', 'Posizione per persone'],
    [...IS.province].sort((a, b) => a.r_addetti - b.r_addetti).map(p => [p.nome, f2(p.istat), f2(p.addetti), p.r_addetti + 'ª']));
  table('tbl-reading', ['Rete', 'Interviste', 'Lettori', 'Intervallo al 95%', 'Diversa dalla media toscana'],
    [...D.lettura.reti].sort((a, b) => b.pct - a.pct).map(r => [r.nome, r.n, f1(r.pct) + '%', `${f1(r.lo)}-${f1(r.hi)}%`, r.distinta ? 'sì' : 'no']));
  table('tbl-bib', ['Rete', 'Utenti attivi ogni 100 abitanti', 'Prestiti pro capite', 'Comuni con dato', 'Nota'],
    [...D.biblioteche.reti].sort((a, b) => a.impatto - b.impatto).map(r => [r.nome, f2(r.impatto), f2(r.prestito), `${r.con_dato} su ${r.comuni}`, r.anomalo ? 'valore anomalo' : ''])
      .concat([['Toscana', f2(D.biblioteche.toscana.impatto), f2(D.biblioteche.toscana.prestito), '', 'valore regionale']]));
  table('tbl-bib2', ['Comune (rete di Massa-Carrara)', 'Utenti attivi ogni 100 abitanti', 'Prestiti pro capite', 'Abitanti (Istat 2025)'],
    D.biblioteche.comuni_ms.map(c => [c.nome, f2(c.impatto), f2(c.prestito), f0(c.pop)]));
  table('tbl-qdv', ['Provincia (QdV 2025)', 'Posizione per qualità della vita', 'Punteggio', 'Librerie ogni 100 mila abitanti'],
    D.qdv.scatter.map(p => [p.nome, p.rango + 'ª', f2(p.punteggio), f2(p.librerie)]));
  table('tbl-qdv2', ['Indicatore', 'Correlazione di rango con le librerie', 'Posizione di Massa-Carrara su 107'],
    D.qdv.barre.map(b => [b.completo, signed2(b.rho), b.rango_ms + 'ª']));
  table('tbl-lun', ['Comune', 'Abitanti (Istat 2025)', 'Librerie OpenStreetMap', 'Librerie con la verifica', 'Libreria più vicina, OSM (km)', 'Libreria più vicina, verificata (km)', 'Controllato a mano'],
    [...D.lunigiana.comuni].sort((a, b) => b.pop - a.pop).map(c => [c.nome, f0(c.pop), c.osm, c.ver, f1(c.d_osm), f1(c.d_ver), c.controllato ? 'sì' : 'no']));

  table('tbl-terr', ['Indicatore', MSN, 'Provincia mediana', 'Unità', 'Posizione (1ª = valore più alto)', 'Fonte e anno'],
    D.territorio.voci.map(v => [v.nome, fmtDec(v.valore, v.dec), fmtDec(v.mediana, v.dec), v.unita, `${v.posto}ª su ${v.n}`, v.fonte]));

  table('tbl-ricette',['Ricetta (censimento 2011)', 'Sedi a Massa-Carrara', 'Per 100 mila', 'Sole ÷ ricetta, Massa-Carrara', 'Sole ÷ ricetta, provincia mediana', 'Errore mediano'],
    D.ricette.ricette.map(r => [r.nome, f0(r.ms_unita), f1(r.ms_per_100k), f2(r.ms_rapporto), f2(r.rapporto_mediano), f0(r.errore_mediano_pct) + '%']));

  /* ---------- scrollytelling ---------- */
  const builders = { rank: buildRank, storia: buildStoria, assorb: buildAssorb, nasce: buildNasce, istat: buildIstat, persone: buildPersone, ricette: buildRicette, territorio: buildTerritorio,
    reading: buildReading, libraries: buildLibraries, qdv: buildQdv, lunigiana: buildLunigiana };
  const scrollies = [...document.querySelectorAll('.scrolly')].map(sec => {
    const chart = mountChart(sec, builders[sec.dataset.chart]);
    return { steps: [...sec.querySelectorAll('.step')], chart, cur: -1 };
  });
  function pick() {
    const vh = window.innerHeight, mobile = window.innerWidth < 860;
    scrollies.forEach(sc => {
      let best = 0;
      if (mobile) {  // il passo è attivo quando la sua scheda entra sotto il grafico
        sc.steps.forEach((s, i) => { if (s.getBoundingClientRect().top <= vh * 0.74) best = i; });
      } else {       // il passo più vicino al centro dello schermo
        let bd = Infinity;
        sc.steps.forEach((s, i) => {
          const r = s.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - vh / 2);
          if (d < bd) { bd = d; best = i; }
        });
      }
      if (best !== sc.cur) {
        sc.cur = best;
        sc.steps.forEach((s, i) => s.classList.toggle('is-active', i === best));
        sc.chart.set(best);
      }
    });
  }
  window.addEventListener('scroll', pick, { passive: true });  // pick() è leggero: nessun rAF, così funziona anche in pagine in background
  window.addEventListener('resize', pick);
  pick();

  /* ---------- scena 10: mappa interattiva dei 273 comuni ---------- */
  (function initMappa() {
    const M = window.MAP_DATA, host = document.getElementById('mp-map');
    if (!M || !host) return;
    const COM = M.comuni, byCode = new Map(COM.map(c => [c.c, c]));
    const METRICS = [
      { k: 'db', label: 'Distanza dalla libreria', unit: 'km in linea d\'aria dalla libreria OpenStreetMap più vicina', bins: [2, 5, 10, 15], hue: '--c2', get: c => c.db },
      { k: 'dl', label: 'Distanza dalla biblioteca', unit: 'km in linea d\'aria dalla biblioteca (probabilmente pubblica) più vicina', bins: [1, 2, 4, 8], hue: '--c1', get: c => c.dl },
      { k: 'imp', label: 'Utenti attivi del prestito', unit: 'utenti attivi del prestito ogni 100 abitanti (Regione Toscana, 2024)', bins: [3, 5, 8, 12], hue: '--c1', get: c => c.imp },
      { k: 'pre', label: 'Prestiti pro capite', unit: 'prestiti per abitante (Regione Toscana, 2024)', bins: [0.2, 0.5, 0.8, 1.2], hue: '--c1', get: c => c.pre },
      { k: 'ore', label: 'Ore di apertura', unit: 'ore di apertura settimanali medie (Regione Toscana, 2024)', bins: [15, 30, 45, 60], hue: '--c1', get: c => c.ore },
      { k: 'none', label: 'Nessuno', unit: 'solo i confini dei comuni', bins: [], hue: '--c1', get: () => null },
    ];
    const PCT = [10, 28, 48, 70, 92];
    const state = { metric: 'db', layers: { b: true, l: true, a: false }, prov: '', sel: null };
    const gfmt = (v, k) => (k === 'pre' ? f2(v) : k === 'imp' ? f1(v) : f1(v));

    // testi che dipendono dai dati
    const cov = M.province.map(p => p.cop), pmin = M.province.find(p => p.cop === Math.min(...cov)), pmax = M.province.find(p => p.cop === Math.max(...cov));
    const nd = COM.filter(c => c.imp === null).length;
    document.querySelectorAll('[data-mp]').forEach(el => {
      el.textContent = { covmin: f0(pmin.cop * 100) + '% (' + pmin.n + ')', covmax: f0(pmax.cop * 100) + '% (' + pmax.n + ')', nodata: f0(nd) }[el.dataset.mp];
    });

    // controlli
    const mBox = document.getElementById('mp-metric'), lBox = document.getElementById('mp-layers');
    mBox.className = 'chips';
    METRICS.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.k = m.k; b.textContent = m.label; b.setAttribute('aria-pressed', m.k === state.metric);
      b.addEventListener('click', () => { state.metric = m.k; mBox.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x.dataset.k === m.k)); paint(); });
      mBox.appendChild(b);
    });
    [['b', `Librerie (${M.punti.librerie.length}, OpenStreetMap)`], ['l', 'Biblioteche probabilmente pubbliche'], ['a', 'Altre biblioteche (universitarie, religiose, scolastiche, specializzate)']].forEach(([k, t]) => {
      const lb = document.createElement('label'); lb.className = 'ck';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = state.layers[k];
      cb.addEventListener('change', () => { state.layers[k] = cb.checked; showLayers(); });
      lb.append(cb, document.createTextNode(t)); lBox.appendChild(lb);
    });
    const selProv = document.getElementById('mp-prov'), selCom = document.getElementById('mp-com');
    selProv.innerHTML = '<option value="">Tutta la Toscana</option>' + [...new Set(COM.map(c => c.p))].sort().map(p => `<option>${p}</option>`).join('');
    selCom.innerHTML = '<option value="">Scegli un comune…</option>' + [...COM].sort((a, b) => a.n.localeCompare(b.n, 'it')).map(c => `<option value="${c.c}">${c.n} (${c.p})</option>`).join('');

    let W = 0, H = 0, svg, g, shapes, gp, zoom, gB, gL, gA, kNow = 1, tip;

    function build() {
      const r = host.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height);
      if (W < 100 || H < 100) return;
      host.querySelectorAll('svg, .tip').forEach(n => n.remove());
      svg = d3.select(host).insert('svg', ':first-child').attr('width', W).attr('height', H).attr('role', 'img')
        .attr('aria-label', 'Mappa dei 273 comuni della Toscana, colorata per l\'indicatore scelto, con i punti delle librerie e delle biblioteche. Le stesse informazioni sono nelle tabelle sotto la mappa e nella scheda del comune.');
      tip = makeTip(host);
      const pat = svg.append('defs').append('pattern').attr('id', 'nodata').attr('width', 6).attr('height', 6).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)');
      const patLine = pat.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6).style('stroke', 'var(--axis)').style('stroke-width', 2);
      const scalePattern = k => { pat.attr('width', 6 / k).attr('height', 6 / k); patLine.attr('y2', 6 / k).style('stroke-width', 2 / k); };
      const proj = d3.geoMercator().fitExtent([[8, 8], [W - 8, H - 8]], M.geo);
      gp = d3.geoPath(proj);
      g = svg.append('g');
      shapes = g.append('g').selectAll('path').data(M.geo.features).join('path').attr('class', 'mc').attr('d', gp)
        .on('pointermove', (ev, f) => { const c = byCode.get(f.properties.c), [sx, sy] = d3.pointer(ev, host); tip.show(`<b>${c.n}</b> (${c.p})<br>${f0(c.pop)} abitanti`, sx, sy); })
        .on('pointerleave', () => tip.hide())
        .on('click', (ev, f) => select(f.properties.c, false));
      const sz = (base, k) => base / Math.pow(k, 0.55);
      gA = g.append('g'); gL = g.append('g'); gB = g.append('g');
      gA.selectAll('circle').data(M.punti.biblioteche.filter(p => !p[2])).join('circle').attr('class', 'mp-a').attr('cx', p => proj(p)[0]).attr('cy', p => proj(p)[1]).attr('r', 2.5);
      gL.selectAll('circle').data(M.punti.biblioteche.filter(p => p[2])).join('circle').attr('class', 'mp-l').attr('cx', p => proj(p)[0]).attr('cy', p => proj(p)[1]).attr('r', 3)
        .on('pointermove', (ev, p) => { const [sx, sy] = d3.pointer(ev, host); tip.show(`Biblioteca (probabilmente pubblica)<br>${COM[p[3]].n}`, sx, sy); }).on('pointerleave', () => tip.hide());
      gB.selectAll('path').data(M.punti.librerie).join('path').attr('class', 'mp-b').attr('d', 'M0,-5L5,0L0,5L-5,0Z').attr('transform', p => `translate(${proj(p)})`)
        .on('pointermove', (ev, p) => { const [sx, sy] = d3.pointer(ev, host); tip.show(`<b>${p[2] || 'Libreria (senza nome)'}</b><br>${COM[p[3]].n}`, sx, sy); }).on('pointerleave', () => tip.hide());
      const scalePts = k => {
        kNow = k;
        gA.selectAll('circle').attr('r', sz(2.5, k)); gL.selectAll('circle').attr('r', sz(3, k));
        gB.selectAll('path').attr('transform', function (p) { return `translate(${proj(p)}) scale(${sz(1, k)})`; });
      };
      zoom = d3.zoom().scaleExtent([1, 16]).translateExtent([[-W * 0.1, -H * 0.1], [W * 1.1, H * 1.1]])
        .filter(e => (e.type === 'wheel' ? e.ctrlKey || e.metaKey : e.type.startsWith('touch') ? (e.touches.length >= 2 || kNow > 1) : !e.button))
        .on('zoom', e => { g.attr('transform', e.transform); scalePts(e.transform.k); scalePattern(e.transform.k); tip.hide(); });
      svg.call(zoom);
      build.proj = proj;
      paint(); showLayers(); highlight(); applyProv(false);
    }

    function paint() {
      if (!shapes) return;
      const m = METRICS.find(x => x.k === state.metric);
      const mix = p => `color-mix(in oklab, var(${m.hue}) ${p}%, var(--surface))`;
      shapes.style('fill', f => {
        if (m.k === 'none') return 'color-mix(in oklab, var(--ink) 6%, var(--surface))';
        const v = m.get(byCode.get(f.properties.c));
        return v === null || v === undefined ? 'url(#nodata)' : mix(PCT[m.bins.filter(b => v >= b).length]);
      });
      const lg = document.getElementById('mp-legend');
      if (m.k === 'none') { lg.innerHTML = `<b>${m.label}</b>: ${m.unit}.`; return; }
      const labs = m.bins.map((b, i) => (i === 0 ? `< ${b}` : `${m.bins[i - 1]}-${b}`)).concat([`≥ ${last(m.bins)}`]);
      const sw = PCT.map((p, i) => `<span><i class="mp-sw" style="background:${mix(p)}"></i>${labs[i].replace(/\./g, ',')}</span>`).join('');
      const hasNd = COM.some(c => m.get(c) === null || m.get(c) === undefined);
      lg.innerHTML = `<b>${m.label}</b>: ${m.unit}.<div class="row">${sw}${hasNd ? '<span><i class="mp-sw nd"></i>dato non disponibile</span>' : ''}</div>`;
    }
    function showLayers() {
      if (!gB) return;
      gB.style('display', state.layers.b ? null : 'none'); gL.style('display', state.layers.l ? null : 'none'); gA.style('display', state.layers.a ? null : 'none');
    }
    function highlight() {
      if (!shapes) return;
      shapes.classed('sel', f => f.properties.c === state.sel);
      const card = document.getElementById('mp-card'), c = byCode.get(state.sel);
      if (!c) { card.innerHTML = '<p class="hint">Clicca un comune sulla mappa, o sceglilo dall\'elenco, per vedere i dati.</p>'; return; }
      const nodata = v => (v === null || v === undefined ? '<i>non disponibile</i>' : v);
      card.innerHTML = `<h3>${c.n} <span>(${c.p})</span></h3><dl>
        <dt>Abitanti</dt><dd>${f0(c.pop)}</dd><dt>Rete bibliotecaria</dt><dd>${c.rete || '<i>non indicata</i>'}</dd>
        <dt>Librerie su OpenStreetMap</dt><dd>${c.b}</dd><dt>Biblioteche (pubbliche / altre)</dt><dd>${c.lp} / ${c.la}</dd>
        <dt>Libreria più vicina</dt><dd>${f1(c.db)} km</dd><dt>Biblioteca più vicina</dt><dd>${f1(c.dl)} km</dd>
        <dt>Utenti attivi del prestito</dt><dd>${nodata(c.imp === null ? null : f2(c.imp))}</dd><dt>Prestiti pro capite</dt><dd>${nodata(c.pre === null ? null : f2(c.pre))}</dd>
        <dt>Ore di apertura</dt><dd>${nodata(c.ore === null ? null : f1(c.ore))}</dd></dl>`;
    }
    function fitTo(features, maxK) {
      if (!svg) return;
      const [[x0, y0], [x1, y1]] = gp.bounds({ type: 'FeatureCollection', features });
      const k = Math.min(maxK, 0.9 / Math.max((x1 - x0) / W, (y1 - y0) / H)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      const t = d3.zoomIdentity.translate(W / 2 - k * cx, H / 2 - k * cy).scale(k);
      (reduce ? svg : svg.transition().duration(600)).call(zoom.transform, t);
    }
    function applyProv(zoomTo) {
      if (!shapes) return;
      shapes.classed('dim', f => state.prov !== '' && byCode.get(f.properties.c).p !== state.prov);
      if (zoomTo) fitTo(state.prov === '' ? M.geo.features : M.geo.features.filter(f => byCode.get(f.properties.c).p === state.prov), 10);
    }
    function select(code, zoomTo) {
      state.sel = code; selCom.value = code || ''; highlight();
      if (zoomTo && code) fitTo(M.geo.features.filter(f => f.properties.c === code), 9);
    }
    selProv.addEventListener('change', () => { state.prov = selProv.value; applyProv(true); });
    selCom.addEventListener('change', () => { if (selCom.value) { const c = byCode.get(selCom.value); state.prov = ''; selProv.value = ''; applyProv(false); select(selCom.value, true); } else select(null, false); });
    document.getElementById('mp-in').addEventListener('click', () => svg && svg.transition().duration(reduce ? 0 : 250).call(zoom.scaleBy, 1.6));
    document.getElementById('mp-out').addEventListener('click', () => svg && svg.transition().duration(reduce ? 0 : 250).call(zoom.scaleBy, 1 / 1.6));
    document.getElementById('mp-reset').addEventListener('click', () => { state.prov = ''; selProv.value = ''; applyProv(false); if (svg) svg.transition().duration(reduce ? 0 : 500).call(zoom.transform, d3.zoomIdentity); });

    table('tbl-mappa-prov', ['Provincia', 'Librerie ogni 100 mila abitanti (Sole 2025)', 'Imprese ricostruite (Sole)', 'Librerie su OpenStreetMap', 'Copertura OSM'],
      M.province.map(p => [p.n, f1(p.tasso), p.sole, p.osm, f0(p.cop * 100) + '%']));
    table('tbl-mappa-com', ['Comune', 'Provincia', 'Abitanti', 'Librerie OSM', 'Biblioteche pubbliche', 'Libreria più vicina (km)', 'Biblioteca più vicina (km)', 'Utenti attivi ogni 100 ab.', 'Prestiti pro capite', 'Ore di apertura'],
      [...COM].sort((a, b) => a.n.localeCompare(b.n, 'it')).map(c => [c.n, c.p, f0(c.pop), c.b, c.lp, f1(c.db), f1(c.dl), c.imp === null ? 'n.d.' : f2(c.imp), c.pre === null ? 'n.d.' : f2(c.pre), c.ore === null ? 'n.d.' : f1(c.ore)]));

    highlight();
    new ResizeObserver(build).observe(host);
    build();
  })();

  /* ---------- menu laterale: evidenzia il capitolo in vista ---------- */
  (function initRail() {
    const links = [...document.querySelectorAll('.rail-nav a')];
    if (!links.length || !('IntersectionObserver' in window)) return;
    const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { links.forEach(a => a.classList.remove('on')); byId.get(e.target.id)?.classList.add('on'); } });
    }, { rootMargin: '-35% 0px -60% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  })();
})();
