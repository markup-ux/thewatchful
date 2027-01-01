import {tissue} from './tissue.js'
import {veilwing} from './veilwing.js'

// Keep the bundled factories in charge of poses, variants and morph targets.
// The separate build context prevents a close mesh from mutating a distant
// instance, including other residents sharing the same coat colour.
const libraries=new WeakMap()
const clip=x=>Math.min(1,Math.max(x,0))
// Keep the iris centre and brow fixed when changing the aperture, including
// under the bird's independent blink transform.
function flightStudy(mesh,id){
  const g=mesh.geometry
  const p=g.attributes.position,f=g.attributes.flight
  if(!f||g.userData.study)return
  g.userData.study=true
  if(mesh.name==='eyes'&&id==='owl'){
    for(let i=0;i<p.count;i++){
      if(f.getZ(i)!==8)continue
      const x=p.getX(i),y=p.getY(i),s=Math.sign(x)
      p.setXYZ(i,s*.082+(x-s*.082)*.82,.006+(y-.006)*.71+.006*f.getX(i)*s,
        p.getZ(i)+.0035*Math.abs(f.getY(i)))
    }
    g.computeVertexNormals()
  }
}
function chart(T,mesh,id){
  const geometry=mesh.geometry
  const {position:p,skinIndex:j,flight:f}=geometry.attributes
  const uv=new Float32Array(p.count*2),mask=new Float32Array(p.count)
  function sample(i,t,u,v,kind=0){
    uv[2*i]=(t%2)*.5+.004+clip(u)*.488
    uv[2*i+1]=Math.floor(t/2)*.5+.004+clip(v)*.488
    mask[i]=kind
  }
  if(f){
    for(let i=0;i<p.count;i++){
      const u=f.getX(i),v=f.getY(i),mode=f.getZ(i)
      if(mode===8)sample(i,3,.5+.47*u,.25+.23*v,1)
      else if(mode===3||mesh.name==='eyes')sample(i,3,u,.47*v,1)
      else if(mode===1)sample(i,1,u,v,id==='jay'?4:0)
      else if(mode===2){
        // Contact veins and the opaque outer margin frame the glass cells.
        const edge=v>.825||v<.095||Math.abs(u-Math.round(u))<.028
        sample(i,mesh.parent.name.endsWith(':1')?1:0,u/10,v,edge?4:5)
      }else if(id==='butterfly')sample(i,2,u,v)
      else if(/beak|bill|claws/.test(mesh.name))sample(i,3,u,.52+.47*v,2)
      else sample(i,mode===7||mode===9?0:2,u,v)
    }
  }else{
    const joints=mesh.skeleton.bones
    // Use local bind extents so a fawn's coat, pinna and muzzle have
    // independent density. Side and top projections meet along the back.
    const ranges=joints.map(()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity])
    for(let i=0;i<p.count;i++){
      const b=ranges[j.getX(i)]
      for(let k=0;k<3;k++){
        const x=p.array[3*i+k]
        b[k]=Math.min(x,b[k]);b[k+3]=Math.max(x,b[k+3])
      }
    }
    for(let i=0;i<p.count;i++){
      const k=j.getX(i),b=ranges[k],name=joints[k].name
      const axis=n=>(p.array[3*i+n]-b[n])/Math.max(1e-6,b[n+3]-b[n])
      const x=axis(0),y=axis(1),z=axis(2)
      const paint=geometry.attributes.color
      const type=geometry.attributes.coatData?.getX(i)
      if(type===0){
        // The brush darkens through the guard hairs, stopping at its white
        // end. The European hare has a black ear tip and a warm pale eye ring.
        let shade=1,r=1,g=1,blue=1
        if(id==='fox'&&name==='tail'){
          const band=clip((z-.16)*6)*clip((.91-z)*3)
          shade=1-.37*band;r=1-.33*band;blue=1+.27*band
        }else if(id==='hare'&&name.startsWith('ear')){
          shade=1-.92*clip((y-.77)*6.5)
        }else if(name==='body'||name==='head'||name==='neck'){
          const dorsal=clip((y-.39)*2.6)
          if(id==='deer'){r=1-.36*dorsal;g=1+.07*dorsal;blue=1+.41*dorsal}
          else if(id==='hare'){shade=1-.24*dorsal;g=1-.14*dorsal}
          else if(id==='fox'){r=1-.19*dorsal;g=1+.12*dorsal;blue=1+.41*dorsal}
        }
        paint.setXYZ(i,paint.getX(i)*shade*r,paint.getY(i)*shade*g,paint.getZ(i)*shade*blue)
      }
      const eye=name.startsWith('eye')
      if(eye)sample(i,3,.48*x+.52*z,.49*y,1)
      else if(name==='antlers'||name.endsWith('Foot')&&id==='deer')sample(i,3,.67*x+.33*z,.52+.47*y,2)
      else if(name==='body'||name==='tail')sample(i,0,z,.72*y+.28*(1-Math.abs(x*2-1)))
      else if(name==='head'||name==='jaw')sample(i,1,z,.73*y+.27*(1-Math.abs(x*2-1)))
      else sample(i,2,y,.64*x+.36*z)
    }
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setAttribute('tissue',new T.BufferAttribute(mask,1))
}

