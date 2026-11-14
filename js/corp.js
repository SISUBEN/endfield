(() => {
  const S = window.SITE, C = window.CORP;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NS = 'http://www.w3.org/2000/svg';

  /* ---------------- utility bar & nav ---------------- */
  const tick = () => { $('#utcClock').textContent = new Date().toISOString().slice(11, 19) + ' UTC'; };
  tick(); setInterval(tick, 1000);

  const nav = $('#nav'), burger = $('#burger');
  burger.addEventListener('click', () => { nav.classList.toggle('open'); burger.classList.toggle('open'); });
  $$('#navLinks a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.classList.remove('open'); }));
  addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 10), { passive: true });

  const navMap = new Map($$('#navLinks a').map(a => [a.getAttribute('href').slice(1), a]));
  const spySecs = $$('section[id]');
  const spy = () => {
    const line = innerHeight * 0.35;
    const cur = spySecs.filter(s => s.getBoundingClientRect().top <= line).pop();
    navMap.forEach((a, id) => a.classList.toggle('active', !!cur && id === cur.id));
  };
  addEventListener('scroll', spy, { passive: true });
  spy();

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

  $('#facts').innerHTML = C.facts.map(f =>
    `<div class="fact"><small class="mono">${f.k}</small><b>${f.v}</b><span>${f.sub}</span></div>`).join('');

  /* ---------------- about ---------------- */
  $('#timeline').innerHTML = C.history.map(h =>
    `<li><span class="mono">PHASE ${h.step}</span><h3>${h.title}</h3><p>${h.text}</p></li>`).join('');

  /* ---------------- solutions ---------------- */
  $('#solutionGrid').innerHTML = C.solutions.map((s, i) =>
    `<button type="button" class="sol" data-i="${i}" aria-label="查看${s.title}三维模型"><span class="mono">${s.code}</span><h3>${s.title}</h3><small>${s.en}</small><p>${s.text}</p><em class="sol__view mono">查看模型 ▸</em></button>`).join('');
  $$('.sol').forEach(el => el.addEventListener('click', () => openModel(C.solutions[+el.dataset.i])));

  let disposeModel = null, modelToken = null;
  async function openModel(s) {
    openModal(`<div class="viewer" id="viewer"><p class="viewer__status mono" id="viewerStatus">LOADING MODEL…</p></div>
      <div class="viewer__cap"><p class="mono">${s.code} · MODEL VIEWER · 示意模型</p><h3>${s.title}<small>${s.en}</small></h3><p>${s.text}</p>
      <p class="mono viewer__hint">拖动旋转 · 滚轮 / 双指缩放</p></div>`, 'model');
    const token = modelToken = {};
    try {
      await window.EFModels.load();
      if (modelToken !== token) return;
      disposeModel = window.EFModels.mount($('#viewer'), s.code);
      $('#viewerStatus').remove();
    } catch (e) {
      if (modelToken === token) $('#viewerStatus').textContent = '模型加载失败：需要网络连接与 WebGL 支持。';
    }
  }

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

  /* ---------------- people ---------------- */
  const opsByName = Object.fromEntries(S.operators.map(o => [o.n, o]));
  const people = Object.entries(C.staff).map(([n, [group, title]]) => ({ ...opsByName[n], group, title }));
  $('#peopleFilter').innerHTML = ['全部', ...C.staffGroups].map((g, i) =>
    `<button class="${i ? '' : 'active'}" data-g="${g}">${g}</button>`).join('');
  $('#peopleGrid').innerHTML = people.map((p, i) =>
    `<button class="person" data-i="${i}" data-g="${p.group}" style="--ec:${S.elements[p.elem]}">
      <div class="person__img"><img src="${p.avatar}" alt="${p.n}" loading="lazy"></div>
      <div class="person__body"><b>${p.n}</b><span>${p.title}</span><span class="mono">${p.group} · ${p.cls}</span></div>
    </button>`).join('');
  $$('#peopleFilter button').forEach(b => b.addEventListener('click', () => {
    $$('#peopleFilter button').forEach(x => x.classList.toggle('active', x === b));
    $$('.person').forEach(p => p.classList.toggle('hide', b.dataset.g !== '全部' && p.dataset.g !== b.dataset.g));
  }));
  $$('.person').forEach(el => el.addEventListener('click', () => openDossier(people[+el.dataset.i])));
  $('.dept__count')?.addEventListener('click', () => {
    $('#people').scrollIntoView();
    $('#peopleFilter [data-g="特种技术部门"]').click();
  });

  const drawer = $('#drawer');
  function openDossier(p) {
    const src = p.art || p.avatar;
    $('#drawerBody').innerHTML = `
      <div class="dossier__art" style="--ec:${S.elements[p.elem]}">
        <img src="${src}" alt="${p.n}" class="${p.art ? '' : 'is-avatar'}">
        <span class="dossier__stamp mono">PERSONNEL FILE</span>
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

  /* ---------------- partners ---------------- */
  $('#partnerGrid').innerHTML = C.partners.map(p =>
    `<div class="partner"><span class="mono">${p.en}</span><b>${p.name}</b><p>${p.text}</p></div>`).join('');

  /* ---------------- newsroom ---------------- */
  $('#newsList').innerHTML = C.news.map((n, i) =>
    `<li data-i="${i}"><div><span class="tag mono">${n.tag}</span><span class="no mono">${n.no}</span></div><div><h3>${n.title}</h3><p>${n.body.slice(0, 44)}…</p></div><i>→</i></li>`).join('');
  $$('#newsList li').forEach(li => li.addEventListener('click', () => {
    const n = C.news[+li.dataset.i];
    openModal(`<p class="mono">${n.tag} · ${n.no} · 终末地工业 新闻办公室</p><h3>${n.title}</h3><p>${n.body}</p>
      <p class="mono">媒体垂询请通过帝江号协议通讯频段联系终末地官方发言人。</p>`);
  }));

  const films = S.media.slice(0, 5);
  $('#films').innerHTML = films.map((m, i) =>
    `<button class="film" data-i="${i}" style="background-image:url('${m.cover}')"><i>▶</i><span>${esc(m.title)}</span></button>`).join('');
  $$('.film').forEach(b => b.addEventListener('click', () => {
    const m = films[+b.dataset.i];
    openModal(`<video src="${m.preview}" poster="${m.cover}" controls autoplay playsinline></video>
      <div class="modal__cap"><span>${esc(m.title)} · ${m.date}</span><a class="mono" href="https://endfield.hypergryph.com/#information" target="_blank" rel="noopener">完整影像 ${m.len} ↗</a></div>`, 'video');
  }));

  /* ---------------- careers ---------------- */
  $('#jobList').innerHTML = C.careers.map((j, i) => `
    <div class="job" data-i="${i}">
      <button class="job__head"><b>${j.title}</b><span>${j.dept}</span><span>${j.loc}</span><span>${j.type}</span><i>+</i></button>
      <div class="job__body"><div class="job__inner"><div class="job__cols">
        <div><h4>岗位职责</h4><ul>${j.duties.map(d => `<li>${d}</li>`).join('')}</ul></div>
        <div><h4>任职要求</h4><ul>${j.req.map(d => `<li>${d}</li>`).join('')}</ul></div>
        <button class="btn btn--y apply"><span>投递申请</span><i>→</i></button>
      </div></div></div>
    </div>`).join('');
  $$('.job').forEach(job => {
    $('.job__head', job).addEventListener('click', () => job.classList.toggle('open'));
    $('.apply', job).addEventListener('click', () => {
      const j = C.careers[+job.dataset.i];
      openModal(`<p class="mono">CAREERS · ${j.dept}</p><h3>${j.title}</h3>
        <p>感谢你对终末地工业的关注。该岗位的申请需通过帝江号人力资源事务部的认证终端提交，并完成综合体检测试与人事访谈。</p>
        <p class="mono">提示：人事访谈的平均耗时约为三个标准时。请提前准备好你的“动机陈述”。</p>`);
    });
  });

  /* ---------------- contact ---------------- */
  $('#offices').innerHTML = C.offices.map(o =>
    `<div class="office"><span class="mono">${o.en}</span><b>${o.name}</b><p>${o.text}</p></div>`).join('');

  /* ---------------- modal ---------------- */
  const modal = $('#modal');
  function openModal(html, kind = '') {
    $('#modalBody').innerHTML = html;
    modal.className = 'modal open' + (kind ? ' modal--' + kind : '');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    $$('video', modal).forEach(v => v.pause());
    modelToken = null;
    if (disposeModel) { disposeModel(); disposeModel = null; }
    modal.className = 'modal';
    modal.setAttribute('aria-hidden', 'true');
    $('#modalBody').innerHTML = '';
  }
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closeDrawer(); } });

  $('#langBtn').addEventListener('click', () => openModal(`
    <p class="mono">LANGUAGE</p><h3>English version</h3>
    <p>The English edition of this site is being prepared by the Endfield Industries Communications Office.</p>`));

  /* ---------------- reveal ---------------- */
  $$('.block__head, .about, .solutions, .org, .people, .partners, .news, .careers, .offices').forEach(el => el.classList.add('reveal'));
  const rv = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); }
  }), { threshold: 0.06 });
  $$('.reveal').forEach(el => rv.observe(el));
})();
