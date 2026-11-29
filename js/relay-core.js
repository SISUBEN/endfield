// RELAY-00 解密核心：校验应答、保存本地进度、解开插在其他页面里的附加内容。
// 依赖 js/relay-data.js。所有内容都是密文，只有答对才能推导出密钥（见 tools/arg/build.mjs）。
(() => {
  const D = window.RELAY_DATA;
  const subtle = window.crypto && window.crypto.subtle;
  const te = new TextEncoder(), td = new TextDecoder();
  const KEY = 'ef-relay-00';

  const norm = s => String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const hex = h => Uint8Array.from(h.match(/../g), b => parseInt(b, 16));
  const b64 = u => btoa(String.fromCharCode(...u));
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || { keys: [] }; } catch { return { keys: [] }; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} },
    clear() { try { localStorage.removeItem(KEY); } catch {} }
  };

  async function derive(pass, salt, iterations) {
    const base = await subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256));
  }
  async function open(raw, lock) {
    try {
      const key = await subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      const pt = await subtle.decrypt({ name: 'AES-GCM', iv: unb64(lock.iv) }, key, unb64(lock.ct));
      return JSON.parse(td.decode(pt));
    } catch { return null; }
  }
  async function unlockStage(n, raw) {
    for (const lock of D.stages[n].locks) {
      const p = await open(raw, lock);
      if (p) return p;
    }
    return null;
  }

  const state = { ready: false, supported: !!(subtle && D), payloads: [], overlays: {} };

  async function refreshOverlays() {
    state.overlays = {};
    for (const o of D.overlays) {
      const p = state.payloads[o.stage - 1];
      if (!p) continue;
      const data = await open(await derive(p.secret, te.encode('overlay|' + o.id), 2000), o);
      if (data) state.overlays[o.id] = data;
    }
  }

  let loading = null;
  function load() {
    if (loading) return loading;
    loading = (async () => {
      if (!state.supported) { state.ready = true; return state; }
      const saved = store.get(), good = [];
      for (let i = 0; i < saved.keys.length && i < D.stages.length; i++) {
        const raw = unb64(saved.keys[i]);
        const p = await unlockStage(i, raw);
        if (!p) break; // 内容重新生成过，之后的进度作废
        state.payloads.push(p);
        good.push(saved.keys[i]);
      }
      if (good.length !== saved.keys.length) store.set({ keys: good });
      await refreshOverlays();
      state.ready = true;
      return state;
    })();
    return loading;
  }

  // 返回解开的 payload；答错返回 null
  async function attempt(input) {
    await load();
    const n = state.payloads.length;
    if (!state.supported || n >= D.stages.length) return null;
    const k = norm(input);
    if (!k) return null;
    const chain = n ? state.payloads[n - 1].secret : 'RELAY-00';
    const raw = await derive(`${k}|${chain}`, hex(D.stages[n].salt), D.iter);
    const p = await unlockStage(n, raw);
    if (!p) return null;
    state.payloads.push(p);
    const saved = store.get();
    saved.keys = saved.keys.slice(0, n).concat(b64(raw));
    store.set(saved);
    await refreshOverlays();
    return p;
  }

  function reset() {
    store.clear();
    state.payloads = [];
    state.overlays = {};
  }

  window.RELAY = { norm, load, attempt, reset, state, total: D ? D.stages.length : 0 };
})();
