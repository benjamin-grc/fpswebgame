/* ---------- éclairage : le même résultat, en moins de calculs ---------- */
// chaque pixel du décor passe par là : ce qui ne change rien à l'image n'est plus calculé
{
  const morceau = (nom, ...l) => {
    let s = T.ShaderChunk[nom];
    for (const [a, b] of l) {
      if (!s.includes(a)) console.error(`three.js a changé : ${nom}, « ${a.slice(0, 40)} »`);
      s = s.replace(a, b);
    }
    T.ShaderChunk[nom] = s;
  };
  const DIRECT = 'RE_Direct( directLight, geometry, material, reflectedLight );';
  // les deux lampes (coup de feu, explosion) sont presque toujours éteintes ou trop loin
  morceau('lights_fragment_begin', [DIRECT, `if ( directLight.visible ) { ${DIRECT} }`]);
  // dos au soleil : ni ombre à chercher, ni lumière à ajouter
  {
    const s = T.ShaderChunk.lights_fragment_begin,
      i = s.indexOf('getDirectionalLightInfo('),
      SOLEIL = 'getDirectionalLightInfo( directionalLight, geometry, directLight );';
    T.ShaderChunk.lights_fragment_begin =
      s.slice(0, i) +
      s
        .slice(i)
        .replace(SOLEIL, `${SOLEIL}\n\t\tif ( dot( geometry.normal, directLight.direction ) > -.02 ) {`)
        .replace(DIRECT, DIRECT + ' }');
  }
  morceau('lights_physical_pars_fragment', [
    '\t#else\n\t\treflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction',
    '\t#else\n\t\tif ( dotNL > 0. ) reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction'
  ]);
  // une matière mate renvoie le ciel sans le refléter : la lumière ambiante, déjà lue, suffit
  morceau('lights_fragment_maps', [
    'radiance += getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness );',
    '#if defined( RE_IndirectDiffuse ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )\n\tradiance += material.roughness > .9 ? iblIrradiance * RECIPROCAL_PI : getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness );\n\t#else\n\tradiance += getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness );\n\t#endif'
  ]);
}
// les ombres : la carte graphique compare et mélange elle-même quatre points à la fois. Quatre lectures donnent exactement
// ce que three.js calcule avec seize (les poids 1-f, 1, 1, f dans chaque sens)
{
  const s = T.ShaderChunk.shadowmap_pars_fragment,
    a = s.indexOf('float getShadow( sampler2D shadowMap'),
    b = s.indexOf('vec2 cubeToUV(');
  T.ShaderChunk.shadowmap_pars_fragment =
    s.slice(0, a).replace('uniform sampler2D directionalShadowMap', 'uniform highp sampler2DShadow directionalShadowMap') +
    `float getShadow( highp sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		vec3 c = shadowCoord.xyz / shadowCoord.w;
		c.z += shadowBias;
		bool dans = c.x >= 0. && c.x <= 1. && c.y >= 0. && c.y <= 1. && c.z <= 1.;
		float o = 1.;
		if ( dans ) {
		vec2 p = c.xy * shadowMapSize + .5, f = fract( p ), i = floor( p ) - .5, w0 = 2. - f, w1 = 1. + f,
			u0 = ( i - 1. + 1. / w0 ) / shadowMapSize, u1 = ( i + 1. + f / w1 ) / shadowMapSize;
		o = ( w0.x * w0.y * textureLod( shadowMap, vec3( u0, c.z ), 0. ) + w1.x * w0.y * textureLod( shadowMap, vec3( u1.x, u0.y, c.z ), 0. ) +
			w0.x * w1.y * textureLod( shadowMap, vec3( u0.x, u1.y, c.z ), 0. ) + w1.x * w1.y * textureLod( shadowMap, vec3( u1, c.z ), 0. ) ) / 9.;
		}
		return o;
	}
	` +
    s.slice(b);
}
// à appeler quand la taille des ombres change : une image de profondeur que la carte graphique sait comparer
function carteOmbre(l, n) {
  const s = l.shadow;
  s.mapSize.set(n, n);
  if (s.map) {
    s.map.texture = s.map.couleur;
    s.map.dispose();
  }
  const r = (s.map = new T.WebGLRenderTarget(n, n, {
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      depthTexture: new T.DepthTexture(n, n, T.UnsignedIntType)
    })),
    gl = ren.getContext();
  ren.setRenderTarget(r);
  ren.clear();
  ren.setRenderTarget(null);
  s.camera.updateProjectionMatrix();
  const t = r.depthTexture;
  ren.state.activeTexture(gl.TEXTURE0);
  ren.state.bindTexture(gl.TEXTURE_2D, ren.properties.get(t).__webglTexture);
  for (const [k, v] of [
    [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
    [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR]
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  // three.js donne aux matières l'image de couleur : on lui montre la profondeur à la place
  r.couleur = r.texture;
  r.texture = t;
}
