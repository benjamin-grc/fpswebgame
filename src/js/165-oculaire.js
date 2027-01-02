/* ---------- l'oculaire : une lunette ne grossit que dans son verre, tout autour on garde la vue ---------- */
// quand on l'épaule, le monde est dessiné une seconde fois, en petit et de très près, et cette image est posée sur le verre
// al : 0 verre sombre, 1 on voit au travers ; f : part de la demi-hauteur de l'écran que couvre le verre ;
// ex, ey : ce que l'œil ressent des mouvements de l'arme, en radians ; la balle part au milieu de l'image
const lun = {al: 0, f: 0.5, zoom: 3, ex: 0, ey: 0, n: 0, rt: null, im: null};
// le réticule, gravé dans le verre : des traits fins et sombres, rien de coloré en plein jour. En rouge, la gravure ; en vert, le centre :
// la nuit, l'un rougeoie à peine, l'autre un peu plus. L'unité est le rayon du verre
// une branche : un trait fin depuis le centre, puis une barre plus large qui guide l'œil ; e, E : leurs épaisseurs
const branche = (trait, x, y, d0, d1, e, E) => {
  trait(e, [x * d0, y * d0, x * d1, y * d1]);
  trait(E, [x * d1, y * d1, x * 0.99, y * 0.99]);
};
// une graduation en travers de la branche
const cran_ = (trait, x, y, d, l, e) => trait(e, [x * d - y * l, y * d - x * l, x * d + y * l, y * d + x * l]);
const RETI = {
  // chevron fin : on vise avec la pointe
  x2: (trait, feu) => {
    feu(0.0085, [-0.046, 0.058, 0, 0, 0.046, 0.058]);
    for (const [y, l] of [
      [0.15, 0.032],
      [0.22, 0.024],
      [0.29, 0.016]
    ])
      trait(0.006, [-l, y, l, y]);
    trait(0.005, [0, 0.1, 0, 0.34]);
    for (const s of [-1, 1]) branche(trait, s, 0, 0.36, 0.56, 0.005, 0.011);
    branche(trait, 0, 1, 0.5, 0.66, 0.005, 0.011);
  },
  // croix ouverte en son milieu, un point au centre
  x3: (trait, feu) => {
    feu(0.011, [0, 0, 0, 0]);
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [0, 1]
    ]) {
      branche(trait, x, y, 0.045, 0.58, 0.0046, 0.0125);
      for (let i = 1; i < 6; i++) cran_(trait, x, y, 0.05 + i * 0.085, i % 2 ? 0.009 : 0.017, 0.0046);
    }
    trait(0.0046, [0, -0.045, 0, -0.16]);
  },
  // la même, plus dégagée, avec quatre petits coins pour viser vite de près
  vari: (trait, feu) => {
    feu(0.0095, [0, 0, 0, 0]);
    for (const a of [-45, 45, 135, 225]) {
      const l = [];
      for (let i = -4; i <= 4; i++) l.push(0.115 * cos((a + i * 5) * deg), 0.115 * sin((a + i * 5) * deg));
      feu(0.0062, l);
    }
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [0, 1]
    ]) {
      branche(trait, x, y, 0.16, 0.62, 0.0044, 0.0125);
      for (let i = 0; i < 4; i++) cran_(trait, x, y, 0.23 + i * 0.09, 0.013, 0.0044);
    }
  },
  // croix très fine, graduée, pour ne rien cacher de ce qui est loin
  x6: (trait, feu, mot) => {
    feu(0.0095, [0, 0, 0, 0]);
    for (const [x, y] of [
      [-1, 0],
      [1, 0],
      [0, 1],
      [0, -1]
    ]) {
      if (y < 0) trait(0.0034, [0, -0.028, 0, -0.26]);
      else branche(trait, x, y, 0.028, 0.68, 0.0034, 0.0115);
      for (let i = 1; i < (y < 0 ? 4 : 11); i++) cran_(trait, x, y, i * 0.06, i % 2 ? 0.008 : 0.016, 0.0034);
    }
    for (let i = 2; i < 11; i += 2) mot(String(i), 0.042, i * 0.06);
  }
};
const RETI_ = {};
function reticule(id) {
  return (RETI_[id] ||= tex(1024, g => {
    const q = n => (v, i) => 512 + v * 512 * (i % 2 ? 1 : n),
      trace = c => (e, l) => {
        const p = l.map(q(1));
        g.strokeStyle = c;
        g.lineWidth = e * 512;
        g.beginPath();
        g.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) g.lineTo(p[i] + (p.length === 4 && p[i] === p[0] && p[i + 1] === p[1] ? 0.01 : 0), p[i + 1]);
        g.stroke();
      };
    g.fillStyle = '#000';
    g.fillRect(0, 0, 1024, 1024);
    g.globalCompositeOperation = 'lighter';
    g.lineJoin = 'miter';
    const trait = trace('#f00'),
      rond = trace('#0f0');
    RETI[id](
      trait,
      (e, l) => {
        g.lineCap = l[0] === l[2] && l[1] === l[3] ? 'round' : 'butt';
        rond(e, l);
        g.lineCap = 'butt';
      },
      (t, x, y) => {
        g.fillStyle = '#f00';
        g.font = '500 16px Jost, sans-serif';
        g.textBaseline = 'middle';
        g.fillText(t, 512 + x * 512, 513 + y * 512);
      }
    );
  }));
}
const oculM = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  toneMapped: false,
  uniforms: {im: {value: null}, re: {value: null}, al: {value: 0}, om: {value: new T.Vector2()}, nt: gNuit.nt},
  vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 p;uniform sampler2D im,re;uniform float al,nt;uniform vec2 om;
 void main(){float r=length(p);
 // le verre arrondit à peine les bords, et y sépare un peu les couleurs
 vec2 q=p*(.958+.042*r*r);float k=.0018*r*r;
 vec3 c=vec3(texture2D(im,q*(.5+k)+.5).r,texture2D(im,q*.5+.5).g,texture2D(im,q*(.5-k)+.5).b);
 vec2 t=texture2D(re,p*.5+.5).rg;// sur un fond déjà noir, la gravure accroche un peu de jour : elle reste lisible à l'ombre
 vec3 gr=mix(vec3(.02,.025,.03),vec3(.40,.42,.42),(1.-nt)*smoothstep(.10,.015,dot(c,vec3(.3,.59,.11))));
 c=mix(c,mix(gr,vec3(.47,.11,.07),nt*.85),t.r*.92);c=mix(c,mix(gr,vec3(.86,.22,.13),nt*.95),t.g);
 // l'œil n'est jamais tout à fait derrière : un croissant d'ombre glisse sur le bord, dans le verre seulement
 c*=1.-.86*smoothstep(.90,1.07,length(p-om));
 c+=vec3(.10,.10,.17)*smoothstep(.72,1.,r)*max(0.,dot(p,vec2(-.5,.86)))*.35;
 gl_FragColor=vec4(c,al);}`
});
oculM.userData.nu = 1;
// une image du décor : mémoire réservée en linéaire, puis les matières y écrivent en sRGB, comme à l'écran
function toile(w, h, o) {
  const r = new T.WebGLRenderTarget(w, h, o);
  r.texture.generateMipmaps = false;
  ren.setRenderTarget(r);
  ren.clear();
  ren.setRenderTarget(null);
  r.isXRRenderTarget = true;
  r.texture.encoding = T.sRGBEncoding;
  return r;
}
const clair_ = new T.DataTexture(new Uint8Array(4), 1, 1); // ni creux ni rais : on s'en passe dans le verre
clair_.needsUpdate = true;
function tailleOculaire() {
  const h = ren.getDrawingBufferSize(new T.Vector2()).y * lun.f * [0.72, 1, 1][cfg.q] * max(0.7, echelle),
    n = clamp(Math.round(h / 64) * 64, 192, 896);
  if (lun.n === n) return n;
  if (lun.rt) {
    lun.rt.depthTexture.dispose();
    lun.rt.dispose();
    lun.im.dispose();
  }
  lun.n = n;
  lun.rt = toile(n, n, {samples: cfg.q > (isT ? 1 : 0) ? 4 : 0, depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType)});
  lun.im = toile(n, n, {depthBuffer: false});
  oculM.uniforms.im.value = lun.im.texture;
  return n;
}
// le regard à travers le verre, par rapport à celui de la caméra
const axeLunette = v => v.set(sin(lun.ex), sin(lun.ey) * cos(lun.ex), -cos(lun.ey) * cos(lun.ex));
// on prête la caméra du jeu à la lunette le temps d'une image : tout ce qui se règle sur elle suit
function imageOculaire() {
  const n = tailleOculaire(),
    U = post.m.uniforms,
    {x, y, z} = cam.rotation,
    avant = [cam.fov, cam.aspect, lasF.visible, lasP.scale.x],
    garde = ['a', 'd', 'oc', 'w', 'ne'].map(k => [k, U[k].value]),
    px = U.px.value.clone(),
    demi = (tan((champ() * deg) / 2) / lun.zoom) * lun.f * (1 - (me.punch || 0) * 0.03);
  cam.fov = (2 * Math.atan(demi)) / deg;
  cam.aspect = 1;
  cam.rotateX(lun.ey);
  cam.rotateY(-lun.ex);
  cam.updateProjectionMatrix();
  trierDecor();
  lasF.visible = false;
  lasP.scale.multiplyScalar(1 / sqrt(lun.zoom));
  const fumee = [smoke, fire].map(p => p.m.material.uniforms.h);
  for (const h of fumee) {
    h.ecran = h.value;
    h.value = (n * 0.617) / demi;
  }
  ren.setRenderTarget(lun.rt);
  ren.clear();
  ren.render(scene, cam);
  atmos();
  U.a.value = lun.rt.texture;
  U.d.value = lun.rt.depthTexture;
  U.oc.value = clair_;
  U.px.value.set(1 / n, 1 / n);
  U.w.value = 1;
  U.ne.value = 0;
  ren.setRenderTarget(lun.im);
  ren.render(post.s, post.c);
  for (const [k, v] of garde) U[k].value = v;
  U.px.value.copy(px);
  for (const h of fumee) h.value = h.ecran;
  [cam.fov, cam.aspect, lasF.visible] = avant;
  lasP.scale.setScalar(avant[3]);
  cam.rotation.set(x, y, z);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}
