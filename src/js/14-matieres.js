/* ---------- matière unie des armes, objets et personnages ---------- */
// tirage au hasard à partir d'une position, partagé par toutes les matières
const HASH = `float hp_(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n`;
const BRUIT = `float br_(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(hp_(i),hp_(i+vec3(1,0,0)),f.x),mix(hp_(i+vec3(0,1,0)),hp_(i+vec3(1,1,0)),f.x),f.y),mix(mix(hp_(i+vec3(0,0,1)),hp_(i+vec3(1,0,1)),f.x),mix(hp_(i+vec3(0,1,1)),hp_(i+vec3(1)),f.x),f.y),f.z);}\n`;
// ce qui distingue les matières vues de près : couleur, puis brillance. vU vaut 1 sur une arête cassée, où la peinture est partie
const GRAIN = {
  metal: [
    'float a=br_(lP*vec3(260.,260.,34.)),b=br_(lP*vec3(38.,38.,22.)+7.);diffuseColor.rgb*=.74+.12*a+.10*b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.45+vec3(.07,.066,.06),vU*(.35+.65*b));',
    'metalnessFactor*=.3;roughnessFactor=clamp(roughnessFactor+.10*(br_(lP*vec3(60.))-.5),.5,1.);'
  ],
  poly: [
    'float a=br_(lP*620.),b=br_(lP*30.+3.);diffuseColor.rgb*=.90+.12*a+.08*b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.22+vec3(.022),vU*(.3+.5*b));',
    'metalnessFactor=0.;roughnessFactor=max(roughnessFactor,.58);'
  ],
  bois: [
    'float a=br_(vec3(lP.xy*150.,lP.z*9.)),b=br_(vec3(lP.xy*48.,lP.z*5.)+4.),v=.5+.5*sin((lP.y*210.+b*7.+a*1.5));diffuseColor.rgb*=.74+.22*b+.16*v+.10*a;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.3+vec3(.03,.018,.008),vU*(.3+.6*a));',
    'metalnessFactor=0.;roughnessFactor=max(roughnessFactor-.06,.42);'
  ],
  cuir: [
    'float a=br_(lP*420.),b=br_(lP*70.);diffuseColor.rgb*=.86+.16*a+.12*b;',
    'metalnessFactor=0.;roughnessFactor=max(roughnessFactor,.7);'
  ],
  // l'acier d'une lame (447-lames.js) : brossé en travers, vif, et qui reste clair dans l'ombre
  lame: [
    'float a=br_(vec3(lP.xy*24.,lP.z*900.)),b=br_(lP*34.+5.);diffuseColor.rgb*=.86+.12*a+.12*b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.3+vec3(.05),vU*.8);',
    'metalnessFactor*=.45;roughnessFactor=clamp(roughnessFactor+.07*(br_(vec3(lP.xy*30.,lP.z*500.))-.5),.2,1.);'
  ],
  // un gant et la main dedans (452-mains.js) : vU dit ce que c'est, 0 toile tissée, 0,5 cuir, 1 peau
  gant: [
    `float a=br_(lP*430.),b=br_(lP*64.),pe=step(.75,vU),to=1.-step(.25,vU),n_=clamp(1.6-fwidth(lP.z)*1100.,0.,1.);
    float ti=sin((lP.x+lP.y)*2300.)*sin(lP.z*2300.)*n_;
    diffuseColor.rgb*=mix(.84+.17*a+.14*b+.10*ti*to,.93+.05*a+.10*b,pe);`,
    'metalnessFactor=0.;roughnessFactor=mix(max(roughnessFactor,.74),.6,step(.75,vU));'
  ],
  // une pièce peinte d'un motif (456-skins.js) : la peinture s'écaille à peine sur les arêtes
  peint: [
    'float a=br_(lP*300.),b=br_(lP*40.+3.);diffuseColor.rgb*=.92+.07*a+.06*b;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.18+vec3(.03),vU*(.25+.5*b));',
    ''
  ]
};
// le motif d'un skin, plaqué de profil, de dessus ou de face selon la pièce ; hM : ce qui brille (rouge) et ce qui est en métal (vert).
// sur une arme d'un seul tenant, les pièces à peindre ont une couleur impossible, plus grande que 5
const HABIT = {
  tete: 'uniform sampler2D mo,mq;uniform vec4 hk;uniform vec3 lc,an;uniform vec2 fl;uniform float tt;vec3 hT,hM;\n',
  couleur: `{vec3 d_=cross(dFdx(lP),dFdy(lP)),a_=abs(d_);vec2 q_=a_.x>=max(a_.y,a_.z)?vec2(-lP.z,lP.y):a_.y>=a_.z?vec2(-lP.z,lP.x+.05):vec2(lP.x,lP.y);
  q_=q_*hk.x+fl*tt;hT=texture2D(mo,q_).rgb*1.32;hM=texture2D(mq,q_).rgb;
  #ifdef USE_COLOR
  float h_=step(5.,vColor.r);diffuseColor.rgb=mix(diffuseColor.rgb,hT,h_);hM*=h_;
  #else
  diffuseColor.rgb*=hT;
  #endif
  }`,
  metal: 'metalnessFactor=mix(metalnessFactor,.92,hM.g);roughnessFactor=mix(roughnessFactor,.28,hM.g);',
  // une lueur qui respire, et pour les plus beaux un reflet qui passe de temps en temps
  eclat: `\n{float p_=1.-an.y*(.5+.5*sin(tt*an.x+lP.z*an.z+lP.y*an.z*.7));totalEmissiveRadiance+=mix(lc,hT,hk.y)*hM.r*p_*hk.w;
  if(hk.z>0.){float r_=abs(fract(lP.z*.55+lP.y*.35-tt*.16)-.5);totalEmissiveRadiance+=lc*hk.z*smoothstep(.045,.0,r_)*(.25+.75*max(hM.g,1.-step(.001,hM.r)));}}`
};
// grain peint, reflets discrets et liseré de lumière ; genre : une des matières ci-dessus, sinon des taches larges ; habit : les réglages d'un motif
function brut(m, genre, habit) {
  const G = GRAIN[genre];
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, gNuit, gOeil, habit);
    s.vertexShader =
      (G ? 'attribute float us;varying float vU;\n' : '') +
      'varying vec3 lP,wP,wN;uniform vec3 oeil;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nlP=position;${G ? 'vU=us;' : ''}`).replace(
        '#include <fog_vertex>',
        `#include <fog_vertex>
  {vec4 q_=vec4(transformed,1.);vec3 n_=objectNormal;
  #ifdef USE_INSTANCING
  q_=instanceMatrix*q_;n_=mat3(instanceMatrix)*n_;
  #endif
  wP=(modelMatrix*q_).xyz;wN=mat3(modelMatrix)*n_;
  // l'arme en main vit dans un petit monde à part, centré sur l'œil : elle prend la lumière de l'endroit où l'on est
  if(dot(cameraPosition,cameraPosition)<1e-4){wP=oeil-vec3(0.,.35,0.);wN=vec3(0.,1.,0.);}}`
      );
    s.fragmentShader =
      (G ? 'varying float vU;\n' : '') +
      (habit ? HABIT.tete : '') +
      'varying vec3 lP,wP,wN;\n' +
      HASH +
      BRUIT +
      LUEUR +
      s.fragmentShader
        .replace('#include <emissivemap_fragment>', ECLAT('wP', 'normalize(wN)') + (habit ? HABIT.eclat : ''))
        .replace(
          '#include <color_fragment>',
          G
            ? // le dessous reste dans l'ombre
              `#include <color_fragment>\n${habit ? HABIT.couleur : ''}{${G[0]}diffuseColor.rgb*=mix(.80,1.05,smoothstep(-.11,.06,lP.y));}`
            : `#include <color_fragment>\n{diffuseColor.rgb*=.84+.27*br_(lP*26.);}`
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>\n${habit ? HABIT.metal : ''}${G ? G[1] : 'metalnessFactor*=.1;roughnessFactor=max(roughnessFactor,.58);'}`
        )
        .replace(
          '#include <output_fragment>',
          `
  ${G ? '// en plein soleil, un flanc plat ne doit pas virer au blanc\n  {vec3 k_=diffuseColor.rgb*4.6+vec3(.26);outgoingLight=k_*(1.-exp(-outgoingLight/k_));}' : ''}
  {float f_=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.8)*smoothstep(.58,.72,f_)*.22*saturate(normal.y*.6+.6);}
  #include <output_fragment>`
        );
  };
  m.customProgramCacheKey = () => 'brut' + (G ? genre : '');
  return m;
}
