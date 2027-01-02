/* ---------- son : sorties 5.1, casque 3D ou stéréo, acoustique des lieux ---------- */
// angles des enceintes (degrés, droite positive) et canal dans l'ordre 5.1 du navigateur : G, D, C, grave, arrière G, arrière D
const SPK = [
  [-110, 4],
  [-30, 0],
  [0, 2],
  [30, 1],
  [110, 5]
];
// gains des enceintes pour une direction donnée (puissance constante entre les deux plus proches)
function pan51(az) {
  const o = [0, 0, 0, 0, 0, 0],
    a = ((((az + 180) % 360) + 360) % 360) - 180;
  for (let i = 0; i < 5; i++) {
    const [p, c] = SPK[i],
      [q0, d] = SPK[(i + 1) % 5],
      q = i === 4 ? q0 + 360 : q0,
      x = i === 4 && a < 0 ? a + 360 : a;
    if (x >= p && x <= q) {
      const t = (((x - p) / (q - p)) * PI) / 2;
      o[c] = cos(t);
      o[d] = sin(t);
      break;
    }
  }
  return o;
}
// règle un son en continu : n'écrit que si la valeur a bougé de plus que e, ce qui ne s'entend pas.
// Chaque écriture réveille le fil du son ; à soixante images par seconde, ça compte
function doser(p, v, e = 0) {
  if (p.dit !== undefined && abs(p.dit - v) <= e) return;
  p.value = p.dit = v;
}
const A = {
  c: null,
  last: 0,
  n: 0,
  s: {},
  vr: {},
  amb: [],
  env: {piece: 0, rue: 0, champ: 1, tunnel: 0, murs: [], t: 0},
  init(ctx) {
    if (this.c && !ctx) {
      this.c.resume();
      this.output();
      return;
    }
    try {
      const c = (this.c = ctx || new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'interactive'}));
      this.amb = [];
      this.out = null;
      this.mode = null;
      const G = v => {
        const g = c.createGain();
        g.gain.value = v;
        return g;
      };
      this.G = G;
      const nb = (this.nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)),
        d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = sr();
      // bus : gun = arme du joueur, master = monde, fond = ambiance ; ear = oreille (assourdie après une explosion)
      this.gun = G(1);
      this.gun.channelCount = 2;
      this.gun.channelCountMode = 'explicit';
      this.corps = G(1);
      this.corps.channelCount = 2;
      this.corps.channelCountMode = 'explicit';
      this.queue = G(1);
      this.queue.channelCount = 2;
      this.queue.channelCountMode = 'explicit';
      this.master = G(1);
      this.fond = G(1);
      this.duck = G(1);
      this.mix = G(1);
      this.vol = G(cfg.vol);
      this.lfe = G(1);
      this.ear = c.createBiquadFilter();
      this.ear.type = 'lowpass';
      this.ear.frequency.value = 20000;
      this.ear.Q.value = 0.3;
      this.fil = c.createBiquadFilter();
      this.fil.type = 'lowpass';
      this.fil.frequency.value = 18000;
      this.fil.Q.value = 0.3;
      this.corps.connect(this.master);
      this.master.connect(this.duck);
      this.fond.connect(this.fil);
      this.fil.connect(this.duck);
      this.duck.connect(this.ear);
      this.ear.connect(this.mix);
      this.gun.connect(this.mix);
      this.mix.connect(this.vol);
      this.lp = c.createBiquadFilter();
      this.lp.type = 'lowpass';
      this.lp.frequency.value = 110;
      this.lfe.connect(this.lp);
      const k = new Float32Array(1025);
      for (let i = 0; i < 1025; i++) k[i] = Math.tanh((i / 512 - 1) * 2.6);
      this.sat = c.createWaveShaper();
      this.sat.curve = k;
      this.sat.connect(this.gun);
      // écrêteur doux : linéaire jusqu'à 0,7 puis arrondi, sur chaque canal
      const q = new Float32Array(4097);
      for (let i = 0; i < 4097; i++) {
        const x = (i / 2048 - 1) * 2.5,
          a = abs(x);
        q[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28));
      }
      this.clip = c.createWaveShaper();
      this.clip.curve = q;
      this.pre = G(0.4);
      this.clip.connect(c.destination);
      // réverbérations : une paire avant et une paire arrière par type de lieu
      this.rev = G(1);
      this.rv = {};
      for (const n of ['piece', 'tunnel', 'dehors']) {
        const f = c.createConvolver(),
          b = c.createConvolver();
        f.normalize = b.normalize = false;
        f.buffer = this.ir(n);
        b.buffer = this.ir(n);
        const g = G(n === 'dehors' ? 1 : 0),
          h = G(0.85);
        this.rev.connect(g);
        g.connect(f);
        g.connect(b);
        b.connect(h);
        this.rv[n] = {g, f, h};
      }
      this.output();
      this.load();
      this.ambiance();
      if (this.sb) this.sb = null;
    } catch (e) {
      console.warn('son', e);
      this.c = null;
    }
  },
  /* réponse d'un lieu */
  ir(n) {
    const c = this.c,
      r = c.sampleRate,
      L = {piece: 0.55, tunnel: 2.6, dehors: 2.4}[n],
      b = c.createBuffer(2, floor(r * L), r);
    for (let ch = 0; ch < 2; ch++) {
      const o = b.getChannelData(ch);
      let a = 0,
        q = 0;
      const tp = [];
      if (n === 'dehors')
        for (let i = 0; i < 9; i++) tp.push([0.06 + i * 0.055 + random() * 0.05, 0.5 * exp(-i * 0.32), 0.004 + i * 0.0016]);
      else if (n === 'tunnel')
        for (let i = 1; i < 16; i++) tp.push([i * 0.0081 * (1 + ch * 0.03) + random() * 0.001, 0.7 * exp(-i * 0.16), 0.0009]);
      else for (let i = 0; i < 14; i++) tp.push([0.002 + random() * 0.035, 0.8 * exp(-i * 0.12), 0.0005]);
      for (let i = 0; i < o.length; i++) {
        const t = i / r,
          f =
            n === 'piece'
              ? lerp(7000, 900, min(1, t * 3))
              : n === 'tunnel'
                ? lerp(3200, 420, min(1, t * 0.9))
                : lerp(2600, 240, min(1, sqrt(t) * 0.9)),
          k = 1 - exp((-2 * PI * f) / r);
        a += (sr() - a) * k;
        q += (a - q) * k;
        let e = n === 'piece' ? exp(-t / 0.085) : n === 'tunnel' ? exp(-t / 0.36) * 0.85 : (1 - exp(-t / 0.05)) * exp(-t / 0.42) * 0.34;
        for (const [u, g, w] of tp) {
          const x = (t - u) / w;
          if (x > -3 && x < 3) e += g * exp(-x * x) * (n === 'dehors' ? 1.5 : 2.2);
        }
        o[i] = q * e * {piece: 0.1, tunnel: 0.075, dehors: 0.042}[n] * min(1, (o.length - i) / (r * 0.08));
      }
    }
    return b;
  },
  /* branche la sortie selon le réglage et le matériel */
  output() {
    const c = this.c,
      m = c.destination.maxChannelCount || 2,
      w = cfg.out | 0,
      md = w === 1 ? 'casque' : w === 2 ? 'stereo' : w === 3 ? '5.1' : m >= 6 ? '5.1' : 'casque';
    this.maxc = m;
    if (this.mode === md && this.out) return;
    this.mode = md;
    const s = md === '5.1',
      dst = c.destination,
      G = this.G;
    try {
      if (m >= 6 && dst.channelCount !== 6) dst.channelCount = 6;
      dst.channelInterpretation = 'speakers';
    } catch (e) {}
    for (const n of this.out || [])
      try {
        n.disconnect();
      } catch (e) {}
    for (const n of [this.vol, this.lp, this.gun, this.pre, this.queue])
      try {
        n.disconnect();
      } catch (e) {}
    for (const k in this.rv) {
      try {
        this.rv[k].f.disconnect();
        this.rv[k].h.disconnect();
      } catch (e) {}
    }
    this.out = [];
    const K = n => (this.out.push(n), n);
    this.gun.connect(this.mix);
    this.pre.connect(this.clip);
    if (s) {
      // bus à six canaux
      const mg = (this.mg = K(c.createChannelMerger(6)));
      mg.connect(this.master);
      this.spk = [0, 1, 2, 3, 4, 5].map(i => {
        const g = K(G(1));
        g.channelCount = 1;
        g.channelCountMode = 'explicit';
        g.connect(mg, 0, i);
        return g;
      });
      const gm = K(c.createChannelMerger(6));
      gm.connect(this.mix);
      const ce = K(G(0.42));
      ce.channelCount = 1;
      ce.channelCountMode = 'explicit';
      this.gun.connect(ce);
      ce.connect(gm, 0, 2);
      const re = K(G(0.2)),
        dl = K(c.createDelay(0.1));
      dl.delayTime.value = 0.014;
      const sp_ = K(c.createChannelSplitter(2));
      this.gun.connect(re);
      re.connect(dl);
      dl.connect(sp_);
      sp_.connect(gm, 0, 4);
      sp_.connect(gm, 1, 5);
      // la traîne du coup de feu roule tout autour
      const qa = K(G(0.8)),
        qb = K(G(0.85)),
        qd = K(c.createDelay(0.1));
      qd.delayTime.value = 0.021;
      this.queue.connect(qa);
      qa.connect(this.mix);
      const qs = K(c.createChannelSplitter(2));
      this.queue.connect(qb);
      qb.connect(qd);
      qd.connect(qs);
      qs.connect(gm, 0, 5);
      qs.connect(gm, 1, 4);
      const lm = K(c.createChannelMerger(6));
      this.lp.connect(lm, 0, 3);
      lm.connect(this.vol);
      if (m < 6) {
        const lg = K(G(0.5));
        this.lp.connect(lg);
        lg.connect(this.vol);
      }
      for (const k in this.rv) {
        const r = this.rv[k];
        r.f.connect(this.master);
        const x = K(c.createChannelSplitter(2)),
          y = K(c.createChannelMerger(6));
        r.h.connect(x);
        x.connect(y, 0, 4);
        x.connect(y, 1, 5);
        y.connect(this.master);
      }
      this.vol.connect(this.pre);
    } else {
      this.spk = null;
      this.queue.connect(this.mix);
      for (const k in this.rv) {
        const r = this.rv[k];
        r.f.connect(this.master);
        r.h.connect(this.master);
      }
      const lg = K(G(0.5));
      this.lp.connect(lg);
      lg.connect(this.vol);
      const cp = K(c.createDynamicsCompressor());
      cp.threshold.value = -10;
      cp.knee.value = 8;
      cp.ratio.value = 4;
      cp.attack.value = 0.003;
      cp.release.value = 0.16;
      this.vol.connect(cp);
      cp.connect(this.pre);
    }
    for (const a of this.amb) a.place && a.place();
    this.info();
  },
  info() {
    const e = $('outi');
    if (!e) return;
    const m = this.maxc;
    e.textContent = !this.c
      ? ''
      : this.mode === '5.1'
        ? m >= 6
          ? `5.1 actif, ${m} canaux disponibles.`
          : `5.1 demandé, mais votre sortie n’offre que ${m} canaux : le son est ramené en stéréo.`
        : this.mode === 'casque'
          ? `Casque 3D actif${m >= 6 ? '' : `, sortie à ${m} canaux`}.`
          : 'Stéréo simple.';
  },
  /* place une source : renvoie l'entrée et une fonction pour la déplacer */
  pan(d = 0) {
    const c = this.c;
    if (this.mode === '5.1') {
      const i = this.G(1),
        g = [0, 1, 2, 4, 5].map(ch => {
          const n = this.G(0);
          i.connect(n);
          n.connect(this.spk[ch]);
          return [ch, n];
        });
      return {
        i,
        set(az, el, d) {
          const v = pan51(az),
            w = clamp(1.6 / (d + 0.6), 0, 0.75);
          for (const [ch, n] of g) n.gain.value = v[ch] * sqrt(1 - w) + w * 0.42;
        },
        off() {
          for (const [, n] of g) n.disconnect();
        }
      };
    }
    if (this.mode === 'casque') {
      const p = c.createPanner();
      p.panningModel = d > 75 ? 'equalpower' : 'HRTF';
      p.distanceModel = 'linear';
      p.rolloffFactor = 0;
      p.connect(this.master);
      return {
        i: p,
        set(az, el, d, q) {
          if (p.positionX) {
            p.positionX.value = q.x;
            p.positionY.value = q.y;
            p.positionZ.value = q.z;
          } else p.setPosition(q.x, q.y, q.z);
        },
        off() {
          p.disconnect();
        }
      };
    }
    const p = c.createStereoPanner();
    p.connect(this.master);
    return {
      i: p,
      set(az, el, d) {
        p.pan.value = ((sin(az * deg) * d) / (d + 1.5)) * 0.85;
      },
      off() {
        p.disconnect();
      }
    };
  },
  y() {
    const m = cam.matrixWorld.elements;
    return state === 'play' || state === 'pause' ? me.yaw : atan2(m[8], m[10]);
  },
  dir(p) {
    const dx = p.x - cam.position.x,
      dy = p.y - cam.position.y,
      dz = p.z - cam.position.z,
      d = hypot(dx, dy, dz),
      y = this.y();
    return {d, az: atan2(dx * cos(y) - dz * sin(y), -dx * sin(y) - dz * cos(y)) / deg, el: dy};
  },
  /* un mur entre l'oreille et la source ? (0 = dégagé, 1 = étouffé) */
  occ(p, d) {
    if (d < 1.6 || d > 140) return 0;
    const s = [hitR.t, hitR.b, hitR.m, hitR.n.x, hitR.n.y, hitR.n.z],
      o = cam.position.clone(),
      v = V(p.x - o.x, p.y + 0.15 - o.y, p.z - o.z).multiplyScalar(1 / d);
    let r = 0;
    if (castWorld(o, v, d - 0.7)) {
      r = 0.65;
      v.y += 2.2 / d;
      v.normalize();
      if (castWorld(o, v, d - 0.7)) r = 1;
    }
    hitR.t = s[0];
    hitR.b = s[1];
    hitR.m = s[2];
    hitR.n.set(s[3], s[4], s[5]);
    return r;
  },
  at(p, o = {}) {
    const c = this.c,
      {d, az, el} = this.dir(p),
      g = c.createGain(),
      f = c.createBiquadFilter(),
      s = this.pan(d),
      oc = o.oc ?? this.occ(p, d);
    f.type = 'lowpass';
    f.Q.value = 0.4;
    f.frequency.value = clamp(19000 * exp(-d / (o.air || 60)) * (1 - oc * 0.86), 260, 20000);
    g.gain.value = ((o.g || 1) / (1 + d * (o.k || 0.055))) * (1 - oc * 0.55);
    g.connect(f);
    f.connect(s.i);
    s.set(az, el, d, p);
    const r = c.createGain();
    r.gain.value = (o.rev ?? 1) * (0.14 + min(0.95, d * 0.011) + oc * 0.2);
    f.connect(r);
    r.connect(this.rev);
    this.nv = (this.nv || 0) + 1;
    setTimeout(() => {
      s.off();
      r.disconnect();
      this.nv--;
    }, o.life || 4200);
    return {o: g, t: c.currentTime + (o.now ? 0 : d / 343), d, oc};
  },
  /* enregistrements */
  load() {
    if (typeof SFX === 'undefined') return;
    const c = this.c;
    let left = 0;
    const fin = () => {
      if (--left === 0 && this.c === c) {
        this.sb = null;
        this.bake();
        this.pret = 1;
      }
    };
    for (const n in SFX) {
      this.s[n] = [];
      SFX[n].forEach((b, i) => {
        left++;
        try {
          const s = atob(b),
            a = new Uint8Array(s.length);
          for (let k = 0; k < a.length; k++) a[k] = s.charCodeAt(k);
          c.decodeAudioData(
            a.buffer,
            u => {
              const x = u.getChannelData(0);
              const f = /^(tir|loin)_/.test(n) ? 0.12 : /^echo_/.test(n) ? 0 : 0.012;
              let k = 0;
              while (k < x.length - 1 && abs(x[k]) < f) k++;
              u.t0 = max(0, k / u.sampleRate - (f > 0.1 ? 0.0004 : 0.002));
              this.s[n][i] = u;
              fin();
            },
            fin
          );
        } catch (e) {
          fin();
        }
      });
    }
  },
  // joue une prise au hasard, jamais deux fois la même de suite
  smp(n, out, t, g = 1, rate = 1, len) {
    const l = (this.s[n] || []).filter(Boolean);
    if (!l.length) return false;
    let i = floor(random() * l.length);
    if (l.length > 1 && i === this.vr[n]) i = (i + 1) % l.length;
    this.vr[n] = i;
    const b = l[i],
      c = this.c,
      s = c.createBufferSource(),
      q = c.createGain();
    s.buffer = b;
    s.playbackRate.value = rate * rnd(0.95, 1.05) * this.vit;
    q.gain.value = g;
    s.connect(q);
    q.connect(out);
    t = max(t || 0, c.currentTime);
    if (len) {
      q.gain.setValueAtTime(g, t);
      q.gain.setTargetAtTime(0, t + len * 0.3, len * 0.24);
      s.start(t, b.t0 || 0, len * 1.5 * rate);
    } else s.start(t, b.t0 || 0);
    return true;
  },
  noise(t, dur, vol, type, f0, f1, q, out) {
    const c = this.c,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = this.nb;
    f.type = type;
    f.Q.value = q || 0.7;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(out);
    s.start(t, random() * 1.5, dur + 0.02);
  },
  tone(t, dur, vol, f0, f1, type, out) {
    const c = this.c,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  // coup dans le caisson (ou dans les graves en stéréo)
  sub(t, v, f = 55, dur = 0.22) {
    this.tone(t, dur, v, f * 1.5, f * 0.62, 'sine', this.lfe);
  },
  // les vrais enregistrements servent toujours, que « Tir réaliste » soit coché ou non
  shot(w) {
    if (this.c) this.real(W.indexOf(w), w.sil);
  },
  far(p, big, i, sil) {
    if (this.c) this.farReal(p, i || 0, sil);
  },
  boom(p) {
    if (!this.c) return;
    const {o, t, d, oc} = this.at(p, {g: 2, k: 0.05, air: 90, rev: 0.8}),
      nr = 1 / (1 + d * 0.06);
    this.smp('explosion', o, t, 1, rnd(0.62, 0.8), 0.8);
    this.smp('explosion', o, t + 0.02, 0.5, rnd(0.42, 0.55), 1.3);
    this.smp('grave', o, t, 0.55, 0.8, 1.2);
    this.noise(t, 0.75, 1, 'lowpass', 2600, 60, 0.6, o);
    this.tone(t, 0.5, 1, 95, 24, 'sine', o);
    this.noise(t, 0.02, 1.4, 'highpass', 1800, 0, 0.6, o);
    this.sub(t, 1.3 * nr + 0.1, 46, 0.7);
    this.sub(t + 0.05, 0.6 * nr, 32, 1);
    // retombée des débris, puis oreille assourdie si c'est tout près
    for (let i = 0; i < 7; i++) {
      const q = t + rnd(0.35, 1.5);
      this.smp(random() < 0.5 ? 'choc_terre' : 'choc_pierre', o, q, rnd(0.1, 0.3), rnd(1.1, 1.8));
    }
    if (d < 13 && oc < 0.5) {
      const f = this.ear.frequency,
        n = this.c.currentTime,
        v = lerp(420, 5000, d / 13);
      f.cancelScheduledValues(n);
      f.setValueAtTime(v, n + d / 343);
      f.setTargetAtTime(20000, n + d / 343 + 0.5, lerp(1.1, 0.4, d / 13));
      if (d < 8) this.tone(n + 0.05, 2.6, 0.05 * (1 - d / 8), 3900, 3870, 'sine', this.mix);
    }
  },
  boom_(p) {
    if (!this.c) return;
    const {o, t, d} = this.at(p);
    this.smp('explosion', o, t, 0.55, rnd(0.9, 1.1), 0.6);
    this.smp('choc_pierre', o, t + 0.03, 0.9, 0.7);
    this.smp('choc_pierre', o, t + 0.14, 0.5, 0.9);
    this.noise(t, 0.4, 0.8, 'lowpass', 1500, 120, 0.7, o);
    this.sub(t, 0.5 / (1 + d * 0.08));
  },
  mat(p, m) {
    if (!this.c) return;
    const n = this.c.currentTime;
    if (n - (this.lm || 0) < 0.008 || this.nv > 90) return;
    this.lm = n;
    const {d} = this.dir(p);
    if (d > 75) return;
    const {o, t} = this.at(p, {k: 0.07});
    if (m === 'metal') {
      this.smp('choc_metal', o, t, 0.8, rnd(1.15, 1.7));
      this.tone(t, 0.16, 0.16, rnd(1700, 3100), rnd(900, 1500), 'triangle', o);
      this.noise(t, 0.03, 0.5, 'highpass', 3000, 0, 1, o);
    } else if (m === 'wood') {
      this.smp('choc_bois', o, t, 1, rnd(1, 1.35));
      this.noise(t, 0.045, 0.6, 'bandpass', rnd(1400, 2300), 700, 1.4, o);
      this.noise(t + 0.03, 0.09, 0.16, 'highpass', 2600, 0, 0.8, o);
    } else if (m === 'dirt') {
      this.smp('choc_terre', o, t, 0.8, rnd(1.2, 1.7));
      this.noise(t, 0.09, 0.4, 'lowpass', 1100, 240, 0.8, o);
      this.noise(t + 0.05, 0.2, 0.1, 'highpass', 2400, 0, 0.6, o);
    } else {
      this.smp('choc_pierre', o, t, 1, rnd(1.2, 1.8));
      this.noise(t, 0.05, 0.75, 'bandpass', rnd(2200, 3600), 900, 1, o);
      for (let i = 0; i < 2; i++) this.noise(t + rnd(0.06, 0.3), 0.02, 0.14, 'bandpass', rnd(2500, 5000), 0, 4, o);
    }
  },
  // porte : un bruit de bois sourd quand elle bouge, le claquement quand elle arrive dans son cadre
  porte(p, ouvre, fin) {
    if (!this.c || this.nv > 90 || this.dir(p).d > 45) return;
    const {o, t} = this.at(p, {k: 0.09, life: 1800, oc: fin ? undefined : 0});
    if (fin) {
      this.smp('choc_bois', o, t, 0.75, rnd(0.62, 0.74));
      this.noise(t, 0.03, 0.3, 'bandpass', 1900, 900, 2, o);
      this.tone(t, 0.09, 0.2, 130, 80, 'sine', o);
      return;
    }
    // rien que du bois sourd : tout passe sous un filtre qui coupe l'aigu
    const f = this.c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 650;
    f.connect(o);
    this.smp('choc_bois', f, t, ouvre ? 0.55 : 0.4, rnd(0.5, 0.58));
    this.noise(t + 0.06, 0.3, 0.22, 'lowpass', 420, 260, 0.6, f);
  },
  crack(p) {
    if (!this.c) return;
    const {o, t} = this.at(p, {now: 1, rev: 0.7});
    this.noise(t, 0.012, 1.5, 'highpass', 3200, 0, 0.7, o);
    this.noise(t + 0.001, 0.03, 0.9, 'highpass', 1900, 0, 0.8, o);
    this.noise(t + 0.012, 0.2, 0.34, 'bandpass', 3400, 650, 1.6, o);
  },
  click(f = 2200, v = 0.4, d = 0.03) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.gun;
    if (d >= 0.045 || f < 1000) {
      this.smp(random() < 0.5 ? 'sangle' : 'tissu', o, t, v * 0.45, rnd(0.9, 1.2), 0.35);
    }
    this.smp('clic', o, t, v * 0.85, clamp(f / 1900, 0.62, 1.5), 0.3) || this.noise(t, d, v, 'bandpass', f, f * 0.6, 4, o);
    this.tone(t, 0.03, v * 0.14, f * 0.3, f * 0.17, 'triangle', o);
  },
  /* papier froissé sous le doigt, dans les menus : une grêle de petits craquements très secs, forts et rares ou faibles et
     nombreux, groupés en deux ou trois pressions. Tout est calculé une fois, puis tiré au sort */
  froisser(L, plis) {
    const c = this.c,
      r = c.sampleRate,
      b = c.createBuffer(1, floor(r * L), r),
      o = b.getChannelData(0),
      p = [];
    for (let i = 0; i < plis; i++)
      p.push([i ? L * (0.12 + 0.62 * (i / plis)) + rnd(-0.02, 0.02) : 0.004, rnd(0.018, 0.045) * (1 + L), i ? rnd(0.45, 0.9) : 1]);
    // la feuille qui glisse sur elle-même
    let g = 0,
      h = 0,
      m = 0;
    for (let i = 0; i < o.length; i++) {
      const t = i / r;
      let e = 0;
      for (const [u, d, a] of p) if (t > u) e += a * min(1, (t - u) / 0.004) * exp((u - t) / d);
      const n = sr();
      g += (n - g) * 0.55;
      h += (g - h) * 0.16;
      if (i % 90 === 0) m = random() ** 2;
      o[i] = (g - h) * e * (0.05 + 0.13 * m);
    }
    // les craquements : chacun fait sonner la feuille un instant
    for (const [u, d, a] of p)
      for (let k = 0, n = 34 + 60 * L; k < n; k++) {
        const t = u - d * Math.log(1 - random() * 0.97),
          v = a * 0.055 * min(9, (1 - random()) ** -0.62) * exp((u - t) / (d * 2.4)),
          f = 900 * 9 ** random(),
          q = rnd(0.00025, 0.0016) * (3200 / (f + 1400) + 0.4),
          w = rnd(0, 7),
          s = floor(t * r);
        for (let i = 0, l = floor(q * 7 * r); i < l && s + i < o.length; i++) {
          const x = i / r;
          o[s + i] += v * exp(-x / q) * (sin(PI * 2 * f * x + w) * 0.7 + sr() * 0.45);
        }
      }
    // toutes les prises à la même force, sans aigu qui pique ni craquement qui dépasse
    let x = 0,
      y = 0;
    for (let i = 0; i < o.length; i++) {
      o[i] = y += (o[i] - y) * 0.72;
      x += y * y;
    }
    x = 0.085 / Math.sqrt(x / o.length);
    for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * x * 1.3) * 0.77 * min(1, (o.length - i) / (r * 0.02));
    return b;
  },
  papier(fort) {
    if (!this.c) return;
    const n = fort ? 'chiffon' : 'papier',
      l = (this.s[n] ||= []),
      faire = () => l.push(fort ? this.froisser(0.42, 4) : this.froisser(0.15 + l.length * 0.012, 2));
    // une prise tout de suite, les autres quand la page souffle
    if (!l.length) {
      faire();
      for (let i = 1; i < (fort ? 3 : 6); i++) setTimeout(faire, 300 * i);
    }
    this.smp(n, this.vol, 0, fort ? 0.8 : 0.6, rnd(0.9, 1.12));
  },
  // ce qu'on a sous les pieds
  sol(e) {
    const x = e.p.x,
      z = e.p.z,
      y = e.p.y,
      h = [hitR.t, hitR.b, hitR.m, hitR.n.x, hitR.n.y, hitR.n.z],
      w = castWorld(V(x, y + 0.35, z), V(0, -1, 0), 0.6),
      k = w && hitR.b ? hitR.m : '';
    hitR.t = h[0];
    hitR.b = h[1];
    hitR.m = h[2];
    hitR.n.set(h[3], h[4], h[5]);
    if (k) return k === 'wood' ? 'bois' : k === 'metal' ? 'metal' : k === 'dirt' ? 'terre' : 'pierre';
    if (cur.dep(x, z) > 0.4 && y < -0.3) return 'pierre';
    for (const b of blds) if (abs(x - b.x) < b.nx && abs(z - b.z) < b.nz) return b.sol || (b.vil ? 'bois' : 'pierre');
    if (cur.lac(x, z) < 0.97 && y < cur.eau + 0.12) return 'eau';
    if (cur.ble(x, z) > 0.5) return 'ble';
    return cur.pas(x, z);
  },
  foot(v, p, e) {
    if (!this.c || (p && this.nv > 120)) return;
    const s = this.sol(e || me),
      {o, t} = p ? this.at(p, {k: 0.07, rev: 0.5}) : {o: this.corps, t: this.c.currentTime},
      g = v * (p ? 2.6 : 1.5);
    if (s === 'eau') {
      this.noise(t, 0.22, g * 0.5, 'bandpass', 900, 420, 0.8, o);
      this.noise(t + 0.04, 0.16, g * 0.35, 'highpass', 2600, 0, 0.6, o);
      return;
    }
    // la neige crisse : un coup sourd, puis quatre ou cinq grains serrés
    if (s === 'neige') {
      this.noise(t, 0.1, g * 0.42, 'lowpass', 420, 170, 0.7, o);
      for (let k = 0, u = 0; k < 5; k++, u += rnd(0.016, 0.03))
        this.noise(t + u, rnd(0.025, 0.05), g * (0.3 - k * 0.04) * rnd(0.6, 1.2), 'bandpass', rnd(1500, 3300), rnd(700, 1300), 1.3, o);
      if (v > 0.3) this.smp('tissu', o, t + 0.03, g * 0.12, rnd(1.1, 1.4), 0.3);
      return;
    }
    const n = s === 'ble' ? 'herbe' : s === 'metal' || s === 'glace' ? 'pierre' : s;
    if (s === 'metal') this.smp('choc_metal', o, t, g * 0.16, rnd(0.7, 0.9), 0.25);
    this.smp(n, o, t, g * (n === 'pierre' ? 0.8 : 1), rnd(0.88, 1.08)) || this.noise(t, 0.075, v, 'lowpass', rnd(500, 800), 150, 0.8, o);
    if (s === 'herbe' || s === 'ble')
      this.noise(t + 0.01, s === 'ble' ? 0.2 : 0.08, g * (s === 'ble' ? 0.24 : 0.09), 'highpass', s === 'ble' ? 2500 : 3400, 0, 0.7, o);
    else if (s === 'terre') this.noise(t + 0.02, 0.06, g * 0.12, 'bandpass', rnd(2600, 4200), 0, 1.4, o);
    if (v > 0.3) this.smp('tissu', o, t + 0.03, g * 0.12, rnd(1.1, 1.4), 0.3);
  },
  // coup reçu ou donné, chute
  blow(v, p) {
    if (!this.c) return;
    const {o, t} = p ? this.at(p) : {o: this.corps, t: this.c.currentTime};
    this.smp('choc_corps', o, t, v * 1.3, rnd(0.85, 1.1));
    this.noise(t, 0.07, v * 0.5, 'lowpass', 700, 160, 0.8, o);
    if (!p) this.sub(t, v * 0.5, 62, 0.16);
  },
  /* gestes sur l'arme : chargeur retiré, chargeur engagé, culasse */
  meca(k, h = 1) {
    if (!this.c) return;
    const t = this.c.currentTime,
      o = this.gun,
      r = 1.12 - h * 0.16;
    if (k === 'sort') {
      this.smp('clic', o, t, 0.42, r * 1.15, 0.2);
      this.noise(t + 0.02, 0.13, 0.12, 'bandpass', 1900 * r, 900 * r, 1.6, o);
      this.smp('tissu', o, t + 0.06, 0.2, 1.1, 0.4);
      this.smp('choc_metal', o, t + 0.03, 0.06, r * 1.5, 0.12);
    } else if (k === 'entre') {
      this.noise(t, 0.09, 0.1, 'bandpass', 1000 * r, 2100 * r, 1.8, o);
      this.smp('choc_metal', o, t + 0.07, 0.13, r * 1.05, 0.14);
      this.smp('clic', o, t + 0.075, 0.6, r * 0.85, 0.25);
      this.tone(t + 0.07, 0.06, 0.3, 190 * r, 85, 'triangle', o);
      this.smp('sangle', o, t + 0.12, 0.12, 1.05, 0.35);
    } else {
      this.noise(t, 0.06, 0.16, 'bandpass', 2500 * r, 1500 * r, 2.2, o);
      this.smp('clic', o, t + 0.05, 0.5, r, 0.16);
      this.noise(t + 0.12, 0.05, 0.18, 'bandpass', 1700 * r, 2700 * r, 2.2, o);
      this.smp('choc_metal', o, t + 0.165, 0.16, r * 1.35, 0.12);
      this.smp('clic', o, t + 0.17, 0.62, r * 0.78, 0.2);
      this.tone(t + 0.17, 0.045, 0.26, 240 * r, 110, 'triangle', o);
    }
  },
  shell() {
    if (!this.c) return;
    const y = this.y(),
      {o} = this.at(V(cam.position.x + cos(y) * 1.4 - sin(y) * 0.3, me.p.y + 0.1, cam.position.z - sin(y) * 1.4 - cos(y) * 0.3), {
        oc: 0,
        k: 0,
        rev: 0.4
      }),
      t = this.c.currentTime + 0.36 + random() * 0.16,
      s = this.sol(me),
      h = s === 'pierre' || s === 'bois' || s === 'metal';
    this.smp('douille', o, t, h ? 0.16 : 0.05, h ? rnd(0.95, 1.2) : rnd(0.8, 0.95), h ? 0.6 : 0.2);
  },
  /* lieu : rayons autour de l'oreille, pour la réverbération et les échos */
  sonde() {
    const o = cam.position.clone(),
      E = this.env,
      v = V(),
      m = [];
    let s = 0,
      n = 0;
    const h = [hitR.t, hitR.b, hitR.m, hitR.n.x, hitR.n.y, hitR.n.z];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI + 0.2;
      v.set(cos(a), 0.02, sin(a));
      const d = castWorld(o, v, 46) ? hitR.t : 46;
      s += min(d, 46);
      if (d < 46) {
        n++;
        if (d > 3.5 && hitR.b) m.push({d, p: V(o.x + v.x * d, o.y, o.z + v.z * d)});
      }
    }
    v.set(0, 1, 0);
    const pl = castWorld(o, v, 7);
    hitR.t = h[0];
    hitR.b = h[1];
    hitR.m = h[2];
    hitR.n.set(h[3], h[4], h[5]);
    const mo = s / 10,
      tu = o.y < 0.4 && cur.dep(o.x, o.z) > 1.2 ? 1 : 0;
    me.inT = pl ? 1 : 0;
    E.vt = tu;
    E.vp = pl && !tu ? clamp(1.25 - mo / 26, 0.35, 1) : 0;
    const de = 1 - max(E.vt, E.vp);
    E.vr = de * clamp((n / 10 - 0.25) * 1.5, 0, 1) * clamp(1.5 - mo / 34, 0, 1);
    E.vc = max(0, de - E.vr);
    m.sort((a, b) => a.d - b.d);
    E.murs = m;
  },
  frame(dt) {
    const E = this.env;
    if ((E.t -= dt) < 0) {
      E.t = 0.28;
      this.sonde();
    }
    const k = 1 - exp(-5 * dt);
    E.tunnel += ((E.vt || 0) - E.tunnel) * k;
    E.piece += ((E.vp || 0) - E.piece) * k;
    E.rue += ((E.vr || 0) - E.rue) * k;
    E.champ += ((E.vc ?? 1) - E.champ) * k;
    me.indoor = max(E.tunnel, E.piece);
    if (!this.c) return;
    const c = this.c,
      L = c.listener,
      q = cam.position,
      y = this.y(),
      fx = -sin(y),
      fz = -cos(y);
    if (this.mode === 'casque') {
      if (L.positionX) {
        doser(L.positionX, q.x, 0.01);
        doser(L.positionY, q.y, 0.01);
        doser(L.positionZ, q.z, 0.01);
        doser(L.forwardX, fx, 0.002);
        doser(L.forwardY, 0);
        doser(L.forwardZ, fz, 0.002);
        doser(L.upX, 0);
        doser(L.upY, 1);
        doser(L.upZ, 0);
      } else {
        L.setPosition(q.x, q.y, q.z);
        L.setOrientation(fx, 0, fz, 0, 1, 0);
      }
    }
    doser(this.rv.piece.g.gain, E.piece, 0.002);
    doser(this.rv.tunnel.g.gain, E.tunnel, 0.002);
    doser(this.rv.dehors.g.gain, E.champ * 0.55 + E.rue, 0.002);
    doser(this.fil.frequency, lerp(18000, E.vt ? 380 : 950, me.indoor), 2);
    this.vie(dt);
    // le cœur s'entend quand la vie est basse
    if (state === 'play' && !me.dead && me.hp < 38 && (this.hb = (this.hb || 0) - dt) < 0) {
      this.hb = lerp(0.62, 0.95, me.hp / 38);
      const t = c.currentTime,
        v = lerp(0.5, 0.2, me.hp / 38);
      for (const [u, g] of [
        [0, 1],
        [0.17, 0.7]
      ]) {
        this.tone(t + u, 0.13, v * g, 62, 38, 'sine', this.mix);
        this.sub(t + u, v * g * 0.5, 48, 0.12);
      }
    }
  },
  /* boucle de bruit placée autour du joueur, pour le vent et le blé */
  nappe(type, f, q, az) {
    const c = this.c,
      s = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = this.G(0);
    s.buffer = this.nb;
    s.loop = true;
    s.playbackRate.value = rnd(0.82, 1.12);
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    s.connect(b);
    b.connect(g);
    s.start(0, random() * 1.9);
    const o = {
      b,
      g,
      az,
      v: 0,
      n: [],
      place: () => {
        for (const n of o.n) n.disconnect();
        o.n = [];
        try {
          g.disconnect();
        } catch (e) {}
        const c = this.c;
        if (this.mode === '5.1') {
          const v = pan51(az),
            m = c.createChannelMerger(6);
          o.n.push(m);
          m.connect(this.fond);
          v.forEach((x, i) => {
            if (x > 0.01) {
              const h = this.G(x);
              g.connect(h);
              h.connect(m, 0, i);
              o.n.push(h);
            }
          });
        } else {
          const p = c.createStereoPanner();
          p.pan.value = clamp(sin(az * deg) * 1.1, -1, 1);
          g.connect(p);
          p.connect(this.fond);
          o.n.push(p);
        }
      }
    };
    this.amb.push(o);
    return o;
  },
  ambiance() {
    this.amb = [];
    this.w = [-45, 45, -135, 135].map(a => this.nappe('bandpass', 330, 0.55, a));
    this.bl = [-60, 60, 180].map(a => this.nappe('highpass', 3100, 0.5, a));
    for (const a of this.amb) a.place();
    this.nx = {o: 2, f: 9, c: 40, g: 4, m: 1, n: 1, h: 9, r: 4};
    this.tir = 0;
  },
  // cloche de l'église ou de la gare : partiels inharmoniques, entendue de partout
  cloche(n = 3) {
    if (!this.c || !cur.cloche) return;
    for (let i = 0; i < n; i++) {
      const {o, t} = this.at(V(...cur.cloche), {k: 0.012, air: 170, oc: 0, rev: 1.2, life: 16000, g: 0.34}),
        T0 = t + i * 2.3;
      for (const [f, g, d] of [
        [0.5, 0.5, 7],
        [1, 0.8, 5.5],
        [1.19, 0.55, 4.2],
        [1.5, 0.35, 3.4],
        [2, 0.6, 3],
        [2.52, 0.22, 1.9],
        [3.01, 0.16, 1.4],
        [4.17, 0.1, 0.8]
      ])
        this.tone(T0, d, g * 0.3, 392 * f * rnd(0.999, 1.001), 0, 'sine', o);
      this.noise(T0, 0.03, 0.5, 'bandpass', 2400, 900, 2, o);
    }
  },
  /* sons vivants : vent, blé, oiseaux, ferme, lac, moulin, feux, gouttes */
  vie(dt) {
    const c = this.c,
      t = c.currentTime,
      vl = !!cur.habitee,
      q = cam.position,
      In = me.indoor,
      gu = 0.5 + 0.5 * sin(tm * 0.31) * sin(tm * 0.13 + 1.7) + 0.25 * sin(tm * 0.77),
      ex = 1 - In * 0.6;
    this.w.forEach((a, i) => {
      const g = max(0.12, gu + 0.22 * sin(tm * 0.53 + i * 1.9));
      a.v += (g * (vl ? 0.052 : 0.045) * ex - a.v) * min(1, dt * 2);
      doser(a.g.gain, a.v, 1e-4);
      doser(a.b.frequency, 260 + 240 * g, 0.5);
    });
    let bd = 0;
    if (vl && q.y < 9) for (let i = 0; i < 6; i++) if (cur.ble(q.x + cos(i * 1.05) * 7, q.z + sin(i * 1.05) * 7) > 0.5) bd += 1 / 6;
    if (vl && cur.ble(q.x, q.z) > 0.5) bd = 1;
    this.bl.forEach((a, i) => {
      a.v += (bd * max(0.1, gu + 0.3 * sin(tm * 0.9 + i * 2.1)) * 0.03 * ex - a.v) * min(1, dt * 2);
      doser(a.g.gain, a.v, 1e-4);
    });
    this.tir = max(0, this.tir - dt);
    const N = this.nx;
    if ((N.f -= dt) < 0) {
      N.f = rnd(0.05, 0.16);
      let b = null,
        m = 26;
      for (const s of smokes) {
        const d = hypot(s.x - q.x, s.z - q.z);
        if (d < m) {
          m = d;
          b = s;
        }
      }
      if (b && !vl && random() < 0.8) {
        const {o} = this.at(b, {k: 0.14, now: 1, rev: 0.2, life: 600});
        this.noise(t, rnd(0.008, 0.05), rnd(0.05, 0.35), 'bandpass', rnd(700, 3800), 0, 2.2, o);
        if (random() < 0.25) this.noise(t, 0.35, 0.09, 'lowpass', 420, 160, 0.7, o);
      }
    }
    if (In > 0.6 && this.env.vt && (N.g -= dt) < 0) {
      N.g = rnd(1.2, 4.5);
      const a = rnd(6.3),
        {o} = this.at(V(q.x + cos(a) * rnd(2, 7), q.y + 0.6, q.z + sin(a) * rnd(2, 7)), {rev: 2.4, oc: 0});
      this.smp('goutte', o, t, 0.35, rnd(0.8, 1.3));
    }
    if (!vl) return;
    if (nuit_.on) this.nocturne(dt, N, q, ex);
    // les oiseaux se taisent après des tirs proches, et la nuit
    if (!nuit_.on && (N.o -= dt) < 0) {
      N.o = rnd(2.2, 7);
      if (this.tir <= 0) {
        const l = cur.tr[random() < 0.8 ? 0 : 1],
          k = l.filter(a => hypot(a[0] - q.x, a[1] - q.z) < 70),
          a = k[floor(random() * k.length)];
        if (a) {
          const {o, t: u} = this.at(V(a[0], H(a[0], a[1]) + 5 * a[2], a[1]), {k: 0.045, air: 110, rev: 0.8, oc: 0, life: 7000});
          this.smp('oiseau', o, u, rnd(0.16, 0.34), rnd(0.92, 1.12));
        }
      }
    }
    if (!nuit_.on && cur.bete && (N.c -= dt) < 0) {
      N.c = rnd(7, 20);
      const [n, x, z] = cur.bete(random()),
        d = hypot(x - q.x, z - q.z);
      if (this.tir <= 0 && d < (n === 'coq' ? 170 : 75)) {
        const {o, t: u} = this.at(V(x, 1, z), {k: n === 'coq' ? 0.025 : 0.06, air: 120, rev: 1.1, life: 7000});
        this.smp(n, o, u, n === 'coq' ? 0.8 : 0.4, rnd(0.95, 1.05));
      }
    }
    if ((N.m -= dt) < 0) {
      N.m = rnd(1.4, 2.2);
      const dm = hypot(q.x + 70, q.z + 65),
        dl = cur.lac(q.x, q.z);
      if (dm < 42 && cur === MC) {
        const {o, t: u} = this.at(V(-70, 14.5, -61), {k: 0.05, oc: 0, life: 3000}),
          f = rnd(170, 240);
        this.tone(u, rnd(0.25, 0.5), 0.06, f, f * rnd(0.8, 1.25), 'sawtooth', o);
        this.noise(u + 0.1, 0.5, 0.12, 'bandpass', 420, 260, 3, o);
      }
      if (dl < 1.6) {
        const [x, z] = cur.rive(q.x, q.z),
          {o} = this.at(V(x, cur.eau, z), {k: 0.08, now: 1, rev: 0.3, oc: 0, life: 3000});
        this.noise(t, rnd(0.5, 0.9), 0.16, 'bandpass', rnd(500, 900), rnd(280, 420), 0.9, o);
        this.noise(t + 0.2, 0.4, 0.05, 'highpass', 2600, 0, 0.6, o);
      }
    }
  },
  /* la nuit : grillons dans l'herbe, chouette dans les arbres, grenouilles au lac ; tous se taisent après un tir proche */
  // une stridulation, calculée une fois : des salves de trois coups d'archet très aigus
  strider(f, salves) {
    const c = this.c,
      r = c.sampleRate,
      b = c.createBuffer(1, floor(r * (salves * 0.29 + 0.1)), r),
      o = b.getChannelData(0);
    for (let k = 0; k < salves; k++)
      for (let j = 0; j < 3; j++) {
        const t0 = 0.01 + k * 0.29 + j * 0.042 + rnd(0.004),
          g = rnd(0.75, 1) * [0.7, 1, 0.85][j] * min(1, (k + 1) / 3);
        for (let i = 0, n = floor(r * 0.033); i < n; i++) {
          const t = i / r,
            e = sin((PI * i) / n) ** 0.8 * (0.8 + 0.2 * sin(t * 760));
          o[floor(t0 * r) + i] += g * e * (sin(2 * PI * f * t) * 0.8 + sin(4 * PI * f * t + 0.4) * 0.09);
        }
      }
    return b;
  },
  nocturne(dt, N, q, ex) {
    if (!this.s.grillon) this.s.grillon = [4150, 4420, 4680, 3890].map((f, i) => this.strider(f, 5 + i * 2));
    if (this.tir > 0) return;
    if ((N.n -= dt) < 0) {
      N.n = rnd(0.35, 1.1);
      const a = rnd(6.3),
        d = rnd(5, 26),
        x = q.x + cos(a) * d,
        z = q.z + sin(a) * d;
      if (max(abs(x), abs(z)) < 110 && cur.pas(x, z) === 'herbe' && cur.lac(x, z) > 1) {
        const {o, t} = this.at(V(x, H(x, z) + 0.2, z), {k: 0.075, air: 90, rev: 0.25, life: 5000});
        this.smp('grillon', o, t, 0.075 * ex, rnd(0.97, 1.03));
      }
    }
    // hou... hou, hou-hou
    if ((N.h -= dt) < 0) {
      N.h = rnd(16, 38);
      const l = cur.tr[random() < 0.5 ? 0 : 1].filter(a => hypot(a[0] - q.x, a[1] - q.z) < 90),
        a = l[floor(random() * l.length)];
      if (a) {
        const {o, t} = this.at(V(a[0], H(a[0], a[1]) + 6 * a[2], a[1]), {k: 0.028, air: 130, rev: 1.6, oc: 0, life: 9000}),
          f = rnd(345, 395);
        for (const [u, l, g, p] of [
          [0, 0.62, 1, 1],
          [1.55, 0.2, 0.55, 0.98],
          [1.85, 0.2, 0.7, 1.01],
          [2.16, 0.95, 1, 0.97]
        ]) {
          const c = this.c,
            s = c.createOscillator(),
            v = c.createOscillator(),
            vg = c.createGain(),
            e = c.createGain();
          s.type = 'sine';
          s.frequency.setValueAtTime(f * p * 0.93, t + u);
          s.frequency.linearRampToValueAtTime(f * p, t + u + l * 0.3);
          s.frequency.linearRampToValueAtTime(f * p * 0.9, t + u + l);
          v.frequency.value = 11;
          vg.gain.value = 5;
          v.connect(vg);
          vg.connect(s.frequency);
          e.gain.setValueAtTime(0, t + u);
          e.gain.linearRampToValueAtTime(0.16 * g, t + u + l * 0.25);
          e.gain.linearRampToValueAtTime(0.12 * g, t + u + l * 0.7);
          e.gain.linearRampToValueAtTime(0, t + u + l);
          s.connect(e);
          e.connect(o);
          s.start(t + u);
          v.start(t + u);
          s.stop(t + u + l + 0.05);
          v.stop(t + u + l + 0.05);
          this.noise(t + u, l, 0.012 * g, 'bandpass', f * 2, f * 2, 1.5, o);
        }
      }
    }
    if ((N.r -= dt) < 0) {
      N.r = rnd(0.8, 3.2);
      if (cur.lac(q.x, q.z) < 2.1) {
        const a = rnd(6.3),
          [x, z] = cur.rive(q.x + cos(a) * 20, q.z + sin(a) * 20),
          {o, t} = this.at(V(x, cur.eau + 0.1, z), {k: 0.055, air: 80, rev: 0.7, oc: 0, life: 3000}),
          f = rnd(420, 620);
        for (let k = 0, n = 5 + floor(random() * 5); k < n; k++)
          this.tone(t + k * 0.034, 0.026, 0.1, f * (1 + k * 0.012), f * 0.8, 'sawtooth', o);
      }
    }
  },
  /* essai des enceintes, une par une */
  essai(cb) {
    if (!this.c) return;
    const t = this.c.currentTime + 0.1,
      L = [
        ['Avant gauche', -30, 0],
        ['Centre', 0, 2],
        ['Avant droite', 30, 1],
        ['Arrière droite', 110, 5],
        ['Arrière gauche', -110, 4],
        ['Caisson de basses', null, 3]
      ];
    L.forEach(([n, az], i) => {
      const u = t + i * 1.15;
      setTimeout(() => cb(n), (u - this.c.currentTime) * 1000);
      if (az === null) {
        this.sub(u, 1.1, 48, 0.9);
        this.sub(u + 0.4, 1.1, 40, 0.6);
        return;
      }
      const s = this.pan(),
        y = this.y() - az * deg,
        g = this.G(1);
      g.connect(s.i);
      s.set(az, 0, 6, V(cam.position.x - sin(y) * 6, cam.position.y, cam.position.z - cos(y) * 6));
      for (let k = 0; k < 3; k++) {
        this.noise(u + k * 0.22, 0.12, 0.7, 'bandpass', 1400, 900, 0.8, g);
        this.tone(u + k * 0.22, 0.12, 0.3, 660, 640, 'triangle', g);
      }
      setTimeout(() => s.off(), (i + 3) * 1150);
    });
    setTimeout(() => cb(''), L.length * 1150 + 400);
  }
};
