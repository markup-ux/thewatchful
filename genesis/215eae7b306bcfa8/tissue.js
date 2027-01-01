// The same atlas layout works with the in-game Three build and the studio.
// Base = sRGB pigment. RGB packed data = linear occlusion, roughness,
// specular/structural mask. Tangent detail and normals are linear.
// Decode directly from an image. Keeping compressed fetch Blobs
// until Chrome collects them can exhaust the Blob pool on long field trips.
// Our generated PNGs are RGB with no colour-conversion tags. The caller
// explicitly assigns sRGB only to pigment and uses raw linear data elsewhere.
async function bitmapFor(path,signal){
  const options={colorSpaceConversion:'none',premultiplyAlpha:'none'}
  if(typeof Image==='undefined'){
    const response=await fetch(path,{signal})
    if(!response.ok)throw Error(path+' '+response.status)
    return createImageBitmap(await response.blob(),options)
  }
  const image=new Image()
  const cancel=()=>image.removeAttribute('src')
  signal.addEventListener('abort',cancel,{once:true})
  try{
    image.decoding='async'
    if(path.startsWith('https://')){
      image.crossOrigin='anonymous'
      image.referrerPolicy='no-referrer'
    }
    image.src=path
    await image.decode()
    signal.throwIfAborted()
    return await createImageBitmap(image,options)
  }finally{
    signal.removeEventListener('abort',cancel)
    cancel()
  }
}

