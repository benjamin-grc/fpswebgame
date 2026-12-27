/* ---------- style cartoon : lumière en aplats, couleurs vives et chaudes ---------- */
// la lumière directe tombe en deux grands aplats aux bords doux, comme sur un jouet
for(const k of ['lights_physical_pars_fragment','lights_lambert_pars_fragment']){const c=T.ShaderChunk[k],i=c.indexOf('void RE_Direct_'),j=c.indexOf('vec3 irradiance = dotNL',i);
 if(j>0)T.ShaderChunk[k]=c.slice(0,j)+'\n#if STYLE==0\ndotNL=smoothstep(-.01,.1,dotNL)*.7+smoothstep(.42,.62,dotNL)*.33;\n#elif STYLE==1\ndotNL=smoothstep(0.,1.,saturate(dot(geometry.normal,directLight.direction)*.78+.22))*.96;\n#endif\n'+c.slice(j)}
const post={rt:null,s:new T.Scene(),c:new T.OrthographicCamera(-1,1,1,-1,0,1),m:new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{a:{value:null},d:{value:null},oc:{value:null},px:{value:new T.Vector2()},nf:{value:new T.Vector2(.08,900)},w:{value:1.3},fl:{value:1},s:{value:0},st:{value:STY}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D a,d,oc;uniform vec2 px,nf;uniform float w,fl,s,st;
 float z(vec2 p){float q=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
 void main(){vec4 c=texture2D(a,u);float z0=z(u);vec2 e=px*w;
 // rupture de profondeur : silhouette et angles, pas les surfaces fuyantes
 // un seul côté du bord est encré, celui de l'objet le plus proche : trait deux fois plus fin
 float h=z(u+vec2(e.x,0.))+z(u-vec2(e.x,0.))-2.*z0,v=z(u+vec2(0.,e.y))+z(u-vec2(0.,e.y))-2.*z0,q=(z(u+e)+z(u-e)-2.*z0)*.7;
 float k=max(max(max(h,v),q),0.)/z0,o=smoothstep(.02,.06,k)*(1.-smoothstep(55.,130.,z0))*smoothstep(.5,.95,min(min(c.a,min(texture2D(a,u+e).a,texture2D(a,u-e).a)),min(min(texture2D(a,u+vec2(e.x,0.)).a,texture2D(a,u-vec2(e.x,0.)).a),min(texture2D(a,u+vec2(0.,e.y)).a,texture2D(a,u-vec2(0.,e.y)).a))));
 vec2 t=u-.5;float r=dot(t,t);vec3 g=c.rgb;
 // ralenti : les bords filent vers le centre
 if(s>.003){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 b=vec3(0.);for(int i=0;i<10;i++)b+=texture2D(a,u-t*(float(i)+j)*.0115*s).rgb;g=mix(g,b*.1,smoothstep(.015,.16,r)*s);}
 {if(st>.5)o=0.;ivec2 o0=ivec2(floor(u/px*.5-.5))-1,om=textureSize(oc,0)-1;float k2=0.;for(int i=0;i<16;i++)k2+=texelFetch(oc,clamp(o0+ivec2(i%4,i/4),ivec2(0),om),0).r;k2=min(1.,k2*.0625*(st<1.5?1.3:1.3))*c.a;g*=mix(vec3(1.),st<.5?vec3(.7,.66,.71):st<1.5?vec3(.56,.52,.68):vec3(.52,.52,.58),k2);}
 float l=dot(g,vec3(.3,.59,.11));
 if(st>1.5){g=mix(vec3(l),g,1.1);g=mix(g,g*g*(3.-2.*g),.3);}else if(st>.5){g=mix(vec3(l),g,1.14);g=g*1.02+vec3(.045,.04,.045);g=mix(g*vec3(.98,.98,1.12)+vec3(.0,.0,.012),g*vec3(1.03,1.,.96),smoothstep(.12,.62,l));}else{
 // chaque famille de couleurs est assourdie à part : jaunes vers la paille, verts vers l'olive, rouges vers la brique, bleus vers l'ardoise
 {float mn=min(g.r,min(g.g,g.b)),c_=max(g.r,max(g.g,g.b))-mn;vec3 q=(g-mn)/max(c_,1e-4);float ja=q.r*q.g*(1.-q.b),ve=q.g*(1.-q.r)*(1.-q.b),ro=q.r*(1.-q.g)*(1.-q.b),bl=q.b*(1.-q.r),k_=smoothstep(.08,.6,c_);
 float cy_=q.g*q.b*(1.-q.r),sa=1.-(ja*.29+ve*.29+ro*.24+bl*.23+cy_*.09)*mix(.6,1.,k_);g=mix(vec3(l),g,sa);g*=1.-(ja*.05+ve*.06+ro*.07+cy_*.05)*k_;g+=c_*ve*vec3(.075,-.01,.02)+c_*ja*vec3(.0,-.018,.0)+c_*ro*vec3(-.02,.05,-.012)+c_*bl*vec3(.01,.032,-.01);}
 g=mix(g,g*g*(3.-2.*g),.16);
 // ombres vers le violet chaud, lumières vers le miel
 g=mix(g*vec3(1.02,.98,1.1)+vec3(.018,.012,.045),g*vec3(1.03,1.,.95)+vec3(.012,.008,0.),smoothstep(.1,.6,l));}
 g=mix(g,g*vec3(.5,.42,.5),o*.5*(1.-s*smoothstep(.03,.2,r)));g*=1.-r*(st>1.5?0.:.12);
 // et perdent leur couleur, la cible reste vive
 float m=dot(g,vec3(.3,.59,.11));g=mix(g,vec3(m)*vec3(1.1,.95,.82),s*smoothstep(.02,.24,r)*.62);g*=1.-s*r*1.1;g=mix(g,g*g*(3.-2.*g),s*.3);gl_FragColor=vec4(g,1.);}`})};
{const q=new T.Mesh(new T.PlaneGeometry(2,2),post.m);q.frustumCulled=false;post.s.add(q)}
// ombres de contact : un creux est plus loin que la moyenne de ses voisins opposés, une surface plane donne zéro
const occ_={rt:null,s:new T.Scene(),m:new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{d:post.m.uniforms.d,nf:post.m.uniforms.nf,st:post.m.uniforms.st,ra:{value:1}},vertexShader:post.m.vertexShader,fragmentShader:`varying vec2 u;uniform sampler2D d;uniform vec2 nf;uniform float ra,st;
 float z(vec2 p){float q=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
 void main(){float z0=z(u);if(z0>80.){gl_FragColor=vec4(0.);return;}vec2 g=mod(floor(gl_FragCoord.xy),4.);float n=(mod(g.x*2.+g.y*5.,4.)*4.+mod(g.x+g.y*2.,4.))*.3927,r=st<.5?min(.03,.15/z0):min(.05,.34/z0),o=0.;
 for(int i=0;i<8;i++){float k=(float(i)+.5)/8.,an=n+float(i)*2.4;vec2 e=vec2(cos(an),sin(an)*ra)*r*k;float p=z(u+e),q=z(u-e),dd=((1./p+1./q)*.5*z0-1.)*z0,m=max(abs(p-z0),abs(q-z0));o+=smoothstep(.006*z0,.1+.012*z0,dd)*(1.-smoothstep(.45,1.2,m));}
 gl_FragColor=vec4(o/8.*(1.-smoothstep(35.,80.,z0)),0.,0.,1.);}`})};{const q=new T.Mesh(new T.PlaneGeometry(2,2),occ_.m);q.frustumCulled=false;occ_.s.add(q)}
function postSize(){const v=ren.getDrawingBufferSize(new T.Vector2());if(post.rt){post.rt.depthTexture.dispose();post.rt.dispose()}const r=post.rt=new T.WebGLRenderTarget(v.x,v.y,{samples:cfg.q?4:0,depthTexture:new T.DepthTexture(v.x,v.y,T.UnsignedIntType)});r.texture.generateMipmaps=false;ren.setRenderTarget(r);ren.clear();ren.setRenderTarget(null); // mémoire réservée en linéaire, puis les matières y écrivent en sRGB
 r.isXRRenderTarget=true;r.texture.encoding=T.sRGBEncoding;post.m.uniforms.a.value=r.texture;post.m.uniforms.d.value=r.depthTexture;post.m.uniforms.px.value.set(1/v.x,1/v.y);post.m.uniforms.w.value=max(1,v.y/1350);if(occ_.rt)occ_.rt.dispose();occ_.rt=new T.WebGLRenderTarget(max(1,v.x>>1),max(1,v.y>>1),{depthBuffer:false});post.m.uniforms.oc.value=occ_.rt.texture;occ_.m.uniforms.ra.value=v.x/v.y}
function drawWorld(){if(!post.rt)postSize();post.m.uniforms.s.value=slo.a*slo.i;post.m.uniforms.nf.value.set(cam.near,cam.far);ren.setRenderTarget(post.rt);ren.clear();ren.render(scene,cam);{ren.setRenderTarget(occ_.rt);ren.render(occ_.s,post.c)}ren.setRenderTarget(null);ren.clear();ren.render(post.s,post.c)}
