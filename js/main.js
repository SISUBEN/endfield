(() => {
  const D = window.SITE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const NS = 'http://www.w3.org/2000/svg';
  const restart = (el, cls = 'fade-swap') => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  /* ---------------- loader ---------------- */
  // 时间驱动，不等待任何图片；另有硬超时与 CSS 兜底，保证不会卡住。
  document.body.classList.add('loading');
  const logLines = $$('#loaderLog li');
  let pct = 0, booted = false;
  const finishBoot = () => {
    if (booted) return;
    booted = true;
    clearInterval(loadTimer);
    $('#loader').classList.add('done');
    document.body.classList.remove('loading');
    try { scramble($('.home__title h1')); } catch (e) {}
  };
  const loadTimer = setInterval(() => {
    pct = Math.min(100, pct + Math.random() * 9 + 2);
    $('#loaderNum').textContent = String(Math.floor(pct)).padStart(3, '0');
    $('#loaderFill').style.setProperty('--p', (pct / 100).toFixed(3));
    const step = Math.min(logLines.length - 1, Math.floor(pct / 20));
    logLines.forEach((li, j) => {
      li.classList.toggle('on', j <= step);
      li.classList.toggle('cur', j === step && pct < 100);
    });
    if (pct >= 100) { clearInterval(loadTimer); setTimeout(finishBoot, 350); }
  }, 60);
  setTimeout(finishBoot, 4000);

  /* ---------------- text scramble ---------------- */
  const glyphs = '#@$%&*!?/\\<>[]01ΔΣΩ终末地';
  function scramble(el, text = el.dataset.text || el.textContent) {
    let frame = 0;
    const total = 24;
    const tick = () => {
      el.textContent = [...text].map((c, i) =>
        frame / total > i / text.length ? c : glyphs[Math.floor(Math.random() * glyphs.length)]
      ).join('');
      if (++frame <= total) requestAnimationFrame(tick);
      else el.textContent = text;
    };
    tick();
  }

  /* ---------------- home ---------------- */
  $('#heroImg').src = D.media.find(m => m.title.includes('丹青渡')).cover;
  const tickerItems = D.notices.map(n => `<span>${n.cat === 'news' ? '◆' : '▲'} ${n.title}</span>`).join('');
  $('#ticker').innerHTML = tickerItems + tickerItems;

  $('#stOps').textContent = pad(D.operators.length);
  $('#stLore').textContent = pad(D.lore.length);
  $('#stMedia').textContent = pad(D.media.length);
  $('#stNotice').textContent = pad(D.notices.length);

  const clock = () => { $('#clock').textContent = new Date().toISOString().slice(11, 19) + ' UTC'; };
  clock(); setInterval(clock, 1000);

  const ticks = $('.home__rings .ticks');
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2, r1 = 280, r2 = i % 6 ? 288 : 300;
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', 300 + Math.cos(a) * r1); l.setAttribute('y1', 300 + Math.sin(a) * r1);
    l.setAttribute('x2', 300 + Math.cos(a) * r2); l.setAttribute('y2', 300 + Math.sin(a) * r2);
    ticks.appendChild(l);
  }

  /* ---------------- nav & scroll spy ---------------- */
  const secs = $$('.sec');
  const navLinks = $$('.sidenav__menu a');
  const hasIO = 'IntersectionObserver' in window;
  const indicator = $('#indicator');
  const setSection = i => {
    navLinks.forEach((a, j) => {
      a.classList.toggle('active', i === j);
      if (i === j) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    $('#indNum').textContent = $('#tbNum').textContent = pad(i + 1);
    $('#indName').textContent = $('#tbName').textContent = secs[i].dataset.name;
    indicator.style.setProperty('--ip', ((i + 1) / secs.length).toFixed(4));
  };
  // 以视口 45% 处的一条线判断当前分区：分区再高（手机上）也能命中
  if (hasIO) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setSection(secs.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -55% 0px', threshold: 0 });
    secs.forEach(s => spy.observe(s));
  }

  const burger = $('#burger'), side = $('#sidenav');
  const setMenu = open => {
    burger.classList.toggle('open', open);
    side.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  };
  burger.addEventListener('click', () => setMenu(!side.classList.contains('open')));
  navLinks.forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => {
    if (side.classList.contains('open') && !e.target.closest('#sidenav, #burger')) setMenu(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  $('#soundBtn').addEventListener('click', e => e.currentTarget.classList.toggle('on'));

  $$('.sec__head, .ops, .lore, .media, .ind, .notice').forEach(el => el.classList.add('reveal'));
  if (hasIO) {
    const rv = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); }
    }), { threshold: 0.08 });
    $$('.reveal').forEach(el => rv.observe(el));
    // 兜底：观察器没触发时，把已经在视口里的内容直接显示出来
    const sweep = () => $$('.reveal:not(.in)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) el.classList.add('in');
    });
    setTimeout(sweep, 2500);
    let sweepQueued = false;
    addEventListener('scroll', () => {
      if (sweepQueued) return;
      sweepQueued = true;
      setTimeout(() => { sweepQueued = false; sweep(); }, 700);
    }, { passive: true });
  } else {
    $$('.reveal').forEach(el => el.classList.add('in'));
  }

  /* ---------------- operators ---------------- */
  const OPS = D.operators;
  const starColor = { 6: '#ff8a00', 5: '#f2c500', 4: '#a68bff' };
  const statNames = ['力量', '敏捷', '智识', '意志'];
  $('#opTotal').textContent = pad(OPS.length);
  $('#opShown').textContent = pad(OPS.length);

  const opList = $('#opList');
  opList.innerHTML = OPS.map((op, i) => `
    <button data-i="${i}" data-cls="${op.cls}" style="--sc:${starColor[op.star]};--ec:${D.elements[op.elem]}" title="${op.n}">
      <img src="${op.avatar}" alt="${op.n}" loading="lazy">
      <span>${op.n}</span>
    </button>`).join('');
  $$('button', opList).forEach(b => {
    b.addEventListener('click', () => showOp(+b.dataset.i));
    b.addEventListener('mouseenter', () => { const a = OPS[+b.dataset.i].art; if (a) new Image().src = a; }, { once: true });
  });

  const classes = ['全部', '近卫', '术师', '突击', '先锋', '重装', '辅助'];
  $('#opFilter').innerHTML = classes.map((c, i) => `<button class="${i ? '' : 'active'}" data-c="${c}">${c}</button>`).join('');
  $$('#opFilter button').forEach(b => b.addEventListener('click', () => {
    $$('#opFilter button').forEach(x => x.classList.toggle('active', x === b));
    $$('button', opList).forEach(o => o.classList.toggle('hide', b.dataset.c !== '全部' && o.dataset.cls !== b.dataset.c));
    $('#opShown').textContent = pad($$('button:not(.hide)', opList).length);
  }));

  let curOp = -1;
  function showOp(i) {
    if (i === curOp) return;
    curOp = i;
    const op = OPS[i];
    const portrait = $('#opPortrait'), info = $('.ops__info'), img = $('#opArt');
    portrait.classList.add('switching'); info.classList.add('switching');
    $$('button', opList).forEach((b, j) => b.classList.toggle('active', j === i));
    const src = op.art || op.avatar;
    const ready = new Promise(res => { const pre = new Image(); pre.onload = pre.onerror = res; pre.referrerPolicy = 'no-referrer'; pre.src = src; });
    Promise.all([ready, new Promise(r => setTimeout(r, 350))]).then(() => {
      if (curOp !== i) return;
      img.src = src;
      img.alt = op.n + ' 立绘';
      img.classList.toggle('is-avatar', !op.art);
      const ec = D.elements[op.elem];
      portrait.style.setProperty('--ec', ec);
      info.style.setProperty('--ec', ec);
      $('#opBig').textContent = op.en || op.n;
      $('#opCode').textContent = `${op.cls} / ${op.elem} · ${'★'.repeat(op.star)}`;
      $('#opElemTag').textContent = op.elem;
      $('#opRef').textContent = 'REF OP-' + String(i + 1).padStart(3, '0');
      $('#opIdx').textContent = pad(i + 1);
      $('#opStarTop').textContent = op.star + '★';
      $('#opName').textContent = op.n;
      $('#opEn').textContent = op.en || '—';
      $('#opFaction').textContent = op.faction || '—';
      $('#opRace').textContent = op.race || '—';
      $('#opClass').textContent = op.cls;
      $('#opElem').textContent = op.elem;
      $('#opSpec').textContent = op.spec || '—';
      $('#opDate').textContent = op.date || '—';
      $('#opTags').innerHTML = (op.tag || '').split('、').filter(Boolean).map(t => `<span>${t}</span>`).join('');
      $('#opToken').textContent = op.token ? '信物 // ' + op.token : '信物 // 资料暂缺';
      $('#opDesc').textContent = op.brief || '该干员的人事简述在 BWIKI 上暂未收录，可前往 BWIKI 查看最新资料。';
      $('#opStats').innerHTML = op.stats
        ? '<p class="mono ops__statcap">LV.90 基础能力值</p>' + op.stats.map((v, k) =>
            `<div class="stat"><span>${statNames[k]}</span><div class="stat__bar"><i data-v="${v}"></i></div><b>${v}</b></div>`).join('')
        : '';
      $('#opCv').innerHTML = `${op.cv ? 'CV（中）// ' + op.cv + ' · ' : ''}<a href="https://wiki.biligame.com/zmd/${encodeURIComponent(op.n)}" target="_blank" rel="noopener">BWIKI 档案 ↗</a>`;
      portrait.classList.remove('switching'); info.classList.remove('switching');
      requestAnimationFrame(() => requestAnimationFrame(() =>
        $$('#opStats i').forEach(el => el.style.transform = `scaleX(${Math.min(1, el.dataset.v / 200)})`)));
    });
  }
  showOp(1);

  /* ---------------- lore ---------------- */
  const Y = '#fff000';
  const loreShapes = {
    ship: `<g stroke="${Y}" fill="none" stroke-width="1.5">
      <path d="M120 250 L300 190 L560 210 L680 250 L560 290 L300 310 Z" fill="#1a1a1a"/>
      <path d="M300 190 L340 140 L460 150 L480 200 M300 310 L340 360 L460 350 L480 300"/>
      <circle cx="400" cy="250" r="34" fill="${Y}" fill-opacity=".15"><animate attributeName="r" values="30;40;30" dur="3s" repeatCount="indefinite"/></circle>
      <circle cx="400" cy="250" r="12" fill="${Y}"/>
      <path d="M80 250 H120 M680 250 H740" stroke-dasharray="4 6"/></g>
      <text x="400" y="420" fill="#8d8d88" font-family="JetBrains Mono" font-size="12" text-anchor="middle">GEOSTATIONARY ORBIT // TALOS-II</text>`,
    anchor: `<g fill="none" stroke="${Y}">
      <path d="M400 60 L400 300" stroke-dasharray="6 8"><animate attributeName="stroke-dashoffset" values="0;-28" dur="1s" repeatCount="indefinite"/></path>
      <path d="M370 300 L400 240 L430 300 L400 380 Z" fill="#1a1a1a" stroke-width="2"/>
      ${[50, 90, 130].map((r, i) => `<ellipse cx="400" cy="380" rx="${r * 1.8}" ry="${r * .35}" stroke-opacity="${.7 - i * .2}"><animate attributeName="rx" values="${r * 1.8};${r * 2.2};${r * 1.8}" dur="3s" begin="${i * .4}s" repeatCount="indefinite"/></ellipse>`).join('')}
      ${Array.from({ length: 10 }, (_, i) => `<rect x="${250 + i * 32}" y="${410 + (i % 3) * 12}" width="8" height="8" fill="#888" stroke="none"><animate attributeName="y" values="${430 + (i % 3) * 12};${380};${430 + (i % 3) * 12}" dur="${3 + i % 3}s" repeatCount="indefinite"/></rect>`).join('')}</g>`,
    aic: `<g stroke="#666" fill="#1a1a1a">
      ${[[160, 200], [340, 200], [520, 200], [340, 80], [340, 320]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="90" height="70" ${i === 1 ? `stroke="${Y}" stroke-width="2"` : ''}/>`).join('')}
      <path d="M250 235 H340 M430 235 H520 M385 150 V200 M385 270 V320" stroke="${Y}" stroke-dasharray="6 6" fill="none"><animate attributeName="stroke-dashoffset" values="0;-24" dur=".8s" repeatCount="indefinite"/></path></g>`,
    pillar: `<g>
      <rect x="380" y="120" width="40" height="300" fill="#1a1a1a" stroke="${Y}" stroke-width="2"/>
      ${[160, 220, 280, 340].map(y => `<rect x="372" y="${y}" width="56" height="8" fill="${Y}"/>`).join('')}
      ${Array.from({ length: 36 }, (_, i) => { const a = i * 0.7, r = 60 + (i * 9) % 200; return `<circle cx="${400 + Math.cos(a) * r}" cy="${250 + Math.sin(a) * r * .6}" r="2.5" fill="#6fe0c0"><animate attributeName="opacity" values="1;.1;1" dur="${2 + i % 4}s" repeatCount="indefinite"/></circle>`; }).join('')}
      <path d="M0 470 Q200 430 400 460 T800 450" stroke="#5a2a7a" stroke-width="30" fill="none" opacity=".5"/></g>`,
    angel: `<g>
      <ellipse cx="400" cy="140" rx="70" ry="16" fill="none" stroke="${Y}" stroke-width="3"><animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 0" dur="3s" repeatCount="indefinite"/></ellipse>
      <path d="M400 170 L460 260 L430 400 L370 400 L340 260 Z" fill="#1a1a1a" stroke="#888"/>
      ${Array.from({ length: 24 }, (_, i) => { const x = 300 + (i * 37) % 200, y = 200 + (i * 53) % 220; return `<rect x="${x}" y="${y}" width="${4 + i % 4 * 3}" height="${4 + i % 3 * 3}" fill="${i % 5 ? '#888' : Y}" opacity=".8"><animate attributeName="opacity" values=".8;.1;.8" dur="${2 + i % 3}s" repeatCount="indefinite"/></rect>`; }).join('')}</g>`,
    land: `<g fill="none" stroke="#888" stroke-width="1.2">
      ${Array.from({ length: 9 }, (_, i) => `<path d="M0 ${300 + i * 14} Q200 ${260 + i * 12 - (i % 2) * 30} 400 ${290 + i * 13} T800 ${280 + i * 14}"/>`).join('')}
      <path d="M150 300 L200 200 L230 240 L280 150 L340 300" fill="#1a1a1a" stroke="${Y}"/>
      <path d="M480 300 L540 220 L600 300" fill="#1a1a1a" stroke="#666"/></g>
      <path d="M560 120 L640 120 L620 150 L580 150 Z" fill="#e8442e"/>
      <text x="600" y="180" fill="#e8442e" font-family="JetBrains Mono" font-size="11" text-anchor="middle">HOSTILE</text>`
  };
  const stage = $('#loreStage');
  stage.innerHTML = `<div class="scan"></div><svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice"></svg>
    <span class="corner" style="left:12px;top:10px">◤ ARCHIVE VIEW</span>
    <span class="corner" style="right:12px;bottom:10px" id="loreCode">—</span>`;
  const loreSvg = $('svg', stage);
  $('#loreTotal').textContent = D.lore.length;
  const dots = $('#loreDots');
  D.lore.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-label', '第' + (i + 1) + '项');
    b.addEventListener('click', () => showLore(i));
    dots.appendChild(b);
  });
  let curLore = 0, loreTimer;
  function showLore(i) {
    curLore = (i + D.lore.length) % D.lore.length;
    const l = D.lore[curLore];
    loreSvg.innerHTML = loreShapes[l.shape];
    $('#loreIdx').textContent = curLore + 1;
    $('#loreTitle').textContent = l.title;
    $('#loreSub').textContent = l.sub + ' · ARKNIGHTS: ENDFIELD';
    $('#loreCode').textContent = l.sub + ' ◢';
    $('#loreText').textContent = l.text;
    [loreSvg, $('.lore__panel')].forEach(el => restart(el));
    $$('button', dots).forEach((b, j) => b.classList.toggle('active', j === curLore));
    clearInterval(loreTimer);
    loreTimer = setInterval(() => showLore(curLore + 1), 8000);
  }
  $('#lorePrev').addEventListener('click', () => showLore(curLore - 1));
  $('#loreNext').addEventListener('click', () => showLore(curLore + 1));
  showLore(0);

  /* ---------------- media ---------------- */
  const mList = $('#mediaList'), screen = $('#mediaScreen'), video = $('#mediaVideo');
  $('#mediaTotal').textContent = `TOTAL ${pad(D.media.length)} FILES`;
  mList.innerHTML = D.media.map((m, i) =>
    `<li data-i="${i}"><img src="${m.cover}" alt="" loading="lazy"><div><h4>${m.title}</h4><p class="mono">${m.type} · ${m.date}</p></div><span class="mono">${m.len}</span></li>`).join('');
  let curMedia = 0;
  function showMedia(i) {
    curMedia = i;
    const m = D.media[i];
    video.pause(); video.removeAttribute('src'); video.load();
    screen.classList.remove('playing');
    screen.style.backgroundImage = `url("${m.cover}")`;
    $('#mfType').textContent = m.type;
    $('#mfDate').textContent = m.date;
    $('#mfTitle').textContent = m.title;
    $('.media__time').textContent = `PREVIEW · FULL ${m.len}`;
    $$('li', mList).forEach((li, j) => li.classList.toggle('active', i === j));
    restart($('#mediaFeature'));
  }
  $$('li', mList).forEach(li => li.addEventListener('click', () => showMedia(+li.dataset.i)));
  screen.addEventListener('click', () => {
    if (screen.classList.contains('playing')) { video.paused ? video.play() : video.pause(); return; }
    video.src = D.media[curMedia].preview;
    video.controls = true;
    screen.classList.add('playing');
    video.play().catch(() => {});
  });
  showMedia(0);

  /* ---------------- gameplay & AIC ---------------- */
  const groups = $('#indGroups'), tabs = $('#indTabs');
  groups.innerHTML = D.industry.map((g, i) => `<button data-g="${i}">${g.group}<small class="mono">${g.en}</small></button>`).join('');
  $$('button', groups).forEach(b => b.addEventListener('click', () => showGroup(+b.dataset.g)));

  const gl = $('#factory .grid-lines');
  for (let x = 0; x <= 640; x += 32) gl.insertAdjacentHTML('beforeend', `<line x1="${x}" y1="0" x2="${x}" y2="360"/>`);
  for (let y = 0; y <= 360; y += 32) gl.insertAdjacentHTML('beforeend', `<line x1="0" y1="${y}" x2="640" y2="${y}"/>`);

  let rate = 30, curGroup = 0;
  function showGroup(g) {
    curGroup = g;
    $$('button', groups).forEach((b, j) => b.classList.toggle('active', j === g));
    tabs.innerHTML = D.industry[g].items.map((t, i) => `<button data-i="${i}">${t.tab}</button>`).join('');
    $$('button', tabs).forEach(b => b.addEventListener('click', () => showInd(+b.dataset.i)));
    showInd(0);
  }
  function showInd(i) {
    const grp = D.industry[curGroup], t = grp.items[i];
    $$('button', tabs).forEach((b, j) => b.classList.toggle('active', i === j));
    $('#indStep').textContent = pad(i + 1);
    $('#indGroupName').textContent = `${grp.en} · ${i + 1} / ${grp.items.length}`;
    $('#indTitle').textContent = t.tab;
    $('#indText').textContent = t.text;
    restart($('.ind__text'));
    rate = t.rate;
  }
  showGroup(0);

  // factory item simulation: raw ore travels the belt and becomes refined after the furnace
  const itemsG = $('#items');
  const items = [];
  let spawnAcc = 0, last = performance.now(), tpWindow = [];
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    spawnAcc += dt * rate / 15;
    if (spawnAcc >= 1) {
      spawnAcc = 0;
      const r = document.createElementNS(NS, 'rect');
      r.setAttribute('width', 10); r.setAttribute('height', 10); r.setAttribute('y', 169);
      r.setAttribute('class', 'item raw');
      itemsG.appendChild(r);
      items.push({ x: 110, el: r });
    }
    for (let k = items.length - 1; k >= 0; k--) {
      const it = items[k];
      it.x += dt * (60 + rate);
      if (it.x > 320 && it.el.classList.contains('raw')) it.el.classList.remove('raw');
      it.el.setAttribute('x', it.x);
      if (it.x > 525) { it.el.remove(); items.splice(k, 1); tpWindow.push(now); }
    }
    tpWindow = tpWindow.filter(t => now - t < 10000);
    $('#tp').textContent = tpWindow.length * 6;
    $('#pw').textContent = Math.min(99, Math.round(40 + rate * .8 + Math.sin(now / 700) * 3));
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------------- notices ---------------- */
  const catName = { news: '新闻', notice: '公告' };
  const nList = $('#noticeList');
  nList.innerHTML = D.notices.map((n, i) =>
    `<li data-cat="${n.cat}" data-i="${i}"><span class="mono date">${n.date}</span><span class="cat">${catName[n.cat]}</span><h4>${n.title.replace(/</g, '&lt;')}</h4><span class="go">→</span></li>`).join('');
  $$('li', nList).forEach(li => li.addEventListener('click', () => {
    const n = D.notices[+li.dataset.i];
    openModal(`// ${catName[n.cat]} · ${n.date}`, n.title,
      `<p>本站仅收录公告标题，完整内容请前往官方网站查看。</p>
       <p><a class="btn btn--y" href="https://endfield.hypergryph.com/news" target="_blank" rel="noopener"><span>前往官网公告页</span><i>↗</i></a></p>`);
  }));
  $$('#noticeFilter button').forEach(b => b.addEventListener('click', () => {
    $$('#noticeFilter button').forEach(x => x.classList.toggle('active', x === b));
    $$('li', nList).forEach(li => li.classList.toggle('hide', b.dataset.f !== 'all' && li.dataset.cat !== b.dataset.f));
  }));

  /* ---------------- modal ---------------- */
  const modal = $('#modal');
  function openModal(meta, title, body) {
    $('#modalMeta').textContent = meta;
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = body;
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
  }
  const closeModal = () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); };
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
    if (modal.classList.contains('open')) return;
    const r = $('#operators').getBoundingClientRect();
    if (r.top < innerHeight / 2 && r.bottom > innerHeight / 2) {
      const visible = $$('button:not(.hide)', opList).map(b => +b.dataset.i);
      const pos = visible.indexOf(curOp);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); showOp(visible[(pos + 1) % visible.length]); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); showOp(visible[(pos - 1 + visible.length) % visible.length]); }
    }
  });

  /* ---------------- cursor & parallax ---------------- */
  const cur = $('#cursor');
  let mx = 0, my = 0, cx = 0, cy = 0;
  addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cur.classList.toggle('hover', !!e.target.closest('a, button, li[data-i], .media__screen'));
    const px = (mx / innerWidth - .5), py = (my / innerHeight - .5);
    $('.home__visual').style.translate = `${px * -16}px ${py * -16}px`;
    $('.home__rings').style.translate = `${px * 12}px ${py * 12}px`;
  });
  (function follow() {
    cx += (mx - cx) * .25; cy += (my - cy) * .25;
    cur.style.transform = `translate(${cx}px, ${cy}px)` + (cur.classList.contains('hover') ? ' rotate(45deg)' : '');
    requestAnimationFrame(follow);
  })();
})();
