/* ---------- commandes ---------- */
const isT = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
if (isT) document.body.classList.add('tch');
let soft = false;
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
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === cv) soft = false;
  else {
    document.body.style.cursor = '';
    if (!soft && !sacO) pause();
  }
});
document.addEventListener('pointerlockerror', () => {
  soft = true;
});
addEventListener('blur', () => {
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
  if (e.button === 0) {
    inp.fire = true;
    inp.q = 0.14;
  }
  if (e.button === 2) {
    inp.ads = true;
    A.click(700, 0.07, 0.04);
  }
  e.preventDefault();
});
addEventListener('mouseup', e => {
  if (e.button === 0) inp.fire = false;
  if (e.button === 2) inp.ads = false;
});
addEventListener('contextmenu', e => e.preventDefault());
addEventListener(
  'wheel',
  e => {
    if (state !== 'play' || sacO) return;
    const d = e.deltaY > 0 ? 1 : -1;
    roue.o ? choisir(SORTES[(SORTES.indexOf(me.gs) + d + 3) % 3]) : cycle(d);
  },
  {passive: true}
);
function press(c) {
  if (roue.o && /^Digit[123]$/.test(c)) {
    choisir(SORTES[c[5] - 1]);
    return;
  }
  if (c === 'Tab' || c === 'KeyI') {
    ouvrir();
    return;
  }
  if (c === 'KeyB') change();
  if (c === 'KeyL') bascule();
  if (c === 'KeyR') reload();
  if (c === 'KeyT') magCheck();
  if (c === 'KeyG') grenBas();
  if (c === 'Space') {
    if (me.co) poser(0);
    else key.jump = 1;
  }
  if (c === 'KeyX') poser(me.co ? 0 : 2);
  if (c === 'KeyC') {
    if (me.co) poser(1);
    else if (me.spr > 0.6 && me.ground) {
      me.sl = 0.7;
      me.vel.multiplyScalar(1.25);
      me.cr = true;
      A.foot(0.5);
    } else me.cr = !me.cr;
  }
  if (c === 'KeyV' && (w_().auto || w_().raf)) {
    me.semi = !me.semi;
    A.click(2600, 0.3, 0.02);
    hud();
  }
  if (/^Digit\d$/.test(c) && (!jeu.butin || (+c[5] < 4 && +c[5] > 0))) sel((+c[5] + 9) % 10);
  if (c === 'swap') cycle(1);
  if (jeu.butin) {
    if (c === 'KeyE') interagir();
    if (c === 'KeyF') heal();
  }
}
addEventListener('keydown', e => {
  if (state !== 'play') return;
  if (sacO) {
    if (['Tab', 'KeyI', 'Escape'].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) fermer();
    }
    return;
  }
  if (e.code === 'Escape') {
    pause();
    document.body.style.cursor = '';
    return;
  }
  if (e.ctrlKey || e.metaKey) return;
  if (e.code !== 'F11' && e.code !== 'F12') e.preventDefault();
  if (e.repeat) return;
  key[e.code] = 1;
  press(e.code);
});
addEventListener('keyup', e => {
  key[e.code] = 0;
  if (e.code === 'KeyG') grenHaut();
});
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
      if (k === 'fire') {
        inp.fire = true;
        inp.q = 0.14;
      } else if (k === 'ads') inp.ads = !inp.ads;
      else {
        const o = me.co;
        press(k);
        if (k === 'KeyC' && !o) b.tenu = setTimeout(() => poser(2), 380);
      }
    };
    b.onpointermove = e => {
      if (k === 'KeyG' && roue.o) viserRoue(e.clientX - x, e.clientY - y);
      if (k === 'fire' && b.hasPointerCapture(e.pointerId)) {
        look((e.clientX - x) * 2.6, (e.clientY - y) * 2.6);
        x = e.clientX;
        y = e.clientY;
      }
    };
    b.onpointerup = b.onpointercancel = () => {
      clearTimeout(b.tenu);
      if (k === 'fire') inp.fire = false;
      if (k === 'KeyG') grenHaut();
    };
  }
}
