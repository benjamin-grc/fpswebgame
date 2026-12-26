/* ---------- style cartoon : lumière en aplats, couleurs vives et chaudes ---------- */
// la lumière directe tombe en deux grands aplats aux bords doux, comme sur un jouet
for(const k of ['lights_physical_pars_fragment','lights_lambert_pars_fragment']){const c=T.ShaderChunk[k],i=c.indexOf('void RE_Direct_'),j=c.indexOf('vec3 irradiance = dotNL',i);
 if(j>0)T.ShaderChunk[k]=c.slice(0,j)+'dotNL=smoothstep(-.02,.22,dotNL)*.72+smoothstep(.35,.85,dotNL)*.3;\n'+c.slice(j)}
const post={rt:null,s:new T.Scene(),c:new T.OrthographicCamera(-1,1,1,-1,0,1),m:new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{a:{value:null},d:{value:null},px:{value:new T.Vector2()},nf:{value:new T.Vector2(.08,900)},w:{value:1.3},fl:{value:1},s:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 u;uniform sampler2D a,d;uniform vec2 px,nf;uniform float w,fl,s;
 float z(vec2 p){float q=texture2D(d,p).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
 void main(){vec4 c=texture2D(a,u);float z0=z(u);vec2 e=px*w;
 // rupture de profondeur : silhouette et angles, pas les surfaces fuyantes
 float h=abs(z(u+vec2(e.x,0.))+z(u-vec2(e.x,0.))-2.*z0),v=abs(z(u+vec2(0.,e.y))+z(u-vec2(0.,e.y))-2.*z0),q=abs(z(u+e)+z(u-e)-2.*z0);
 float k=max(max(h,v),q)/z0,o=smoothstep(.02,.06,k)*(1.-smoothstep(55.,130.,z0))*smoothstep(.5,.95,min(min(c.a,min(texture2D(a,u+e).a,texture2D(a,u-e).a)),min(min(texture2D(a,u+vec2(e.x,0.)).a,texture2D(a,u-vec2(e.x,0.)).a),min(texture2D(a,u+vec2(0.,e.y)).a,texture2D(a,u-vec2(0.,e.y)).a))));
 vec2 t=u-.5;float r=dot(t,t);vec3 g=c.rgb;
 // ralenti : les bords filent vers le centre
 if(s>.003){float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 b=vec3(0.);for(int i=0;i<10;i++)b+=texture2D(a,u-t*(float(i)+j)*.0115*s).rgb;g=mix(g,b*.1,smoothstep(.015,.16,r)*s);}
 float l=dot(g,vec3(.3,.59,.11));g=mix(vec3(l),g,1.16);g=mix(g,g*g*(3.-2.*g),.2);
 // ombres vers le violet chaud, lumières vers le miel
 g=mix(g*vec3(1.02,.98,1.1)+vec3(.018,.012,.045),g*vec3(1.03,1.,.95)+vec3(.012,.008,0.),smoothstep(.1,.6,l));
 g=mix(g,g*vec3(.5,.42,.5),o*.55*(1.-s*smoothstep(.03,.2,r)));g*=1.-r*.12;
 // et perdent leur couleur, la cible reste vive
 float m=dot(g,vec3(.3,.59,.11));g=mix(g,vec3(m)*vec3(1.1,.95,.82),s*smoothstep(.02,.24,r)*.62);g*=1.-s*r*1.1;g=mix(g,g*g*(3.-2.*g),s*.3);gl_FragColor=vec4(g,1.);}`})};
{const q=new T.Mesh(new T.PlaneGeometry(2,2),post.m);q.frustumCulled=false;post.s.add(q)}
function postSize(){const v=ren.getDrawingBufferSize(new T.Vector2());if(post.rt){post.rt.depthTexture.dispose();post.rt.dispose()}const r=post.rt=new T.WebGLRenderTarget(v.x,v.y,{samples:cfg.q?4:0,depthTexture:new T.DepthTexture(v.x,v.y,T.UnsignedIntType)});r.texture.generateMipmaps=false;ren.setRenderTarget(r);ren.clear();ren.setRenderTarget(null); // mémoire réservée en linéaire, puis les matières y écrivent en sRGB
 r.isXRRenderTarget=true;r.texture.encoding=T.sRGBEncoding;post.m.uniforms.a.value=r.texture;post.m.uniforms.d.value=r.depthTexture;post.m.uniforms.px.value.set(1/v.x,1/v.y);post.m.uniforms.w.value=max(1,v.y/760)}
function drawWorld(){if(!post.rt)postSize();post.m.uniforms.s.value=slo.a*slo.i;post.m.uniforms.nf.value.set(cam.near,cam.far);ren.setRenderTarget(post.rt);ren.clear();ren.render(scene,cam);ren.setRenderTarget(null);ren.clear();ren.render(post.s,post.c)}
