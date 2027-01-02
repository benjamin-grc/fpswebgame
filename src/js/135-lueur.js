/* ---------- la nuit : comment toutes les matières reçoivent la lumière des lampes ---------- */
// Des dizaines de vraies lumières coûteraient bien trop cher. Celle des lampes est calculée une fois pour toutes, vue de dessus, dans
// une image de tout le village (467-nuit.js) : chaque pixel du décor n'a plus qu'à la lire. Le jour, rien de tout cela n'est calculé.
const gNuit = {
  nt: {value: 0}, // 0 le jour, 1 la nuit
  // lumières du village : rouge, dedans au rez-de-chaussée ; vert, dedans plus haut ; bleu, 1 dans un bâtiment ; opacité, dehors
  lu: {value: null},
  // fusées éclairantes en l'air : position et force
  fz: {value: Array.from({length: 3}, () => new T.Vector4(0, 0, 0, 0))},
  // à la montagne : 1 si la neige couvre ce qui regarde le ciel ; et, vus de dessus, le haut des toits (rouge, 0 dehors) et le
  // niveau du sol des maisons (vert), par quarts de mètre, de -10 à 53,75 m (4657-neige.js)
  ng: {value: 0},
  rl: {value: null}
};
// fait-il nuit ? on : la partie se joue la nuit ; l'image des lumières et ce qui brille appartiennent à chaque carte (467-nuit.js)
const nuit_ = {on: false, reflets: null, ici: false};
// où est l'œil, pour l'arme tenue en main
const gOeil = {oeil: {value: new T.Vector3()}};
const LUEUR = `uniform float nt,ng;uniform sampler2D lu,rl;uniform vec4 fz[3];
 float lu_(vec2 p,float h,float k,out float d){vec4 q=texture2D(lu,(p+120.)/240.);d=q.b;q*=q;return 4.*(mix(q.g,q.r,h)+q.a*k);}
 vec3 lueur_(vec3 p,vec3 n){vec3 p0=p;if(ng>0.)p.y-=texture2D(rl,(p.xz+120.)/240.).g*63.75-10.;float h=step(p.y,3.04),k=exp(-max(p.y-4.6,0.)*.5),d,o;vec2 q=p.xz+n.xz*.32;
  float e=lu_(q,h,k,d);vec2 g=vec2(lu_(q+vec2(.9,0.),h,k,o),lu_(q+vec2(0.,.9),h,k,o))-e;
  // de quel côté est la lampe : là où l'image s'éclaircit
  float l=length(g),c=n.y>.5?1.:n.y<-.5?.4:.5+.5*clamp(dot(n.xz,g)/max(l,.02),-.7,1.);
  vec3 r=mix(vec3(1.,.44,.13),vec3(1.,.62,.29),clamp(e*.55,0.,1.))*e*c;
  float t=n.y>.3&&n.y<.96?1.:1.-.9*smoothstep(.4,.6,d);
  for(int i=0;i<3;i++)if(fz[i].w>0.){vec3 v=fz[i].xyz-p0;float m=dot(v,v);r+=vec3(1.,.36,.2)*fz[i].w*t*(.3+.7*max(dot(n,v)/sqrt(m),0.))/(1.+m*.011);}
  return r;}\n`,
  // la paille et le blé, si jaunes le jour, deviennent argentés sous la lune
  PALE = 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(.74,.68,.50),.62*nt);',
  // la neige, sur tout ce qui regarde le ciel et n'est pas sous un toit ; b : un bruit entre 0 et 1, en GLSL
  POUDRE = (p, n, b) =>
    `if(ng>0.){float s_=smoothstep(.42,.72,${n}.y+(${b}-.5)*.5);if(s_>0.){s_*=step(texture2D(rl,(${p}.xz+120.)/240.).r*63.75-10.,${p}.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.755,.80,.875)*(.9+.16*${b}),s_);}}`,
  // à ajouter dans une matière : p, position dans le monde ; n, sa normale
  ECLAT = (p, n) => `#include <emissivemap_fragment>\nif(nt>0.)totalEmissiveRadiance+=diffuseColor.rgb*lueur_(${p},${n});`;
