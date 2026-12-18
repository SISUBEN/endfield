// 各页面共用的顶栏、导航、页脚与弹窗。页面里放 <div id="shellTop"></div> 与 <div id="shellBottom"></div>，
// 并在 <body data-page="..."> 写明当前页（home / products / news / careers / 404）。
window.EF = (() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const page = document.body.dataset.page || 'home';
  const home = page === 'home';
  const DISCORD = 'https://discord.gg/Xm66BY5gPT';
  const ix = n => String(n).padStart(2, '0');

  // 首页内的锚点在首页上直接滚动，在子页面上跳回首页
  const toHome = hash => (home ? '' : 'index.html') + hash;
  const links = [
    { href: toHome('#about'), label: '关于我们' },
    { href: 'products.html', label: '产品与技术', page: 'products' },
    { href: toHome('#organization'), label: '组织架构' },
    { href: toHome('#people'), label: '人员名录' },
    { href: toHome('#partners'), label: '合作伙伴' },
    { href: 'news.html', label: '新闻中心', page: 'news' },
    { href: 'careers.html', label: '加入我们', page: 'careers' }
  ];
  const brand = (extra = '') => `
    <a href="${home ? '#top' : 'index.html'}" class="brand ${extra}" aria-label="终末地工业 首页">
      <span class="brand__mark"><img src="assets/endfield-industries.svg" alt=""></span>
      <span class="brand__text"><b>终末地工业</b><small>ENDFIELD INDUSTRIES LTD.</small></span>
    </a>`;

  $('#shellTop').outerHTML = `
    <div class="utility mono">
      <span class="utility__left">
        <span class="utility__seg"><i class="ef-led"></i>帝江号协议网络</span>
        <span class="utility__seg"><b class="ok">ONLINE</b></span>
        <span class="utility__seg utility__code">EF-NET / CH.01</span>
      </span>
      <span class="utility__right">
        <span class="utility__seg utility__clock"><em>UTC</em><b id="utcClock">00:00:00</b></span>
        <button class="utility__seg lang" id="langBtn">中文 / EN</button>
        <a class="utility__seg discord-link" href="${DISCORD}" target="_blank" rel="noopener">DISCORD ↗</a>
        <a class="terminal" href="login.html">员工终端 ▸</a>
      </span>
    </div>
    <header class="nav" id="nav">
      ${brand()}
      <nav class="nav__links" id="navLinks">
        ${links.map((l, i) => `<a href="${l.href}"${l.page === page ? ' class="active" aria-current="page"' : ''}><i class="nav__ix" aria-hidden="true">${ix(i + 1)}</i>${l.label}</a>`).join('')}
        <a href="${toHome('#contact')}" class="nav__m"><i class="nav__ix" aria-hidden="true">${ix(links.length + 1)}</i>联系我们</a>
      </nav>
      <a href="${toHome('#contact')}" class="nav__cta">联系我们</a>
      <button class="burger" id="burger" aria-label="菜单" aria-expanded="false" aria-controls="navLinks"><i></i><i></i></button>
    </header>`;

  $('#shellBottom').outerHTML = `
    <footer class="footer">
      <div class="ef-hazard footer__hazard" aria-hidden="true"></div>
      <div class="footer__top">
        ${brand('brand--light')}
        <p class="footer__motto">在这片历尽沧桑，而又发生着崭新变化的大地上，该做出你的选择了。</p>
      </div>
      <p class="footer__word" aria-hidden="true">ENDFIELD INDUSTRIES</p>
      <div class="footer__cols">
        <div><h4><i>01</i>公司</h4><a href="${toHome('#about')}">关于我们</a><a href="${toHome('#organization')}">组织架构</a><a href="${toHome('#people')}">人员名录</a><a href="${toHome('#partners')}">合作伙伴</a></div>
        <div><h4><i>02</i>业务</h4><a href="products.html#aic">集成工业系统</a><a href="products.html#pcr">协议核心</a><a href="products.html#xrg">息壤工业</a><a href="products.html">全部产品</a></div>
        <div><h4><i>03</i>资讯</h4><a href="news.html">新闻中心</a><a href="news.html#films">企业影像</a><a href="careers.html">加入我们</a><a href="login.html">员工终端</a></div>
        <div><h4><i>04</i>站点</h4><a href="archive.html">塔卫二档案馆</a><a href="${DISCORD}" target="_blank" rel="noopener">Discord 社区 ↗</a><a href="https://wiki.biligame.com/zmd/" target="_blank" rel="noopener">BWIKI ↗</a><a href="https://endfield.hypergryph.com/" target="_blank" rel="noopener">游戏官网 ↗</a></div>
      </div>
      <div class="footer__legal mono">
        <span>© ENDFIELD INDUSTRIES LTD. · TALOS-II</span>
        <a class="footer__game" href="https://endfield.hypergryph.com/" target="_blank" rel="noopener" aria-label="明日方舟：终末地 游戏官网"><i class="footer__emblem"></i></a>
        <span class="footer__fan"><b class="ef-fan">UNOFFICIAL FAN SITE</b><span>本站为《明日方舟：终末地》同人创作的虚构企业网站，非官方，与上海鹰角网络科技有限公司无关。游戏设定、立绘与影像版权归鹰角网络所有。</span></span>
      </div>
      <div class="footer__base mono">
        <span>EF-WEB // END OF PAGE</span>
        <a href="#top">TOP ↑</a>
      </div>
    </footer>
    <div class="modal" id="modal" aria-hidden="true">
      <div class="modal__box modal__box--win">
        <div class="modal__bar" aria-hidden="true"><i class="ef-led ef-led--warn"></i><span>EF-SYS // DIALOG</span><i class="ef-barcode"></i></div>
        <button class="modal__close" id="modalClose" aria-label="关闭">✕</button>
        <div id="modalBody"></div>
      </div>
    </div>`;

  /* ---------------- clock & nav ---------------- */
  const tick = () => { $('#utcClock').textContent = new Date().toISOString().slice(11, 19); };
  tick(); setInterval(tick, 1000);

  const nav = $('#nav'), burger = $('#burger');
  const setMenu = open => { nav.classList.toggle('open', open); burger.classList.toggle('open', open); burger.setAttribute('aria-expanded', String(open)); };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('#navLinks a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 10), { passive: true });

  if (home) {
    // 旧版站点的锚点名
    const alias = { '#services': '#solutions', '#news': '#newsroom', '#team': '#people' };
    const target = alias[location.hash];
    if (target) {
      history.replaceState(null, '', target);
      addEventListener('load', () => $(target).scrollIntoView({ behavior: 'instant' }));
    }

    const navMap = new Map($$('#navLinks a').filter(a => a.getAttribute('href').startsWith('#')).map(a => [a.getAttribute('href').slice(1), a]));
    const spySecs = $$('section[id]');
    const spy = () => {
      const line = innerHeight * 0.35;
      const cur = spySecs.filter(s => s.getBoundingClientRect().top <= line).pop();
      navMap.forEach((a, id) => a.classList.toggle('active', !!cur && id === cur.id));
    };
    addEventListener('scroll', spy, { passive: true });
    spy();
  }

  /* ---------------- modal ---------------- */
  const modal = $('#modal');
  let onClose = null;
  function openModal(html, kind = '', close = null) {
    if (onClose) onClose();
    onClose = close;
    $('#modalBody').innerHTML = html;
    modal.className = 'modal open' + (kind ? ' modal--' + kind : '');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    $$('video', modal).forEach(v => v.pause());
    if (onClose) { onClose(); onClose = null; }
    modal.className = 'modal';
    modal.setAttribute('aria-hidden', 'true');
    $('#modalBody').innerHTML = '';
  }
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  $('#langBtn').addEventListener('click', () => openModal(`
    <p class="mono">LANGUAGE</p><h3>English version</h3>
    <p>The English edition of this site is being prepared by the Endfield Industries Communications Office.</p>`));

  /* ---------------- shared widgets ---------------- */
  // 三维模型查看器（模型代码见 js/models.js）
  async function openModel(s) {
    let dispose = null, alive = true;
    openModal(`<div class="viewer" id="viewer"><p class="viewer__status mono" id="viewerStatus">LOADING MODEL…</p></div>
      <div class="viewer__cap"><p class="mono">${s.code} · MODEL VIEWER · 示意模型</p><h3>${s.title}<small>${s.en}</small></h3><p>${s.text}</p>
      <p class="mono viewer__hint">拖动旋转 · 滚轮 / 双指缩放</p></div>`, 'model', () => { alive = false; if (dispose) dispose(); });
    try {
      await window.EFModels.load();
      if (!alive) return;
      dispose = window.EFModels.mount($('#viewer'), s.code);
      $('#viewerStatus').remove();
    } catch (e) {
      if (alive) $('#viewerStatus').textContent = '模型加载失败：需要网络连接与 WebGL 支持。';
    }
  }

  function openFilm(m) {
    openModal(`<video src="${m.preview}" poster="${m.cover}" controls autoplay playsinline></video>
      <div class="modal__cap"><span>${esc(m.title)} · ${m.date}</span><a class="mono" href="https://endfield.hypergryph.com/#information" target="_blank" rel="noopener">完整影像 ${m.len} ↗</a></div>`, 'video');
  }

  function applyModal(j) {
    openModal(`<p class="mono">CAREERS · ${esc(j.dept)}</p><h3>${esc(j.title)}</h3>
      <p>感谢你对终末地工业的关注。该岗位的申请需通过帝江号人力资源事务部的认证终端提交，并完成综合体检测试与人事访谈。</p>
      <p class="mono">提示：人事访谈的平均耗时约为三个标准时。请提前准备好你的“动机陈述”。</p>`);
  }

  function reveal(selector) {
    // 没有 IntersectionObserver 时不隐藏任何内容
    if (!('IntersectionObserver' in window)) return;
    $$(selector).forEach(el => el.classList.add('reveal'));
    // 保险：观察器若迟迟没有回调，已在视口内的内容直接显示
    setTimeout(() => $$('.reveal:not(.in)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) el.classList.add('in');
    }), 1200);
    const rv = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); }
    }), { threshold: 0.06 });
    $$('.reveal').forEach(el => rv.observe(el));
  }

  return { $, $$, esc, page, openModal, closeModal, openModel, openFilm, applyModal, reveal };
})();
