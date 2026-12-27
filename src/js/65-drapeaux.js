/* ---------- drapeaux ---------- */
const flags = SITES.map(s => {
  const f = {...s, v: 0, own: 0, con: 0},
    g = new T.Group();
  g.position.set(s.x, H(s.x, s.z), s.z);
  const p = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, 9, 10), S('#c9ccc6', 0.4, 0.6));
  p.position.y = 4.5;
  p.castShadow = true;
  g.add(p);
  f.cl = new T.Mesh(
    new T.PlaneGeometry(2.4, 1.4, 12, 4),
    new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 0.9, color: C('#e8e4d8')})
  );
  f.cl.castShadow = true;
  f.cl.position.y = 8.1;
  g.add(f.cl);
  f.g = g;
  f.b0 = f.cl.geometry.attributes.position.array.slice();
  scene.add(g);
  return f;
});
const FC = [C('#e8e4d8'), C('#2f8fe0'), C('#e23b26')];
flags.forEach((f, i) => {
  $('fls').insertAdjacentHTML('beforeend', `<div class="fl"><u></u><b>${f.n}</b></div>`);
  f.el = $('fls').children[i];
});
const tk = [150, 150];
let bleed = 0;
function upFlags(dt) {
  let own = 0;
  for (const f of flags) {
    let a = 0,
      b = 0;
    for (const e of [...bots, me]) if (!e.dead && !e.dummy && hypot(e.p.x - f.x, e.p.z - f.z) < 11) e.team ? b++ : a++;
    f.con = a && b;
    const d = clamp(a - b, -3, 3);
    if (mode === 'conquest' && d) {
      const o = f.v;
      f.v = clamp(f.v + d * dt * 0.07, -1, 1);
      if ((f.own === 1 && f.v <= 0) || (f.own === -1 && f.v >= 0)) f.own = 0;
      const n = f.v >= 1 ? 1 : f.v <= -1 ? -1 : f.own;
      if (n !== f.own) {
        f.own = n;
        if (n) {
          feed(`<span class="${n > 0 ? 'a' : 'f'}">${n > 0 ? 'Les alliés' : "L'ennemi"}</span> tient le point ${f.n}`);
          if (n > 0 && hypot(me.p.x - f.x, me.p.z - f.z) < 11) points('Point capturé', 250);
        }
      }
    }
    f.cl.material.color.lerp(FC[f.own === 1 ? 1 : f.own === -1 ? 2 : 0], 1 - exp(-4 * dt));
    const p = f.cl.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = f.b0[i * 3] + 1.2;
      p.setXYZ(i, x + 0.05, f.b0[i * 3 + 1] - x * x * 0.03, sin(x * 2.6 - tm * 5.5) * 0.13 * x);
    }
    p.needsUpdate = true;
    f.cl.position.y = lerp(5.6, 8.1, f.own ? abs(f.v) : max(0.0, abs(f.v)));
    own += f.own;
    const u = f.el.firstChild;
    u.style.height = abs(f.v) * 100 + '%';
    u.style.background = f.v > 0 ? 'var(--ally)' : 'var(--foe)';
    f.el.style.borderColor = f.own > 0 ? 'var(--ally)' : f.own < 0 ? 'var(--foe)' : '#fff';
  }
  if (mode === 'conquest' && own && (bleed += dt * abs(own) * 0.35) > 1) {
    bleed = 0;
    tk[own > 0 ? 1 : 0]--;
    tickets();
  }
  const f = flags.find(f => hypot(me.p.x - f.x, me.p.z - f.z) < 11),
    c = $('cap');
  c.hidden = !f || me.dead || mode !== 'conquest';
  if (f && !c.hidden) {
    c.firstElementChild.textContent = f.con
      ? `Point ${f.n} disputé`
      : f.own === 1 && f.v >= 1
        ? `Point ${f.n} tenu`
        : `Capture du point ${f.n}`;
    const i = c.querySelector('i');
    i.style.width = abs(f.v) * 100 + '%';
    i.style.background = f.v >= 0 ? 'var(--ally)' : 'var(--foe)';
  }
}
function tickets() {
  $('tA').firstChild.textContent = max(0, tk[0]);
  $('tB').firstChild.textContent = max(0, tk[1]);
  if (mode === 'conquest' && state === 'play' && (tk[0] <= 0 || tk[1] <= 0)) end(tk[1] <= 0);
}
