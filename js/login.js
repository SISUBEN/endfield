// 员工终端演示登录：纯前端模拟，访问密钥不会被保存或发送到任何地方。
(() => {
  const S = window.SITE, C = window.CORP;
  const $ = (s, el = document) => el.querySelector(s);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const REMEMBER_KEY = 'ef-terminal-operator';
  const store = {
    get() { try { return localStorage.getItem(REMEMBER_KEY) || ''; } catch { return ''; } },
    set(v) { try { v ? localStorage.setItem(REMEMBER_KEY, v) : localStorage.removeItem(REMEMBER_KEY); } catch {} }
  };

  /* ---------------- visual side ---------------- */
  const reel = S.media.find(m => m.title.includes('宏山')) || S.media[0];
  $('.auth__visual').style.backgroundImage = `url("${reel.cover}")`;

  const statusLines = () => [
    ['NODE', 'DIJIANG-CORE-07'],
    ['ORBIT', 'GEOSTATIONARY · TALOS-II'],
    ['UTC', new Date().toISOString().slice(11, 19)],
    ['LINK', 'PROTOCOL NETWORK ONLINE']
  ];
  const renderStatus = () => { $('#authStatus').innerHTML = statusLines().map(([k, v]) => `<li>${k} <b>${v}</b></li>`).join(''); };
  renderStatus(); setInterval(renderStatus, 1000);

  /* ---------------- operator lookup ---------------- */
  const norm = s => s.trim().toLowerCase().replace(/\s+/g, '');
  const roster = Object.keys(C.staff).map(n => S.operators.find(o => o.n === n)).filter(Boolean);
  const findOp = code => roster.find(o => norm(o.n) === norm(code) || (o.en && norm(o.en) === norm(code)));
  $('#opNames').innerHTML = roster.map(o => `<option value="${o.n}">${o.en || ''}</option>`).join('');

  const locationOf = (o, group, title) => {
    if (title.includes('清波寨')) return '清波寨办事处';
    if (o.faction === '宏山科学院') return '武陵科学发展区';
    if (group === '外勤与驻地' || group === 'Z7行动组') return '四号谷地开拓区';
    return '帝江号';
  };
  const tasks = {
    管理层: ['审阅协议回收部门本周报告', '确认四号谷地供电网络扩建方案', '与宏山科学院联络武陵工业计划进度'],
    危机处理小组: ['开拓区锚点活动巡查', '护送集成工业设备运输队', '提交上次行动的伤亡与损耗报告'],
    Z7行动组: ['行动部署会（秋栗主持）', '四号谷地前进部署点侦察', '装备维护与补给领取'],
    特种技术部门: ['特种技术部门例行训练', '协助工程中心测试新设备', '更新个人档案与体检记录'],
    外勤与驻地: ['驻地物资盘点', '与当地联络人交接情报', '检查器械车辆保养状态'],
    合作派驻: ['与终末地对接人同步合作进度', '提交派驻期间工作简报', '参加跨机构协调会']
  };

  /* ---------------- views ---------------- */
  const views = ['viewLogin', 'viewAuth', 'viewDash'];
  const show = id => views.forEach(v => { $('#' + v).hidden = v !== id; });

  const form = $('#loginForm'), codeIn = $('#opCode'), keyIn = $('#opKey'), err = $('#loginError');
  const remembered = store.get();
  if (remembered) { codeIn.value = remembered; $('#remember').checked = true; }

  $('#toggleKey').addEventListener('click', e => {
    const showing = keyIn.type === 'text';
    keyIn.type = showing ? 'password' : 'text';
    e.currentTarget.textContent = showing ? '显示' : '隐藏';
  });

  function fail(msg, field) {
    err.textContent = msg;
    $$('.field').forEach(f => f.classList.remove('invalid'));
    field?.closest('.field').classList.add('invalid');
    form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
    field?.focus();
  }
  function $$(s) { return [...document.querySelectorAll(s)]; }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const code = codeIn.value, key = keyIn.value;
    keyIn.value = '';
    if (!code.trim()) return fail('请输入干员代号。', codeIn);
    const op = findOp(code);
    if (!op) return fail('该代号未在终末地人事档案中登记。', codeIn);
    if (!key) return fail('请输入访问密钥。', keyIn);
    err.textContent = '';
    $$('.field').forEach(f => f.classList.remove('invalid'));
    store.set($('#remember').checked ? op.n : '');
    authenticate(op);
  });

  $('#guestBtn').addEventListener('click', () => authenticate(null));

  async function authenticate(op) {
    show('viewAuth');
    const log = $('#authLog'), bar = $('#authBar');
    log.innerHTML = '';
    const lines = op ? [
      '&gt; CONNECT dijiang.intranet',
      '&gt; HANDSHAKE ............ OK',
      `&gt; LOOKUP OPERATOR <b>${op.en || op.n}</b>`,
      `<span class="dim">  record found · ${C.staff[op.n][0]}</span>`,
      '&gt; VERIFY ACCESS KEY ..... OK',
      '&gt; SYNC PROTOCOL NETWORK .. OK',
      '<b>ACCESS GRANTED.</b>'
    ] : [
      '&gt; CONNECT dijiang.intranet',
      '&gt; HANDSHAKE ............ OK',
      '&gt; GUEST SESSION REQUESTED',
      '<span class="dim">  scope limited to public records</span>',
      '<b>GUEST ACCESS GRANTED.</b>'
    ];
    for (let i = 0; i < lines.length; i++) {
      log.insertAdjacentHTML('beforeend', lines[i] + '<br>');
      bar.style.width = ((i + 1) / lines.length * 100) + '%';
      await sleep(260 + Math.random() * 220);
    }
    await sleep(400);
    applyRelay(await relayReady);
    renderDash(op);
    show('viewDash');
    document.body.classList.add('signed-in');
  }

  /* ---------------- terminal tabs ---------------- */
  const T = window.TERMINAL;

  /* ---------------- RELAY-00（ARG，见 tools/arg/README.md） ---------------- */
  console.log('%c[RELAY-00]%c 有人在读那份报告。\n想找到我，就去问那些不被允许进门的机器人。',
    'background:#fff000;color:#000;font-weight:bold;padding:2px 6px', 'color:#2fa84f;font-size:13px');
  const relayReady = window.RELAY ? window.RELAY.load().catch(() => null) : Promise.resolve(null);
  let relayApplied = false;
  // 把解开的加密内容并入终端：佩丽卡的空白邮件、结局的档案与邮件
  function applyRelay(st) {
    if (relayApplied || !st) return;
    relayApplied = true;
    const ov = st.overlays;
    if (ov['mail-blank']) T.mail.push(ov['mail-blank']);
    for (const id of ['ending-open', 'ending-seal']) {
      const e = ov[id];
      if (!e) continue;
      if (e.mail) T.mail.unshift(e.mail);
      if (e.file) T.files.unshift(e.file);
      if (e.sealFile) { const f = T.files.find(x => x.code === e.sealFile); if (f) f.seal = e.sealNote; }
    }
  }

  const esc =s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let session = null;

  $('#dashTabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]');
    if (b) showTab(b.dataset.tab);
  });
  function showTab(name) {
    $$('#dashTabs [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    $$('.dash__pane').forEach(p => { p.hidden = p.dataset.pane !== name; });
    $('#mailRead').hidden = $('#fileRead').hidden = true;
    $('#mailList').hidden = $('#fileList').hidden = false;
  }

  const mailFor = (name, group) => T.mail.filter(m => m.to.includes('*') || m.to.includes(group) || m.to.includes(name));
  function renderMail() {
    const list = session.mail;
    const unread = list.filter(m => !session.read.has(m.id)).length;
    $('#mailBadge').textContent = unread || '';
    $('#mailList').innerHTML = list.length ? list.map(m => `
      <li><button class="mail__item ${session.read.has(m.id) ? '' : 'unread'}" data-id="${m.id}">
        <span class="mail__from">${esc(m.sender)}<small class="mono">${esc(m.from)}</small></span>
        <span class="mail__subj">${esc(m.subject)}</span>
        <span class="mail__time mono">${m.time}</span>
      </button></li>`).join('') : '<li class="empty mono">收件箱为空 · 访客会话不接收内部邮件</li>';
  }
  $('#mailList').addEventListener('click', e => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    const m = T.mail.find(x => x.id === b.dataset.id);
    session.read.add(m.id);
    renderMail();
    $('#mailRead').innerHTML = `
      <button class="back mono" data-back>← 返回收件箱</button>
      <p class="mono">FROM ${esc(m.from)} · ${esc(m.sender)} · ${m.time}</p>
      <h3>${esc(m.subject)}</h3>
      ${m.body.map(p => `<p${m.ghost ? ' class="mail__void"' : ''}>${esc(p)}</p>`).join('')}
      ${(m.ghost || []).map(p => `<p class="ghost">${esc(p)}</p>`).join('')}`;
    $('#mailList').hidden = true;
    $('#mailRead').hidden = false;
  });
  $('#mailRead').addEventListener('click', e => {
    if (e.target.closest('[data-back]')) { $('#mailRead').hidden = true; $('#mailList').hidden = false; }
  });

  function renderBriefs(key) {
    $('#briefList').innerHTML = (T.briefs[key] || []).map(b => `
      <article class="brief">
        <header><span class="mono">${b.code}</span><b class="brief__status">${b.status}</b></header>
        <h3>${esc(b.title)}</h3>
        <dl><div><dt>地点</dt><dd>${esc(b.loc)}</dd></div><div><dt>优先级</dt><dd class="p-${b.priority}">${b.priority}</dd></div><div><dt>威胁</dt><dd>${esc(b.threat)}</dd></div></dl>
        <ol>${b.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ol>
      </article>`).join('');
  }

  // [[n|文字]] 需要 n 级权限；不足时涂黑，长度与原文一致
  const redact = (text, lvl) => esc(text).replace(/\[\[(\d)\|([^\]]+)\]\]/g, (_, n, t) => +n <= lvl
    ? `<mark class="declass" title="已解密 · Lv.${n}">${t}</mark>`
    : `<span class="redacted" title="权限不足 · 需要 ${T.levelNames[n] || 'Lv.' + n}">${'█'.repeat(t.length)}</span>`);

  function renderFiles() {
    const lvl = session.level;
    $('#filesHint').textContent = `当前权限 ${T.levelNames[lvl]} · 涂黑部分需要更高权限`;
    $('#fileList').innerHTML = T.files.map(f => {
      const locked = lvl < f.min;
      const hidden = (f.body.match(/\[\[(\d)\|/g) || []).filter(x => +x[2] > lvl).length;
      return `<li><button class="file ${locked ? 'locked' : ''}" data-code="${f.code}" ${locked ? 'disabled' : ''}>
        <span class="mono">${f.code}</span><b>${esc(f.title)}</b>
        <small class="mono">${locked ? `🔒 需要 ${T.levelNames[f.min]}` : hidden ? `${hidden} 处涂黑` : '完整可读'}</small>
      </button></li>`;
    }).join('');
  }
  $('#fileList').addEventListener('click', e => {
    const b = e.target.closest('[data-code]');
    if (!b || b.disabled) return;
    const f = T.files.find(x => x.code === b.dataset.code);
    $('#fileRead').innerHTML = `
      <button class="back mono" data-back>← 返回档案库</button>
      <p class="mono">${f.code} · CLASSIFIED · 读取权限 ${T.levelNames[session.level]}</p>
      <h3>${esc(f.title)}</h3>
      <p class="file__body">${redact(f.body, session.level)}</p>
      ${f.seal ? `<p class="file__seal mono">${esc(f.seal)}</p>` : ''}
      <p class="file__foot mono">${esc(f.foot || '本档案的访问已记录。')}</p>
      ${f.code === 'EF-ARC-0001' ? '<p class="file__relay mono" id="fileRelay"></p>' : ''}`;
    $('#fileList').hidden = true;
    $('#fileRead').hidden = false;
    if (f.code === 'EF-ARC-0001') relayTrace();
  });
  // ARG 入口线索：读事故报告时，访问记录被转发到一个未登记的节点
  async function relayTrace() {
    await sleep(2200);
    const el = $('#fileRelay');
    if (!el) return;
    const text = '▍访问记录已同步至 RELAY-00 · 节点未登记于帝江号协议网络';
    for (let i = 1; i <= text.length; i++) {
      if (!el.isConnected) return;
      el.textContent = text.slice(0, i);
      await sleep(28);
    }
    el.innerHTML = esc(text).replace('RELAY-00', '<b>RELAY-00</b>');
  }
  $('#fileRead').addEventListener('click', e => {
    if (e.target.closest('[data-back]')) { $('#fileRead').hidden = true; $('#fileList').hidden = false; }
  });

  function renderDash(op) {
    const group = op ? C.staff[op.n][0] : '访客';
    session = { level: op ? T.levels[group] : 0, mail: op ? mailFor(op.n, group) : [], read: new Set() };
    renderMail();
    renderBriefs(group);
    renderFiles();
    showTab('overview');
    if (op) {
      const [group, title] = C.staff[op.n];
      $('#dashAvatar').src = op.avatar;
      $('#dashAvatar').alt = op.n;
      $('#dashGroup').textContent = `${group.toUpperCase()} · ${op.cls} · ${op.elem}`;
      $('#dashName').textContent = op.n;
      $('#dashTitle').textContent = title;
      $('#dashClearance').textContent = T.levelNames[T.levels[group]];
      $('#dashLoc').textContent = locationOf(op, group, title);
      $('#dashTasks').innerHTML = tasks[group].map((t, i) => `<li class="${i === 0 ? 'done' : ''}">${t}</li>`).join('');
    } else {
      $('#dashAvatar').src = 'assets/endfield-industries.svg';
      $('#dashAvatar').alt = '';
      $('#dashGroup').textContent = 'GUEST SESSION';
      $('#dashName').textContent = '访客';
      $('#dashTitle').textContent = '仅可访问公开资料';
      $('#dashClearance').textContent = T.levelNames[0];
      $('#dashLoc').textContent = '外部节点';
      $('#dashTasks').innerHTML = ['浏览终末地工业公开资料', '查看开放岗位并准备“动机陈述”'].map(t => `<li>${t}</li>`).join('');
    }
    $('#dashBulletin').innerHTML = C.news.slice(0, 3).map(n => `<li><b>${n.tag}</b>${n.title}</li>`).join('');
  }

  $('#logoutBtn').addEventListener('click', () => {
    if (!$('#remember').checked) codeIn.value = '';
    session = null;
    document.body.classList.remove('signed-in');
    show('viewLogin');
    codeIn.focus();
  });

  /* ---------------- modal ---------------- */
  const modal = $('#modal');
  const openModal = html => { $('#modalBody').innerHTML = html; modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); };
  const closeModal = () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); };
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  $('#forgotBtn').addEventListener('click', () => openModal(`
    <p class="mono">ACCESS KEY RESET</p><h3>重置访问密钥</h3>
    <p>出于安全考虑，访问密钥无法在外部节点重置。请携带身份认证前往帝江号人力资源事务部，终末地人事助理马丁·马文·马伦会为你处理。</p>
    <p class="mono">提示：本页面为演示界面，任意非空密钥均可登录。</p>`));
})();
