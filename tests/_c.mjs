// Mesure le son sans l'écouter : chaque scène est calculée hors ligne sur 6 canaux, puis on vérifie d'où il sort et à quel niveau.
import {chromium} from 'playwright';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const root = new URL('..', import.meta.url),
  rd = p => readFileSync(new URL(p, root), 'utf8');
const html = rd('dist/index.html');
const out = new URL('tests/captures/', root);
mkdirSync(out, {recursive: true});
const b = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
});
const pg = await b.newPage({viewport: {width: 640, height: 360}}),
  errs = [];
pg.on('pageerror', e => errs.push(e.stack.slice(0, 500)));
pg.on('console', m => ['error', 'warning'].includes(m.type()) && /son|audio/i.test(m.text()) && errs.push(m.text().slice(0, 400)));
await pg.route('**/*', r => {
  const u = r.request().url();
  if (u.includes('three@'))
    return r.fulfill({body: rd('node_modules/three/' + u.split('three@0.147.0/')[1]), contentType: 'text/javascript'});
  if (u === 'http://jeu.test/') return r.fulfill({body: html, contentType: 'text/html'});
  return r.abort();
});
await pg.addInitScript('window.requestAnimationFrame=()=>1');
await pg.goto('http://jeu.test/', {waitUntil: 'domcontentloaded'});
await pg.waitForFunction('window.__g&&window.__g.SV');
await pg.evaluate("__g.soft=true;__g.go('loot');for(const b of __g.bots)b.off=1");
// scène : canaux, réglage de sortie, position du joueur, code à jouer ; rend l'énergie, la crête et le détail par canal
const scene = (nom, js, o = {}) =>
  pg
    .evaluate(
      async ([js, o]) => {
        const g = window.__g,
          A = g.A,
          sr = 44100,
          ch = o.ch ?? 6,
          c = new OfflineAudioContext(ch, sr * (o.dur || 2), sr);
        g.cfg.out = o.out ?? 3;
        g.me.dead = false;
        g.me.hp = 100;
        A.mode = null;
        A.out = null;
        A.pret = 0;
        A.last = A.lm = A.lh = A.lk = A.le = -1;
        A.hb = 9;
        A.lt = null;
        A.tir = 0;
        A.vr = {};
        const p = o.pos || [20, 0];
        g.me.p.set(p[0], o.y ?? g.H(p[0], p[1]), p[1]);
        g.me.yaw = o.yaw || 0;
        g.cam.position.set(p[0], (o.y ?? g.H(p[0], p[1])) + 1.6, p[1]);
        g.cam.updateMatrixWorld();
        A.init(c);
        for (let i = 0; i < 400 && !A.pret; i++) await new Promise(r => setTimeout(r, 10));
        if (!A.pret) throw new Error('sons non décodés');
        if (!o.amb) Object.assign(A.nx, {o: 99, f: 99, c: 99, g: 99, m: 99});
        for (let i = 0; i < 60; i++) ((A.env.t = -1), A.frame(1 / 30));
        if (!o.amb) A.fond.gain.value = 0;
        A.vol.gain.value = 1;
        // la scène tourne avec le regard fixé à zéro : devant = -z, droite = +x
        const V = (x, y, z) => g.me.p.clone().set(x, y, z),
          at = (x, z, y = 1.6) => V(g.cam.position.x + x, g.cam.position.y + y - 1.6, g.cam.position.z + z);
        const r = new Function('g', 'A', 'V', 'at', js)(g, A, V, at);
        // suite d'instants : le même code rejoué à des moments précis
        if (o.suite) {
          const [t, code] = o.suite,
            f = new Function('g', 'A', 'V', 'at', 'i', code);
          t.forEach((u, i) =>
            c.suspend(u).then(() => {
              f(g, A, V, at, i);
              c.resume();
            })
          );
        }
        const buf = await c.startRendering(),
          e = [],
          pk = [],
          d = [];
        let hf = 0;
        for (let i = 0; i < ch; i++) {
          const x = buf.getChannelData(i).subarray((o.apres || 0) * sr, o.avant ? o.avant * sr : undefined);
          let s = 0,
            m = 0; // hf : ce qui passe au-dessus de 1,5 kHz (deux passe-haut à la suite)
          let q = 0,
            q2 = 0;
          const kf = 1 - Math.exp((-2 * Math.PI * 1500) / sr);
          for (const v of x) {
            s += v * v;
            q += (v - q) * kf;
            const y = v - q;
            q2 += (y - q2) * kf;
            hf += (y - q2) ** 2;
            m = Math.max(m, Math.abs(v));
          }
          e.push(Math.sqrt(s / x.length));
          pk.push(m);
          d.push(o.wav ? Array.from(x) : 0);
        }
        return {
          e,
          pk,
          hf: Math.sqrt(hf),
          env: {piece: A.env.piece, tunnel: A.env.tunnel, rue: A.env.rue, champ: A.env.champ, murs: (A.env.murs || []).length},
          mode: A.mode,
          nan: e.some(v => !isFinite(v)),
          wav: o.wav ? d : 0,
          r
        };
      },
      [js, o]
    )
    .then(r => {
      const T = Math.hypot(...r.e) || 1,
        db = v => (v < 1e-5 ? '  -∞' : (20 * Math.log10(v)).toFixed(0).padStart(4));
      console.log(
        nom.padEnd(34),
        r.mode.padEnd(6),
        'part',
        r.e.map(v => String(Math.round(((v * v) / T / T) * 100)).padStart(3)).join(' '),
        '| total',
        db(T),
        'dB | crête',
        r.pk.map(v => v.toFixed(2)).join(' '),
        r.r !== undefined && r.r !== null ? JSON.stringify(r.r) : ''
      );
      assert.ok(!r.nan, nom + ' : valeurs non finies');
      if (r.wav) {
        const n = r.wav[0].length,
          k = r.wav.length,
          w = Buffer.alloc(44 + n * k * 2);
        w.write('RIFF', 0);
        w.writeUInt32LE(36 + n * k * 2, 4);
        w.write('WAVEfmt ', 8);
        w.writeUInt32LE(16, 16);
        w.writeUInt16LE(1, 20);
        w.writeUInt16LE(k, 22);
        w.writeUInt32LE(44100, 24);
        w.writeUInt32LE(44100 * k * 2, 28);
        w.writeUInt16LE(k * 2, 32);
        w.writeUInt16LE(16, 34);
        w.write('data', 36);
        w.writeUInt32LE(n * k * 2, 40);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < k; j++) w.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r.wav[j][i])) * 32767), 44 + (i * k + j) * 2);
        writeFileSync(new URL('son-' + nom.replace(/[^a-z0-9]+/gi, '-') + '.wav', out), w);
      }
      r.part = r.e.map(v => (v * v) / T / T);
      r.T = T;
      return r;
    });

for(const [n,o] of [['casque',{ch:2,out:1}],['5.1',{ch:6,out:3}]]){const t=Array.from({length:120},(_,i)=>.05+i*.08);const a=Date.now();await scene('vide '+n,'',{...o,pos:[-20,95],dur:10});const b0=Date.now();await scene('fusillade '+n,'',{...o,pos:[-20,95],dur:10,suite:[t,"A.farReal(at(20*Math.cos(i),20*Math.sin(i)),i%8);if(i%2)A.real(0);A.mat(at(3,-4),'stone');A.foot(.2,at(5,i%7),{p:at(5,0,0)});A.crack(at(-1,1))"]});const c=Date.now();console.log(n,'10 s de fusillade calculées en',c-b0-(b0-a),'ms de plus que le vide',b0-a)}
await scene('cloche zone','A.cloche(3)',{pos:[4,-12],dur:9});console.log(errs);await b.close()