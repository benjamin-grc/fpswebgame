/* ---------- matière unie des armes, objets et personnages ---------- */
// tirage au hasard à partir d'une position, partagé par toutes les matières
const HASH = `float hp_(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\n`;
// grain peint, reflets discrets et liseré de lumière ; fin : rayures serrées des armes, sinon taches plus larges
function brut(m, fin) {
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 lP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlP=position;');
    s.fragmentShader =
      'varying vec3 lP;\n' +
      HASH +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  {vec3 q_=lP*${fin ? 'vec3(210.,210.,46.)' : 'vec3(26.)'},i_=floor(q_),f_=fract(q_);f_=f_*f_*(3.-2.*f_);float a0=mix(mix(mix(hp_(i_),hp_(i_+vec3(1,0,0)),f_.x),mix(hp_(i_+vec3(0,1,0)),hp_(i_+vec3(1,1,0)),f_.x),f_.y),mix(mix(hp_(i_+vec3(0,0,1)),hp_(i_+vec3(1,0,1)),f_.x),mix(hp_(i_+vec3(0,1,1)),hp_(i_+vec3(1)),f_.x),f_.y),f_.z);vec3 j_=floor(lP*${fin ? '34.' : '7.'});float b0=hp_(j_+3.);diffuseColor.rgb*=${fin ? '.86+.24*a0' : '.84+.27*a0'};}`
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
  metalnessFactor*=.1;roughnessFactor=max(roughnessFactor,.58);`
        )
        .replace(
          '#include <output_fragment>',
          `
  {float f_=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.8)*smoothstep(.58,.72,f_)*.22*saturate(normal.y*.6+.6);}
  #include <output_fragment>`
        );
  };
  m.customProgramCacheKey = () => 'brut' + !!fin;
  return m;
}
