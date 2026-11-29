// RELAY-00 页面：信号灯、日志片段、应答与提示。解密逻辑在 js/relay-core.js。
(() => {
  const R = window.RELAY;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 第 1 关题面是公开的；之后的题面都在密文里
  const FIRST = {
    prompt: '中继正在重复一个词。把它回传给中继，证明你不是自动程序。',
    hints: ['看那盏灯：有时亮得短，有时亮得长，有时停得久一点。', '这是摩尔斯电码。短亮是点，长亮是划；字母之间停顿较长，整个词结束后会停得最久，然后重来。']
  };
  const FRAGMENTS = 4;

  /* ---------------- 状态栏 ---------------- */
  const LOST = Date.UTC(2021, 10, 29, 14, 7); // 中央基地信号消失
  const tick = () => {
    const now = new Date();
    $('#clock').textContent = now.toISOString().slice(11, 19) + ' UTC';
    $('#days').textContent = Math.floor((now - LOST) / 864e5);
  };
  tick(); setInterval(tick, 1000);

  /* ---------------- 信号灯：摩尔斯 ---------------- */
  const MORSE = '. -.-. .... ---'; // 不要直接告诉玩家这是什么
  const UNIT = 230;
  const lamp = $('#lamp');
  let beaconOn = false, audio = null, gain = null;

  const seq = [];
  MORSE.split(' ').forEach((ch, ci, all) => {
    [...ch].forEach((s, si) => {
      seq.push([1, s === '.' ? 1 : 3]);
      if (si < ch.length - 1) seq.push([0, 1]);
    });
    seq.push([0, ci < all.length - 1 ? 3 : 10]);
  });
  async function runBeacon() {
    beaconOn = true;
    while (beaconOn) {
      for (const [on, units] of seq) {
        if (!beaconOn) break;
        lamp.classList.toggle('on', !!on);
        if (gain) gain.gain.setTargetAtTime(on ? 0.12 : 0, audio.currentTime, 0.004);
        await sleep(units * UNIT);
      }
    }
    lamp.classList.remove('on');
    if (gain) gain.gain.setTargetAtTime(0, audio.currentTime, 0.004);
  }
  function stopBeacon(label) {
    beaconOn = false;
    lamp.classList.add('steady');
    $('#signalState').textContent = label;
    $('#beaconLine').textContent = '信号已应答。中继转为日志回放。';
    $('#audioBtn').hidden = true;
  }
  $('#audioBtn').addEventListener('click', e => {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { e.currentTarget.textContent = '此浏览器不支持音频'; return; }
      audio = new AC();
      const osc = audio.createOscillator();
      gain = audio.createGain();
      osc.frequency.value = 620;
      gain.gain.value = 0;
      osc.connect(gain).connect(audio.destination);
      osc.start();
      e.currentTarget.textContent = '■ 关闭监听音频';
    } else if (audio.state === 'running') {
      audio.suspend(); e.currentTarget.textContent = '▶ 开启监听音频';
    } else {
      audio.resume(); e.currentTarget.textContent = '■ 关闭监听音频';
    }
  });

  /* ---------------- 日志片段 ---------------- */
  async function type(el, text, speed) {
    if (reduced || !speed) { el.textContent = text; return; }
    el.classList.add('cursor');
    for (let i = 1; i <= text.length; i++) {
      el.textContent = text.slice(0, i);
      await sleep(speed);
    }
    el.classList.remove('cursor');
  }

  async function renderPayload(p, animate) {
    const sp = animate ? 18 : 0;
    const box = document.createElement('article');
    $('#log').append(box);
    if (p.fragment) {
      const f = p.fragment;
      box.className = 'frag';
      box.innerHTML = `<p class="frag__head">FRAGMENT ${f.no} / 0${FRAGMENTS} · ${esc(f.time)} · <b>${esc(f.title)}</b></p><ul class="frag__lines"></ul><div class="frag__echo"></div>`;
      for (const l of f.lines) { const li = document.createElement('li'); box.children[1].append(li); await type(li, l, sp); }
      for (const l of f.echo) { const el = document.createElement('p'); box.children[2].append(el); await type(el, l, sp * 1.6); }
    } else if (p.ending) {
      const e = p.ending;
      box.className = 'frag frag--end';
      box.innerHTML = `<p class="frag__head">TRANSMISSION END</p><ul class="frag__lines"></ul><div class="frag__echo"></div>`;
      for (const l of e.lines) { const li = document.createElement('li'); box.children[1].append(li); await type(li, l, sp * 2); }
      for (const l of e.echo) { const el = document.createElement('p'); box.children[2].append(el); await type(el, l, sp * 1.6); }
      box.insertAdjacentHTML('beforeend', `<span class="badge">${esc(e.badge)}</span>`);
    }
  }

  /* ---------------- 应答与提示 ---------------- */
  let hints = [], shown = 0;
  function setPrompt() {
    const ps = R.state.payloads, last = ps[ps.length - 1];
    const fb = $('#feedback');
    fb.textContent = ''; fb.className = 'prompt__fb';
    $('#progress').textContent = `片段 ${Math.min(ps.length, FRAGMENTS)} / ${FRAGMENTS}`;
    if (last && last.ending) {
      $('#prompt').hidden = true;
      const sealed = last.ending.badge.includes('守密');
      $('#relayState').textContent = sealed ? '● 已停止广播' : '● 广播中 · 已同步至帝江号';
      $('#relayState').className = sealed ? 'bad' : 'ok';
      $('.relay').classList.toggle('dark', sealed);
      return;
    }
    const next = last ? last.next : FIRST;
    $('#prompt').hidden = false;
    $('#promptText').textContent = next.prompt;
    $('#answer').placeholder = next.final ? '公开 / 封存' : '输入应答';
    $('#promptMedia').innerHTML = next.media
      ? `<audio controls preload="none" src="${esc(next.media.src)}"></audio><a href="${esc(next.media.src)}" download>↓ 下载录音（${esc(next.media.label)}）</a>`
      : '';
    hints = next.hints || []; shown = 0;
    $('#hintList').innerHTML = '';
    $('#hintBtn').hidden = !hints.length;
    $('#hintBtn').disabled = false;
    $('#hintBtn').textContent = `请求提示（0 / ${hints.length}）`;
  }
  $('#hintBtn').addEventListener('click', e => {
    if (shown >= hints.length) return;
    $('#hintList').insertAdjacentHTML('beforeend', `<li>${esc(hints[shown++])}</li>`);
    e.currentTarget.textContent = `请求提示（${shown} / ${hints.length}）`;
    e.currentTarget.disabled = shown >= hints.length;
  });

  let busy = false;
  $('#answerForm').addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    const input = $('#answer'), fb = $('#feedback'), btn = e.submitter || $('#answerForm button');
    if (!R.norm(input.value)) return;
    busy = true; btn.disabled = true;
    fb.className = 'prompt__fb'; fb.textContent = '> 校验应答 ……';
    const [p] = await Promise.all([R.attempt(input.value), sleep(500)]);
    busy = false; btn.disabled = false;
    if (!p) {
      fb.className = 'prompt__fb bad';
      fb.textContent = '> 应答无效。中继继续等待。';
      input.select();
      return;
    }
    input.value = '';
    fb.textContent = '> 应答已接受 · 正在解码下一段日志 ……';
    if (R.state.payloads.length === 1) stopBeacon('ACKNOWLEDGED');
    $('#prompt').hidden = true;
    await renderPayload(p, true);
    setPrompt();
    if (!$('#prompt').hidden) $('#answer').focus();
  });

  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('清除这台设备上的中继记录？所有已解开的日志都需要重新应答。')) return;
    R.reset();
    location.reload();
  });

  /* ---------------- 启动 ---------------- */
  (async () => {
    if (!R.state.supported) {
      $('#promptText').textContent = '此连接无法建立加密信道。请使用较新的浏览器，并通过 https 访问本页。';
      $('#answerForm').hidden = $('#hintBtn').hidden = true;
      return;
    }
    $('#promptText').textContent = '> 正在同步本机记录 ……';
    await R.load();
    for (const p of R.state.payloads) await renderPayload(p, false);
    if (R.state.payloads.length) stopBeacon('ACKNOWLEDGED'); else runBeacon();
    setPrompt();
  })();
})();
