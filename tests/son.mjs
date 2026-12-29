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
  if (u.startsWith('http://jeu.test/lib/')) return r.fulfill({body: rd('dist' + new URL(u).pathname), contentType: 'text/javascript'});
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
console.log('ordre des voies : avant gauche, avant droite, centre, caisson, arrière gauche, arrière droite');
const G = 0,
  D = 1,
  C = 2,
  L = 3,
  AG = 4,
  AD = 5,
  tir = (x, z) => `A.farReal(at(${x},${z}),0)`;

// 1. chaque direction sort de la bonne enceinte (champ dégagé)
const champ = {pos: [-20, 95]};
for (const [nom, x, z, v] of [
  ['devant', 0, -18, [C]],
  ['avant droite', 9, -15.6, [D]],
  ['droite', 18, 0, [D, AD]],
  ['arrière droite', 16.9, 6.2, [AD]],
  ['derrière', 0, 18, [AG, AD]],
  ['arrière gauche', -16.9, 6.2, [AG]],
  ['gauche', -18, 0, [G, AG]],
  ['avant gauche', -9, -15.6, [G]]
]) {
  const r = await scene('tir ennemi ' + nom, tir(x, z), champ),
    s = v.reduce((a, i) => a + r.part[i], 0) / (1 - r.part[L]);
  assert.ok(s > 0.55, `tir ${nom} : ${Math.round(s * 100)} % seulement dans la bonne direction`);
}
const re = await scene('tir devant, regard à droite', tir(0, -18), {...champ, yaw: -Math.PI / 2});
assert.ok(re.part[G] + re.part[AG] > 0.55, 'tourner la tête ne déplace pas le son');
// 2. caisson : tirs et explosions seulement
const gr = await scene('grenade à 6 m', 'A.boom(at(4,-4,0))', {...champ, dur: 4}),
  g60 = await scene('grenade à 60 m', 'A.boom(at(40,-40,0))', {...champ, dur: 4});
assert.ok(gr.part[L] > 0.15 && gr.T > g60.T * 1.8, 'explosion sans grave ou sans distance');
const mt = await scene('mon tir', 'A.real(0)', champ);
const ec = await scene('mon tir, écho seul (après 0,12 s)', 'A.real(0)', {...champ, apres: 0.12});
assert.ok(mt.part[G] + mt.part[D] > 0.7, 'mon tir doit rester devant');
assert.ok(
  ec.part[AG] + ec.part[AD] > 0.35 && ec.part[G] + ec.part[D] > 0.35 && ec.T > mt.T * 0.12 && ec.T < mt.T * 0.8,
  'l’écho du tir n’entoure pas le joueur'
);
const sx = await scene('mon tir, silencieux vissé', 'A.real(0,1)', champ);
assert.ok(Math.max(...sx.pk) < Math.max(...mt.pk) * 0.6 && sx.T < mt.T * 0.35 && Math.max(...sx.pk) > 0.04, 'silencieux trop fort ou muet');
const pa = await scene('pas ennemi derrière, 12 m', 'A.foot(.24,at(0,12,0),{p:at(0,12,0)})', champ);
assert.ok(pa.part[L] < 0.01 && pa.part[AG] + pa.part[AD] > 0.6 && Math.max(...pa.pk) > 0.05, 'pas ennemi inaudible ou mal placé');
const raf = await scene('rafale', '', {...champ, suite: [[0.05, 0.13, 0.21, 0.29, 0.37, 0.45, 0.53], 'A.real(0)']});
assert.ok(Math.max(...raf.pk) <= 0.99, 'saturation');
// chaque arme joue bien l'arme réelle qui lui correspond, sauf la silencieuse (n° 9), et les volumes suivent les calibres
const ar = await pg.evaluate(() => {
  const A = __g.A;
  A.sb = null;
  const t = performance.now();
  A.bake();
  const ms = Math.round(performance.now() - t);
  return {
    ms,
    l: A.sb.map((b, i) => {
      const x = b[0].getChannelData(0);
      let s = 0;
      for (let k = 0; k < 3528; k++) s += x[k] * x[k];
      return {
        prises: b.length,
        voies: b[0].numberOfChannels,
        echo: !!A.te[i],
        loin: A.lo[i]?.length || 0,
        rms: +Math.sqrt(s / 3528).toFixed(2)
      };
    })
  };
});
console.log('préparation des tirs (ms, processeur lent) :', ar.ms, '| force par arme :', ar.l.map(a => a.rms).join(' '));
ar.l.forEach((a, i) =>
  i === 8
    ? assert.ok(a.rms < 0.25)
    : assert.ok(a.prises >= 2 && a.voies === 2 && a.echo && a.loin === 2 && a.rms > 0.2, `arme ${i + 1} sans enregistrement`)
);
assert.ok(ar.l[10].rms > ar.l[0].rms && ar.l[0].rms > ar.l[4].rms, 'volumes mal équilibrés');
// les enregistrements jouent vraiment, pour mon arme comme pour celles des ennemis
{
  const u = await pg.evaluate(async () => {
    const g = __g,
      A = g.A,
      vus = new Set(),
      p0 = A.play;
    A.play = function (b, ...q) {
      vus.add(b);
      return p0.call(this, b, ...q);
    };
    const out = [];
    g.W.forEach((w, i) => {
      if (!g.SHOTS[i]) return;
      vus.clear();
      A.shot(w);
      const moi = A.sb[i].some(b => vus.has(b));
      vus.clear();
      A.last = -1;
      A.far(g.me.p.clone().add({x: 0, y: 1, z: -90}), 0, i);
      out.push([moi, A.lo[i] ? A.lo[i].some(b => vus.has(b)) : A.sm[i].some(b => vus.has(b))]);
    });
    A.play = p0;
    return out;
  });
  assert.ok(u.length === ar.l.length && u.every(q => q[0] && q[1]), 'enregistrements non joués : ' + JSON.stringify(u));
  console.log('enregistrements joués :', u.length, 'armes');
}
// 3. lieux : champ, village, maison, souterrain
const lieu = async (nom, o) => {
  const r = await scene(nom, 'return A.sol(g.me)', o);
  return {...r.env, sol: r.r};
};
const maisons = await pg.evaluate('__g.blds.filter(b=>b.F>=1).map(b=>[b.x,b.z,b.nx,b.nz])'),
  ch = await lieu('lieu : champ', champ),
  vi = await lieu('lieu : village', {pos: [4, -12]});
