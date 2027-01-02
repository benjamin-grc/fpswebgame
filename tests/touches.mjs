// Touches au choix et plein écran : avec de vraies frappes, de vrais clics et une manette simulée.
import assert from 'node:assert/strict';
export async function touches({pg, ev, run, go, snap}) {
  const dit = () => ev("document.getElementById('tDit').textContent"),
    carte = () => ev('({...__g.touche})'),
    garde = () => ev("localStorage.getItem('ldr-touches')"),
    clic = async id => {
      await ev(`document.getElementById('${id}').scrollIntoView({block:'center'})`);
      await pg.click('#' + id);
    },
    lier = async (a, c) => {
      await clic('tClavier-' + a);
      await pg.keyboard.press(c);
    };
  await go('range');
  await run(5);
  await pg.keyboard.press('Escape');
  assert.equal(await ev('__g.state'), 'pause');
  await ev("document.getElementById('touches').open=true");
  const t0 = await carte();
  // échange : aucune action ne reste sans touche
  await lier('saut', 'KeyF');
  let t = await carte();
  assert.deepEqual([t.saut, t.soin], ['KeyF', 'Space'], 'échange de touches');
  assert.match(await dit(), /Sauter.*F.*Se soigner.*Espace/);
  // la barre d'espace donnée à une case ne doit pas cliquer dessus en remontant
  await lier('laser', 'Space');
  assert.equal(await ev("document.querySelectorAll('.tc.on').length"), 0, 'la case se rouvre toute seule');
  await clic('tClavier-saut');
  await pg.keyboard.press('Escape');
  assert.equal((await carte()).saut, 'KeyF', 'Échap n’annule pas');
  assert.equal(await ev('__g.state'), 'pause');
  // réservée, puis molette refusée à une action qui se tient, acceptée ailleurs
  await clic('tClavier-avance');
  await pg.keyboard.press('Meta');
  assert.match(await dit(), /réservée/);
  await pg.mouse.wheel(0, 120);
  await pg.waitForTimeout(60);
  assert.match(await dit(), /molette/);
  await pg.keyboard.press('KeyU');
  assert.equal((await carte()).avance, 'KeyU');
  // boutons de souris : le clic qui répond ne rouvre rien
  await clic('tClavier-agit');
  await pg.mouse.click(5, 5, {button: 'middle'});
  await clic('tClavier-accroupi');
  await pg.mouse.click(300, 300);
  t = await carte();
  assert.deepEqual([t.agit, t.accroupi, t.tir], ['Mouse1', 'Mouse0', 'KeyC'], 'boutons de souris');
  await lier('accroupi', 'ControlLeft');
  await lier('tir', 'KeyM');
  await snap('29-touches');
  console.log('touches gardées', await garde());
  // en jeu : Ctrl tenu n'empêche pas d'avancer ; l'ancienne touche ne fait plus rien ; deux touches pour une action
  await ev("document.getElementById('res').click();__g.soft=true");
  await pg.keyboard.down('ControlLeft');
  await pg.keyboard.down('KeyU');
  assert.deepEqual(await ev('[__g.me.cr,__g.key.avance]'), [true, 1], 'Ctrl puis avancer');
  await pg.keyboard.down('ArrowUp');
  await pg.keyboard.up('KeyU');
  assert.equal(await ev('__g.key.avance'), 1, 'flèche oubliée');
  await pg.keyboard.up('ArrowUp');
  await pg.keyboard.up('ControlLeft');
  await pg.keyboard.press('KeyW');
  assert.equal(await ev('__g.key.avance'), 0);
  const m0 = await ev('__g.me.am[__g.me.wi].m');
  await run(60);
  await pg.keyboard.down('KeyM');
  await run(6);
  await pg.keyboard.up('KeyM');
  assert.ok((await ev('__g.me.am[__g.me.wi].m')) < m0 && !(await ev('__g.inp.fire')), 'tirer au clavier');
  await lierRappel();
  async function lierRappel() {
    await ev('__g.roue.vu=false;__g.roue.aide=1e9');
    await run(2);
    assert.match(await ev("document.getElementById('tip').textContent"), /^Maintenir G pour/);
  }
  // P met en pause, P reprend
  await pg.keyboard.press('KeyP');
  assert.equal(await ev('__g.state'), 'pause');
  await pg.waitForTimeout(250); // le navigateur rend la souris
  await pg.keyboard.press('KeyP');
  await pg.waitForTimeout(250);
  assert.equal(await ev('__g.state'), 'play');
  await ev('__g.soft=true');
  await pg.keyboard.press('Escape');
  // manette : on échange R1 et R2, puis R1 tire
  await ev(
    `(()=>{const B=Array.from({length:18},()=>({pressed:false,value:0}));window.P={connected:true,mapping:'standard',id:'DualSense Wireless Controller (054c 0ce6)',axes:[0,0,0,0],buttons:B};navigator.getGamepads=()=>[P];window.ap=(i,n=2)=>{const f=()=>{__g.pads(1/60);if(__g.state==='play')__g.step(1/60)};P.buttons[i]={pressed:true,value:1};f();f();P.buttons[i]={pressed:false,value:0};for(let k=0;k<n;k++)f()};__g.pads(1/60)})()`
  );
  await clic('tManette-tir');
  await ev('ap(5)');
  assert.deepEqual(await ev('[__g.bouton.tir,__g.bouton.grenade]'), ['r1', 'r2'], 'boutons de manette');
  // à la manette seule : on descend jusqu'à une case, Croix l'ouvre, le bouton suivant la remplit
  await ev("document.getElementById('tManette-laser').focus();ap(0)");
  assert.equal(await ev("document.querySelectorAll('.tc.on').length"), 1);
  await ev('ap(4)');
  assert.deepEqual(await ev('[__g.bouton.laser,__g.bouton.soin]'), ['l1', 'rt']);
  await ev("document.getElementById('res').click();__g.soft=true");
  await run(60);
  const m1 = await ev('__g.me.am[__g.me.wi].m');
  await ev('ap(5,8)');
  assert.ok((await ev('__g.me.am[__g.me.wi].m')) < m1, 'R1 ne tire pas');
  await ev('ap(9)');
  assert.equal(await ev('__g.state'), 'pause');
  await ev('navigator.getGamepads=()=>[];__g.pads(1/60)');
  // relu au prochain chargement, même avec des valeurs abîmées
  {
    const g = await garde(),
      p2 = await pg.context().browser().newPage(),
      relire = async v => {
        await p2.evaluate(v => localStorage.setItem('ldr-touches', v), v);
        await p2.reload({waitUntil: 'domcontentloaded'});
        await p2.waitForFunction('window.__g');
      };
    await p2.route('**/*', r => pg.servir(r));
    await p2.addInitScript('window.requestAnimationFrame=()=>1');
    await p2.goto('http://jeu.test/', {waitUntil: 'domcontentloaded'});
    await relire(g);
    assert.deepEqual(await p2.evaluate('({...__g.touche})'), await carte(), 'touches perdues');
    assert.equal(await p2.evaluate('__g.bouton.tir'), 'r1');
    for (const abime of ['{"c":{"saut":"KeyR","tir":5,"rien":"KeyJ"},"m":7,"n":{"KeyW":{}}}', '[]', 'x']) {
      await relire(abime);
      assert.deepEqual(await p2.evaluate('({...__g.touche})'), t0, 'réglage abîmé : ' + abime);
    }
    // un réglage d'avant le couteau, qui occupait déjà sa touche : il est gardé, et le couteau prend celle qui s'est libérée
    await relire('{"c":{"soin":"KeyQ"},"m":{"soin":"r3"}}');
    assert.deepEqual(await p2.evaluate('[__g.touche.soin,__g.touche.couteau,__g.bouton.soin,__g.bouton.couteau]'), [
      'KeyQ',
      'KeyF',
      'r3',
      'l1'
    ]);
    await p2.close();
  }
  await clic('tOrigine');
  assert.deepEqual(await carte(), t0, 'touches d’origine');
  assert.equal(await ev('__g.bouton.tir'), 'r2');
  // le menu dit quelle version on regarde
  assert.match(await ev("document.getElementById('ver').textContent"), /^Version \d+\.\d+\.\d+$/);
  // dans un cadre qui l'interdit, le bouton reste là et dit pourquoi
  {
    const p2 = await pg.context().browser().newPage();
    await p2.route('**/*', r =>
      r.request().url() === 'http://hote.test/'
        ? r.fulfill({body: '<iframe src="http://jeu.test/" width="1100" height="600"></iframe>', contentType: 'text/html'})
        : pg.servir(r)
    );
    await p2.addInitScript('window.requestAnimationFrame=()=>1');
    await p2.goto('http://hote.test/', {waitUntil: 'load'});
    const f = p2.frames()[1];
    for (let i = 0; i < 100 && !(await f.evaluate('!!window.__g')); i++) await p2.waitForTimeout(200);
    await f.click('#ecran');
    assert.match(await f.evaluate("document.getElementById('ecranDit').innerText"), /ne permet pas le plein écran/);
    await p2.close();
  }
  // plein écran : le bouton, le retour après Échap, la sortie voulue
  const plein = () => ev('!!document.fullscreenElement'),
    attend = async on => {
      for (let i = 0; i < 60 && (await plein()) !== on; i++) await pg.waitForTimeout(50);
      assert.equal(await plein(), on, on ? 'pas de plein écran' : 'encore en plein écran');
    };
  await ev("document.getElementById('touches').open=false");
  await clic('ecran');
  await attend(true);
  // le navigateur prévient la page un peu après être passé en plein écran
  for (let i = 0; i < 40 && !/Quitter/.test(await ev("document.getElementById('ecran').textContent")); i++) await pg.waitForTimeout(50);
  assert.match(await ev("document.getElementById('ecran').textContent"), /Quitter/);
  await clic('res');
  await pg.waitForTimeout(2800);
  assert.equal(await ev('__g.state'), 'play');
  // Échap : le navigateur sort du plein écran et le jeu se met en pause
  await ev('__g.soft=true');
  await pg.keyboard.press('Escape');
  await ev('document.fullscreenElement&&document.exitFullscreen()');
  await attend(false);
  assert.equal(await ev('__g.state'), 'pause');
  await clic('res');
  await attend(true);
  await pg.waitForTimeout(2800);
  await pg.keyboard.press('KeyO');
  await attend(false);
  await pg.waitForTimeout(2800);
  assert.equal(await ev('__g.state'), 'play', 'quitter le plein écran met en pause');
  await ev('__g.soft=true');
  await pg.keyboard.press('Escape');
  await clic('res');
  await pg.waitForTimeout(300);
  assert.ok(!(await plein()), 'plein écran remis alors qu’on l’a quitté');
  await ev('__g.soft=true');
  console.log('touches et plein écran : bon');
}
