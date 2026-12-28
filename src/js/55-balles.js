/* ---------- balles ---------- */
const bul = [],
  trm = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({
      color: '#fff',
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    }),
    90
  );
trm.frustumCulled = false;
for (let i = 0; i < 90; i++) {
  trm.setColorAt(i, new T.Color(1, 1, 1));
  trm.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0));
}
scene.add(trm);
const tC = [new T.Color(1, 0.82, 0.5), new T.Color(1, 0.42, 0.28)];
function bullet(o, p, d, vel, dmg, mz, w) {
  bul.push({o, p, o0: p.clone(), v: d.multiplyScalar(vel), dmg, off: mz.clone().sub(p), d: 0, w, t: 0, near: !foe(o, me)});
}
function hitBot(e, o, d, mx) {
  const y = e.p.y,
    k = e.cr ? 0.72 : 1,
    couche = e.ca > 0.5;
  if (
    hypot(
      e.p.x - o.x - d.x * clamp((e.p.x - o.x) * d.x + (e.p.z - o.z) * d.z, 0, mx),
      e.p.z - o.z - d.z * clamp((e.p.x - o.x) * d.x + (e.p.z - o.z) * d.z, 0, mx)
    ) > (couche ? 2.2 : 1.2)
  )
    return null;
  const B = {x: e.p.x, z: e.p.z, c: cos(e.yaw), s: sin(e.yaw)};
  let r = null;
  const f = (y0, y1, hx, hz, z, zf = 0) => {
    B.y = y + ((y0 + y1) / 2) * k;
    B.hy = ((y1 - y0) / 2) * k;
    B.hx = hx;
    B.hz = hz;
    B.x = e.p.x - sin(e.yaw) * zf;
    B.z = e.p.z - cos(e.yaw) * zf;
    const t = rayBox(B, o.x, o.y, o.z, d.x, d.y, d.z, mx);
    if (t >= 0 && (!r || t < r.t)) r = {t, z};
  };
  if (couche) {
    // un ami allongé : la tête devant, le corps et les jambes derrière elle
    f(0.08, 0.5, 0.2, 0.2, 'head', 0.05);
    f(0, 0.42, 0.27, 0.42, 'body', -0.55);
    f(0, 0.3, 0.21, 0.38, 'leg', -1.32);
    return r;
  }
  f(1.47, 1.9, 0.2, 0.2, 'head', 0.02);
  f(0.86, 1.49, 0.27, 0.2, 'body');
  f(0, 0.86, 0.21, 0.17, 'leg');
  return r;
}
function upBullets(dt) {
  let n = 0;
  for (let i = bul.length; i--;) {
    const b = bul[i];
    b.t += dt;
    b.v.y -= 9.8 * dt;
    const sp_ = b.v.length(),
      l = sp_ * dt,
      d = _v.copy(b.v).multiplyScalar(1 / sp_);
    let end = l,
      ent = null,
      z = null,
      dead = false;
    const wh = castWorld(b.p, d, l);
    if (wh) {
      end = hitR.t;
      dead = true;
    }
    const wn = hitR.n.clone(),
      wm = hitR.m,
      wb = hitR.b;
    // la balle d'un ami ne blesse et ne casse rien ici : c'est chez lui qu'elle touche, et le serveur nous le dit
    const ami = b.o.net;
    for (const e of bots) {
      if (ami || e.dead || !foe(e, b.o)) continue;
      const r = hitBot(e, b.p, d, end);
      if (r) {
        end = r.t;
        ent = e;
        z = r.z;
        dead = true;
      } else if (b.o === me && !e.dummy) {
        const u = (e.p.x - b.p.x) * d.x + (e.p.y + 1.2 - b.p.y) * d.y + (e.p.z - b.p.z) * d.z;
        if (u > 0 && u < end && hypot(b.p.x + d.x * u - e.p.x, b.p.y + d.y * u - e.p.y - 1.2, b.p.z + d.z * u - e.p.z) < 1.3) e.duck_();
      }
    }
    if (b.o !== me && foe(b.o, me) && !me.dead) {
      const B =
          me.co && me.h < 0.8
            ? {
                x: me.p.x + sin(me.yaw) * 0.72,
                z: me.p.z + cos(me.yaw) * 0.72,
                y: me.p.y + 0.2,
                hx: 0.27,
                hz: 0.92,
                hy: 0.2,
                c: cos(me.yaw),
                s: sin(me.yaw)
              }
            : {x: me.p.x, z: me.p.z, y: me.p.y + me.h * 0.52, hx: 0.27, hz: 0.27, hy: me.h * 0.52, c: 1, s: 0},
        t = ami ? -1 : rayBox(B, b.p.x, b.p.y, b.p.z, d.x, d.y, d.z, end);
      if (t >= 0) {
        end = t;
        ent = me;
        z = 'body';
        dead = true;
      } else if (leaning() && !ami) {
        const c = cam.position,
          h = {x: c.x, y: c.y - 0.06, z: c.z, hx: 0.16, hy: 0.2, hz: 0.16, c: 1, s: 0},
          u = rayBox(h, b.p.x, b.p.y, b.p.z, d.x, d.y, d.z, end);
        if (u >= 0) {
          end = u;
          ent = me;
          z = 'body';
          dead = true;
        }
      }
      if (!b.near && !ent) {
        const u = clamp(_p.subVectors(cam.position, b.p).dot(d), 0, end);
        _q.copy(b.p).addScaledVector(d, u);
        const q = _q.distanceTo(cam.position);
        if (q < 2.6 && u < end) {
          b.near = 1;
          A.crack(_q);
          me.sup = min(1, me.sup + 0.3);
          me.trauma = max(me.trauma, 0.17);
        }
      }
    }
    let pl = null;
    if (jeu.stand && !ent && (pl = hitPlate(b.p, d, end))) {
      end = pl.t;
      dead = true;
    }
    b.p.addScaledVector(d, end);
    b.d += end;
    if (pl) {
      ring(pl, b, d, b.w);
    } else if (ent) {
      const f = b.w && b.w.cal ? 1 : b.w && b.w.pel ? clamp(1.3 - b.d / 28, 0.2, 1) : clamp(1.15 - b.d / 130, 0.55, 1),
        D = b.dmg * f * (z === 'head' ? (b.w ? max(b.w.hs, b.o === me ? 3 : 0) : 1.6) : z === 'leg' ? 0.8 : 1);
      if (ent === me) {
        for (let k = 0; k < 5; k++)
          smoke.add(b.p, d.x * rnd(-1, 2) + sr(), rnd(1.2), d.z * rnd(-1, 2) + sr(), rnd(0.2, 0.45), 0.08, 0.36, COL.flesh, 0.6, 2, 2);
      } else splash(b.p, d.clone(), ent, z, b.w && (b.w.cal || b.w.pel));
      hurt.z = z;
      hurt(
        ent,
        D,
        b.o,
        b.o0,
        z === 'head',
        b.w ? b.w.name : 'Fusil',
        d.clone().multiplyScalar(b.w && b.w.cal ? 9 : b.w && b.w.pel ? clamp(13 - b.d * 0.7, 3, 13) : 4),
        b.d
      );
    } else if (wh) {
      impact(b.p, wn, wm, wb, b.w && b.w.cal ? 1.7 : 1);
      if (wm === 'metal' && random() < 0.3) A.ric(b.p);
      if (wb && wb.wall && b.o === me) {
        wb.hpb = (wb.hpb || 0) + (b.w && b.w.gros ? 7 : b.w && b.w.cal ? 4 : b.w && b.w.pel ? 0.7 : 1);
        if (wb.hpb > 12) {
          casser(wb, b.o0);
          A.mat(b.p, 'stone');
          A.boom_(b.p);
        }
      }
      if (wb && wb.red && !ami) {
        wb.hpb = (wb.hpb || 0) + 1;
        if (wb.hpb >= 2) pop(wb, b.o, 0.05);
      }
      if (wb && wb.m === 'wood' && wb.br && !ami) {
        wb.hpb = (wb.hpb || 0) + (b.w && b.w.gros ? 8 : b.w && b.w.cal ? 3 : 1);
        if (wb.hpb > 7) casser(wb, b.o0);
      }
    }
    if (n < 90 && b.d > 1.5) {
      const L = min(b.d * 0.8, b.o === me ? 7 : 9),
        fd = max(0, 1 - b.d / 28);
      _o.position
        .copy(b.p)
        .addScaledVector(b.off, fd)
        .addScaledVector(d, -L / 2);
      _o.lookAt(_p.copy(_o.position).add(d));
      const th = 0.012 + _o.position.distanceTo(cam.position) * 0.0011;
      _o.scale.set(th, th, L);
      _o.updateMatrix();
      trm.setMatrixAt(n, _o.matrix);
      trm.setColorAt(n, tC[b.o === me ? 0 : 1]);
      n++;
    }
    if (dead || b.t > 2.2 || b.p.y < -30) bul.splice(i, 1);
  }
  trm.count = n;
  trm.instanceMatrix.needsUpdate = true;
  trm.instanceColor.needsUpdate = true;
}