const vide = await scene('silence', '', champ);
assert.ok(Math.max(...vide.pk) < 1e-4, 'bruit parasite dans le silence');
const ins = [];
for (const [x, z] of maisons.slice(0, 6)) ins.push(await lieu(`lieu : maison ${Math.round(x)} ${Math.round(z)}`, {pos: [x, z]}));
const tu = await pg.evaluate(
    '(()=>{let m=0,p=null;for(let x=-110;x<110;x+=.5)for(let z=-110;z<110;z+=.5){const d=__g.MC.dep(x,z);if(d>m){m=d;p=[x,z]}}return [...p,m,__g.H(...p)]})()'
  ),
  so = await lieu('lieu : souterrain', {pos: [tu[0], tu[1]]});
if (process.env.DETAIL) console.log({champ: ch, village: vi, souterrain: so, tu}, ins);
assert.ok(ch.champ > 0.8 && ch.piece < 0.05 && vi.rue > ch.rue, 'plein air mal reconnu');
assert.ok(ins.filter(i => i.piece > 0.3).length >= 4, 'intérieurs mal reconnus');
assert.ok(so.tunnel > 0.8, 'souterrain mal reconnu');
// 4. un mur étouffe : même distance, avec et sans maison entre les deux
const [mx, mz, nx] = maisons[0],
  ou = await scene('tir dégagé', '', {...champ, dur: 4, suite: [[0.05, 0.9, 1.8, 2.6], tir(-18, 0)]}),
  dq = `V(${mx - nx - 4},g.H(${mx - nx - 4},${mz})+1.3,${mz})`,
  et = await scene('tir derrière une maison', `return A.occ(${dq},20)`, {
    pos: [mx + nx + 4, mz],
    dur: 4,
    suite: [[0.05, 0.9, 1.8, 2.6], `A.farReal(${dq},0)`]
  });
console.log(
  '  aigus restants derrière la maison :',
  Math.round((et.hf / ou.hf) * 100),
  '% ; volume :',
  Math.round((et.T / ou.T) * 100),
  '%'
);
assert.ok(et.r > 0.5 && et.hf < ou.hf * 0.5 && et.T < ou.T, 'le mur n’étouffe pas');
// 5. autres sorties
const ca = await scene('casque, tir à droite', tir(18, 0), {...champ, ch: 2, out: 1}),
  st = await scene('stéréo, tir à gauche', tir(-18, 0), {...champ, ch: 2, out: 2}),
  au = await scene('automatique, sortie 6 voies', tir(0, 18), {...champ, out: 0}),
  a2 = await scene('automatique, sortie stéréo', tir(0, 18), {...champ, ch: 2, out: 0});
assert.ok(
  ca.mode === 'casque' && ca.part[1] > 0.55 && ca.pk[1] > ca.pk[0] * 1.2 && st.part[0] > 0.7 && au.mode === '5.1' && a2.mode === 'casque',
  'mauvaise sortie'
);
const am = await scene('ambiance du village', 'for(let i=0;i<200;i++)A.vie(1/60)', {pos: [4, -12], amb: 1, dur: 4});
assert.ok(am.T > 0.001 && am.T < 0.06, 'ambiance muette ou trop forte');
// la nuit : des grillons, bien plus aigus que le vent, et plus un oiseau
const an = await scene('ambiance de la nuit', 'g.nuit_.on=true;for(let i=0;i<240;i++)A.vie(1/60);g.nuit_.on=false', {
  pos: [4, -12],
  amb: 1,
  dur: 4
});
assert.ok(an.T > 0.001 && an.T < 0.06 && an.hf > 0, 'nuit muette ou trop bruyante');
// papier froissé des menus : court, discret, jamais deux fois tout à fait le même
const pf1 = await scene('papier froissé', 'A.papier()', {...champ, dur: 1}),
  pf2 = await scene('papier froissé, bouton principal', 'A.papier(1)', {...champ, dur: 1});
