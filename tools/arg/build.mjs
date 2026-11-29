// 把 tools/arg/story.mjs 加密成 js/relay-data.js。用法：node tools/arg/build.mjs
// 加密方式与 js/relay-core.js 一致：PBKDF2-SHA256 → AES-GCM-256。
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import story from './story.mjs';

const { subtle } = globalThis.crypto;
const te = new TextEncoder();
const root = fileURLToPath(new URL('../../', import.meta.url));

export const norm = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const sha = async s => Buffer.from(await subtle.digest('SHA-256', te.encode(s))).toString('hex');
const b64 = u => Buffer.from(u).toString('base64');

async function derive(pass, salt, iterations) {
  const base = await subtle.importKey('raw', te.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256));
}
async function seal(raw, obj) {
  const key = await subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(obj)));
  return { iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}

const secretOf = async (n, branch = '') => (await sha(`${story.seed}|secret|${n}|${branch}`)).slice(0, 32);
const saltOf = async n => Buffer.from((await sha(`${story.seed}|salt|${n}`)).slice(0, 32), 'hex');

const out = { v: 1, iter: story.iterations, stages: [], overlays: [] };
const secrets = {}; // `${n}` 或 `${n}:${branch}` → secret

for (let i = 0; i < story.stages.length; i++) {
  const n = i + 1, st = story.stages[i];
  if (st.branches && n !== story.stages.length) throw new Error(`第 ${n} 关：只有最后一关可以分支`);
  const chain = n === 1 ? 'RELAY-00' : secrets[n - 1];
  const salt = await saltOf(n);
  const groups = st.branches || [{ id: '', accept: st.accept, payload: st.payload }];
  const locks = [];
  for (const g of groups) {
    const secret = await secretOf(n, g.id);
    secrets[g.id ? `${n}:${g.id}` : n] = secret;
    const payload = { ...g.payload, stage: n, secret };
    const seen = new Set();
    for (const a of g.accept) {
      const k = norm(a);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      locks.push(await seal(await derive(`${k}|${chain}`, salt, story.iterations), payload));
    }
  }
  // 打乱顺序，免得从锁的排列看出哪个是哪个分支
  locks.sort(() => Math.random() - 0.5);
  out.stages.push({ salt: salt.toString('hex'), locks });
}

for (const o of story.overlays) {
  const secret = secrets[o.branch ? `${o.stage}:${o.branch}` : o.stage] ?? secrets[`${o.stage}:${o.data.ending}`];
  if (!secret) throw new Error(`overlay ${o.id}：找不到第 ${o.stage} 关的 secret`);
  const raw = await derive(secret, te.encode('overlay|' + o.id), 2000);
  out.overlays.push({ id: o.id, stage: o.stage, ...(await seal(raw, o.data)) });
}

const js = `// 由 tools/arg/build.mjs 生成，请勿手改。RELAY-00 的加密内容，没有答案就无法解开。
window.RELAY_DATA = ${JSON.stringify(out)};
`;
writeFileSync(root + 'js/relay-data.js', js);
console.log(`js/relay-data.js: ${out.stages.length} 关, ${out.stages.reduce((a, s) => a + s.locks.length, 0)} 把锁, ${out.overlays.length} 个附加内容, ${js.length} 字节`);
