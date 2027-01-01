import {garden} from './garden.js'
import {offspring} from './offspring.js'
import {crisis,complete,types,lineage,flood} from './habitat.js'

const {PI,sin,cos,min,max,exp}=Math

function disc(T, color, alpha) {
  const vertices = []
  for(let i=0;i<40;i++) vertices.push(sin(i*PI/20),0,cos(i*PI/20))
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices),3))
  g.setIndex(Array.from({length:38},(_,i)=>[0,i+1,i+2]).flat())
  return new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,side:2}))
}

// Interwoven willow and coloured stems, including a lining below the kit.
function cradle(T,sky) {
  const v=[],rgb=[],ix=[]
  const palette = (sky?[0x9861c3,0xfad2ff,0xc99df7,0x93683c]:[0xc79435,0xffe58f,0x74c690,0x81552b]).map(c=>new T.Color(c))
  for (let braid=0;braid<12;braid++) {
    const start=v.length/3, count=96, sides=5
    for (let i=0;i<count;i++) {
      const a=i*2*PI/count, b=braid%3*2*PI/3 + a*12, row=Math.floor(braid/3)
      const r=.355+row*.05+.024*sin(b), h=.055+row*.048+.021*cos(b)
      for (let j=0;j<sides;j++) {
        const t=2*PI*j/sides, d=r+.022*sin(t)
        v.push(d*sin(a), h+.025*cos(t), .78*d*cos(a))
        rgb.push(...palette[braid%4].toArray())
        const p=start+i*sides+j, q=start+((i+1)%count)*sides+j, off=j===sides-1?1-sides:1
        ix.push(p,q,q+off,p,q+off,p+off)
      }
    }
  }
  const g = new T.BufferGeometry()
  for(const [key,data] of [['position',v],['color',rgb]]) g.setAttribute(key,new T.BufferAttribute(new Float32Array(data),3))
  g.setIndex(ix)
  g.computeVertexNormals()
  const nest=new T.Mesh(g,new T.MeshStandardMaterial({side:2,vertexColors:true,roughness:.88}))
  const lining=disc(T,sky?0x705277:0x615439,1)
  lining.scale.set(.44,1,.345)
  lining.position.y=.088
  nest.add(lining)
  nest.position.set(0,.025,.82)
  return nest
}

function weather(T,rain) {
  const vertices=[]
  for (let i=0;i<155;i++) {
    const x=sin(i*781.52)*4.3,y=(i*37.393)%3.8,z=cos(i*32.19)*1.93
    const r=rain?.006:.018, h=rain?.128:.046, tilt=rain?.031:0
    vertices.push(x-r,y,z,x+r,y,z,x+tilt,y+h,z,x-r,y,z,x+r,y,z,x-tilt*.64,y-h*.64,z)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices),3))
  const mat=new T.MeshBasicMaterial({color:rain?0xaff5ff:0xffe595,side:2,transparent:true,opacity:.64,depthWrite:false})
  const layer=new T.Mesh(geo,mat)
  const copy=new T.Mesh(geo,mat)
  copy.position.y=3.8
  layer.add(copy)
  return layer
}

// Two small sprays of petals or grain travel from the selected bed to the
// pair. They disappear as the hares nibble, independent of the next turn.
function portion(T){
  const v=[]
  for(let i=0;i<14;i++){
    const a=i*2.4,x=.095*cos(a),z=.095*sin(a),y=.02+.014*(i%4)
    v.push(0,.017,0,x,y,z,x-.074*sin(a),y+.04,z+.074*cos(a))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(v),3))
  g.computeVertexNormals()
  return new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.8}))
}

