// 在 Node 里用 js/relay-core.js 走一遍完整流程，并核对书本密码。用法：node tools/arg/test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import story from './story.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok  ' : '  FAIL ') + msg); if (!ok) failed++; };

function boot() {
  const mem = new Map();
  const ctx = {
    crypto: globalThis.crypto, TextEncoder, TextDecoder, atob, btoa, console,
    localStorage: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) }
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ['js/terminal-data.js', 'js/relay-data.js', 'js/relay-core.js']) vm.runInContext(readFileSync(root + f, 'utf8'), ctx);
  return ctx;
}

// 书本密码：邮件里的坐标要能在档案库里读出第 3 关答案
{
  const w = boot();
  const mail = story.overlays.find(o => o.id === 'mail-blank').data;
  const chars = mail.ghost.filter(l => /^EF-/.test(l)).map(l => {
    const [code, seg, ch] = l.split('/').map(s => s.trim());
    const f = w.TERMINAL.files.find(x => x.code === code);
    const segs = [...f.body.matchAll(/\[\[\d\|([^\]]+)\]\]/g)].map(m => m[1]);
    return [...segs[+seg - 1]][+ch - 1];
  }).join('');
  check(chars === story.stages[2].accept[0], `书本密码读出「${chars}」`);
  const news = story.overlays.find(o => o.id === 'news-withdrawn').data;
  const acro = news.paras.map(p => p[0]).join('');
  check(acro === story.stages[1].accept[0], `藏头读出「${acro}」`);
}

for (const ending of ['公开', '封存']) {
  console.log(`结局：${ending}`);
  const w = boot();
  const R = w.RELAY;
  await R.load();
  check((await R.attempt('ECHX')) === null, '错误答案被拒绝');
  check((await R.attempt('它在醒来')) === null, '不能跳关');
  const answers = ['e c h o', '它在醒来', '回收队仍在', 'pt 4471', ending];
  for (const [i, a] of answers.entries()) {
    const p = await R.attempt(a);
    check(p && p.stage === i + 1, `第 ${i + 1} 关「${a}」`);
  }
  check(!!R.state.overlays['news-withdrawn'] && !!R.state.overlays['mail-blank'], '撤回通报与空白邮件已解开');
  const mine = ending === '公开' ? 'ending-open' : 'ending-seal', other = ending === '公开' ? 'ending-seal' : 'ending-open';
  check(!!R.state.overlays[mine] && !R.state.overlays[other], `只解开了 ${mine}`);
  // 重新载入页面后进度还在
  const keys = w.localStorage.getItem('ef-relay-00');
  const w2 = boot();
  w2.localStorage.setItem('ef-relay-00', keys);
  await w2.RELAY.load();
  check(w2.RELAY.state.payloads.length === 5 && !!w2.RELAY.state.overlays[mine], '刷新后恢复进度');
}

console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
process.exit(failed ? 1 : 0);
