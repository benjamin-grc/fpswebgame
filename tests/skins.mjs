// Les skins, les caisses et le menu Inventaire.
import assert from 'node:assert/strict';
export async function skins({pg, ev, run, go, snap}) {
  // chaque motif : trois lettres à lui, une rareté, un dessin qui n'est pas vide et qui se raccorde à ses bords
  const m = JSON.parse(
    await ev(`JSON.stringify(__g.MOTIFS.map(m=>{const n=64,g=__g.peindre(m.id,n).getContext('2d'),p=g.getImageData(0,0,n,n).data,v=new Set();let plein=true;
      for(let i=0;i<p.length;i+=4){v.add((p[i]>>4)+','+(p[i+1]>>4)+','+(p[i+2]>>4));if(p[i+3]<250)plein=false}return{id:m.id,n:m.n,r:m.r,e:m.e,tons:v.size,plein}}))`)
  );
  assert.ok(
    m.length >= 29 && new Set(m.map(q => q.id)).size === m.length && new Set(m.map(q => q.n)).size === m.length,
    'motifs en double'
  );
  for (const q of m)
    assert.ok(/^[a-z]{3}$/.test(q.id) && q.r >= 0 && q.r < 4 && q.e > 0.05 && q.tons > 2 && q.plein, 'motif : ' + JSON.stringify(q));
  for (let r = 0; r < 4; r++) assert.ok(m.filter(q => q.r === r).length >= 5, 'trop peu de motifs de rareté ' + r);
  // une arme habillée change de matière, se déshabille, et garde son acier et ses accessoires
  const tenue = JSON.parse(
    await ev(`(()=>{const g=__g,mats=i=>{const l=[];g.W[i].g.traverse(o=>{if(o.isMesh&&o.userData.ro)l.push(o.material.uuid)});return l},o=[];
      for(let i=0;i<g.W.length-1;i++){const a=mats(i);g.vetir(i,'coq');const b=mats(i);g.vetir(i,'');const c=mats(i);o.push([i,a.length>0&&b.some((v,k)=>v!==a[k]),a.join()===c.join(),g.armePeinte(i,'vit').children.length])}return JSON.stringify(o)})()`)
  );
  for (const [i, change, revient, n] of tenue) assert.ok(change && revient && n === 1, `arme ${i} : ${change} ${revient} ${n}`);
  // deux appareils se remettent d'accord, dans n'importe quel ordre, et rien d'abîmé ne passe
  const accord = JSON.parse(
    await ev(`(()=>{const {reunir:r}=__g,a={p:120,w:2,n:3,o:{v:1,m:0,l:2},s:{'5coq':1,'0vit':2},a:{},e:{5:['coq',10]}},b={p:80,w:3,n:1,o:{v:2,m:1,l:0},s:{'5coq':3,'x':9,'1abcd':4},a:{'2bra':1},e:{5:['',20],7:'non'}},j=JSON.stringify,tri=o=>j(Object.entries(r(o)).map(([k,v])=>[k,typeof v==='object'?Object.entries(v).sort():v]));
      return j({pareil:tri(r(a,b))===tri(r(b,a)),seul:tri(r(a,a))===tri(a),u:r(a,b),casse:r(7,{p:'x',s:{'5coq':-3},e:[3]})})})()`)
  );
  assert.ok(accord.pareil && accord.seul);
  assert.deepEqual(accord.u, {p: 120, w: 3, n: 3, o: {v: 2, m: 1, l: 2}, s: {'5coq': 3, '0vit': 2}, a: {'2bra': 1}, e: {5: ['', 20]}});
  assert.deepEqual([accord.casse.p, accord.casse.s], [0, {}]);
  // les chances affichées sont les vraies, et une caisse sur dix contient au moins un épique
  const sort = JSON.parse(
    await ev(`(()=>{const g=__g,o={};g.coll=g.reunir();for(const k in g.CAISSES){const n=[0,0,0,0];for(let i=0;i<20000;i++)n[g.tirerSkin(k).r]++;o[k]=n.map((v,r)=>+(v/200-g.CAISSES[k].c[r]).toFixed(2))}
      g.coll=g.reunir({o:{v:9}});o.promis=Math.min(...Array.from({length:3000},()=>g.tirerSkin('v').r));return JSON.stringify(o)})()`)
  );
  for (const k of 'vml')
    assert.ok(
      sort[k].every(d => Math.abs(d) < 1.5),
      `chances ${k} : ${sort[k]}`
    );
  assert.equal(sort.promis, 2);
  // on gagne en jouant : cent points, une caisse ; une victoire, un largage
  const gains = JSON.parse(
    await ev(
      `(()=>{const g=__g,j=()=>['v','m','l'].map(g.restantes);g.coll=g.reunir();const o=[j()];o.push(g.recolter(60),j(),g.recolter(50,true),j());return JSON.stringify(o)})()`
    )
  );
  assert.deepEqual(
    [gains[0], gains[2], gains[4]],
    [
      [1, 0, 0],
      [1, 0, 0],
      [2, 0, 1]
    ]
  );
  assert.ok(gains[1] === '' && /^2 caisses gagnées/.test(gains[3]), gains[3]);
  // le menu : on ouvre une caisse en trois coups, ce qu'elle contient est à nous tout de suite, et on le met sur l'arme
  await go('range');
  await run(4);
  await ev('__g.press("pause");document.querySelectorAll("#menu details").forEach(d=>(d.open=false))');
  const tic = n => ev(`(()=>{for(let i=0;i<${n};i++)__g.tickVitrine(1/30);__g.dessinerVitrine()})()`),
    texte = id => ev(`document.getElementById('${id}').textContent`);
  assert.equal(await texte('kNb'), '3');
  await pg.click('#inven');
  await tic(10);
  await snap('60-inventaire-caisses');
  assert.match(await texte('kActes'), /Ouvrir/);
  await pg.click('#kActes .go');
  assert.equal(await ev('Object.keys(__g.coll.s).length'), 1, 'le contenu doit être acquis avant la fin de l’animation');
  await tic(30);
  for (let i = 0; i < 3; i++) {
    assert.equal(await ev('__g.vit.ouv.ph'), 'attend', 'coup ' + i);
    await pg.click('#kCoup');
    await tic(8);
  }
  await tic(60);
  const [i, id, r] = JSON.parse(await ev('JSON.stringify([__g.vit.ouv.i,__g.vit.ouv.id,__g.vit.ouv.r])'));
  assert.equal(await ev('__g.vit.ouv.ph'), 'montre');
  // ce qu'on a trouvé est un motif, ou un couteau
  const choix = i === (await ev('__g.W.length-1')) ? JSON.parse(await ev('JSON.stringify(__g.LAMES.map(({id,n,r})=>({id,n,r})))')) : m;
  assert.equal(await texte('kNom'), choix.find(q => q.id === id).n);
  assert.equal(await texte('kPlus'), 'Nouveau');
  await snap('61-inventaire-trouve');
  await pg.click('#kActes .dec:not(.go)');
  assert.deepEqual(
    JSON.parse(
      await ev(
        `JSON.stringify([__g.W[${i}].hab,__g.porte_de(${i}),JSON.parse(localStorage.getItem('ldr-col-'+__g.carnet.code)).e[${i}][0]])`
      )
    ),
    [id, id, id]
  );
  // Échap : de l'ouverture à l'inventaire, puis au menu
  await pg.keyboard.press('Escape');
  assert.deepEqual(JSON.parse(await ev("JSON.stringify([!!__g.vit.ouv,__g.vit.on,document.getElementById('casier').hidden])")), [
    false,
    true,
    false
  ]);
  // la page des skins : essayer un motif qu'on n'a pas ne le donne pas, le fabriquer coûte ses copeaux
  await pg.click('#kSkins');
  const autre = choix.find(q => q.r === 0 && q.id !== id).id;
  await ev(`__g.coll.o.l=5;document.querySelector('[data-q=a${i}]').click();document.querySelector('[data-q=m${autre}]').click()`);
  await tic(4);
  await snap('62-inventaire-skins');
  const avant = await ev('__g.copeaux()');
  assert.equal(await ev(`__g.porte_de(${i})`), id, 'essayer un motif l’a mis sur l’arme');
  await pg.click('#kActes .go');
  assert.deepEqual(JSON.parse(await ev(`JSON.stringify([__g.porte_de(${i}),__g.copeaux()])`)), [autre, avant - 40]);
  await ev(`document.querySelector('[data-q=m]').click();document.querySelector('#kActes .go').click()`);
  assert.equal(await ev(`__g.W[${i}].hab`), '', 'revenir à l’arme d’origine');
  await ev(`__g.porter(${i},'${id}')`);
  await pg.keyboard.press('Escape');
  assert.deepEqual(JSON.parse(await ev("JSON.stringify([__g.vit.on,document.getElementById('casier').hidden])")), [false, true]);
  // en partie, l'arme ramassée porte son skin, jusque dans le sac
  await go('range');
  await run(4, `g.me.wi=${i};g.me.sw=0`);
  assert.equal(await ev(`__g.W[${i}].hab`), id);
  // en pause, la touche Pause reprend la partie même au milieu d'une caisse : l'inventaire ne doit pas rester devant
  await ev('__g.coll.w=9;__g.press("pause")');
  await pg.click('#inven');
  await pg.click('#kCaisses');
  await pg.click('#kActes .go');
  await tic(4);
  await pg.keyboard.press('KeyP');
  assert.deepEqual(
    JSON.parse(await ev("JSON.stringify([__g.state,__g.vit.on,!!__g.vit.ouv,document.getElementById('casier').hidden])")),
    ['play', false, false, true],
    'l’inventaire reste ouvert quand la partie reprend'
  );
  await ev('__g.coll=__g.reunir();__g.vetir(' + i + ',"");localStorage.clear()');
  console.log('skins et caisses : bon', JSON.stringify({motifs: m.length, sort, trouve: [i, id, r]}));
}