for (const p of [pf1, pf2]) assert.ok(Math.max(...p.pk) > 0.05 && Math.max(...p.pk) < 0.7, 'papier inaudible ou trop fort');
// ralenti au kill : le monde s'étouffe, puis revient ; rien ne sature
const rn = {...champ, dur: 3, suite: [[0.3, 0.45], 'i===0?A.ralenti(.6,.48):A.farReal(at(0,-18),0)'], apres: 0.45, avant: 0.65},
  rl = await scene('kill au ralenti, tir ennemi dedans', '', rn),
  rs = await scene('même scène sans ralenti', '', {...rn, suite: [rn.suite[0], rn.suite[1].replace('A.ralenti(.6,.48)', '0')]});
const re2 = await scene('tir ennemi après le ralenti', '', {
    ...champ,
    dur: 4,
    suite: [[0.05, 2.6], 'i?A.farReal(at(0,-18),0):A.ralenti(.6,.48)'],
    apres: 2.6
  }),
  re3 = await scene('tir ennemi sans ralenti', '', {...champ, dur: 4, suite: [[2.6], tir(0, -18)], apres: 2.6});
console.log('  aigus pendant le ralenti :', Math.round((rl.hf / rs.hf) * 100), '% ; après :', Math.round((re2.hf / re3.hf) * 100), '%');
const kr = await scene('mon tir puis kill au ralenti', '', {...champ, dur: 3, suite: [[0.05, 0.12], 'i?A.ralenti(.6,.48):A.real(0)']});
assert.ok(
  Math.max(...kr.pk) < 0.99 && rl.hf < rs.hf * 0.4 && re2.hf > re3.hf * 0.75 && Math.max(...rl.pk) < 0.99 && rl.part[L] > 0.05,
  'son du ralenti'
);
// 6. changer de sortie en pleine partie ne casse rien
const chg = await scene('changement de sortie à chaud', 'for(const m of [1,2,3,0,2,1,3]){g.cfg.out=m;A.output()}A.real(0)', {
  ...champ,
  apres: 0.12
});
assert.ok(chg.part[AG] + chg.part[AD] > 0.35 && Math.max(...chg.pk) < 1, 'changement de sortie cassé');
// 7. portes : on entend le battant sans rien d'aigu, puis le claquement, à droite quand la porte est à droite, et moins fort de loin
const po = await scene('porte ouverte à droite', 'A.porte(at(3,0,1.2),true)', champ),
  pf = await scene('porte claquée à droite', 'A.porte(at(3,0,1.2),false,1)', champ),
  pl = await scene('porte claquée au loin', 'A.porte(at(25,0,1.2),false,1)', champ);
// part d'aigu : au-dessus de 1,5 kHz, ramenée au volume total
const aigu = r => r.hf / (r.T * Math.sqrt(2 * 44100));
console.log('  part d’aigu, porte ouverte puis claquée :', aigu(po).toFixed(2), aigu(pf).toFixed(2));
assert.ok(aigu(po) < 0.12, 'la porte grince dans l’aigu');
assert.ok(po.T > 0.002 && pf.T > pl.T * 1.8 && pf.part[D] + pf.part[AD] > 0.6 && Math.max(...pf.pk) < 0.95, 'son des portes');
// 8. grenades : le fumigène souffle sans siffler, le flash claque et bouche les oreilles
const fu = await scene('fumigène à droite, 8 m', 'A.fumi(at(8,0,0))', champ),
  fl = await scene('flash devant, 10 m', 'A.flash(at(0,-10,0),.9)', {...champ, dur: 4}),
  fa = await scene('tir ennemi une seconde après un flash', '', {
    ...champ,
    dur: 3,
    // sans le sifflement d'oreille, qui fausserait la mesure
    suite: [[0.05, 1], 'i?A.farReal(at(0,-18),0):A.flash.call(Object.assign(Object.create(A),{tone(){}}),at(0,-10,0),.9)'],
    apres: 1,
    avant: 1.3
  }),
  fb = await scene('le même tir sans flash', '', {...champ, dur: 3, suite: [[1], tir(0, -18)], apres: 1, avant: 1.3});
console.log('  part d’aigu, fumigène :', aigu(fu).toFixed(2), '; aigus restants après le flash :', Math.round((fa.hf / fb.hf) * 100), '%');
assert.ok(fu.T > 0.002 && aigu(fu) < 0.35 && fu.part[D] + fu.part[AD] > 0.55 && Math.max(...fu.pk) < 0.95, 'son du fumigène');
assert.ok(fl.T > fu.T && Math.max(...fl.pk) < 0.99 && fa.hf < fb.hf * 0.6, 'son du flash');
assert.deepEqual(errs, []);
console.log('OK son');
await b.close();
