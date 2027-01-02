/* ---------- image : lumière en aplats, trait d'encre, brume, rais de soleil, couleurs ---------- */
// la lumière directe tombe en deux grands aplats aux bords doux, comme sur un jouet
for (const k of ['lights_physical_pars_fragment', 'lights_lambert_pars_fragment']) {
  const c = T.ShaderChunk[k],
    i = c.indexOf('void RE_Direct_'),
    j = c.indexOf('vec3 irradiance = dotNL', i);
  if (j > 0) T.ShaderChunk[k] = c.slice(0, j) + '\ndotNL=smoothstep(-.02,.3,dotNL)*.62+smoothstep(.2,.9,dotNL)*.42;\n' + c.slice(j);
}
const post = {
  rt: null,
  s: new T.Scene(),
  c: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
  m: new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      a: {value: null},
      d: {value: null},
      oc: {value: null},
      px: {value: new T.Vector2()},
      nf: {value: new T.Vector2(0.08, 900)},
      w: {value: 1.3},
      ne: {value: 0},
      s: {value: 0},
      tf: {value: new T.Vector2(1, 1)},
      sv: {value: new T.Vector3()},
      hv: {value: new T.Vector3(0, 1, 0)},
      cy: {value: 0},
      tt: {value: 0},
      nt: {value: 0}, // 1 la nuit
      ng: gNuit.ng, // 1 dans la neige
      // fumigènes : nombre de nuages, boule qui entoure chacun, ses dix-huit bouffées, son épaisseur ; mw : œil vers monde
      nn: {value: 0},
      nb: {value: Array.from({length: 4}, () => new T.Vector4())},
      np: {value: Array.from({length: 72}, () => new T.Vector4())},
      nd: {value: [0, 0, 0, 0]},
      mw: {value: new T.Matrix3()}
    },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D a,d,oc;uniform vec2 px,nf,tf;uniform vec3 sv,hv;uniform float w,s,cy,tt,ne,nt,ng;uniform int nn;uniform vec4 nb[4],np[72];uniform float nd[4];uniform mat3 mw;
 float z(vec2 p){float q=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
 void main(){vec4 c=texture2D(a,u);float z0=z(u);vec2 e=px*w;
 // rupture de profondeur : silhouette et angles, pas les surfaces fuyantes
 // un seul côté du bord est encré, celui de l'objet le plus proche : trait deux fois plus fin
 float h=z(u+vec2(e.x,0.))+z(u-vec2(e.x,0.))-2.*z0,v=z(u+vec2(0.,e.y))+z(u-vec2(0.,e.y))-2.*z0,q=(z(u+e)+z(u-e)-2.*z0)*.7;
 float k=max(max(max(h,v),q),0.)/z0,o=smoothstep(.02,.06,k)*(1.-smoothstep(55.,130.,z0))*smoothstep(.5,.95,min(min(c.a,min(texture2D(a,u+e).a,texture2D(a,u-e).a)),min(min(texture2D(a,u+vec2(e.x,0.)).a,texture2D(a,u-vec2(e.x,0.)).a),min(texture2D(a,u+vec2(0.,e.y)).a,texture2D(a,u-vec2(0.,e.y)).a))));
 vec2 t=u-.5;float r=dot(t,t);vec3 g=c.rgb;
 // décor calculé plus petit que l'écran : on lui rend un peu de piqué
 if(ne>0.){vec3 m=(texture2D(a,u+vec2(px.x,0.)).rgb+texture2D(a,u-vec2(px.x,0.)).rgb+texture2D(a,u+vec2(0.,px.y)).rgb+texture2D(a,u-vec2(0.,px.y)).rgb)*.25;g=max(g+clamp((g-m)*ne,-.06,.06),0.);}
 // ralenti : les bords filent vers le centre
 if(s>.003){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 b=vec3(0.);for(int i=0;i<10;i++)b+=texture2D(a,u-t*(float(i)+j)*.0115*s).rgb;g=mix(g,b*.1,smoothstep(.015,.16,r)*s);}
 {ivec2 o0=ivec2(floor(u/px*.5-.5))-1,om=textureSize(oc,0)-1;vec2 kk=vec2(0.);for(int i=0;i<16;i++)kk+=texelFetch(oc,clamp(o0+ivec2(i%4,i/4),ivec2(0),om),0).rg;kk*=.0625;float k2=min(1.,kk.r*1.3)*c.a;g*=mix(vec3(1.),vec3(.7,.66,.71),k2);
 // atmosphère : l'air s'épaissit avec la distance et près du sol, doré vers le soleil, bleuté à l'opposé
 {vec3 ry=normalize(vec3((u*2.-1.)*tf,-1.));float so=max(dot(ry,sv),0.),di=z0/max(-ry.z,.05),al=cy+dot(hv,ry)*di;vec3 hc=mix(vec3(.70,.745,.775),vec3(.83,.80,.745),smoothstep(-.5,.6,dot(ry,sv)));hc=mix(hc,vec3(1.,.87,.66),pow(so,5.)*.7);
  // la nuit : l'air est bleu, plus dense au ras du sol, argenté du côté de la lune
  float ea=.0021,eb=.26;if(nt>0.){hc=mix(mix(vec3(.105,.160,.290),vec3(.165,.240,.400),smoothstep(-.5,.7,dot(ry,sv))),vec3(.40,.51,.74),pow(so,7.)*.55);ea=.0030;eb=.40;}
  if(z0<800.){float a=1.-exp(-di*ea),b=(1.-exp(-di*.009))*exp(-max(al,0.)*.3)*eb;g=mix(g,hc,1.-(1.-a)*(1.-b));}
  g+=mix(vec3(1.,.80,.50),vec3(.40,.54,.86)*.62,nt)*kk.g*.5;}}
 // fumigènes : on traverse les bouffées une à une, l'épaisseur traversée avant le décor donne l'opacité ;
 // deux tons, clair côté soleil, gris dessous, avec de petits creux pour que ça bouillonne
 float nu=0.;
 if(nn>0){vec3 ry=normalize(vec3((u*2.-1.)*tf,-1.));float di=z0/max(-ry.z,.05);
  for(int i=0;i<nn;i++){float b=dot(nb[i].xyz,ry),q=dot(nb[i].xyz,nb[i].xyz)-nb[i].w*nb[i].w;if(b*b<q||(b<0.&&q>0.))continue;
   float ta=max(0.,b-sqrt(max(0.,b*b-q))),e=0.,p=0.;if(ta>di)continue;vec3 k=vec3(0.);
   for(int j=0;j<18;j++){vec4 m=np[i*18+j];float B=dot(m.xyz,ry),D=B*B-dot(m.xyz,m.xyz)+m.w*m.w;if(D<=0.)continue;D=sqrt(D);
    float t0=max(0.,B-D),t1=min(di,B+D),J=float(j);if(t1<=t0)continue;vec3 n=(ry*t0-m.xyz)/m.w,x=mw*n;
    float f=sin(x.x*7.+J*2.1+tt*.3)*sin(x.y*6.-tt*.45+J)*sin(x.z*7.4+J*1.3),h=max(0.,t1-max(t0,1.))*nd[i]*(1.+.5*f)+1e-5,y=h*exp(-(t0-ta)*4.5);
    float fa=t0>0.?smoothstep(.05,.5,-dot(n,ry)):1.;
    k+=mix(vec3(.60,.62,.665),vec3(.97,.96,.93),smoothstep(-.25,.42,dot(n,sv)*.7+x.y*.62+f*.16))*mix(.84,1.,fa)*y;p+=y;e+=h;}
   if(p<=0.)continue;k/=p;
   // dedans, on voit à un mètre ou deux, et la fumée bouge lentement
   if(q<0.){vec3 x=mw*ry;k*=1.+.07*sin(x.x*5.+tt*.6)*sin(x.y*6.-tt*.4+x.z*3.)+.05*sin(x.z*9.-tt*.8+x.y*4.);}
   k*=mix(vec3(1.),vec3(.24,.30,.44),nt);float a_=smoothstep(.1,.88,1.-exp(-e));g=mix(g,k,a_);nu=1.-(1.-nu)*(1.-a_);}}
 float l=dot(g,vec3(.3,.59,.11));
 {
 // chaque famille de couleurs est assourdie à part : jaunes vers la paille, verts vers l'olive, rouges vers la brique, bleus vers l'ardoise
 {float mn=min(g.r,min(g.g,g.b)),c_=max(g.r,max(g.g,g.b))-mn;vec3 q=(g-mn)/max(c_,1e-4);float ja=q.r*q.g*(1.-q.b),ve=q.g*(1.-q.r)*(1.-q.b),ro=q.r*(1.-q.g)*(1.-q.b),bl=q.b*(1.-q.r),k_=smoothstep(.08,.6,c_);
 float cy_=q.g*q.b*(1.-q.r),sa=1.-(ja*.24+ve*.27+ro*.2+bl*.25+cy_*.22)*mix(.6,1.,k_);g=mix(vec3(l),g,sa);g*=1.-(ja*.05+ve*.06+ro*.07+cy_*.05)*k_;g+=c_*ve*vec3(.075,-.01,.02)+c_*ja*vec3(.0,-.018,.0)+c_*ro*vec3(.0,.085,-.03)+c_*bl*vec3(.01,.032,-.01);}
 g=mix(g,g*g*(3.-2.*g),.3);g*=.965;
 // ombres vers le violet chaud, lumières vers le miel
 g=mix(g*vec3(.95,.99,1.08)+vec3(.012,.016,.034),g*vec3(1.035,1.,.93)+vec3(.012,.007,0.),smoothstep(.08,.62,l));
 // dans la neige, les lumières restent fraîches
 if(ng>0.)g*=mix(vec3(1.),vec3(.965,1.,1.075),smoothstep(.08,.62,l));
 // l'œil, la nuit, ne voit plus guère les couleurs : tout vire au bleu, sauf ce qu'une lampe éclaire
 if(nt>0.){float lw=dot(g,vec3(.3,.59,.11)),ch=smoothstep(.01,.10,g.g-g.b)*smoothstep(.10,.32,g.r);g=mix(g,vec3(lw)*vec3(.72,.94,1.36),.58*(1.-ch)*(1.-smoothstep(.42,.75,lw)));}
 g=mix(g,1.-exp(-g*1.65),smoothstep(.62,1.,max(g.r,max(g.g,g.b)))*.55);g+=(fract(52.98*fract(dot(gl_FragCoord.xy+fract(tt)*61.,vec2(.0671,.00584))))-.5)*.014;}
 g=mix(g,g*vec3(.5,.42,.5),o*.5*(1.-nu)*(1.-s*smoothstep(.03,.2,r)));g*=1.-r*.12;
 // et perdent leur couleur, la cible reste vive
 float m=dot(g,vec3(.3,.59,.11));g=mix(g,vec3(m)*vec3(1.1,.95,.82),s*smoothstep(.02,.24,r)*.62);g*=1.-s*r*1.1;g=mix(g,g*g*(3.-2.*g),s*.3);gl_FragColor=vec4(g,1.);}`
  })
};
{
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), post.m);
  q.frustumCulled = false;
  post.s.add(q);
}
// ombres de contact : un creux est plus loin que la moyenne de ses voisins opposés, une surface plane donne zéro
const occ_ = {
  rt: null,
  s: new T.Scene(),
  m: new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: {d: post.m.uniforms.d, nf: post.m.uniforms.nf, ra: {value: 1}, su: {value: new T.Vector3()}},
    vertexShader: post.m.vertexShader,
    fragmentShader: `varying vec2 u;uniform sampler2D d;uniform vec2 nf;uniform float ra;uniform vec3 su;
 float z(vec2 p){float q=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
 void main(){float z0=z(u),ray=0.;vec2 g=mod(floor(gl_FragCoord.xy),4.);
 // rais : on marche vers le soleil à l'écran et on compte le ciel dégagé
 if(su.z>0.){float j=(mod(g.x*2.+g.y*5.,4.)*4.+mod(g.x+g.y*2.,4.))/16.;vec2 dv=su.xy-u;float ds=length(dv*vec2(ra,1.));for(int i=0;i<14;i++){vec2 p=u+dv*(float(i)+j)/14.*min(1.,.75/max(ds,.01));if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.)ray+=step(800.,z(p))*(1.-float(i)/20.);}ray=ray/9.6*exp(-ds*1.7)*su.z;}
 if(z0>80.){gl_FragColor=vec4(0.,ray,0.,1.);return;}float n=(mod(g.x*2.+g.y*5.,4.)*4.+mod(g.x+g.y*2.,4.))*.3927,r=min(.03,.15/z0),o=0.;
 for(int i=0;i<8;i++){float k=(float(i)+.5)/8.,an=n+float(i)*2.4;vec2 e=vec2(cos(an),sin(an)*ra)*r*k;float p=z(u+e),q=z(u-e),dd=((1./p+1./q)*.5*z0-1.)*z0,m=max(abs(p-z0),abs(q-z0));o+=smoothstep(.006*z0,.1+.012*z0,dd)*(1.-smoothstep(.45,1.2,m));}
 gl_FragColor=vec4(o/8.*(1.-smoothstep(35.,80.,z0)),ray,0.,1.);}`
  })
};
{
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), occ_.m);
  q.frustumCulled = false;
  occ_.s.add(q);
}
// taille du décor par rapport à celle de l'écran : elle baisse d'un cran quand la machine peine, l'arme et les textes restent nets
let echelle = 1;
function postSize() {
  const v = ren.getDrawingBufferSize(new T.Vector2()).multiplyScalar(echelle).round();
  v.x = max(1, v.x);
  v.y = max(1, v.y);
  if (post.rt) {
    post.rt.depthTexture.dispose();
    post.rt.dispose();
  }
  const r = (post.rt = toile(v.x, v.y, {
    // au doigt, l'écran est si fin que les bords se lissent seuls
    samples: cfg.q > (isT ? 1 : 0) ? 4 : 0,
    depthTexture: new T.DepthTexture(v.x, v.y, T.UnsignedIntType)
  }));
  post.m.uniforms.a.value = r.texture;
  post.m.uniforms.d.value = r.depthTexture;
  post.m.uniforms.px.value.set(1 / v.x, 1 / v.y);
  post.m.uniforms.w.value = max(1, v.y / 1350);
  post.m.uniforms.ne.value = (1 - echelle) * 0.9;
  // fumées et flammes : leur taille se compte en points de cette image
  for (const p of [smoke, fire]) p.m.material.uniforms.h.value = v.y * 0.75;
  if (occ_.rt) occ_.rt.dispose();
  occ_.rt = new T.WebGLRenderTarget(max(1, v.x >> 1), max(1, v.y >> 1), {depthBuffer: false});
  post.m.uniforms.oc.value = occ_.rt.texture;
  occ_.m.uniforms.ra.value = v.x / v.y;
}
const qI_ = new T.Quaternion();
function atmos() {
  const U = post.m.uniforms,
    t = tan((cam.fov * PI) / 360);
  U.tf.value.set(t * cam.aspect, t);
  qI_.copy(cam.quaternion).invert();
  U.sv.value.copy(SUN).applyQuaternion(qI_);
  U.hv.value.set(0, 1, 0).applyQuaternion(qI_);
  U.cy.value = cam.position.y;
  U.tt.value = tm;
  imageNuees(U);
  const v = U.sv.value,
    o = occ_.m.uniforms.su.value;
  if (v.z < -0.05) o.set(0.5 - (v.x / v.z / U.tf.value.x) * 0.5, 0.5 - (v.y / v.z / t) * 0.5, smooth(0.05, 0.35, -v.z));
  else o.set(0, 0, 0);
}
function drawWorld() {
  if (!post.rt) postSize();
  post.m.uniforms.s.value = slo.a * slo.i;
  post.m.uniforms.nf.value.set(cam.near, cam.far);
  ren.setRenderTarget(post.rt);
  ren.clear();
  ren.render(scene, cam);
  // après le décor, pour que les ombres du grand champ soient déjà faites
  if (lun.al > 0.01) imageOculaire();
  atmos();
  {
    ren.setRenderTarget(occ_.rt);
    ren.render(occ_.s, post.c);
  }
  ren.setRenderTarget(null);
  ren.clear();
  ren.render(post.s, post.c);
}