export function nativeModel(T,life,id,variant=0,quality=1,form='wild'){
  const bird=id==='owl'||id==='jay'||id==='butterfly'
  const factory=bird?life.wings:life.woodland
  const create=context=>id==='veilwing'?veilwing(context,form):factory(context,id,variant)
  if(!quality)return create(T)
  if(!libraries.has(T))libraries.set(T,new Map())
  const store=libraries.get(T),key=id+'/'+quality
  let entry=store.get(key)
  if(!entry){
    const skin=tissue(T,id,quality)
    entry={refs:0,context:{...T,wildTier:quality},skin}
    store.set(key,entry)
  }
  entry.refs++
  const {context,skin}=entry
  const model=create(context)
  const head=model.root.getObjectByName('head')
  if(id==='owl'||id==='jay'){
    head.scale.set(...(id==='owl'?[.896,.82,.93]:[.91,.88,1.04]))
    model.root.getObjectByName('crest').scale.y=id==='owl'?1.1:.71
    model.root.getObjectByName('blink').scale.x=1
  }else if(!bird&&id!=='veilwing'){
    const scale={fox:[.81,.8,1.04],hare:[.812,.852,1.093],deer:[.89,.92,1.073]}[id]
    head.scale.set(...scale)
    if(id==='fox')model.root.getObjectByName('tail').scale.set(.76,.78,.956)
    for(const s of [-1,1]){
      const ear=model.root.getObjectByName('ear'+s)
      ear.scale.y=id==='hare'?1.23:id==='fox'?1.06:1.07
    }
  }
  model.root.traverse(mesh=>{
    if(!mesh.isMesh)return
    if(bird)flightStudy(mesh,id)
    if(!mesh.geometry.attributes.uv)chart(T,mesh,id)
    if(entry.hook===undefined){
      const nativeShader=mesh.material.onBeforeCompile
      const physical=skin.material.onBeforeCompile
      const cacheKey=skin.material.customProgramCacheKey()
      entry.hook=shader=>{
        nativeShader(shader)
        // Leave the gilt trim and native bioluminescence intact while
        // letting real roughness variation drive the fur response.
        if(skin.material.map&&shader.fragmentShader.includes('float coatGrain=')){
          shader.fragmentShader=shader.fragmentShader.replace('roughnessFactor=clamp(.76+coatGrain*.18*wool',
            'roughnessFactor=clamp(roughnessFactor+coatGrain*.06*wool')
            .replace('vec3(.063,.041,.025)+diffuseColor.rgb*.28','vec3(.018,.012,.009)+diffuseColor.rgb*.19')
        }
        if(id==='owl'){
          shader.fragmentShader=shader.fragmentShader.replace('vec3(.91,.44,.06)','vec3(.94,.68,.155)')
            .replace('smoothstep(.542,.578,r)','smoothstep(.42,.466,r)')
            .replace('vec3(.46,.236,.109)','vec3(.32,.146,.071)')
            .replace('fc=mix(fc,cream,disc','cream*=1.-.74*(1.-smoothstep(.006,.017,abs(pt.y-.008-.5*pt.x+.005*quills))); fc=mix(fc,cream,disc')
        }
        if(id==='butterfly'){
          shader.fragmentShader=shader.fragmentShader.replace('fc=mix(fc,vec3(.014,.019,.064),ribs*.81);',
            'fc=mix(fc,vec3(.125,.038,.021),max(ribs*.91,smoothstep(.80,.92,q)*.61));')
        }
        physical(shader)
      }
      skin.material.customProgramCacheKey=()=>cacheKey+'-native-'+id
      skin.material.onBeforeCompile=entry.hook
    }
    mesh.material=skin.material
  })
  let live=true
  return {...model,ready:skin.ready,dispose(){
    if(!live)return
    live=false
    model.root.removeFromParent()
    model.dispose()
    if(!--entry.refs){skin.release();store.delete(key)}
  }}
}