export function nursery(T,woodland) {
  const bed=garden(T), root=bed.root
  const nests={sky:cradle(T,true),reed:cradle(T,false)}
  const rain=weather(T,true), dust=weather(T,false)
  root.add(nests.sky,nests.reed,rain,dust)
  const adults=[woodland(T,'hare',0),woodland(T,'hare',1)]
  const kits={}
  for(const [i,animal] of adults.entries()) {
    animal.root.name=i?'Bean':'Thimble'
    animal.root.scale.setScalar(1.24)
    animal.root.rotation.y=i?-.6:.6
    const shade=disc(T,0x132029,.52)
    shade.position.set(0,.032,.58)
    root.add(shade,animal.root)
    animal.shade=shade
    animal.portion=portion(T)
    root.add(animal.portion)
  }
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  let time=0,revision=-1,elapsed=10,zoom=1,mealTime=10,clover=false
  function step(dt,s,camera) {
    const quick=reduced.matches
    const done=complete(s), born=done&&lineage(s)
    const storm=crisis(s), wet=flood(s)
    if(s.revision!==revision) {
      elapsed=revision<0?10:0
      if(s.last?.startsWith('feed-') && !done) {
        mealTime=elapsed
        clover=s.last==='feed-sky'
      }
      if(done||s.last==='next')mealTime=10
      revision=s.revision
    }
    const newMeal=mealTime<2.4
    mealTime+=dt
    time+=dt
    elapsed+=dt
    const raining=wet && storm || done && !wet && elapsed<4
    bed.update(dt,time,{...s,rain:raining})
    dust.visible=storm&&!wet&&!quick
    rain.visible=raining&&!quick
    rain.position.y=-(time*3.5)%3.8
    dust.position.set(.36*sin(time*1.2),-(time*.42)%3.8,0)
    for(const id of types) {
      const nest=nests[id]
      nest.visible=s.shelter===id
      if (nest.visible) {
        const scale=quick||!s.last?.startsWith('shelter-')?1:min(1,(elapsed+.03)*3)
        nest.scale.setScalar(scale)
        nest.position.y=.025+(wet?.013*(1+sin(time*2)):0)
      }
      if (s.first[id] && !kits[id]) {
        kits[id]=offspring(T,woodland,id)
        root.add(kits[id].root)
      }
      const kit=kits[id]
      if(!kit) continue
      const reveal=born===id, sky=id==='sky'
      const glide=sky && (reveal || s.last==='water' && elapsed<2.1)
      const weave=!sky && wet && s.meals.length>0 && !done
      const progress=quick?1:min(1,elapsed*1.4)
      if (reveal) {
        kit.root.position.set(0,.127+(glide?.26+.085*sin(time*3):0),.82)
        kit.root.rotation.y=.4*sin(.96*time)
        kit.root.scale.setScalar(.38+.76*progress)
      } else {
        kit.root.position.set(sky?-1.8:1.8,.036+(glide?.65+.1*sin(time*3):0),.1)
        kit.root.rotation.y=(sky?.78:-.78)+.28*sin(time)
        kit.root.scale.setScalar(.86)
      }
      kit.update(dt,time,glide?'glide':weave?'weave':reveal?'alert':'idle',0)
    }
    for (const [i,animal] of adults.entries()) {
      const side=i?1:-1
      const t=time*.72+i*2.41
      const near=(newMeal||s.shelter)&&!done
      const extent=near?.83:1.08
      const goal=side*(extent+(quick||done?0:.21*sin(t)))
      const angle=-side*(done?1.1:near?.92:.54)+.18*sin(t*.46)
      const obj=animal.root
      const oldX=obj.position.x
      obj.position.set(oldX+(goal-oldX)*(quick||!oldX?1:1-exp(-dt*4)),.028,.58+(quick?0:.086*cos(t)))
      obj.rotation.y+=(angle-obj.rotation.y)*(1-exp(-dt*4))
      animal.shade.position.x=obj.position.x
      animal.shade.position.z=obj.position.z
      animal.shade.scale.set(.39,1,.29)
      const food=animal.portion
      food.visible=newMeal
      if(newMeal) {
        const u=quick?1:min(1,mealTime*1.8)
        const x=goal-side*.34, z=obj.position.z+.33
        food.position.set((clover?-2.55:2.55)*(1-u)+x*u,
          .04+.61*(1-u)+sin(u*PI)*.6,-.55*(1-u)+z*u)
        food.material.color.setHex(clover?0xc378ff:0xffb322)
        food.scale.setScalar(max(.001,min(1,2.4-mealTime))*1.5)
      }
      const state=newMeal?'forage':storm?'alert':done?'social':s.meals.length===2?'rest':'idle'
      animal.update(dt,time,state,Math.abs(oldX-goal)>.09&&!quick?.53:0)
    }

    // Fit the hearth between the live instructions and the action bar.
    const a=camera.aspect, target=done?(a<.8?.79:.71):1
    zoom+=(target-zoom)*(quick?1:1-exp(-dt*2.6))
    const width=min(8.55,max(4.1,a*5.05))*zoom
    const dist=6.5*max(1,.78/a)
    const rise=dist*(done?.275:.36)
    camera.position.set(root.position.x,root.position.y+rise,root.position.z+dist)
    camera.lookAt(root.position.x,root.position.y+(a<.85?.27:.52),root.position.z)
    camera.fov=360/PI*Math.atan(width/(2*dist*a))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
  }
  return {root,step}
}