export function tissue(T,id,quality,geometry){
  const frog=id==='frog',wing=id==='morpho',bird=id==='macaw'
  const film=id==='butterfly'||id==='dragonfly'
  const structural=film||['peacock','hummingbird','kingfisher','veilwing','jay'].includes(id)
  const material=new T.MeshPhysicalMaterial({
    name:'The Watchful / '+id+' / '+quality,
    vertexColors:true,side:wing?T.FrontSide:T.DoubleSide,metalness:0,
    roughness:frog?.31:.64,ior:frog?1.37:1.48,specularIntensity:.67,
    clearcoat:frog?.037:0,clearcoatRoughness:.24,
    transparent:film,forceSinglePass:film,
    iridescence:wing?.26:structural?.39:0,iridescenceIOR:1.44,
    iridescenceThicknessRange:[172,243]
  })
  let micro
  const loaded=[],requests=new AbortController()
  let live=true
  const release=()=>{
    live=false
    requests.abort()
    for(const tex of loaded){tex.dispose();tex.image?.close()}
    material.dispose()
  }
  // Only the close tier has a fixed vertex layout shared with the studio.
  // The animated story variants and distant silhouettes remain independent.
  const baked=quality===1&&!!geometry
  if(baked)geometry.setAttribute('skyAccess',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count).fill(1),1))
  async function visibility(){
    if(!baked)return
    const signal=requests.signal
    try{
      const file='/genesis/pbr/'+id+'/visibility.bin'
      const response=await fetch(file,{signal})
      if(!response.ok)throw Error(file)
      const values=new Float32Array(await response.arrayBuffer())
      if(!live)return
      const attrib=geometry.attributes.skyAccess
      if(values.length!==attrib.count||!values.every(a=>a>=0&&a<=1))throw Error('Visibility bake out of date')
      attrib.array.set(values)
      attrib.needsUpdate=true
    }catch(e){
      // Keep the original texture AO when the extra study data is unavailable.
      if(live)console.warn('Using atlas occlusion only',id,e.message)
    }
  }
  const ready=typeof document==='undefined'?Promise.resolve():Promise.all([upload(),visibility()])
  async function upload(){
    try{
      const maps=['base','normal','orm']
      if(quality)maps.push('micro')
      const [base,normal,orm,detail]=await Promise.all(maps.map(async name=>{
        // Pages keeps the travel mips on the game origin. The close-up
        // maps use a pinned revision of the same unmodified PNG files.
        const root=quality?document.documentElement?.dataset?.wildlifeRoot||'':''
        const path=root+'/genesis/pbr/'+id+'/'+name+(quality?'':'-mip2')+'.png'
        const bitmap=await bitmapFor(path,requests.signal)
        if(!live){bitmap.close();return}
        const tex=new T.Texture(bitmap)
        loaded.push(tex)
        tex.name=path
        tex.flipY=false
        tex.anisotropy=4
        tex.generateMipmaps=true
        tex.colorSpace=name==='base'?'srgb':''
        tex.needsUpdate=true
        return tex
      }))
      if(!live)return
      micro=detail
      material.map=base
      material.normalMap=normal
      material.normalScale.setScalar(frog?.53:wing?.49:bird?.72:.85)
      material.aoMap=material.roughnessMap=orm
      material.roughness=1
      material.needsUpdate=true
    }catch(e){
      if(live)throw e
    }
  }
  // Keep this hook stable while the maps stream. Pattern and glow passes
  // compose with it before the first draw, sharing compatible programs.
  const variant=frog||wing||bird?id:film?'film':structural?'structural':'dermal'
  material.customProgramCacheKey=()=>variant+'-skin-'+quality+(baked?'-baked':'')
  material.onBeforeCompile=s=>{
        if(!material.map)return
        if(baked){
          s.vertexShader='attribute float skyAccess; varying float vSkyAccess;\n'+s.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\nvSkyAccess=skyAccess;')
          s.fragmentShader='varying float vSkyAccess;\n'+s.fragmentShader.replace('#include <aomap_fragment>', `
            #include <aomap_fragment>
            reflectedLight.indirectDiffuse*=vSkyAccess;
            reflectedLight.indirectSpecular*=mix(.18,1.,vSkyAccess);
            reflectedLight.directDiffuse*=mix(.60,1.,vSkyAccess);
          `)
        }
        if(micro)s.uniforms.microSurface={value:micro}
        s.vertexShader='attribute float tissue; varying float skinPart;\n'+s.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          skinPart=tissue;
        `)
        s.fragmentShader='varying float skinPart;\n'+(micro?'uniform sampler2D microSurface;\n':'')+s.fragmentShader
        s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          float eye=1.-step(.36,abs(skinPart-1.));
          float keratin=1.-step(.36,abs(skinPart-2.));
          float wet=1.-step(.36,abs(skinPart-3.));
          float coatMask=texture2D(roughnessMap,vRoughnessMapUv).b;
          roughnessFactor=mix(roughnessFactor,${frog?'.24':'.44'},keratin);
          roughnessFactor=mix(roughnessFactor,${bird?'.62':'.19'},wet);
          ${wing?'roughnessFactor=max(roughnessFactor,.67*(1.-step(.5,skinPart)));':''}
          roughnessFactor=mix(roughnessFactor,${wing?'.26':'.115'},eye);
        `)
        if(micro)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          vec3 microN=texture2D(microSurface,vNormalMapUv).xyz*2.-1.;
          normal=normalize(normal+tbn*vec3(microN.xy*${wing?'.26':frog?'.16':'.38'}*(1.-eye),0.));
        `)
        s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`
          ${wing?`
          float mantle=(1.-step(.3,abs(skinPart-4.)))*coatMask;
          // Spread the directional blue reflection across the ridges of the
          // scales. The anisotropic fan follows the live wing's UV tangent.
          vec3 sight=normalize(vViewPosition);
          vec3 incidence=sight;
          #if NUM_DIR_LIGHTS > 0
            incidence=directionalLights[0].direction;
          #endif
          vec3 hDir=normalize(incidence+sight+vec3(0.,0.,.0001));
          vec2 radial=normalize(vMapUv-vec2(.372,.198)+vec2(.0001));
          vec2 slope=vec2(dot(tbn[0],hDir),dot(tbn[1],hDir));
          float parallel=dot(slope,radial);
          float transverse=dot(slope,vec2(-radial.y,radial.x));
          float lobe=exp(-6.6*parallel*parallel-1.55*transverse*transverse);
          float tilt=clamp(abs(dot(nonPerturbedNormal,sight)),0.,1.);
          vec3 hue=mix(vec3(.66,.34,1.12),vec3(.74,1.12,1.08),smoothstep(.08,.96,tilt));
          vec3 scales=diffuseColor.rgb*hue*(.57+.76*lobe);
          scales=mix(vec3(.041,.024,.031),scales,smoothstep(.018,.47,tilt));
          diffuseColor.rgb=mix(diffuseColor.rgb,scales,mantle);
          `:''}
          ${structural?`
          float mantle=(1.-step(.32,abs(skinPart-4.)))*coatMask;
          vec3 sight=normalize(vViewPosition);
          float tilt=1.-clamp(abs(dot(normal,sight)),0.,1.);
          float glossFan=pow(max(0.,1.-abs(dot(tbn[1],sight))),2.);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.08,1.15,.81),vec3(.58,.92,1.42),tilt)*(.69+.55*glossFan),mantle);
          `:''}
          ${film?`
          float membrane=1.-step(.3,abs(skinPart-5.));
          float clear=clamp(texture2D(map,vMapUv).g,.0,1.);
          diffuseColor.a*=mix(1.,${id==='butterfly'?'.13':'.16'}+.72*(1.-clear)+.15*tilt,membrane);
          `:''}
          #include <lights_physical_fragment>
          ${structural?'material.iridescence*=mantle*(.36+.64*glossFan);':''}
          material.specularColor*=mix(.54,1.10,coatMask)+eye*.62;
          ${wing?'material.iridescence*=mantle*lobe; material.specularColor*=1.-.35*eye;':''}
          ${frog?'material.clearcoat+=.49*eye;':''}
        `)
        if(frog||wing)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`
          #include <lights_fragment_end>
          // Approximate thin-surface backscatter under the scene's directional keys.
          #if NUM_DIR_LIGHTS > 0
            float transmit=max(0.,dot(-normal,directionalLights[0].direction));
            reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*
              transmit*transmit*${frog?'(.045+.11*keratin)*(1.-eye)':'(.034+.067*mantle)'};
          #endif
        `)
  }
  ready.catch(e=>console.error('Wildlife texture unavailable',id,e.message))
  return {material,ready,release}
}
