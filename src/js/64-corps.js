/* ---------- corps des deux autres styles, posés sur le même squelette animé ---------- */
// repère du squelette au repos : x vers la gauche du personnage, z vers le haut, -y vers l'avant
const CORPS = {};
function corps(st, i, sk) {
  i %= VT.length;
  const key = st + '_' + i;
  if (CORPS[key]) return CORPS[key];
  const B = n => sk.bones.findIndex(b => b.name === n),
    P = [],
    N = [],
    K = [],
    I = [],
    W = [],
    A_ = C(VT[i][0]),
    B_ = C(VT[i][1]),
    PO = C(['#f0bd94', '#e8a878', '#f3c8a2', '#c98a5e', '#efb98e', '#a86b45'][i]),
    NO = C('#1b1c22'),
    BL = C('#ffffff'),
    CH = C(['#5a3420', '#2b2019', '#d8a24a', '#3a2418', '#8a4a26', '#1f1a18'][i]),
    BO = C('#3a3230');
  // lie : os seul, ou fonction (x,y,z) → [os, os, part du second]
  const put = (g, lie, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    g = g.index ? g.toNonIndexed() : g;
    _o.position.set(x, y, z);
    _o.rotation.set(rx, ry, rz);
    _o.scale.set(sx, sy, sz);
    _o.updateMatrix();
    g.applyMatrix4(_o.matrix);
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let k = 0; k < p.count; k++) {
      const a = p.getX(k),
        b = p.getY(k),
        d = p.getZ(k);
      P.push(a, b, d);
      N.push(n.getX(k), n.getY(k), n.getZ(k));
      const q = typeof c === 'function' ? c(a, b, d) : c;
      K.push(q.r, q.g, q.b);
      const l = typeof lie === 'function' ? lie(a, b, d) : [lie, 0, 0];
      I.push(l[0], l[1], 0, 0);
      W.push(1 - l[2], l[2], 0, 0);
    }
  };
  const bx3 = (w, d, h) => new T.BoxGeometry(w, d, h),
    sp = (r, a = 22, b = 16) => new T.SphereGeometry(r, a, b),
    Hd = B('Head'),
    To = B('Torso'),
    Ab = B('Abdomen'),
    Ce = B('Chest'),
    Hi = B('Hips');
  if (st === 0) {
    // cartoon : gants, revers, ceinturon, foulard et bottes par-dessus le modèle animé
    const CU = C('#3f2f23'),
      GA = C(['#5a4331', '#3c414c', '#66492f', '#4a5038', '#4f3d30', '#66523a'][i]),
      CR = C(['#4b4a3c', '#33383f', '#4a3f34', '#464334', '#3a3f4a', '#3b3842'][i]),
      FO = C(['#8a4438', '#8b7a4c', '#a89f8b', '#6f6a4a', '#5b7480', '#7c6a86'][i]);
    for (const s of [-1, 1]) {
      const S_ = s > 0 ? 'L' : 'R',
        la = B('LowerArm' + S_),
        wr = B('Wrist' + S_),
        ll = B('LowerLeg' + S_),
        ul3 = B('UpperLeg' + S_);
      put(sp(0.056, 18, 14), wr, GA, s * 0.715, -0.07, 0.546, 0, 0, 0, 1.15, 1, 1.05);
      put(sp(0.023, 12, 10), wr, GA, s * 0.69, -0.122, 0.56, 0, 0, 0, 1.3, 1, 1);
      put(new T.CylinderGeometry(0.062, 0.05, 0.085, 16), la, GA, s * 0.635, -0.062, 0.546, 0, 0, (s * PI) / 2);
      put(new T.TorusGeometry(0.058, 0.013, 8, 18), la, CR, s * 0.592, -0.062, 0.546, 0, PI / 2, 0);
      put(new T.TorusGeometry(0.082, 0.02, 8, 18), ll, CR, s * 0.128, -0.052, -0.7, 0, 0, 0, 1, 1.05, 1);
      put(new T.SphereGeometry(0.066, 14, 10), () => [ul3, ll, 0.55], CU, s * 0.128, -0.098, -0.45, 0, 0, 0, 1, 0.72, 1.1);
    }
    const ce = new T.CylinderGeometry(0.186, 0.19, 0.062, 22, 1);
    ce.rotateX(PI / 2);
    put(ce, Hi, CU, 0, -0.04, 0.045, 0, 0, 0, 1, 0.68, 1);
    put(bx3(0.07, 0.03, 0.058), Hi, C('#a88a4c'), 0, -0.172, 0.045);
    for (const s of [-1, 1]) put(bx3(0.075, 0.055, 0.085), Hi, GA, s * 0.125, -0.135, 0.03, 0, 0, s * 0.35);
    if (i !== 1 && i !== 4) put(new T.TorusGeometry(0.082, 0.036, 10, 22), Ce, FO, 0, -0.03, 0.672, 0.14, 0, 0, 1.05, 1.1, 1);
    if (i === 0 || i === 3) put(new T.ConeGeometry(0.085, 0.15, 4), Ce, FO, 0, -0.15, 0.61, -PI / 2 - 0.2, 0, 0, 1, 0.45, 1);
  } else if (st === 1) {
    // tout en rondeurs : un seul volume souple par membre
    const buste = (x, y, z) =>
      z < 0.077 ? [Hi, Ab, smooth(-0.06, 0.077, z)] : z < 0.3 ? [Ab, To, smooth(0.1, 0.3, z)] : [To, Ce, smooth(0.33, 0.55, z)];
    const pr = [
        [0, -0.18],
        [0.14, -0.165],
        [0.215, -0.1],
        [0.24, 0],
        [0.258, 0.1],
        [0.262, 0.2],
        [0.252, 0.32],
        [0.24, 0.42],
        [0.212, 0.51],
        [0.165, 0.585],
        [0.1, 0.635],
        [0.075, 0.67],
        [0.072, 0.73]
      ].map(([r, h]) => new T.Vector2(r, h)),
      t = new T.LatheGeometry(pr, 30);
    t.rotateX(PI / 2);
    put(t, buste, (x, y, z) => (z < 0.02 ? B_ : A_), 0, -0.035, 0, 0, 0, 0, 1.02, 0.84, 1);
    put(new T.TorusGeometry(0.238, 0.022, 10, 30), buste, BO, 0, -0.035, 0.03, 0, 0, 0, 1.03, 0.86, 1);
    for (const s of [-1, 1]) {
      const S_ = s > 0 ? 'L' : 'R',
        ua = B('UpperArm' + S_),
        la = B('LowerArm' + S_),
        wr = B('Wrist' + S_),
        ul = B('UpperLeg' + S_),
        ll = B('LowerLeg' + S_),
        ft = B('Foot' + S_);
      const bras = x => {
        const u = abs(x);
        return u < 0.18 ? [Ce, ua, smooth(0.09, 0.18, u)] : [ua, la, smooth(0.29, 0.43, u)];
      };
      const ga = new T.CylinderGeometry(0.084, 0.1, 0.5, 18, 14);
      ga.rotateZ(-PI / 2);
      if (s < 0) ga.rotateZ(PI);
      put(ga, bras, x => (abs(x) < 0.36 ? A_ : PO), s * 0.37, -0.055, 0.54);
      put(sp(0.103), bras, A_, s * 0.125, -0.055, 0.535);
      put(sp(0.086), la, PO, s * 0.61, -0.07, 0.544);
      put(sp(0.074), wr, PO, s * 0.68, -0.08, 0.544, 0, 0, 0, 1.12, 1, 1);
      put(sp(0.03, 12, 10), wr, PO, s * 0.655, -0.145, 0.544);
      const gl_ = new T.CylinderGeometry(0.128, 0.104, 0.96, 18, 16);
      gl_.rotateX(PI / 2);
      put(
        gl_,
        (x, y, z) => (z > -0.3 ? [Hi, ul, smooth(0.1, -0.02, z) || 1 - smooth(-0.02, 0.1, z)] : [ul, ll, 1 - smooth(-0.52, -0.34, z)]),
        B_,
        s * 0.118,
        -0.05,
        -0.42
      );
      put(sp(0.104), ll, B_, s * 0.125, -0.06, -0.875);
      put(sp(0.116), ft, BO, s * 0.13, -0.105, -0.915, 0, 0, 0, 0.95, 1.42, 0.72);
    }
    // sac à dos et bretelles, foulard pour certains
    const SA = C(['#a5683c', '#5f8f5a', '#c9553c', '#4f7fc0', '#d9a03a', '#7d68ad'][(i * 5 + 2) % 6]),
      SB = SA.clone().multiplyScalar(0.72);
    put(sp(0.15), To, SA, 0, 0.2, 0.4, 0, 0, 0, 1.12, 0.72, 1.28);
    put(sp(0.085), To, SB, 0, 0.29, 0.33, 0, 0, 0, 1.25, 0.6, 1);
    put(cp(0.03, 0.17), To, SB, 0, 0.2, 0.6, 0, 0, PI / 2);
    for (const s of [-1, 1])
      put(cp(0.02, 0.27), (x, y, z) => [To, Ce, smooth(0.33, 0.55, z)], SB, s * 0.125, -0.215, 0.43, PI / 2 + 0.1, 0, 0);
    if (i % 3 === 0)
      put(
        new T.TorusGeometry(0.098, 0.042, 10, 24),
        Ce,
        C(['#ffd23f', '#ffffff', '#ff6a4a'][((i / 3) | 0) % 3]),
        0,
        -0.035,
        0.668,
        0.12,
        0,
        0
      );
    // tête en œuf, grands yeux qui louchent un peu
    put(sp(0.172, 30, 22), Hd, PO, 0, -0.035, 0.872, 0, 0, 0, 1, 0.97, 1.06);
    const lx = ((i % 3) - 1) * 0.006,
      ly = (((i * 7) % 3) - 1) * 0.006;
    for (const s of [-1, 1]) {
      put(sp(0.054, 20, 16), Hd, BL, s * 0.059, -0.168, 0.89);
      put(sp(0.024, 14, 12), Hd, NO, s * 0.055 + lx, -0.211, 0.89 + ly);
    }
    if (i % 3 === 0)
      put(new T.SphereGeometry(0.181, 26, 14, 0, PI * 2, 0, PI * 0.42), Hd, CH, 0, -0.028, 0.88, PI / 2 - 0.25, 0, 0, 1, 1.1, 1);
    else if (i % 3 === 1) {
      put(new T.SphereGeometry(0.181, 26, 14, 0, PI * 2, 0, PI * 0.44), Hd, B_, 0, -0.03, 0.885, PI / 2 - 0.12, 0, 0, 1, 1.08, 1);
      put(sp(0.036, 14, 10), Hd, A_, 0, -0.01, 1.085);
    } else
      for (let k = 0; k < 5; k++) put(sp(0.05, 14, 10), Hd, CH, cos(k * 1.4) * 0.07, -0.02 + sin(k * 1.4) * 0.06, 1.015 + (k % 2) * 0.02);
    if (i % 2) put(cp(0.012, 0.05), Hd, CH, 0, -0.198, 0.81, 0, 0, PI / 2, 1, 1, 1);
  } else {
    // tout en cubes
    const G = (c, k) => c.clone().multiplyScalar(k);
    put(bx3(0.44, 0.25, 0.36), (x, y, z) => [To, Ce, 0.35], A_, 0, -0.035, 0.475);
    put(bx3(0.42, 0.24, 0.26), Ab, G(A_, 0.86), 0, -0.035, 0.18);
    put(bx3(0.43, 0.25, 0.09), Hi, BO, 0, -0.035, 0.06);
    put(bx3(0.41, 0.24, 0.12), Hi, B_, 0, -0.035, -0.02);
    put(bx3(0.36, 0.05, 0.3), To, G(B_, 0.9), 0, -0.18, 0.45);
    for (const s of [-1, 1]) put(bx3(0.1, 0.05, 0.11), To, G(B_, 1.35), s * 0.1, -0.22, 0.38);
    put(bx3(0.3, 0.13, 0.32), To, G(B_, 0.75), 0, 0.15, 0.46);
    for (const s of [-1, 1]) {
      const S_ = s > 0 ? 'L' : 'R';
      put(bx3(0.27, 0.15, 0.15), B('UpperArm' + S_), A_, s * 0.265, -0.05, 0.54);
      put(bx3(0.25, 0.132, 0.132), B('LowerArm' + S_), PO, s * 0.49, -0.06, 0.544);
      put(bx3(0.09, 0.1, 0.1), B('Wrist' + S_), PO, s * 0.65, -0.08, 0.544);
      put(bx3(0.185, 0.2, 0.5), B('UpperLeg' + S_), B_, s * 0.115, -0.05, -0.2);
      put(bx3(0.17, 0.185, 0.5), B('LowerLeg' + S_), G(B_, 0.82), s * 0.13, -0.07, -0.66);
      put(bx3(0.16, 0.27, 0.11), B('Foot' + S_), BO, s * 0.13, -0.1, -0.935);
    }
    put(bx3(0.27, 0.27, 0.29), Hd, PO, 0, -0.035, 0.855);
    put(bx3(0.285, 0.285, 0.09), Hd, CH, 0, -0.03, 0.985);
    put(bx3(0.285, 0.1, 0.2), Hd, CH, 0, 0.068, 0.9);
    for (const s of [-1, 1]) {
      put(bx3(0.055, 0.012, 0.06), Hd, BL, s * 0.066, -0.172, 0.87);
      put(bx3(0.032, 0.014, 0.05), Hd, NO, s * 0.058, -0.175, 0.868);
      put(bx3(0.07, 0.014, 0.018), Hd, CH, s * 0.066, -0.173, 0.918);
    }
    if (i % 2) put(bx3(0.2, 0.02, 0.07), Hd, CH, 0, -0.175, 0.765);
    else put(bx3(0.09, 0.014, 0.02), Hd, G(PO, 0.55), 0, -0.172, 0.775);
  }
  const g = new T.BufferGeometry();
  for (const [n, a, k] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['color', K, 3],
    ['skinWeight', W, 4]
  ])
    g.setAttribute(n, new T.Float32BufferAttribute(a, k));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(I, 4));
  return (CORPS[key] = g);
}
// les chapeaux du cartoon, à la taille de sa tête
const COIF = (() => {
  const mk = f => {
      const k = new Mk();
      f((g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => k.add(g, 'x', x, y, z, rx, ry, rz, C(c)));
      return k.geo(k.m.get('x'));
    },
    dome = (r, t, sy = 1) => {
      const g = new T.SphereGeometry(r, 24, 12, 0, PI * 2, 0, PI * t);
      g.scale(1, sy, 1);
      return g;
    },
    an = (r, e, sy = 1) => {
      const g = new T.TorusGeometry(r, e, 8, 28);
      g.rotateX(PI / 2);
      g.scale(1, sy, 1);
      return g;
    },
    cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 26),
    bord = (r1, r2, h) => {
      const g = new T.CylinderGeometry(r1, r2, h, 28);
      return g;
    };
  return [
    a => {
      a(dome(0.19, 0.38), '#66704f', 0, 0.73);
      a(an(0.174, 0.011), '#4a5239', 0, 0.8);
      a(an(0.18, 0.006), '#3a3f2d', 0, 0.838);
    }, // casque
    a => {
      a(bord(0.2, 0.275, 0.035), '#8a7d58', 0, 0.797);
      a(dome(0.168, 0.5, 0.74), '#948761', 0, 0.805);
      a(an(0.167, 0.011, 1.6), '#5d5439', 0, 0.83);
    }, // chapeau de brousse
    a => {
      a(dome(0.18, 0.42, 0.92), '#45525f', 0, 0.748);
      a(an(0.171, 0.009), '#353f49', 0, 0.8);
      const v = new T.CylinderGeometry(0.135, 0.15, 0.016, 24, 1, false, PI / 2, PI);
      v.scale(1, 1, 1.05);
      a(v, '#353f49', 0, 0.8, -0.125, 0.13);
      a(new T.SphereGeometry(0.013, 10, 8), '#353f49', 0, 0.915);
    }, // casquette
    a => {
      a(dome(0.187, 0.44, 1.06), '#7c4a3e', 0, 0.735);
      a(an(0.171, 0.022, 1.7), '#68392f', 0, 0.812);
    }, // bonnet
    a => {
      const g = new T.SphereGeometry(0.202, 26, 14);
      g.scale(1, 0.32, 1);
      a(g, '#3e434d', 0.03, 0.842, 0.012, 0, 0, -0.13);
      a(an(0.16, 0.014), '#2c3038', 0, 0.803);
      a(new T.BoxGeometry(0.03, 0.036, 0.012), '#a88a4c', -0.075, 0.835, -0.148, 0, -0.42);
    }, // béret
    a => {
      a(dome(0.19, 0.38), '#7a7056', 0, 0.73);
      a(an(0.174, 0.012), '#575039', 0, 0.8);
      a(an(0.184, 0.013, 1.5), '#3b3a35', 0, 0.835);
      for (const s of [-1, 1])
        (a(new T.CylinderGeometry(0.038, 0.04, 0.03, 16), '#2f3236', s * 0.045, 0.842, -0.185, PI / 2 - 0.25, 0, 0),
          a(new T.CylinderGeometry(0.029, 0.029, 0.034, 16), '#9fb0b5', s * 0.045, 0.843, -0.187, PI / 2 - 0.25, 0, 0));
    }, // casque et lunettes
    a => {
      a(bord(0.262, 0.27, 0.016), '#69513a', 0, 0.8);
      a(cyl(0.128, 0.163, 0.135), '#735a41', 0, 0.868);
      a(an(0.158, 0.012, 1.5), '#3d3026', 0, 0.822);
      a(dome(0.128, 0.5, 0.3), '#735a41', 0, 0.934);
    }, // feutre
    a => {
      a(dome(0.186, 0.4), '#6f4038', 0, 0.737);
      a(an(0.172, 0.012, 1.5), '#5a322c', 0, 0.802);
      a(new T.SphereGeometry(0.026, 12, 8), '#5a322c', 0, 0.81, 0.18);
      for (const s of [-1, 1]) a(new T.ConeGeometry(0.026, 0.12, 4), '#6f4038', s * 0.03, 0.76, 0.2, -0.25, 0, s * 0.3);
    } // bandana
  ].map(mk);
})();
let CHAC = null;
function chac(i) {
  CHAC =
    CHAC ||
    COIF.map(g => {
      const q = g.clone(),
        p = q.attributes.position;
      for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * 0.82, 0.777 + (p.getY(k) - 0.8) * 0.88, p.getZ(k) * 0.87);
      return plis(q, 50);
    });
  return CHAC[i % 8];
}
const chairM = brut(new T.MeshStandardMaterial({vertexColors: true, roughness: 0.85, envMapIntensity: 0.5}), 16, 0);
// casques, dans le même repère local que l'ancien
// chapeaux du style rond : chacun le sien, et ils s'envolent
const CHAP = (() => {
  const mk = f => {
      const k = new Mk();
      f((g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => k.add(g, 'x', x, y, z, rx, ry, rz, C(c)));
      return k.geo(k.m.get('x'));
    },
    dome = (r, t, sy = 1) => {
      const g = new T.SphereGeometry(r, 26, 14, 0, PI * 2, 0, PI * t);
      g.scale(1, sy, 1);
      return g;
    },
    an = (r, e) => {
      const g = new T.TorusGeometry(r, e, 10, 30);
      g.rotateX(PI / 2);
      return g;
    },
    cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, 26);
  return [
    mk(a => {
      a(dome(0.186, 0.36), '#7d8c56', 0, 0.732);
      a(an(0.17, 0.017), '#64733f', 0, 0.81);
    }), // casque
    mk(a => {
      a(cyl(0.29, 0.3, 0.018), '#f2cf74', 0, 0.8);
      a(an(0.293, 0.012), '#e0b552', 0, 0.8);
      a(dome(0.166, 0.5, 0.82), '#f6d885', 0, 0.8);
      a(an(0.166, 0.02), '#e8483c', 0, 0.822);
    }), // paille
    mk(a => {
      a(cyl(0.168, 0.18, 0.17), '#b9c6d6', 0, 0.875);
      a(cyl(0.15, 0.168, 0.02), '#cfd9e6', 0, 0.968);
      a(an(0.182, 0.014), '#93a3b8', 0, 0.795);
      a(new T.CapsuleGeometry(0.021, 0.2, 4, 12), '#4a5570', 0, 0.86, 0.29, PI / 2);
    }), // casserole
    mk(a => {
      a(dome(0.19, 0.42), '#e8483c', 0, 0.735);
      a(an(0.172, 0.034), '#ffffff', 0, 0.795);
      a(new T.SphereGeometry(0.062, 16, 12), '#ffffff', 0, 0.955);
      a(an(0.152, 0.012), '#ffffff', 0, 0.862);
    }), // bonnet
    mk(a => {
      a(new T.BoxGeometry(0.36, 0.025, 0.36), '#ff7a2e', 0, 0.795);
      a(cyl(0.115, 0.152, 0.12), '#ff7a2e', 0, 0.865);
      a(cyl(0.082, 0.115, 0.105), '#ffffff', 0, 0.975);
      a(cyl(0.022, 0.082, 0.17), '#ff7a2e', 0, 1.11);
      a(new T.SphereGeometry(0.022, 12, 8), '#ff7a2e', 0, 1.195);
    }), // cône
    mk(a => {
      const g = new T.SphereGeometry(0.215, 28, 16);
      g.scale(1, 0.36, 1);
      a(g, '#33466e', 0.035, 0.845, 0.01, 0, 0, -0.12);
      a(an(0.158, 0.02), '#26365a', 0, 0.8);
      a(new T.CapsuleGeometry(0.01, 0.03, 3, 8), '#33466e', 0.045, 0.935);
    }), // béret
    mk(a => {
      a(cyl(0.15, 0.155, 0.15), '#ffffff', 0, 0.86);
      a(an(0.156, 0.014), '#dfe6f0', 0, 0.795);
      for (let i = 0; i < 7; i++) {
        const t = i * 0.9;
        a(new T.SphereGeometry(0.082, 14, 10), '#ffffff', cos(t) * 0.1, 0.965, sin(t) * 0.1);
      }
      a(new T.SphereGeometry(0.11, 16, 12), '#ffffff', 0, 0.985);
    }), // toque
    mk(a => {
      a(dome(0.186, 0.38), '#aab6c6', 0, 0.732);
      a(an(0.174, 0.022), '#c98f3a', 0, 0.8);
      a(new T.BoxGeometry(0.03, 0.02, 0.36), '#c98f3a', 0, 0.918);
      for (const s of [-1, 1]) {
        a(cyl(0.034, 0.046, 0.1), '#fff0d2', s * 0.2, 0.86, 0, 0, 0, -s * 1.15);
        a(cyl(0.006, 0.034, 0.15), '#fff0d2', s * 0.265, 0.945, 0, 0, 0, -s * 0.35);
      }
    })
  ];
})(); // viking
const CASQ = [
  null,
  (() => {
    const c = C('#7d8c56'),
      k = new Mk();
    k.add(new T.SphereGeometry(0.186, 28, 14, 0, PI * 2, 0, PI * 0.36), 'x', 0, 0.732, 0, 0, 0, 0, c);
    const t = new T.TorusGeometry(0.17, 0.015, 8, 28);
    t.rotateX(PI / 2);
    k.add(t, 'x', 0, 0.81, 0, 0, 0, 0, C('#64733f'));
    return k.geo(k.m.get('x'));
  })(),
  (() => {
    const c = C('#5d6b3c'),
      k = new Mk();
    k.add(new T.BoxGeometry(0.31, 0.13, 0.31), 'x', 0, 0.86, 0, 0, 0, 0, c)
      .add(new T.BoxGeometry(0.33, 0.03, 0.35), 'x', 0, 0.8, -0.01, 0, 0, 0, C('#48542c'))
      .add(new T.BoxGeometry(0.2, 0.04, 0.2), 'x', 0, 0.94, 0, 0, 0, 0, c);
    return k.geo(k.m.get('x'));
  })()
];
// range les pièces du corps selon le style
// têtes, mains et pieds : plus proches du réel en cartoon, plus gros dans les autres styles
const PROP = {Head: 0.79, WristL: 0.82, WristR: 0.82, FootL: 0.88, FootR: 0.88};
Bot.prototype.habille = function () {
  if (!this.mdl) return;
  this.ech0 = this.ech0 || Object.keys(PROP).map(k => [this.bn[k], this.bn[k].scale.clone(), PROP[k]]);
  for (const [b, e, k] of this.ech0) b.scale.copy(e).multiplyScalar(STY ? 1 : k);
  if (!this.kit) {
    this.kit = [];
    this.base_ = [];
    this.mdl.traverse(o => {
      if (o.isSkinnedMesh) this.base_.push(o);
    });
  }
  if (!this.kit[STY]) {
    const o = this.base_[0],
      m = new T.SkinnedMesh(corps(STY, this.vi, o.skeleton), chairM);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    o.parent.add(m);
    m.bind(o.skeleton, o.bindMatrix);
    this.kit[STY] = m;
  }
  for (const o of this.base_) o.visible = !STY;
  for (const k of [0, 1, 2]) if (this.kit[k]) this.kit[k].visible = STY === k;
  this.vest.visible = this.yeux.visible = !STY;
  this.hel0 = this.hel0 || this.hel.geometry;
  this.hel.geometry = STY === 2 ? CASQ[2] : STY ? CHAP[(this.vi * 5 + 3) % 8] : chac(this.vi * 5 + 3);
  if (this.w != null) this.arm(this.w);
};
// style rond : le buste et la tête suivent le mouvement avec du retard, comme un pantin mou
Bot.prototype.mollesse = function (dt) {
  if (STY !== 1 || !this.mdl || this.dead) return;
  const m = this.mou || (this.mou = {x: new Sp(64, 4.6), z: new Sp(58, 4.2)}),
    sy = sin(this.yaw),
    cy_ = cos(this.yaw),
    f = -(this.v.x * sy + this.v.z * cy_),
    l = this.v.x * cy_ - this.v.z * sy,
    B = this.bn,
    s = hypot(f, l),
    D = V(cy_, 0, -sy),
    F = V(-sy, 0, -cy_),
    h = min(dt, 0.05);
  const a = clamp(m.x.up(h, -f * 0.045), -0.6, 0.6),
    b = clamp(m.z.up(h, -l * 0.07), -0.6, 0.6),
    pas = sin(this.ph) * min(1, s / 3);
  rotW(B.Abdomen, D, a * 0.55);
  rotW(B.Torso, F, b * 0.6 + pas * 0.13);
  rotW(B.Head, D, a * 0.9 + abs(pas) * 0.08);
  rotW(B.Head, F, b * 0.9 - pas * 0.2);
  this.mdl.scale.y = 1 + 0.03 * cos(this.ph * 2) * min(1, s / 3);
};
const flinch0 = Bot.prototype.flinch;
Bot.prototype.flinch = function (z, imp, d) {
  flinch0.call(this, z, imp, d);
  if (STY === 1 && this.mou) {
    this.mou.x.v += rnd(3, 5) * (random() < 0.7 ? 1 : -1);
    this.mou.z.v += sr() * 6;
  }
};
// abattu : il décolle un peu avant de retomber
const drop0 = Bot.prototype.drop;
Bot.prototype.drop = function (z, imp, d, dist) {
  drop0.call(this, z, imp, d, dist);
  if (STY === 1) {
    this.pop = max(this.pop, rnd(2.3, 3.3));
    this.py = 0.01;
    this.v.x *= 1.6;
    this.v.z *= 1.6;
  }
  if (this.mdl) this.mdl.scale.y = 1;
};
const dress0 = Bot.prototype.dress;
Bot.prototype.dress = function (i) {
  this.vi = i;
  dress0.call(this, i);
  this.habille();
};
