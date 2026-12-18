// 子页面：products.html / news.html / careers.html / 404.html。
// 新闻与岗位的详情页通过 ?id= 参数切换，例如 news.html?id=EF-PR-0142、careers.html?id=field-operator。
(() => {
  const S = window.SITE, C = window.CORP;
  const { $, $$, esc, page, openModel, openFilm, applyModal, reveal } = window.EF;
  const body = $('#pageBody');
  const id = new URLSearchParams(location.search).get('id');
  const setHead = (title, lead, crumbHtml) => {
    $('#pageTitle').textContent = title;
    $('#pageLead').textContent = lead;
    if (crumbHtml) $('#crumb').innerHTML = crumbHtml;
    document.title = `${title} · 终末地工业`;
  };
  // 页头右侧的编号读数与紧凑版页头（详情页用）
  const SEP = '<i class="crumbs__sep" aria-hidden="true">/</i>';
  const setRef = ref => { const el = $('#heroRef'); if (el) el.textContent = ref; };
  const compact = () => $('.page-hero').classList.add('page-hero--compact');
  const notFound = (what, back, label) => {
    setHead(`未找到该${what}`, '链接可能已过期，或该内容已被撤回。');
    compact(); setRef('NOT FOUND');
    body.innerHTML = `<section class="block"><a class="btn btn--ink" href="${back}"><span>${label}</span><i>→</i></a></section>`;
  };

  /* ================= products ================= */
  if (page === 'products') {
    const total = pad(C.solutions.length);
    body.innerHTML = `
      <nav class="subnav mono" aria-label="产品目录">${C.solutions.map((s, i) => `<a href="#${s.slug}"><i>${pad(i + 1)}</i><b>${s.code}</b><span>${s.title}</span></a>`).join('')}</nav>
      ${C.solutions.map((s, i) => `
      <section class="product ${i % 2 ? 'product--dark' : ''}" id="${s.slug}">
        <div class="product__text">
          <span class="product__ghost" aria-hidden="true">${pad(i + 1)}</span>
          <header class="product__head">
            <p class="mono product__code"><b>${pad(i + 1)}</b><span>/ ${total}</span><span class="product__badge">${s.code}</span><span class="product__sec">SEC.${pad(i + 1)}</span></p>
            <h2>${s.title}</h2>
            <p class="product__en">${s.en}</p>
          </header>
          <p class="product__lead">${s.lead}</p>
          <p>${s.text}</p>
          <ul class="product__points">${s.points.map((p, k) => `<li><i aria-hidden="true">${pad(k + 1)}</i><span>${p}</span></li>`).join('')}</ul>
          <button class="btn ${i % 2 ? 'btn--y' : 'btn--ink'}" data-model="${i}"><span>查看三维模型</span><i>▸</i></button>
        </div>
        <button class="product__visual ef-sweep" data-model="${i}" aria-label="查看${s.title}三维模型">
          <span class="product__frame ef-frame" aria-hidden="true"></span>
          <span class="product__cross" aria-hidden="true"></span>
          <span class="product__dim" aria-hidden="true"></span>
          <span class="product__lbl product__lbl--tl" aria-hidden="true">FIG.${pad(i + 1)} / ${s.code}</span>
          <span class="product__lbl product__lbl--tr" aria-hidden="true">REF EF-${s.code}-${pad(i + 1)}</span>
          <span class="product__lbl product__lbl--bl" aria-hidden="true">3D / WEBGL</span>
          <span class="product__glyph">${s.code}</span>
          <span class="mono product__hint">MODEL VIEWER ▸</span>
        </button>
      </section>`).join('')}
      <section class="block block--yellow cta">
        <h2>想在你的开拓区部署集成工业系统？</h2>
        <a class="btn btn--ink" href="index.html#contact"><span>联系我们</span><i>→</i></a>
      </section>`;
    $$('[data-model]').forEach(b => b.addEventListener('click', () => openModel(C.solutions[+b.dataset.model])));
    reveal('.product__text, .product__visual');
    // 目录标签随滚动高亮当前产品
    const subnav = $('.subnav'), tabs = $$('.subnav a'), secs = $$('.product');
    const spy = () => {
      const line = innerHeight * 0.4;
      let cur = 0;
      secs.forEach((sec, k) => { if (sec.getBoundingClientRect().top <= line) cur = k; });
      tabs.forEach((a, k) => {
        const on = k === cur;
        if (on && !a.classList.contains('active')) subnav.scrollLeft = Math.max(0, a.offsetLeft - 16);
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', spy, { passive: true });
    spy();
  }

  /* ================= news ================= */
  if (page === 'news') {
    const tags = ['全部', ...new Set(C.news.map(n => n.tag))];
    if (id) {
      const i = C.news.findIndex(n => n.no === id);
      if (i < 0) return notFound('新闻', 'news.html', '返回新闻中心');
      const n = C.news[i], prev = C.news[i - 1], next = C.news[i + 1];
      setHead(n.title, n.body, `<a href="news.html">新闻中心</a>${SEP}<span>${n.no}</span>`);
      $('.page-hero').classList.add('page-hero--article');
      compact(); setRef(n.no);
      body.innerHTML = `
        <article class="article">
          <header class="article__head">
            <p class="article__bar mono" aria-hidden="true"><span>DOC ${n.no}</span><span>PARAS ${pad(n.paras.length)}</span><span>${pad(i + 1)} / ${pad(C.news.length)}</span></p>
            <p class="article__meta mono"><span class="tag ef-tag">${n.tag}</span><span>${n.no}</span><span>终末地工业 新闻办公室</span></p>
          </header>
          ${n.paras.map(p => `<p>${p}</p>`).join('')}
          <p class="article__end mono"><span class="article__endmark">— END —</span>媒体垂询请通过帝江号协议通讯频段联系终末地官方发言人。</p>
          <nav class="article__nav">
            ${prev ? `<a href="news.html?id=${prev.no}"><small class="mono">← 上一篇</small><b>${prev.title}</b><em class="mono">${prev.no}</em></a>` : '<span class="article__nav-empty" aria-hidden="true">— —</span>'}
            ${next ? `<a href="news.html?id=${next.no}" class="next"><small class="mono">下一篇 →</small><b>${next.title}</b><em class="mono">${next.no}</em></a>` : '<span class="article__nav-empty" aria-hidden="true">— —</span>'}
          </nav>
        </article>`;
      return;
    }
    body.innerHTML = `
      <section class="block">
        <div class="newsbar">
          <div class="chips" id="newsTags">${tags.map((t, k) => `<button class="${k ? '' : 'active'}" data-t="${t}" aria-pressed="${k ? 'false' : 'true'}"><span>${t}</span><i aria-hidden="true">${pad(k ? C.news.filter(n => n.tag === t).length : C.news.length)}</i></button>`).join('')}</div>
          <p class="newsbar__count mono" aria-hidden="true">LOG <b id="newsCount">${pad(C.news.length)}</b> / ${pad(C.news.length)}</p>
        </div>
        <p class="newslist__cap mono" aria-hidden="true"><span>NO.</span><span>CLASS / REF</span><span>ENTRY</span><span>OPEN</span></p>
        <ul class="newslist">${C.news.map((n, k) => `
          <li data-t="${n.tag}"><a href="news.html?id=${n.no}">
            <em class="newslist__idx mono" aria-hidden="true">${String(k + 1).padStart(3, '0')}</em>
            <span class="newslist__meta"><span class="tag ef-tag mono">${n.tag}</span><span class="mono">${n.no}</span></span>
            <span class="newslist__body"><b>${n.title}</b><span>${n.body}</span></span>
            <i>→</i></a></li>`).join('')}
        </ul>
      </section>
      <section class="block block--dark" id="films">
        <header class="block__head"><span class="block__no mono">FILMS</span><h2>企业影像</h2>
          <p class="block__desc">影像版权归鹰角网络所有，此处播放官方预览片段。</p></header>
        <div class="filmgrid">${S.media.map((m, i) => `
          <button class="filmtile" data-i="${i}" style="background-image:url('${m.cover}')"><i>▶</i><b class="filmtile__no mono" aria-hidden="true">REEL ${pad(i + 1)}</b><em class="filmtile__len mono">${m.len}</em><span>${esc(m.title)}<small class="mono">${m.type} · ${m.date}</small></span></button>`).join('')}
        </div>
      </section>`;
    $$('#newsTags button').forEach(b => b.addEventListener('click', () => {
      $$('#newsTags button').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
      $$('.newslist li').forEach(li => li.hidden = b.dataset.t !== '全部' && li.dataset.t !== b.dataset.t);
      $('#newsCount').textContent = pad($$('.newslist li').filter(li => !li.hidden).length);
    }));
    $$('.filmtile').forEach(b => b.addEventListener('click', () => openFilm(S.media[+b.dataset.i])));
    reveal('.newslist, .filmgrid');
  }

  /* ================= careers ================= */
  if (page === 'careers') {
    const H = C.hiring;
    const process = `
      <section class="block block--gray">
        <header class="block__head"><span class="block__no mono">PROCESS</span><h2>招聘流程</h2></header>
        <ol class="steps">${H.steps.map((s, k) => `<li><span class="mono">${pad(k + 1)}</span><em class="steps__tag" aria-hidden="true">STEP ${pad(k + 1)} / ${pad(H.steps.length)}</em><b>${s.t}</b><p>${s.d}</p></li>`).join('')}</ol>
      </section>`;
    if (id) {
      const j = C.careers.find(x => x.id === id);
      if (!j) return notFound('岗位', 'careers.html', '查看全部岗位');
      setHead(j.title, j.summary, `<a href="careers.html">加入我们</a>${SEP}<span>${j.title}</span>`);
      compact(); setRef(j.id.toUpperCase());
      body.innerHTML = `
        <section class="block jobdetail">
          <dl class="jobdetail__facts">
            <div><dt>部门</dt><dd>${j.dept}</dd></div><div><dt>地点</dt><dd>${j.loc}</dd></div><div><dt>类型</dt><dd>${j.type}</dd></div><div class="jobdetail__ref"><dt class="mono">REF</dt><dd class="mono">${esc(j.id.toUpperCase())}</dd></div>
          </dl>
          <div class="jobdetail__cols">
            <div><h3><i class="mono" aria-hidden="true">A</i>岗位职责</h3><ul class="ticks">${j.duties.map(d => `<li>${d}</li>`).join('')}</ul></div>
            <div><h3><i class="mono" aria-hidden="true">B</i>任职要求</h3><ul class="ticks">${j.req.map(d => `<li>${d}</li>`).join('')}</ul></div>
            <div><h3><i class="mono" aria-hidden="true">C</i>我们提供</h3><ul class="ticks">${H.perks.map(d => `<li>${d}</li>`).join('')}</ul></div>
          </div>
          <div class="jobdetail__actions">
            <button class="btn btn--y" id="applyBtn"><span>投递申请</span><i>→</i></button>
            <a class="btn btn--ink" href="careers.html"><span>查看其他岗位</span><i>→</i></a>
          </div>
        </section>${process}`;
      $('#applyBtn').addEventListener('click', () => applyModal(j));
      return;
    }
    const depts = ['全部部门', ...new Set(C.careers.map(j => j.dept))];
    const locs = ['全部地点', ...new Set(C.careers.map(j => j.loc))];
    body.innerHTML = `
      <section class="block">
        <div class="jobfilter">
          <label><span class="mono">部门</span><select id="fDept">${depts.map(d => `<option>${d}</option>`).join('')}</select></label>
          <label><span class="mono">地点</span><select id="fLoc">${locs.map(d => `<option>${d}</option>`).join('')}</select></label>
          <span class="mono jobfilter__count" id="jobCount"></span>
        </div>
        <p class="joblist__cap mono" aria-hidden="true"><span>NO.</span><span>POSITION</span><span class="joblist__capmeta"><span>DEPT</span><span>LOC</span><span>TYPE</span></span><span>OPEN</span></p>
        <div class="joblist">${C.careers.map((j, k) => `
          <div class="job" data-dept="${j.dept}" data-loc="${j.loc}">
            <a class="jobrec" href="careers.html?id=${j.id}"><em class="jobrec__no mono" aria-hidden="true">${pad(k + 1)}</em><b>${j.title}</b><span class="jobrec__meta"><span>${j.dept}</span><span>${j.loc}</span><span>${j.type}</span></span><i>→</i></a>
          </div>`).join('')}
        </div>
      </section>
      <section class="block block--dark">
        <header class="block__head"><span class="block__no mono">BENEFITS</span><h2>我们提供</h2></header>
        <ul class="perks">${H.perks.map((p, k) => `<li><i class="mono" aria-hidden="true">B-${pad(k + 1)}</i><span>${p}</span></li>`).join('')}</ul>
      </section>${process}`;
    const filter = () => {
      const d = $('#fDept').value, l = $('#fLoc').value;
      let n = 0;
      $$('.job').forEach(j => {
        const show = (d === depts[0] || j.dataset.dept === d) && (l === locs[0] || j.dataset.loc === l);
        j.hidden = !show; n += show;
      });
      $('#jobCount').textContent = `${n} 个开放岗位`;
    };
    $('#fDept').addEventListener('change', filter);
    $('#fLoc').addEventListener('change', filter);
    filter();
  }

  /* ================= 404 ================= */
  if (page === '404') {
    body.innerHTML = `
      <section class="block lost">
        <div class="lost__panel">
          <p class="lost__bar mono" aria-hidden="true"><span><i class="ef-led ef-led--alert"></i>ROUTE RESOLVER</span><span>TTY 01</span></p>
          <div class="term">&gt; RESOLVE ${esc(location.pathname)}<br>&gt; LOOKUP ............ <span class="err">NOT FOUND</span><br>&gt; SUGGEST ROUTE ..... OK<br>&gt; <span class="ef-caret"></span></div>
          <div class="lost__links">
            <a class="btn btn--y" href="index.html"><span>返回首页</span><i>→</i></a>
            <a class="btn btn--ink" href="products.html"><span>产品与技术</span><i>→</i></a>
            <a class="btn btn--ink" href="news.html"><span>新闻中心</span><i>→</i></a>
            <a class="btn btn--ink" href="careers.html"><span>加入我们</span><i>→</i></a>
          </div>
        </div>
        <div class="lost__scope" aria-hidden="true">
          <span class="lost__frame ef-frame"></span>
          <span class="lost__lbl lost__lbl--tl">CH.01 / CARRIER</span>
          <span class="lost__lbl lost__lbl--tr">ERR 404</span>
          <span class="lost__trace"></span>
          <span class="lost__stamp">NO SIGNAL</span>
          <span class="lost__lbl lost__lbl--bl">0.00 DB</span>
          <span class="lost__hazard"></span>
        </div>
      </section>`;
  }

  function pad(n) { return String(n).padStart(2, '0'); }
})();
