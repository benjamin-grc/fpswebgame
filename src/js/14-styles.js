/* ---------- styles graphiques : 0 cartoon, 1 rond (pâte à modeler), 2 blocs (pixels) ---------- */
let STY = clamp(cfg.sty | 0, 0, 2);
const STV = [],
  STG = []; // [objet, visible par style], [objet, géométrie par style]
const common0 = T.ShaderChunk.common;
// chaque matière connaît le style par la constante STYLE ; le changer recompile les matières
function styleDef() {
  T.ShaderChunk.common = '#define STYLE ' + STY + '\n' + common0;
}
styleDef();
T.Material.prototype.customProgramCacheKey = function () {
  return this.onBeforeCompile.toString() + STY;
};
const HASH = `float hp_(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n`;
// matière unie des armes, objets et personnages : mate et claire en rond, en gros pixels en blocs
function brut(m, px = 60, clair = 1) {
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 lP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlP=position;');
    s.fragmentShader =
      'varying vec3 lP;\n' +
      HASH +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  #if STYLE==0
  {vec3 q_=lP*${px > 60 ? 'vec3(210.,210.,46.)' : 'vec3(26.)'},i_=floor(q_),f_=fract(q_);f_=f_*f_*(3.-2.*f_);float a0=mix(mix(mix(hp_(i_),hp_(i_+vec3(1,0,0)),f_.x),mix(hp_(i_+vec3(0,1,0)),hp_(i_+vec3(1,1,0)),f_.x),f_.y),mix(mix(hp_(i_+vec3(0,0,1)),hp_(i_+vec3(1,0,1)),f_.x),mix(hp_(i_+vec3(0,1,1)),hp_(i_+vec3(1)),f_.x),f_.y),f_.z);vec3 j_=floor(lP*${px > 60 ? '34.' : '7.'});float b0=hp_(j_+3.);diffuseColor.rgb*=${px > 60 ? '.86+.24*a0' : '.84+.27*a0'};}
  #elif STYLE==1
  {float l_=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.25+vec3(.07,.082,.115),(1.-smoothstep(.03,.22,l_))*${clair.toFixed(2)});}
  #elif STYLE==2
  {float l_=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.35+vec3(.02,.022,.026),1.-smoothstep(.02,.2,l_));diffuseColor.rgb*=.84+.32*hp_(floor(lP*${px}.+.013));}
  #endif`
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
  #if STYLE==0
  metalnessFactor*=.1;roughnessFactor=max(roughnessFactor,.58);
  #else
  metalnessFactor*=.12;roughnessFactor=max(roughnessFactor,STYLE==1?.62:.95);
  #endif`
        )
        .replace(
          '#include <output_fragment>',
          `
  #if STYLE==0
  {float f_=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.8)*smoothstep(.58,.72,f_)*.22*saturate(normal.y*.6+.6);}
  #endif
  #include <output_fragment>`
        );
  };
  const k = 'brut' + px + '_' + clair;
  m.customProgramCacheKey = () => k + STY;
  return m;
}
