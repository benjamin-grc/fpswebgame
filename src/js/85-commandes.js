/* ---------- commandes ---------- */
const isT = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
if (isT) {
  document.body.classList.add('tch');
  $('touches').hidden = true;
  for (const b of document.querySelectorAll('[data-volet=touches]')) b.hidden = true;
}
let soft = false,
  rendue = 0; // quand la souris a été rendue exprès, pour le sac : ce n'est pas une pause
function rendre() {
  if (!document.pointerLockElement) return;
  rendue = performance.now();
  document.exitPointerLock();
}
function lock() {
  if (isT) return;
  document.body.style.cursor = 'none';
  try {
    const p = cv.requestPointerLock();
    if (p && p.catch)
      p.catch(() => {
        soft = true;
      });
  } catch (e) {
    soft = true;
  }
}
/* plein écran */
// veut : le joueur l'a choisi (Échap en fait sortir en même temps qu'il met en pause : on y revient à la reprise)
// t : dernier passage ; p : dernière pause
const plein = {veut: false, t: -1e4, p: -1e4};
const enPlein = () => !!document.fullscreenElement;
// pendant que l'écran change (une bonne seconde sur Mac), le navigateur peut lâcher la souris ou faire croire qu'on a quitté la fenêtre
const passage = () => performance.now() - plein.t < 2500;
// une page peut montrer le jeu dans un cadre qui l'interdit : mieux vaut le dire que cacher le bouton
function refusPlein(non) {
  $('ecranDit').hidden = !non;
  $('ecranDit').textContent = !non
    ? ''
    : window.top !== window
      ? 'Cette page ne permet pas le plein écran. Ouvrez le jeu directement, sur son site ou depuis votre ordinateur.'
      : 'Votre navigateur refuse le plein écran.';
}
function pleinEcran(on) {
  plein.veut = on;
  if (on === enPlein()) return;
  plein.t = performance.now();
  const p = on ? document.documentElement.requestFullscreen({navigationUI: 'hide'}) : document.exitFullscreen();
  if (p && p.catch)
    p.catch(() => {
      plein.veut = enPlein();
      refusPlein(on && !plein.veut);
    });
}
const basculePlein = () => (document.fullscreenEnabled ? pleinEcran(!enPlein()) : refusPlein(true));
function reprendreSouris() {
  if (state === 'play' && !sacO && !isT && !pad.on && document.pointerLockElement !== cv) lock();
}
// les téléphones qui n'ont pas de plein écran du tout
$('ecran').hidden = isT && !document.fullscreenEnabled;
$('ecran').onclick = basculePlein;
document.addEventListener('fullscreenchange', () => {
  refusPlein(false);
  $('ecran').textContent = enPlein() ? 'Quitter le plein écran' : 'Plein écran';
  if (!enPlein() && state !== 'play' && performance.now() - plein.p > 2500) plein.veut = false;
  if (passage()) setTimeout(reprendreSouris, 150);
});
document.addEventListener('pointerlockchange', () => {
  // le navigateur prévient avec un temps de retard, et parfois deux fois : on laisse un délai
  const depuis = performance.now() - rendue,
    voulu = rendue && depuis < 2000;
  if (document.pointerLockElement === cv) {
    soft = false;
    if (depuis > 300) rendue = 0;
    // reprise trop tard : le sac est déjà rouvert
    if (sacO) rendre();
  } else {
    if (state === 'play' && !sacO && passage()) {
      setTimeout(reprendreSouris, 150);
      return;
    }
    document.body.style.cursor = '';
    if (!soft && !sacO && !voulu) pause();
    // sac refermé avant que la souris ne soit vraiment rendue : on la reprend
    if (voulu && !sacO && state === 'play' && !pad.on) lock();
  }
});
document.addEventListener('pointerlockerror', () => {
  soft = true;
});
addEventListener('blur', () => {
  if (passage()) {
    setTimeout(() => document.hasFocus() || isT || pause(), 2600);
    return;
  }
  if (!isT) pause();
  document.body.style.cursor = '';
});
document.addEventListener('mousemove', e => {
  if (state === 'play' && !isT && !sacO && (document.pointerLockElement === cv || soft))
    if (abs(e.movementX) < 400 && abs(e.movementY) < 400 && !me.dead)
      roue.o ? bougeRoue(e.movementX, e.movementY) : look(e.movementX, e.movementY);
});
cv.addEventListener('mousedown', e => {
  if (state !== 'play' || isT) return;
  if (document.pointerLockElement !== cv) lock();
  // un clic valide le choix de la roue, sans tirer
  if (roue.o) {
    fermeRoue();
    e.preventDefault();
    return;
  }
  enfonce('Mouse' + e.button);
  e.preventDefault();
});
addEventListener('mouseup', e => {
  relache('Mouse' + e.button);
  // les boutons du pouce feraient quitter la page
  if (e.button > 2 && state === 'play') e.preventDefault();
});
addEventListener('contextmenu', e => e.preventDefault());
addEventListener(
  'wheel',
  e => {
    if (state !== 'play' || sacO) return;
    const d = Math.sign(e.deltaY);
    if (!d) return;
    if (roue.o) choisir(SORTES[(SORTES.indexOf(me.gs) + d + SORTES.length) % SORTES.length]);
    else {
      const c = d > 0 ? 'WheelDown' : 'WheelUp';
      enfonce(c);
      relache(c);
    }
  },
  {passive: true}
);
/* ce que fait chaque action (voir CLAVIER et MANETTE dans 06-touches.js) quand on appuie, puis quand on lâche */
const APPUI = {
  tir() {
    inp.fire = true;
    inp.q = 0.14;
  },
  vise() {
    inp.ads = true;
    A.click(700, 0.07, 0.04);
  },
  saut() {
    if (me.co) poser(0);
    else key.jump = 1;
  },
  accroupi() {
    if (me.co) poser(1);
    else if (me.spr > 0.6 && me.ground) {
      me.sl = 0.7;
      me.vel.multiplyScalar(1.25);
      me.cr = true;
      A.foot(0.5);
    } else me.cr = !me.cr;
  },
  allonge: () => poser(me.co ? 0 : 2),
  recharge: reload,
  agit: () => (jeu.butin || jeu.multi) && interagir(),
  soin: () => jeu.butin && heal(),
  grenade: grenBas,
  sac: ouvrir,
  suivante: () => cycle(1),
  precedente: () => cycle(-1),
  mode() {
    if (!w_().auto && !w_().raf) return;
    me.semi = !me.semi;
    A.click(2600, 0.3, 0.02);
    hud();
  },
  chargeur: magCheck,
  laser: bascule,
  zoom: change,
  plein: basculePlein,
  pause
};
const RELACHE = {
  tir() {
    inp.fire = false;
  },
  vise() {
    inp.ads = false;
  },
  grenade: grenHaut
};
function press(a) {
  const n = /^arme/.test(a) && +a.slice(4);
  if (!n) APPUI[a] && APPUI[a]();
  else if (roue.o) n <= SORTES.length && choisir(SORTES[n - 1]);
  else if (!jeu.butin || n < 4) sel(n - 1);
}
// c : la touche, le bouton de souris ou le cran de molette
function enfonce(c) {
  const a = acte(c);
  if (!a) return;
  bas.add(c);
  key[a] = 1;
  press(a);
}
function relache(c) {
  if (!bas.delete(c)) return;
  const a = acte(c);
  // deux touches peuvent faire la même chose : tant que l'une tient, l'action continue
  for (const q of bas) if (acte(q) === a) return;
  key[a] = 0;
  if (RELACHE[a]) RELACHE[a]();
}
// Ctrl n'est à nous que si le joueur lui a donné un rôle ; sinon Ctrl + R doit rester « recharger la page »
const ctrlPris = () => !!(acte('ControlLeft') || acte('ControlRight'));
addEventListener('keydown', e => {
  const a = acte(e.code);
  if (prep) {
    if (e.code === 'Escape' && !e.repeat) fermer();
    return;
  }
  if (state !== 'play') {
    if (e.code === 'Escape' && !e.repeat) fermerVolet();
    // on écrit son nom ou un code : les lettres ne commandent rien
    if (e.repeat || e.metaKey || e.ctrlKey || e.target.matches('input[type=text]')) return;
    if (a === 'plein') basculePlein();
    else if (a === 'pause' && state === 'pause') $('res').click();
    return;
  }
  if (sacO) {
    if (a !== 'sac' && e.code !== 'Escape') return;
    e.preventDefault();
    if (!e.repeat) fermer();
    return;
  }
  if (e.code === 'Escape') {
    pause();
    document.body.style.cursor = '';
    return;
  }
  if (e.metaKey || (e.ctrlKey && !ctrlPris())) return;
  if (e.code !== 'F11' && e.code !== 'F12') e.preventDefault();
  if (!e.repeat) enfonce(e.code);
});
addEventListener('keyup', e => relache(e.code));
{
  let id = null,
    lx = 0,
    ly = 0;
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') {
      id = e.pointerId;
      lx = e.clientX;
      ly = e.clientY;
    }
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerId === id && state === 'play') {
      look((e.clientX - lx) * 2.6, (e.clientY - ly) * 2.6);
      lx = e.clientX;
      ly = e.clientY;
    }
  });
  cv.addEventListener('pointerup', () => (id = null));
  const s = $('stick'),
    n = s.firstElementChild,
    m = e => {
      const r = s.getBoundingClientRect();
      let x = (e.clientX - r.left - 60) / 48,
        y = (e.clientY - r.top - 60) / 48;
      const l = max(1, hypot(x, y));
      x /= l;
      y /= l;
      inp.jx = x;
      inp.jy = -y;
      n.style.transform = `translate(${x * 36}px,${y * 36}px)`;
    };
  s.onpointerdown = e => {
    s.setPointerCapture(e.pointerId);
    m(e);
  };
  s.onpointermove = e => {
    if (s.hasPointerCapture(e.pointerId)) m(e);
  };
  s.onpointerup = s.onpointercancel = () => {
    inp.jx = inp.jy = 0;
    n.style.transform = '';
  };
  for (const b of document.querySelectorAll('#touch button')) {
    const k = b.dataset.k;
    let x = 0,
      y = 0;
    b.onpointerdown = e => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      x = e.clientX;
      y = e.clientY;
      if (k === 'vise') inp.ads = !inp.ads;
      else {
        const o = me.co;
        press(k);
        if (k === 'accroupi' && !o) b.tenu = setTimeout(() => poser(2), 380);
      }
    };
    b.onpointermove = e => {
      if (k === 'grenade' && roue.o) viserRoue(e.clientX - x, e.clientY - y);
      if (k === 'tir' && b.hasPointerCapture(e.pointerId)) {
        look((e.clientX - x) * 2.6, (e.clientY - y) * 2.6);
        x = e.clientX;
        y = e.clientY;
      }
    };
    b.onpointerup = b.onpointercancel = () => {
      clearTimeout(b.tenu);
      if (k !== 'vise' && RELACHE[k]) RELACHE[k]();
    };
  }
}
