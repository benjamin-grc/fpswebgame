/* ---------- modèles : BP-5, V-10, W-94, H-50, S-12, D-50 ---------- */
const nickel_ = () => am_('nk', '#c9ced2', 0.3, 0.8),
  sable_ = () => am_('sa', '#a48d62', 0.7, 0.05);
// fusil compact : le chargeur est derrière la poignée, la visée passe par la poignée de transport
function gBP() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.05, 0.062, 0.45), py, 0, 0.026, 0.055)
    .add(bloc(0.046, 0.05, 0.17), py, 0, -0.022, 0.17)
    .add(bloc(0.042, 0.03, 0.08), py, 0, -0.016, 0.02)
    .add(bloc(0.046, 0.05, 0.13), tn, 0, 0.014, -0.225)
    .add(bloc(0.044, 0.128, 0.018), dk, 0, 0.0, 0.287)
    .add(bloc(0.03, 0.018, 0.16), dk, 0, 0.062, 0.18);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.add(bloc(0.004, 0.02, 0.012), dk, s * 0.0235, 0.014, -0.185 - i * 0.026);
  // poignée de transport
  k.add(bloc(0.02, 0.06, 0.03), py, 0, 0.082, -0.17, 0.35)
    .add(bloc(0.02, 0.06, 0.034), py, 0, 0.082, 0.052, -0.35)
    .add(bloc(0.026, 0.016, 0.25), py, 0, 0.112, -0.058)
    .add(bloc(0.02, 0.006, 0.23), dk, 0, 0.122, -0.058);
  k.add(bloc(0.033, 0.104, 0.046), py, 0, -0.068, 0.014, -0.28)
    .add(bloc(0.012, 0.005, 0.07), dk, 0, -0.05, -0.05)
    .add(bloc(0.012, 0.036, 0.006), dk, 0, -0.034, -0.086)
    .add(bloc(0.007, 0.022, 0.006), gm, 0, -0.034, -0.04, 0.25)
    .add(tige(0.0098, 0.17), dk, 0, 0.026, -0.37)
    .add(tige(0.0145, 0.075, 0.0165), gm, 0, 0.026, -0.47);
  for (let i = 0; i < 3; i++) k.add(bloc(0.035, 0.007, 0.009), dk, 0, 0.026, -0.452 - i * 0.018);
  g.add(k.out());
  const m = new Mk();
  for (let i = 0; i < 4; i++) m.add(bloc(0.025, 0.036, 0.06), i === 3 ? dk : gm, 0, -0.016 - i * 0.031, -i * i * 0.002, i * 0.045);
  g.mag = new T.Group();
  g.mag.add(m.out());
  g.mag.position.set(0, -0.046, 0.16);
  g.add(g.mag);
  g.bolt = new Mk()
    .add(bloc(0.024, 0.012, 0.02), dk, 0, 0.066, -0.06)
    .add(bloc(0.004, 0.018, 0.06), steel_(), 0.0275, 0.034, 0.14)
    .out();
  g.add(g.bolt);
  arms(g, [0, -0.06, 0.018], [-0.004, -0.028, -0.225]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.026, -0.52);
  g.ej = V(0.035, 0.04, 0.13);
  g.sy = 0.148;
  g.sz = -0.27;
  return g;
}
// mini pistolet-mitrailleur : une boîte, le chargeur dans la poignée, une sangle devant pour le tenir
function gVX() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.042, 0.05, 0.21), gm, 0, 0.03, -0.03)
    .add(bloc(0.044, 0.018, 0.2), dk, 0, 0.0, -0.03)
    .add(bloc(0.032, 0.09, 0.048), py, 0, -0.046, 0.0)
    .add(bloc(0.01, 0.005, 0.05), dk, 0, -0.042, -0.055)
    .add(bloc(0.01, 0.034, 0.006), dk, 0, -0.024, -0.08)
    .add(bloc(0.007, 0.02, 0.006), gm, 0, -0.024, -0.05, 0.25)
    .add(tige(0.0115, 0.045), dk, 0, 0.03, -0.155)
    .add(bloc(0.012, 0.022, 0.014), dk, 0, 0.004, -0.128)
    .add(bloc(0.022, 0.07, 0.006), sable_(), 0, -0.035, -0.128, 0.12);
  // crosse en fil de fer, repliée contre le flanc
  k.add(tige(0.0042, 0.17), steel_(), 0.031, 0.042, -0.01)
    .add(tige(0.0042, 0.17), steel_(), 0.031, 0.016, -0.01)
    .add(bloc(0.006, 0.05, 0.012), steel_(), 0.031, 0.029, 0.075)
    .add(bloc(0.03, 0.036, 0.012), dk, 0, 0.026, 0.08);
  g.add(k.out());
  const m = new Mk();
  for (let i = 0; i < 4; i++) m.add(bloc(0.022, 0.034, 0.032), i === 3 ? dk : steel_(), 0, 0.02 - i * 0.034, 0);
  g.mag = new T.Group();
  g.mag.add(m.out());
  g.mag.position.set(0, -0.085, 0);
  g.add(g.mag);
  g.bolt = new Mk()
    .add(bloc(0.012, 0.018, 0.016), dk, 0, 0.062, -0.06)
    .add(bloc(0.004, 0.016, 0.05), steel_(), -0.0225, 0.034, -0.03)
    .out();
  g.add(g.bolt);
  arms(g, [0, -0.046, 0.006], [-0.004, -0.046, -0.12]);
  g.L.rotation.z = 0.5;
  g.mz = V(0, 0.03, -0.19);
  g.ej = V(0.03, 0.04, -0.03);
  g.sy = 0.082;
  g.sz = -0.36;
  return g;
}
// carabine de chasse : bois, laiton, et une boucle sous la poignée qu'on bascule après chaque coup
function gLev() {
  const g = new T.Group(),
    k = new Mk(),
    wd = wood_(),
    st = blue_();
  k.add(bloc(0.034, 0.07, 0.17), br, 0, 0.012, -0.05)
    .add(bloc(0.028, 0.012, 0.15), st, 0, 0.05, -0.05)
    .add(tige(0.0112, 0.5), st, 0, 0.036, -0.39)
    .add(tige(0.0092, 0.43), st, 0, 0.012, -0.355)
    .add(bloc(0.04, 0.046, 0.2), wd, 0, 0.018, -0.24)
    .add(bloc(0.042, 0.05, 0.014), br, 0, 0.02, -0.345)
    .add(bloc(0.03, 0.05, 0.016), st, 0, 0.026, -0.54);
  k.add(bloc(0.03, 0.05, 0.12), wd, 0, -0.022, 0.07, 0.42)
    .add(bloc(0.034, 0.076, 0.17), wd, 0, -0.052, 0.19, 0.2)
    .add(bloc(0.035, 0.112, 0.014), br, 0, -0.07, 0.28, 0.12)
    .add(bloc(0.008, 0.026, 0.01), dk, 0, 0.05, 0.05, -0.5)
    .add(bloc(0.006, 0.022, 0.006), dk, 0, -0.034, -0.012, 0.25);
  g.add(k.out());
  // le levier tourne autour de son axe, sous la culasse
  const l = new Mk()
    .add(bloc(0.009, 0.007, 0.1), st, 0, -0.018, 0.045, 0.1)
    .add(bloc(0.009, 0.044, 0.007), st, 0, -0.03, 0.002)
    .add(bloc(0.009, 0.05, 0.007), st, 0, -0.046, 0.034, 0.2)
    .add(bloc(0.009, 0.007, 0.075), st, 0, -0.07, 0.072, 0.1)
    .add(bloc(0.009, 0.05, 0.007), st, 0, -0.052, 0.11, -0.3);
  g.lev = l.out();
  g.lev.position.set(0, -0.022, -0.03);
  g.bolt = new T.Group();
  g.bolt.add(g.lev);
  g.add(g.bolt);
  g.mag = new T.Group();
  g.mag.add(
    new Mk()
      .add(tige(0.0068, 0.034), br, 0, 0, 0)
      .add(tige(0.005, 0.012, 0.0036), am_('fr', '#d8452c', 0.5, 0), 0, 0, -0.022)
      .out()
  );
  g.mag.position.set(0, 0.0, -0.07);
  g.add(g.mag);
  arms(g, [0, -0.058, 0.056], [-0.004, -0.018, -0.25]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.036, -0.645);
  g.ej = V(0, 0.06, -0.05);
  g.sy = 0.072;
  g.sz = -0.3;
  return g;
}
// fusil lourd : canon énorme, frein de bouche en flèche, chargeur gros comme une brique
function gH50() {
  const g = new T.Group(),
    k = new Mk(),
    q = sable_();
  k.add(bloc(0.058, 0.08, 0.38), q, 0, 0.026, -0.08)
    .add(bloc(0.052, 0.05, 0.2), gm, 0, -0.03, -0.06)
    .add(bloc(0.021, 0.012, 0.42), dk, 0, 0.074, -0.13)
    .add(bloc(0.056, 0.064, 0.24), q, 0, 0.028, -0.38)
    .add(tige(0.0205, 0.42, 0.0175), dk, 0, 0.034, -0.69);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.add(bloc(0.005, 0.026, 0.022), dk, s * 0.0275, 0.028, -0.29 - i * 0.034);
  for (let i = 0; i < 4; i++) k.add(tige(0.0235, 0.014), gm, 0, 0.034, -0.54 - i * 0.05);
  // frein de bouche
  k.add(bloc(0.05, 0.044, 0.04), dk, 0, 0.034, -0.905)
    .add(bloc(0.084, 0.062, 0.026), gm, 0, 0.034, -0.937)
    .add(bloc(0.034, 0.034, 0.05), dk, 0, 0.034, -0.965)
    .add(bloc(0.072, 0.054, 0.024), gm, 0, 0.034, -0.992);
  k.add(tige(0.02, 0.12), gm, 0, 0.03, 0.16)
    .add(bloc(0.046, 0.05, 0.13), q, 0, 0.046, 0.22)
    .add(bloc(0.03, 0.07, 0.06), q, 0, -0.02, 0.25)
    .add(bloc(0.05, 0.15, 0.024), dk, 0, 0.0, 0.3)
    .add(bloc(0.036, 0.11, 0.05), py, 0, -0.094, 0.045, -0.28)
    .add(bloc(0.013, 0.005, 0.07), dk, 0, -0.066, -0.02)
    .add(bloc(0.008, 0.024, 0.006), gm, 0, -0.05, -0.014, 0.25);
  // pieds repliés le long du canon
  for (const s of [-1, 1])
    k.add(tige(0.0062, 0.26), gm, s * 0.022, -0.012, -0.58, 0.02).add(bloc(0.016, 0.012, 0.03), dk, s * 0.022, -0.016, -0.715);
  g.add(k.out());
  g.mag = new T.Group();
  g.mag.add(
    new Mk()
      .add(bloc(0.036, 0.11, 0.115), gm, 0, -0.045, 0, 0.04)
      .add(bloc(0.039, 0.014, 0.12), dk, 0, -0.104, -0.002, 0.04)
      .out()
  );
  g.mag.position.set(0, -0.045, -0.13);
  g.add(g.mag);
  g.bolt = new Mk()
    .add(bloc(0.005, 0.024, 0.1), steel_(), 0.0315, 0.036, -0.1)
    .add(tige(0.0065, 0.04), steel_(), 0.05, 0.036, -0.07, 0, PI / 2)
    .out();
  g.add(g.bolt);
  arms(g, [0, -0.085, 0.046], [-0.004, -0.02, -0.38]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.034, -1.01);
  g.ej = V(0.045, 0.045, -0.1);
  g.sy = 0.112;
  g.sz = -0.28;
  return g;
}
// fusil à cartouches semi-automatique, tambour rond sous la culasse
function gS12() {
  const g = new T.Group(),
    k = new Mk();
  k.add(bloc(0.05, 0.062, 0.28), gm, 0, 0.016, -0.07)
    .add(bloc(0.044, 0.022, 0.22), dk, 0, 0.052, -0.06)
    .add(bloc(0.052, 0.056, 0.17), py, 0, 0.016, -0.295)
    .add(tige(0.0145, 0.32), dk, 0, 0.03, -0.53)
    .add(tige(0.0105, 0.17), gm, 0, 0.0, -0.44)
    .add(tige(0.0205, 0.05), gm, 0, 0.03, -0.69)
    .add(bloc(0.012, 0.034, 0.014), dk, 0, 0.056, -0.62);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.add(bloc(0.004, 0.03, 0.016), dk, s * 0.0265, 0.016, -0.24 - i * 0.034);
  k.add(bloc(0.032, 0.04, 0.17), py, 0, 0.018, 0.15)
    .add(bloc(0.03, 0.028, 0.16), py, 0, -0.03, 0.172, 0.5)
    .add(bloc(0.038, 0.125, 0.018), dk, 0, -0.018, 0.255)
    .add(bloc(0.033, 0.1, 0.046), py, 0, -0.076, 0.034, -0.32)
    .add(bloc(0.012, 0.005, 0.066), dk, 0, -0.05, -0.03)
    .add(bloc(0.007, 0.024, 0.006), gm, 0, -0.036, -0.024, 0.25);
  g.add(k.out());
  const m = new Mk()
    .add(bloc(0.034, 0.05, 0.07), dk, 0, -0.004, 0)
    .add(tige(0.056, 0.05), py, 0, -0.066, 0, 0, PI / 2)
    .add(tige(0.044, 0.056), dk, 0, -0.066, 0, 0, PI / 2)
    .add(tige(0.012, 0.062), am_('fr', '#d8452c', 0.5, 0), 0, -0.066, 0, 0, PI / 2);
  g.mag = new T.Group();
  g.mag.add(m.out());
  g.mag.position.set(0, -0.022, -0.115);
  g.add(g.mag);
  g.bolt = new Mk()
    .add(bloc(0.004, 0.018, 0.09), steel_(), 0.0265, 0.026, -0.08)
    .add(tige(0.0052, 0.032), steel_(), 0.04, 0.026, -0.11, 0, PI / 2)
    .out();
  g.add(g.bolt);
  arms(g, [0, -0.07, 0.036], [-0.004, -0.02, -0.3]);
  g.L.rotation.z = 0.9;
  g.mz = V(0, 0.03, -0.725);
  g.ej = V(0.035, 0.035, -0.08);
  g.sy = 0.088;
  g.sz = -0.29;
  return g;
}
// gros pistolet nickelé, canon triangulaire
function gD50() {
  const g = new T.Group(),
    k = new Mk(),
    s = nickel_();
  k.add(bloc(0.03, 0.024, 0.2), s, 0, 0.002, -0.075)
    .add(bloc(0.03, 0.034, 0.13), s, 0, 0.033, -0.125)
    .add(bloc(0.02, 0.012, 0.13), s, 0, 0.055, -0.125)
    .add(tige(0.0088, 0.006), dk, 0, 0.034, -0.192)
    .add(bloc(0.032, 0.115, 0.05), dk, 0, -0.06, 0.016, -0.2)
    .add(bloc(0.034, 0.06, 0.034), py, 0, -0.056, 0.016, -0.2)
    .add(bloc(0.012, 0.005, 0.056), s, 0, -0.038, -0.046)
    .add(bloc(0.012, 0.034, 0.007), s, 0, -0.022, -0.076)
    .add(bloc(0.007, 0.022, 0.006), br, 0, -0.02, -0.036, 0.25);
  g.add(k.out());
  const b = new Mk()
    .add(bloc(0.034, 0.042, 0.105), s, 0, 0.034, -0.004)
    .add(bloc(0.022, 0.012, 0.1), s, 0, 0.058, -0.004)
    .add(bloc(0.008, 0.024, 0.012), dk, 0, 0.04, 0.056, -0.4);
  for (let i = 0; i < 5; i++) b.add(bloc(0.0355, 0.028, 0.0034), dk, 0, 0.034, 0.038 - i * 0.0085);
  g.bolt = b.out();
  g.add(g.bolt);
  g.mag = new Mk()
    .add(bloc(0.022, 0.1, 0.036), dk, 0, 0, 0, -0.2)
    .add(bloc(0.03, 0.014, 0.05), dk, 0, -0.056, 0.011, -0.2)
    .out();
  g.mag.position.set(0, -0.068, 0.018);
  g.add(g.mag);
  arms(g, [0, -0.057, 0.024], [-0.012, -0.07, 0.004]);
  g.L.rotation.set(0.1, 0.25, 0.12);
  g.mz = V(0, 0.034, -0.2);
  g.ej = V(0.022, 0.05, -0.03);
  g.sy = 0.0715;
  g.sz = -0.42;
  return g;
}
