// Ambient ground contact for the land animals. Project samples
// from their own underside in the current pose. The island light still
// supplies the directional component using its existing shadow map.
export function contactField(mesh,id){
  const frog=id==='frog',low=frog||id==='crocodile',size=low?192:160
  let range=frog?.34:4.85,centre=frog?0:-.4
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  if(!low){
    // Use bind-space units. A giraffe's neck, a peacock's fan or a lemur's
    // raised tail would leave too little resolution for the toes.
    let height=0,z0=Infinity,z1=-Infinity,x=0
    for(let i=0;i<position.count;i++)height=Math.max(height,position.getY(i))
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>.51*height)continue
      z0=Math.min(z0,position.getZ(i));z1=Math.max(z1,position.getZ(i))
      x=Math.max(x,Math.abs(position.getX(i)))
    }
    centre=(z0+z1)*.5
    range=Math.max(z1-z0,2*x)+height*.76
  }
  const {bones,boneInverses}=mesh.skeleton
  const joint=bones.map(b=>b.matrix.clone())
  const deform=joint.map(m=>m.clone())
  const parent=bones.map(b=>bones.indexOf(b.parent))
  const rate=size/range
  const bins=new Map()
  // Retain the lowest vertex in each bind-pose cell. Use a denser grid
  // around the toes so a gap between two pads stays visible in the shadow.
  for(let i=0;i<position.count;i++){
    const step=rate*(position.getY(i)<range*.016?.82:.47)
    const k=Math.round(step*position.getX(i))+512*Math.round(step*position.getZ(i))+(step>rate*.5?1000000:0)
    const old=bins.get(k)
    if(old===undefined||position.getY(old)>position.getY(i))bins.set(k,i)
  }
  const indices=Array.from(bins.values()),area=size*size
  const close=new Float32Array(area),ambient=new Float32Array(area),scratch=new Float32Array(area)
  function blur(field,r){
    const scale=1/(2*r+1)
    for(let step=0;step<2;step++){
      const src=step?scratch:field,dst=step?field:scratch
      for(let y=0;y<size;y++){
        let total=0
        for(let k=0;k<r;k++)total+=src[y*size+k]
        for(let x=0;x<size;x++){
          if(x+r<size)total+=src[y*size+x+r]
          if(x>r)total-=src[y*size+x-r-1]
          dst[x*size+y]=total*scale
        }
      }
    }
  }
  const weights=skinWeight.array,links=skinIndex.array
  function update(pixels){
    for(let i=0;i<bones.length;i++){
      bones[i].updateMatrix()
      joint[i].copy(bones[i].matrix)
      if(parent[i]>=0)joint[i].premultiply(joint[parent[i]])
      deform[i].multiplyMatrices(joint[i],boneInverses[i])
    }
    close.fill(0);ambient.fill(0)
    for(const i of indices){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
      let X=0,Y=0,Z=0
      for(let k=i*4;k<i*4+4;k++){
        const w=weights[k]
        if(!w)continue
        const m=deform[links[k]].elements
        X+=w*(m[0]*x+m[4]*y+m[8]*z+m[12])
        Y+=w*(m[1]*x+m[5]*y+m[9]*z+m[13])
        Z+=w*(m[2]*x+m[6]*y+m[10]*z+m[14])
      }
      const a=Math.round(X*rate+size/2),b=Math.round((Z-centre)*rate+size/2)
      if(a<4||b<4||a>=size-4||b>=size-4)continue
      const h=Math.max(0,Y)/range
      const dark=(low?118:142)*Math.exp(-h*(frog?43:99))
      const soft=(low?95:102)*Math.exp(-h*(frog?6:low?16:7))
      for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
        const d=i*i+j*j,k=a+i+(b+j)*size
        if(d<5)close[k]=Math.max(close[k],dark*(1-d*.12))
        if(d<=10)ambient[k]=Math.max(ambient[k],soft)
      }
    }
    blur(close,1);blur(close,1)
    blur(ambient,low?frog?6:3:5);blur(ambient,low?frog?5:3:5)
    if(!low)blur(ambient,4)
    for(let i=0;i<area;i++)pixels[i*4+3]=Math.min(206,close[i]+ambient[i])
    if(!low)for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const edge=Math.min(j,i,size-j-1,size-i-1)
      if(edge<9)pixels[(j*size+i)*4+3]*=edge/9
    }
  }
  return {size,range,centre,update}
}

export function contactShadow(T,model,id){
  const {size,range,centre,update}=contactField(model.children[0],id)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const context=canvas.getContext('2d'),pixels=context.createImageData(size,size)
  const texture=new T.Texture(canvas)
  texture.flipY=false
  const d=range/2,g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array([
    -d,0,centre-d,d,0,centre-d,d,0,centre+d,-d,0,centre+d
  ]),3))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2))
  g.setIndex([0,2,1,0,3,2])
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-2,toneMapped:false})
  const ground=new T.Mesh(g,mat)
  ground.name='Ground contact'
  // The bundled mammal rigs scale the skinned child after binding.
  ground.scale.copy(model.children[0].scale)
  ground.position.y=-.006
  model.add(ground)
  let elapsed=1
  return {
    frame(dt,moving){
      elapsed+=dt
      if(elapsed<(moving?1/24:1/10))return
      elapsed=0
      update(pixels.data)
      context.putImageData(pixels,0,0)
      texture.needsUpdate=true
    },
    dispose(){
      ground.removeFromParent()
      texture.dispose();mat.dispose();g.dispose()
    }
  }
}
