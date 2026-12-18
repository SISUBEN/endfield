// 首页。共用的导航、页脚与弹窗见 js/shell.js。
(() => {
  const S = window.SITE, C = window.CORP;
  const { $, $$, esc, openModel, openFilm } = window.EF;
  const NS = 'http://www.w3.org/2000/svg';
  const ix = n => String(n).padStart(2, '0');
  // 区块标题右端的小标签：区段编号 + 条目数
  const setMeta = (id, label, n) => { const el = $(`#${id} .block__meta`); if (el) el.textContent = `SEC.${el.textContent.slice(4, 6)} // ${label} ${ix(n)}`; };

  /* ---------------- hero ---------------- */
  const reel = S.media.find(m => m.title.includes('一号简报'));
  const hero = $('.hero'), heroVideo = $('#heroVideo');
  hero.style.backgroundImage = `url("${reel.cover}")`;
  // 影像为官网外链且体积较大，点击后才加载
  const heroPlay = $('#heroPlay');
  heroPlay.addEventListener('click', () => {
    if (!heroVideo.src) heroVideo.src = reel.preview;
    const playing = hero.classList.toggle('playing');
    playing ? heroVideo.play().catch(() => hero.classList.remove('playing')) : heroVideo.pause();
    $('i', heroPlay).textContent = playing ? '❚❚' : '▶';
  });
  heroVideo.addEventListener('error', () => { hero.classList.remove('playing'); $('i', heroPlay).textContent = '▶'; });

  $('#facts').innerHTML = C.facts.map((f, i) =>
    `<div class="fact"><span class="fact__ix" aria-hidden="true">${ix(i + 1)}</span><small class="mono">${f.k}</small><b>${f.v}</b><span class="fact__sub">${f.sub}</span></div>`).join('');

  // 首屏下方的跑马灯：两份相同内容首尾相接
  const tickerRun = ['ENDFIELD INDUSTRIES', 'TALOS-II', ...C.solutions.map(s => `${s.code} / ${esc(s.en)}`)].map(t => `<span>${t}</span>`).join('');
  $('#ticker').innerHTML = `<div class="ef-marquee__track">${tickerRun}${tickerRun}</div>`;

  /* ---------------- about ---------------- */
  $('#timeline').innerHTML = C.history.map(h =>
    `<li><i class="tl__no" aria-hidden="true">${h.step}</i><span class="mono">PHASE ${h.step}</span><h3>${h.title}</h3><p>${h.text}</p></li>`).join('');
  setMeta('about', 'PHASES', C.history.length);

  /* ---------------- solutions ---------------- */
  $('#solutionGrid').innerHTML = C.solutions.map((s, i) =>
    `<button type="button" class="sol" data-i="${i}" aria-label="查看${s.title}三维模型"><span class="sol__top"><span class="mono sol__code">${s.code}</span><span class="mono sol__ix" aria-hidden="true">${ix(i + 1)} / ${ix(C.solutions.length)}</span></span><h3>${s.title}</h3><small>${s.en}</small><p>${s.text}</p><em class="sol__view mono">查看模型 ▸</em></button>`).join('');
  $$('.sol').forEach(el => el.addEventListener('click', () => openModel(C.solutions[+el.dataset.i])));
  setMeta('solutions', 'UNITS', C.solutions.length);

  const gl = $('#factory .grid-lines');
  for (let x = 0; x <= 640; x += 32) gl.insertAdjacentHTML('beforeend', `<line x1="${x}" y1="0" x2="${x}" y2="360"/>`);
  for (let y = 0; y <= 360; y += 32) gl.insertAdjacentHTML('beforeend', `<line x1="0" y1="${y}" x2="640" y2="${y}"/>`);
  const itemsG = $('#items'), items = [];
  let spawnAcc = 0, last = performance.now(), tpWindow = [], rate = 48;
  $$('.sol').forEach((el, i) => el.addEventListener('mouseenter', () => { rate = 30 + i * 8; }));
  (function loop(now) {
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
      if (it.x > 320) it.el.classList.remove('raw');
      it.el.setAttribute('x', it.x);
      if (it.x > 525) { it.el.remove(); items.splice(k, 1); tpWindow.push(now); }
    }
    tpWindow = tpWindow.filter(t => now - t < 10000);
    $('#tp').textContent = tpWindow.length * 6;
    $('#pw').textContent = Math.min(99, Math.round(40 + rate * .8 + Math.sin(now / 700) * 3));
    requestAnimationFrame(loop);
  })(last);

  /* ---------------- organization ---------------- */
  const groupCount = g => Object.values(C.staff).filter(([d]) => d === g).length;
  const deptCount = { '特种技术部门': groupCount('危机处理小组') + groupCount('Z7行动组') + groupCount('特种技术部门') };
  $('#deptGrid').innerHTML = C.departments.map(d =>
    `<div class="dept org__node"><small>${d.en}</small><b>${d.name}</b><p>${d.text}</p>${deptCount[d.name] ? `<span class="mono dept__count">在册干员 ${deptCount[d.name]} 名 →</span>` : ''}</div>`).join('');

  setMeta('organization', 'DEPTS', C.departments.length);

  /* ---------------- people ---------------- */
  const opsByName = Object.fromEntries(S.operators.map(o => [o.n, o]));
  const people = Object.entries(C.staff).map(([n, [group, title]]) => ({ ...opsByName[n], group, title }));
  $('#peopleFilter').innerHTML = ['全部', ...C.staffGroups].map((g, i) =>
    `<button class="${i ? '' : 'active'}" data-g="${g}">${g}<i aria-hidden="true">${ix(i ? people.filter(p => p.group === g).length : people.length)}</i></button>`).join('');
  setMeta('people', 'RECORDS', people.length);
  $('#peopleGrid').innerHTML = people.map((p, i) =>
    `<button class="person" data-i="${i}" data-g="${p.group}" style="--ec:${S.elements[p.elem]}">
      <div class="person__img"><img src="${p.avatar}" alt="${p.n}" loading="lazy"><span class="person__ix mono" aria-hidden="true">EF-P${ix(i + 1)}</span></div>
      <div class="person__body"><b>${p.n}</b><span>${p.title}</span><span class="mono">${p.group} · ${p.cls}</span></div>
    </button>`).join('');
  $$('#peopleFilter button').forEach(b => b.addEventListener('click', () => {
    $$('#peopleFilter button').forEach(x => x.classList.toggle('active', x === b));
    $$('.person').forEach(p => p.classList.toggle('hide', b.dataset.g !== '全部' && p.dataset.g !== b.dataset.g));
  }));
  $$('.person').forEach(el => el.addEventListener('click', () => openDossier(people[+el.dataset.i], +el.dataset.i)));
  $('.dept__count')?.addEventListener('click', () => {
    $('#people').scrollIntoView();
    $('#peopleFilter [data-g="特种技术部门"]').click();
  });

  const drawer = $('#drawer');
  function openDossier(p, i) {
    const src = p.art || p.avatar, code = `EF-P${ix(i + 1)}`;
    $('#drawerBody').innerHTML = `
      <div class="dossier__bar mono" aria-hidden="true"><i class="ef-led"></i><span>FILE // <b>${code}</b></span><i class="ef-barcode"></i></div>
      <div class="dossier__art" style="--ec:${S.elements[p.elem]}">
        <img src="${src}" alt="${p.n}" class="${p.art ? '' : 'is-avatar'}">
        <span class="dossier__frame ef-frame" aria-hidden="true"></span>
        <span class="dossier__stamp mono">PERSONNEL FILE</span>
        <span class="dossier__ref mono" aria-hidden="true">${code} / IMG 01</span>
      </div>
      <div class="dossier__body">
        <p class="mono">${p.group.toUpperCase()} · ${'★'.repeat(p.star)}</p>
        <h3>${p.n}</h3>
        <p class="dossier__title">${p.title}${p.en ? ` <span class="mono">/ ${p.en}</span>` : ''}</p>
        <dl class="dossier__meta">
          <div><dt>身份认证</dt><dd>${p.faction || '—'}</dd></div>
          <div><dt>种族</dt><dd>${p.race || '—'}</dd></div>
          <div><dt>职业</dt><dd>${p.cls}</dd></div>
          <div><dt>属性</dt><dd>${p.elem}</dd></div>
          <div><dt>专长</dt><dd>${p.spec || '—'}</dd></div>
          <div><dt>入职</dt><dd>${p.date || '—'}</dd></div>
        </dl>
        <div class="dossier__section"><h4>人事简述</h4>
          ${p.brief ? `<p>${p.brief}</p><p class="dossier__sign">—— 终末地人事助理 马丁·马文·马伦</p>` : '<p>档案权限不足，人事简述暂不公开。</p>'}
        </div>
        ${p.token ? `<div class="dossier__section"><h4>信物</h4><p>${p.token}</p></div>` : ''}
        <div class="dossier__links"><a class="btn btn--ink" href="https://wiki.biligame.com/zmd/${encodeURIComponent(p.n)}" target="_blank" rel="noopener"><span>查看 BWIKI 档案</span><i>↗</i></a></div>
      </div>`;
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
    $('.drawer__panel').scrollTop = 0;
  }
  const closeDrawer = () => { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); };
  $('#drawerClose').addEventListener('click', closeDrawer);
  drawer.addEventListener('click', e => { if (e.target === drawer) closeDrawer(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

  /* ---------------- partners ---------------- */
  $('#partnerGrid').innerHTML = C.partners.map(p =>
    `<div class="partner"><span class="mono">${p.en}</span><b>${p.name}</b><p>${p.text}</p></div>`).join('');
  setMeta('partners', 'ENTRIES', C.partners.length);

  /* ---------------- newsroom（完整内容见 news.html） ---------------- */
  $('#newsList').innerHTML = C.news.map(n =>
    `<li><a href="news.html?id=${n.no}"><div><span class="tag mono">${n.tag}</span><span class="no mono">${n.no}</span></div><div><h3>${n.title}</h3><p>${n.body.slice(0, 44)}…</p></div><i>→</i></a></li>`).join('');

  setMeta('newsroom', 'ITEMS', C.news.length);

  const films = S.media.slice(0, 5);
  $('#films').innerHTML = films.map((m, i) =>
    `<button class="film" data-i="${i}" style="background-image:url('${m.cover}')"><i>▶</i><span>${esc(m.title)}</span></button>`).join('');
  $$('.film').forEach(b => b.addEventListener('click', () => openFilm(films[+b.dataset.i])));

  /* ---------------- careers（完整内容见 careers.html） ---------------- */
  $('#jobList').innerHTML = C.careers.map(j => `
    <div class="job">
      <a class="job__head" href="careers.html?id=${j.id}"><b>${j.title}</b><span>${j.dept}</span><span>${j.loc}</span><span>${j.type}</span><i>→</i></a>
    </div>`).join('');

  setMeta('careers', 'OPEN', C.careers.length);

  /* ---------------- contact ---------------- */
  $('#offices').innerHTML = C.offices.map(o =>
    `<div class="office"><span class="mono">${o.en}</span><b>${o.name}</b><p>${o.text}</p></div>`).join('');

  setMeta('contact', 'SITES', C.offices.length);

  window.EF.reveal('.block__head, .about, .solutions, .org, .people, .partners, .news, .careers, .offices');
})();
