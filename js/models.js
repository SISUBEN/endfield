// 业务与技术：程序化生成的三维展示模型（Three.js，首次点击时按需加载）。
// 模型为依据设定绘制的示意造型，非游戏内原始模型。
window.EFModels = (() => {
  const THREE_URL = 'js/vendor/three.r128.min.js'; // three.js r128 (MIT)
  let loading = null;
  const load = () => window.THREE ? Promise.resolve() : (loading = loading || new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = THREE_URL; s.async = true;
    s.onload = res;
    s.onerror = () => { loading = null; s.remove(); rej(new Error('three.js failed to load')); };
    document.head.appendChild(s);
  }));

  /* ---------------- shared building kit ---------------- */
  function kit(T) {
    const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .6, metalness: .2, ...o });
    const glow = (color, i = 1.2) => new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: .4 });
    const M = {
      shell: std(0xd6d6ce, { roughness: .5 }),
      shell2: std(0xa9a9a2),
      dark: std(0x2a2a2a, { metalness: .4 }),
      steel: std(0x6c6c66, { metalness: .6, roughness: .4 }),
      belt: std(0x1c1c1c, { roughness: .9 }),
      y: glow(0xfff000, .35),
      yGlow: glow(0xffd400, 1.4),
      raw: glow(0x7fd0ff, .8),
      ore: glow(0xfff000, .9),
      glow
    };
    const edgeMat = new T.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: .5 });
    const add = (p, geo, mat, x = 0, y = 0, z = 0, edges = true) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (edges) m.add(new T.LineSegments(new T.EdgesGeometry(geo, 30), edgeMat));
      p.add(m);
      return m;
    };
    const box = (p, w, h, d, mat, x, y, z, e) => add(p, new T.BoxGeometry(w, h, d), mat, x, y, z, e);
    const cyl = (p, rt, rb, h, mat, x, y, z, seg = 24, e) => add(p, new T.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, e);

    // 直线传送带（沿 x 或 z），带两侧黄色护栏
    const belt = (p, [x1, z1], [x2, z2], w = .5) => {
      const len = Math.hypot(x2 - x1, z2 - z1), along = x1 !== x2;
      const g = new T.Group();
      g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
      if (!along) g.rotation.y = Math.PI / 2;
      box(g, len + w, .14, w, M.belt, 0, .07, 0);
      box(g, len + w, .06, .05, M.y, 0, .17, w / 2, false);
      box(g, len + w, .06, .05, M.y, 0, .17, -w / 2, false);
      p.add(g);
      return g;
    };

    // 折线路径：t ∈ [0,1) → 坐标
    const path = pts => {
      const segs = [];
      let total = 0;
      for (let i = 1; i < pts.length; i++) {
        const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        segs.push([pts[i - 1], pts[i], total, l]); total += l;
      }
      return t => {
        const d = (((t % 1) + 1) % 1) * total;
        const [a, b, s, l] = segs.find(([, , s, l]) => d <= s + l) || segs[segs.length - 1];
        const k = l ? (d - s) / l : 0;
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      };
    };

    return { M, add, box, cyl, belt, path, edgeMat };
  }

  /* ---------------- models ---------------- */
  const BUILD = {
    // 集成工业系统：采矿机 → 精炼炉 → 仓库存取线
    AIC(T, K) {
      const { M, box, cyl, belt } = K, g = new T.Group();
      // 采矿机
      box(g, 1.8, 1.2, 1.8, M.shell, -4, .6, 0);
      box(g, 1.82, .14, 1.82, M.y, -4, 1.1, 0, false);
      const drill = cyl(g, .05, .45, 1, M.steel, -4, -.1, 0, 8);
      drill.rotation.x = Math.PI;
      const head = new T.Group(); head.position.set(-4, 1.2, 0); g.add(head);
      box(head, .9, .5, .9, M.shell2, 0, .25, 0);
      // 精炼炉
      box(g, 2.2, 2, 2.2, M.shell, 0, 1, 0);
      box(g, 2.22, .3, 2.22, M.y, 0, 1.55, 0, false);
      box(g, .9, .5, .05, M.yGlow, 0, .7, 1.11, false);
      cyl(g, .25, .3, 1.4, M.steel, .6, 2.7, -.5);
      const fan = new T.Group(); fan.position.set(-.45, 2.05, .3); g.add(fan);
      cyl(fan, .45, .45, .1, M.dark, 0, 0, 0, 24);
      for (let i = 0; i < 3; i++) { const b = box(fan, .8, .04, .14, M.shell2, 0, .08, 0, false); b.rotation.y = i * Math.PI / 3; }
      // 仓库存取线
      box(g, 2, 1.4, 2.4, M.shell2, 4, .7, 0);
      box(g, 2.02, .1, 2.42, M.y, 4, 1.2, 0, false);
      for (let i = -1; i <= 1; i++) box(g, .5, .5, .5, M.dark, 4 + i * .55, 1.65, 0);
      // 传送带
      belt(g, [-3.1, 0], [-1.1, 0]);
      belt(g, [1.1, 0], [3, 0]);
      // 电线杆
      cyl(g, .07, .09, 2.6, M.steel, -2, 1.3, -1.6, 8);
      box(g, .5, .25, .25, M.y, -2, 2.6, -1.6);

      const items = [];
      const geo = new T.BoxGeometry(.22, .22, .22);
      for (let i = 0; i < 14; i++) { const m = new T.Mesh(geo, M.raw); m.position.y = .3; g.add(m); items.push(m); }
      return {
        group: g, dist: 13, target: [0, .9, 0],
        update(t) {
          head.rotation.y = t * 1.5;
          drill.position.y = -.1 + Math.sin(t * 6) * .05;
          fan.rotation.y = t * 4;
          items.forEach((m, i) => {
            const x = -3.1 + (((t * .55 + i / items.length) % 1) * 6.1);
            m.visible = x < -1.1 || x > 1.1;
            m.material = x < 0 ? M.raw : M.ore;
            m.position.x = x;
            m.rotation.y = x;
          });
        }
      };
    },

    // 协议核心：悬浮协议源石 + 传送“打印”平台
    PCR(T, K) {
      const { M, box, cyl, add } = K, g = new T.Group();
      cyl(g, 2.6, 2.9, .4, M.shell, 0, .2, 0, 6);
      cyl(g, 2.62, 2.62, .08, M.y, 0, .44, 0, 6, false);
      cyl(g, 1.6, 2, .6, M.shell2, 0, .7, 0, 6);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        const px = Math.cos(a) * 1.9, pz = Math.sin(a) * 1.9;
        box(g, .4, 3.2, .4, M.shell, px, 2, pz);
        box(g, .42, .3, .42, M.y, px, 3.3, pz, false);
      }
      const core = new T.Group(); core.position.y = 2.6; g.add(core);
      const crystal = add(core, new T.OctahedronGeometry(.75, 0), M.glow(0xffb000, 1.1), 0, 0, 0);
      crystal.scale.y = 1.5;
      const inner = add(core, new T.OctahedronGeometry(.35, 0), M.glow(0xffffff, 1.5), 0, 0, 0, false);
      const ringA = add(core, new T.TorusGeometry(1.3, .04, 8, 64), M.yGlow, 0, 0, 0, false);
      const ringB = add(core, new T.TorusGeometry(1.55, .025, 8, 64), M.glow(0xffffff, .8), 0, 0, 0, false);
      ringA.rotation.x = Math.PI / 2;
      const light = new T.PointLight(0xffc000, 1.4, 9); core.add(light);
      // 轨道粒子
      const motes = [];
      for (let i = 0; i < 18; i++) { const m = add(core, new T.SphereGeometry(.05, 6, 6), M.yGlow, 0, 0, 0, false); motes.push(m); }
      // 打印平台
      const pad = new T.Group(); pad.position.set(4, 0, 0); g.add(pad);
      cyl(pad, 1, 1.1, .2, M.shell2, 0, .1, 0, 6);
      cyl(pad, .9, .9, .03, M.y, 0, .22, 0, 6, false);
      const printed = box(pad, .9, 1, .9, M.shell, 0, .7, 0);
      const beam = new T.Mesh(new T.CylinderGeometry(.75, .75, 2.4, 6, 1, true),
        new T.MeshBasicMaterial({ color: 0xfff000, transparent: true, opacity: .14, side: T.DoubleSide, depthWrite: false }));
      beam.position.y = 1.4; pad.add(beam);
      const scan = box(pad, 1.1, .03, 1.1, M.yGlow, 0, .2, 0, false);
      return {
        group: g, dist: 12, target: [1.2, 1.6, 0],
        update(t) {
          core.position.y = 2.6 + Math.sin(t * 1.4) * .12;
          crystal.rotation.y = t * .8;
          inner.rotation.y = -t * 2;
          ringA.rotation.z = t * .6;
          ringB.rotation.x = Math.PI / 2 + Math.sin(t * .7) * .6;
          ringB.rotation.y = t * .4;
          light.intensity = 1.2 + Math.sin(t * 3) * .3;
          motes.forEach((m, i) => {
            const a = t * (.6 + (i % 3) * .25) + i * 2.1, r = 1 + (i % 4) * .25;
            m.position.set(Math.cos(a) * r, Math.sin(a * 1.3 + i) * .7, Math.sin(a) * r);
          });
          const k = (t * .35) % 1, h = Math.min(1, k / .7);
          printed.scale.set(1, Math.max(.001, h), 1);
          printed.position.y = .22 + h * .5;
          printed.visible = k < .92;
          scan.position.y = .22 + h;
          scan.visible = h < 1;
          beam.material.opacity = h < 1 ? .18 : .05;
        }
      };
    },

    // 物流系统：汇流器 + 分流器 + 仓库存取线
    LOG(T, K) {
      const { M, box, belt, path } = K, g = new T.Group();
      const routes = [
        path([[-4.5, -1.8], [-1.5, -1.8], [-1.5, 0], [1.5, 0], [1.5, -1.8], [4.5, -1.8]]),
        path([[-4.5, 1.8], [-1.5, 1.8], [-1.5, 0], [1.5, 0], [1.5, 1.8], [4.5, 1.8]])
      ];
      [[[-4.5, -1.8], [-1.5, -1.8]], [[-4.5, 1.8], [-1.5, 1.8]], [[-1.5, -1.8], [-1.5, 1.8]], [[-1.5, 0], [1.5, 0]],
       [[1.5, -1.8], [1.5, 1.8]], [[1.5, -1.8], [4.5, -1.8]], [[1.5, 1.8], [4.5, 1.8]]].forEach(([a, b]) => belt(g, a, b));
      [[-5.4, -1.8], [-5.4, 1.8]].forEach(([x, z]) => { box(g, 1.4, 1.2, 1.4, M.shell2, x, .6, z); box(g, 1.42, .1, 1.42, M.y, x, 1.05, z, false); });
      [[5.4, -1.8], [5.4, 1.8]].forEach(([x, z]) => { box(g, 1.4, 1.6, 1.4, M.shell, x, .8, z); box(g, 1.42, .1, 1.42, M.y, x, 1.4, z, false); });
      box(g, .8, .6, .8, M.shell, -1.5, .3, 0);           // 汇流器
      box(g, .82, .12, .82, M.y, -1.5, .62, 0, false);
      const splitter = box(g, .8, .6, .8, M.y, 1.5, .3, 0); // 分流器
      const arrow = box(g, .5, .05, .12, M.dark, 1.5, .63, 0, false);
      const items = [];
      const geo = new T.BoxGeometry(.24, .24, .24);
      const mats = [M.raw, M.ore];
      for (let i = 0; i < 20; i++) { const m = new T.Mesh(geo, mats[i % 2]); m.position.y = .3; g.add(m); items.push(m); }
      return {
        group: g, dist: 14, target: [0, 0, 0], pitch: .85,
        update(t) {
          items.forEach((m, i) => {
            const [x, z] = routes[i % 2](t * .12 + Math.floor(i / 2) / (items.length / 2) + (i % 2) * .025);
            m.position.x = x; m.position.z = z;
          });
          arrow.rotation.y = Math.round(t * 2) % 2 ? Math.PI / 2 : 0;
          splitter.scale.y = 1 + Math.sin(t * 8) * .03;
        }
      };
    },

    // 电力系统：协议核心 → 中继器 → 供电桩
    PWR(T, K) {
      const { M, box, cyl, add } = K, g = new T.Group();
      // 中继器（塔）
      cyl(g, .9, 1.1, .3, M.shell2, 0, .15, 0, 8);
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        const leg = box(g, .14, 4.2, .14, M.shell, Math.cos(a) * .45, 2.2, Math.sin(a) * .45);
        leg.rotation.set(Math.sin(a) * .1, 0, -Math.cos(a) * .1);
      }
      box(g, 2.2, .14, .2, M.shell, 0, 3.6, 0);
      box(g, .2, .14, 2.2, M.shell, 0, 3.6, 0);
      const top = add(g, new T.OctahedronGeometry(.35, 0), M.yGlow, 0, 4.5, 0);
      // 供电桩
      const poles = [];
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2 + .3, x = Math.cos(a) * 5, z = Math.sin(a) * 5;
        cyl(g, .45, .55, .25, M.shell2, x, .12, z, 6);
        cyl(g, .08, .1, 2, M.steel, x, 1.2, z, 8);
        box(g, .5, .3, .3, M.y, x, 2.2, z);
        // 设备
        box(g, 1, .8, 1, M.shell, x + Math.cos(a) * 1.1, .4, z + Math.sin(a) * 1.1);
        poles.push(new T.Vector3(x, 2.3, z));
      }
      // 源：协议核心
      const src = new T.Vector3(-3.2, 1.8, -3.2);
      cyl(g, .8, 1, 1.2, M.shell, src.x, .6, src.z, 6);
      add(g, new T.OctahedronGeometry(.4, 0), M.glow(0xffb000, 1.2), src.x, 1.6, src.z);
      // 电缆（下垂曲线）与能量脉冲
      const tower = new T.Vector3(0, 3.6, 0);
      const curves = [[src, tower], ...poles.map(p => [tower, p])].map(([a, b]) => {
        const mid = a.clone().lerp(b, .5); mid.y -= .7;
        const c = new T.QuadraticBezierCurve3(a, mid, b);
        g.add(new T.Line(new T.BufferGeometry().setFromPoints(c.getPoints(24)), new T.LineBasicMaterial({ color: 0x777770 })));
        return c;
      });
      const pulses = curves.flatMap((c, ci) => [0, .5].map(o => {
        const m = add(g, new T.SphereGeometry(.09, 8, 8), M.yGlow, 0, 0, 0, false);
        return { m, c, o: o + ci * .13 };
      }));
      const light = new T.PointLight(0xfff000, .8, 6); light.position.set(0, 4.5, 0); g.add(light);
      return {
        group: g, dist: 15, target: [0, 1.6, 0],
        update(t) {
          top.rotation.y = t * 1.5;
          light.intensity = .6 + Math.sin(t * 5) * .3;
          pulses.forEach(({ m, c, o }) => m.position.copy(c.getPoint((t * .45 + o) % 1)));
        }
      };
    },

    // 息壤工业：抽水泵 → 储液罐 → 息壤反应釜 + 息壤中继器
    XRG(T, K) {
      const { M, box, cyl, add } = K, g = new T.Group();
      const water = 0x3fd0c0, xr = 0x8bc34a;
      // 水池与抽水泵
      cyl(g, 2, 2, .2, M.shell2, -4.5, .1, 0, 32);
      const pool = cyl(g, 1.8, 1.8, .05, M.glow(water, .35), -4.5, .23, 0, 32, false);
      box(g, 1, 1.2, 1, M.shell, -3.8, .8, 1);
      box(g, 1.02, .12, 1.02, M.y, -3.8, 1.3, 1, false);
      // 储液罐
      const glass = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .18, roughness: .1, depthWrite: false });
      cyl(g, 1.1, 1.1, 2.6, glass, 0, 1.5, 0, 32, false);
      cyl(g, 1.15, 1.15, .2, M.shell, 0, .1, 0, 32);
      cyl(g, 1.15, 1.15, .2, M.shell, 0, 2.9, 0, 32);
      const liquid = cyl(g, 1, 1, 1, M.glow(water, .5), 0, .2, 0, 32, false);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; cyl(g, .07, .07, 2.8, M.steel, Math.cos(a) * 1.15, 1.5, Math.sin(a) * 1.15, 8, false); }
      // 息壤反应釜
      box(g, 2.2, 1.8, 2, M.shell, 4.2, .9, 0);
      box(g, 2.22, .14, 2.02, M.glow(xr, .4), 4.2, 1.6, 0, false);
      cyl(g, .4, .5, .8, M.shell2, 4.6, 2.2, -.4, 16);
      const out = [];
      for (let i = 0; i < 3; i++) out.push(box(g, .35, .35, .35, M.glow(xr, .5), 4.2 + (i - 1) * .55, .2, 1.4));
      // 管道
      const pipeMat = new T.MeshStandardMaterial({ color: 0xcfcfc8, transparent: true, opacity: .35, roughness: .3, depthWrite: false });
      const pipes = [
        [[-3.8, 1.4, 1], [-3.8, 3, 1], [0, 3.4, 0], [0, 2.9, 0]],
        [[.9, .5, .5], [2, .6, .6], [3.1, .8, .4]]
      ].map(pts => {
        const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)));
        g.add(new T.Mesh(new T.TubeGeometry(c, 40, .14, 10), pipeMat));
        return c;
      });
      const drops = pipes.flatMap((c, ci) => Array.from({ length: 6 }, (_, i) => ({
        m: add(g, new T.SphereGeometry(.09, 8, 8), M.glow(ci ? xr : water, 1), 0, 0, 0, false), c, o: i / 6
      })));
      // 息壤中继器（自动接入电网）
      const relay = new T.Group(); relay.position.set(2, 0, -2.6); g.add(relay);
      cyl(relay, .5, .6, .25, M.shell2, 0, .12, 0, 6);
      cyl(relay, .1, .12, 2.2, M.steel, 0, 1.3, 0, 8);
      const leaf = add(relay, new T.IcosahedronGeometry(.35, 0), M.glow(xr, 1), 0, 2.6, 0);
      return {
        group: g, dist: 14, target: [0, 1.2, 0],
        update(t) {
          const lvl = .6 + (Math.sin(t * .8) * .5 + .5) * 1.8;
          liquid.scale.y = lvl; liquid.position.y = .2 + lvl / 2;
          pool.material.emissiveIntensity = .3 + Math.sin(t * 2) * .1;
          drops.forEach(({ m, c, o }) => m.position.copy(c.getPoint((t * .3 + o) % 1)));
          out.forEach((b, i) => { b.position.y = .2 + Math.abs(Math.sin(t * 2 + i)) * .15; b.rotation.y = t + i; });
          leaf.rotation.y = t; leaf.position.y = 2.6 + Math.sin(t * 2) * .08;
        }
      };
    },

    // 帝江号：塔卫二静止轨道上的总部飞行器
    DJG(T, K) {
      const { M, box, cyl, add } = K, g = new T.Group();
      const ship = new T.Group(); g.add(ship);
      // 主舰体
      const hull = cyl(ship, .9, 1.3, 9, M.shell, 0, 0, 0, 8);
      hull.rotation.z = Math.PI / 2;
      const nose = cyl(ship, 0, .9, 2, M.shell, 5.5, 0, 0, 8);
      nose.rotation.z = -Math.PI / 2;
      box(ship, 6, .25, .3, M.y, 0, 1.05, 0, false);
      box(ship, 3, 1, 1.6, M.shell2, -1.5, 1.2, 0);
      box(ship, 1, .8, .8, M.shell, -1, 2, 0);
      // 侧翼
      [-1, 1].forEach(s => {
        const w = box(ship, 4, .18, 3.4, M.shell2, -1.2, -.2, s * 2.4);
        w.rotation.x = s * .12;
        box(ship, 3.6, .2, .3, M.y, -1.4, -.12, s * 3.9, false);
        cyl(ship, .45, .55, 1.6, M.dark, -3.6, -.2, s * 3.4, 12).rotation.z = Math.PI / 2;
      });
      // 中央协议源石环
      const ringHolder = new T.Group(); ringHolder.position.set(1.4, 0, 0); ship.add(ringHolder);
      const ring = add(ringHolder, new T.TorusGeometry(2.1, .22, 10, 48), M.shell, 0, 0, 0);
      ring.rotation.y = Math.PI / 2;
      const ringY = add(ringHolder, new T.TorusGeometry(2.1, .06, 6, 48), M.yGlow, 0, 0, 0, false);
      ringY.rotation.y = Math.PI / 2;
      const crystal = add(ringHolder, new T.OctahedronGeometry(1, 0), M.glow(0xffb000, 1.2), 0, 0, 0);
      crystal.scale.set(.8, 1.4, .8);
      const light = new T.PointLight(0xffb000, 1.5, 12); ringHolder.add(light);
      // 引擎尾焰
      const flames = [-1, 0, 1].map(s => {
        const f = add(ship, new T.ConeGeometry(.35, 1.4, 12), new T.MeshBasicMaterial({ color: 0x9fe7ff, transparent: true, opacity: .7 }), -5.4, 0, s * (s ? 3.4 : 0), false);
        f.rotation.z = Math.PI / 2;
        if (!s) f.position.x = -5.3;
        return f;
      });
      ship.rotation.y = -.5;
      // 塔卫二
      const planet = add(g, new T.SphereGeometry(40, 64, 32), new T.MeshStandardMaterial({ color: 0x3a3226, roughness: 1 }), 0, -48, -10, false);
      const atmo = add(g, new T.SphereGeometry(40.6, 64, 32), new T.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: .08, side: T.BackSide }), 0, -48, -10, false);
      // 星空
      const starPos = [];
      for (let i = 0; i < 600; i++) {
        const v = new T.Vector3().randomDirection ? new T.Vector3().randomDirection() : new T.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize();
        v.multiplyScalar(120 + Math.random() * 60);
        starPos.push(v.x, v.y, v.z);
      }
      const stars = new T.BufferGeometry();
      stars.setAttribute('position', new T.Float32BufferAttribute(starPos, 3));
      g.add(new T.Points(stars, new T.PointsMaterial({ color: 0xffffff, size: .6, sizeAttenuation: true })));
      return {
        group: g, dist: 17, target: [0, 0, 0], pitch: .25, noGround: true, noFog: true,
        update(t) {
          ship.position.y = Math.sin(t * .6) * .25;
          ship.rotation.z = Math.sin(t * .4) * .03;
          crystal.rotation.y = t * .7;
          ring.rotation.x = t * .3;
          light.intensity = 1.3 + Math.sin(t * 2.4) * .3;
          flames.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 20 + i) * .12; });
          planet.rotation.y = t * .01;
        }
      };
    }
  };

  /* ---------------- viewer ---------------- */
  function mount(host, code) {
    const T = window.THREE;
    const build = BUILD[code];
    if (!build) throw new Error('unknown model ' + code);
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    host.appendChild(renderer.domElement);

    const scene = new T.Scene();
    scene.background = new T.Color(0x0b0b0b);
    const camera = new T.PerspectiveCamera(40, 1, .1, 500);
    scene.add(new T.HemisphereLight(0xffffff, 0x303030, .75));
    const sun = new T.DirectionalLight(0xffffff, .9); sun.position.set(6, 10, 7); scene.add(sun);
    const fill = new T.DirectionalLight(0x9fb8ff, .25); fill.position.set(-8, 4, -6); scene.add(fill);

    const model = build(T, kit(T));
    scene.add(model.group);
    if (!model.noFog) scene.fog = new T.Fog(0x0b0b0b, model.dist * 1.6, model.dist * 3.2);
    if (!model.noGround) {
      const grid = new T.GridHelper(30, 30, 0x3a3a3a, 0x1f1f1f);
      grid.position.y = .001; scene.add(grid);
    }

    // 轨道相机：拖动旋转、滚轮 / 双指缩放、闲置自动旋转
    const target = new T.Vector3(...model.target);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let yaw = .7, pitch = model.pitch ?? .45, dist = model.dist, idleAt = 0;
    const minD = model.dist * .45, maxD = model.dist * 1.8;
    const ptrs = new Map();
    let pinch = 0;
    const el = renderer.domElement;
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); el.classList.add('grabbing'); });
    el.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId);
      if (!p) return;
      idleAt = performance.now();
      if (ptrs.size === 1) {
        yaw -= (e.clientX - p[0]) * .008;
        pitch = Math.max(.05, Math.min(1.45, pitch + (e.clientY - p[1]) * .006));
      }
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) dist = Math.max(minD, Math.min(maxD, dist * pinch / d));
        pinch = d;
      }
    });
    const up = e => { ptrs.delete(e.pointerId); pinch = 0; if (!ptrs.size) el.classList.remove('grabbing'); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); idleAt = performance.now(); dist = Math.max(minD, Math.min(maxD, dist * (1 + Math.sign(e.deltaY) * .1))); }, { passive: false });

    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      fit = Math.max(1, 1.35 / camera.aspect); // 竖屏时拉远镜头，避免模型两侧被裁切
    };
    let fit = 1;
    const ro = new ResizeObserver(resize); ro.observe(host); resize();

    let raf = 0, last = performance.now(), t = 0;
    const frame = now => {
      const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now;
      t += reduce ? dt * .3 : dt;
      if (!reduce && !ptrs.size && now - idleAt > 2500) yaw += dt * .18;
      const d = dist * fit;
      camera.position.set(
        target.x + d * Math.cos(pitch) * Math.sin(yaw),
        target.y + d * Math.sin(pitch),
        target.z + d * Math.cos(pitch) * Math.cos(yaw));
      camera.lookAt(target);
      model.update(t, dt);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse(o => {
        o.geometry?.dispose();
        [].concat(o.material || []).forEach(m => m.dispose());
      });
      renderer.dispose();
      renderer.forceContextLoss();
      el.remove();
    };
  }

  return { load, mount, has: code => code in BUILD };
})();
