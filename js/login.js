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
  const video = $('#authVideo');
  video.poster = reel.cover;
  video.src = reel.preview;
  video.play().catch(() => {});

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

  const clearance = { 管理层: 'Ω · 最高权限', 危机处理小组: 'Lv.4 · 一线行动', Z7行动组: 'Lv.3 · 行动组', 特种技术部门: 'Lv.3 · 特种技术', 外勤与驻地: 'Lv.3 · 外勤', 合作派驻: 'Lv.2 · 合作访问' };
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
    renderDash(op);
    show('viewDash');
  }

  function renderDash(op) {
    if (op) {
      const [group, title] = C.staff[op.n];
      $('#dashAvatar').src = op.avatar;
      $('#dashAvatar').alt = op.n;
      $('#dashGroup').textContent = `${group.toUpperCase()} · ${op.cls} · ${op.elem}`;
      $('#dashName').textContent = op.n;
      $('#dashTitle').textContent = title;
      $('#dashClearance').textContent = clearance[group];
      $('#dashLoc').textContent = locationOf(op, group, title);
      $('#dashTasks').innerHTML = tasks[group].map((t, i) => `<li class="${i === 0 ? 'done' : ''}">${t}</li>`).join('');
    } else {
      $('#dashAvatar').src = 'assets/endfield-industries.svg';
      $('#dashAvatar').alt = '';
      $('#dashGroup').textContent = 'GUEST SESSION';
      $('#dashName').textContent = '访客';
      $('#dashTitle').textContent = '仅可访问公开资料';
      $('#dashClearance').textContent = 'Lv.0 · 访客';
      $('#dashLoc').textContent = '外部节点';
      $('#dashTasks').innerHTML = ['浏览终末地工业公开资料', '查看开放岗位并准备“动机陈述”'].map(t => `<li>${t}</li>`).join('');
    }
    $('#dashBulletin').innerHTML = C.news.slice(0, 3).map(n => `<li><b>${n.tag}</b>${n.title}</li>`).join('');
  }

  $('#logoutBtn').addEventListener('click', () => {
    if (!$('#remember').checked) codeIn.value = '';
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
