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
  const notFound = (what, back, label) => {
    setHead(`未找到该${what}`, '链接可能已过期，或该内容已被撤回。');
    body.innerHTML = `<section class="block"><a class="btn btn--ink" href="${back}"><span>${label}</span><i>→</i></a></section>`;
  };

  /* ================= products ================= */
  if (page === 'products') {
    body.innerHTML = `
      <nav class="subnav mono" aria-label="产品目录">${C.solutions.map(s => `<a href="#${s.slug}">${s.code} · ${s.title}</a>`).join('')}</nav>
      ${C.solutions.map((s, i) => `
      <section class="product ${i % 2 ? 'product--dark' : ''}" id="${s.slug}">
        <div class="product__text">
          <p class="mono product__code">${pad(i + 1)} / ${s.code}</p>
          <h2>${s.title}</h2>
          <p class="product__en">${s.en}</p>
          <p class="product__lead">${s.lead}</p>
          <p>${s.text}</p>
          <ul class="product__points">${s.points.map(p => `<li>${p}</li>`).join('')}</ul>
          <button class="btn ${i % 2 ? 'btn--y' : 'btn--ink'}" data-model="${i}"><span>查看三维模型</span><i>▸</i></button>
        </div>
        <button class="product__visual" data-model="${i}" aria-label="查看${s.title}三维模型">
          <span class="product__glyph">${s.code}</span>
          <span class="mono">MODEL VIEWER ▸</span>
        </button>
      </section>`).join('')}
      <section class="block block--yellow cta">
        <h2>想在你的开拓区部署集成工业系统？</h2>
        <a class="btn btn--ink" href="index.html#contact"><span>联系我们</span><i>→</i></a>
      </section>`;
    $$('[data-model]').forEach(b => b.addEventListener('click', () => openModel(C.solutions[+b.dataset.model])));
    reveal('.product__text, .product__visual');
  }

  /* ================= news ================= */
  if (page === 'news') {
    // RELAY-00：解开第 1 关后，被撤回的通报会出现在列表末尾（内容是密文，见 js/relay-core.js）
    const relay = window.RELAY ? window.RELAY.load().catch(() => null) : Promise.resolve(null);
    relay.then(st => renderNews(st && st.overlays['news-withdrawn']));
  }
  function renderNews(withdrawn) {
    const news = withdrawn ? [...C.news, withdrawn] : C.news;
    const tags = ['全部', ...new Set(C.news.map(n => n.tag))];
    if (id) {
      const i = news.findIndex(n => n.no === id);
      if (i < 0) return notFound('新闻', 'news.html', '返回新闻中心');
      const n = news[i], prev = news[i - 1], next = news[i + 1];
      const isW = n === withdrawn;
      setHead(n.title, n.body, `<a href="news.html">新闻中心</a> / ${n.no}`);
      $('.page-hero').classList.add('page-hero--article');
      body.innerHTML = `
        <article class="article">
          <p class="article__meta mono"><span class="tag${isW ? ' tag--withdrawn' : ''}">${n.tag}</span> ${n.no} · 终末地工业 新闻办公室</p>
          ${n.paras.map(p => `<p>${esc(p)}</p>`).join('')}
          ${isW ? `<p class="article__withdrawn mono">${esc(n.withdrawn)}</p>` : ''}
          <p class="article__end mono">— END —<br>媒体垂询请通过帝江号协议通讯频段联系终末地官方发言人。</p>
          <nav class="article__nav">
            ${prev ? `<a href="news.html?id=${prev.no}"><small class="mono">← 上一篇</small>${prev.title}</a>` : '<span></span>'}
            ${next ? `<a href="news.html?id=${next.no}" class="next"><small class="mono">下一篇 →</small>${next.title}</a>` : '<span></span>'}
          </nav>
        </article>`;
      return;
    }
    body.innerHTML = `
      <section class="block">
        <div class="chips" id="newsTags">${tags.map((t, k) => `<button class="${k ? '' : 'active'}" data-t="${t}">${t}</button>`).join('')}</div>
        <ul class="newslist">${news.map(n => `
          <li data-t="${n.tag}"${n === withdrawn ? ' class="withdrawn"' : ''}><a href="news.html?id=${n.no}">
            <span class="newslist__meta"><span class="tag mono">${n.tag}</span><span class="mono">${n.no}</span></span>
            <span class="newslist__body"><b>${n.title}</b><span>${n.body}</span></span>
            <i>→</i></a></li>`).join('')}
        </ul>
      </section>
      <section class="block block--dark" id="films">
        <header class="block__head"><span class="block__no mono">FILMS</span><h2>企业影像</h2>
          <p class="block__desc">影像版权归鹰角网络所有，此处播放官方预览片段。</p></header>
        <div class="filmgrid">${S.media.map((m, i) => `
          <button class="film" data-i="${i}" style="background-image:url('${m.cover}')"><i>▶</i><span>${esc(m.title)}<small class="mono">${m.type} · ${m.date}</small></span></button>`).join('')}
        </div>
      </section>`;
    $$('#newsTags button').forEach(b => b.addEventListener('click', () => {
      $$('#newsTags button').forEach(x => x.classList.toggle('active', x === b));
      $$('.newslist li').forEach(li => li.hidden = b.dataset.t !== '全部' && li.dataset.t !== b.dataset.t);
    }));
    $$('.film').forEach(b => b.addEventListener('click', () => openFilm(S.media[+b.dataset.i])));
    reveal('.newslist, .filmgrid');
  }

  /* ================= careers ================= */
  if (page === 'careers') {
    const H = C.hiring;
    const process = `
      <section class="block block--gray">
        <header class="block__head"><span class="block__no mono">PROCESS</span><h2>招聘流程</h2></header>
        <ol class="steps">${H.steps.map((s, k) => `<li><span class="mono">${pad(k + 1)}</span><b>${s.t}</b><p>${s.d}</p></li>`).join('')}</ol>
      </section>`;
    if (id) {
      const j = C.careers.find(x => x.id === id);
      if (!j) return notFound('岗位', 'careers.html', '查看全部岗位');
      setHead(j.title, j.summary, `<a href="careers.html">加入我们</a> / ${j.title}`);
      body.innerHTML = `
        <section class="block jobdetail">
          <dl class="jobdetail__facts">
            <div><dt>部门</dt><dd>${j.dept}</dd></div><div><dt>地点</dt><dd>${j.loc}</dd></div><div><dt>类型</dt><dd>${j.type}</dd></div>
          </dl>
          <div class="jobdetail__cols">
            <div><h3>岗位职责</h3><ul class="ticks">${j.duties.map(d => `<li>${d}</li>`).join('')}</ul></div>
            <div><h3>任职要求</h3><ul class="ticks">${j.req.map(d => `<li>${d}</li>`).join('')}</ul></div>
            <div><h3>我们提供</h3><ul class="ticks">${H.perks.map(d => `<li>${d}</li>`).join('')}</ul></div>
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
        <div class="careers">${C.careers.map(j => `
          <div class="job" data-dept="${j.dept}" data-loc="${j.loc}">
            <a class="job__head" href="careers.html?id=${j.id}"><b>${j.title}</b><span>${j.dept}</span><span>${j.loc}</span><span>${j.type}</span><i>→</i></a>
          </div>`).join('')}
        </div>
      </section>
      <section class="block block--dark">
        <header class="block__head"><span class="block__no mono">BENEFITS</span><h2>我们提供</h2></header>
        <ul class="perks">${H.perks.map(p => `<li>${p}</li>`).join('')}</ul>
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
        <div class="term">&gt; RESOLVE ${esc(location.pathname)}<br>&gt; LOOKUP ............ <span class="err">NOT FOUND</span><br>${
          /relay/i.test(location.pathname)
            ? '&gt; NODE RELAY-00 ...... <span class="err">UNREGISTERED</span><br><span class="relayhint">&gt; 你要找的节点不叫这个名字。机器人知道它的完整地址。</span>'
            : '&gt; SUGGEST ROUTE ..... OK'}</div>
        <div class="lost__links">
          <a class="btn btn--y" href="index.html"><span>返回首页</span><i>→</i></a>
          <a class="btn btn--ink" href="products.html"><span>产品与技术</span><i>→</i></a>
          <a class="btn btn--ink" href="news.html"><span>新闻中心</span><i>→</i></a>
          <a class="btn btn--ink" href="careers.html"><span>加入我们</span><i>→</i></a>
        </div>
      </section>`;
  }

  function pad(n) { return String(n).padStart(2, '0'); }
})();
