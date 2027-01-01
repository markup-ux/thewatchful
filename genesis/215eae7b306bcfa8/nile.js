// Crocodylus niloticus. Jaw/supraorbital study after Leigh Bedford's photograph
// https://commons.wikimedia.org/wiki/File:Nile_crocodile_head.jpg (CC BY 2.0).
// The model is constructed in 67 axial units. +Z faces the snout.
const {sin,cos,PI,abs,max,min,sqrt,pow,exp,hypot,floor}=Math, tau=2*PI
const clamp=x=>max(0,min(1,x)),mix=(a,b,k)=>a+(b-a)*k
const ease=t=>{const k=clamp(t);return k*k*(3-2*k)}
const sp=(a,e)=>Math.sign(a)*pow(abs(a),e)
const bell=(x,w)=>exp(-x*x/(w*w))
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const norm=a=>{const k=hypot(...a)||1;return a.map(x=>x/k)}
const blend=(a,b,k)=>a.map((x,i)=>mix(x,b[i],k))
function spline(path,t){
  const i=min(path.length-2,floor(t)),f=t-i
  const a=path[max(i-1,0)],b=path[i],c=path[i+1],d=path[min(i+2,path.length-1)]
  return b.map((x,j)=>x+.5*f*(c[j]-a[j]+f*(2*a[j]-5*x+4*c[j]-d[j]+f*(3*x-a[j]-3*c[j]+d[j]))))
}
function at(rows,z){
  let i=0
  while(i<rows.length-2&&rows[i+1][0]>z)i++
  return spline(rows,i+clamp((rows[i][0]-z)/(rows[i][0]-rows[i+1][0])))
}
export function nile(T,info,quality=1){
  const unit=info.length/67,rig=[],pos=[],rgb=[],uv=[],tri=[],idx=[],wt=[],tissue=[]
  const low=quality===0,bake=quality>=2
  const n=(a,b,c)=>low?a:bake?c:b
  const bone=(name,parent,x,y,z)=>rig.push({name,parent,x,y,z})-1
  const body=bone('body',null,0,0,0),tail=bone('tail','body',0,4.6,-9)
  for(const s of [-1,1]){
    bone('hind'+s,'body',3*s,4.45,-7.4)
    bone('fore'+s,'body',3*s,4.6,7.4)
  }
  const head=bone('head','body',0,5.5,10),jaw=bone('jaw','head',0,5.45,13.7)
  const bodyBone=z=>z<0?[tail,clamp((-z-6)/7)]:[head,clamp((z-7)/5)]
  const colors=new Map()
  function paint(hex,k=1){
    if(!colors.has(hex)){
      const {r,g,b}=new T.Color(hex);colors.set(hex,[r,g,b])
    }
    return colors.get(hex).map(v=>v*k)
  }
  const tile=(t,u,v)=>t===4?[.999,.999]:[(t%2)*.5+.003+.494*u,(t>>1)*.5+.003+.494*v]
  function point(p,c,j,t,u,v,kind=0){
    pos.push(p[0]*unit,p[1]*unit,p[2]*unit)
    rgb.push(...c);uv.push(...tile(t,u,v));tissue.push(kind)
    const [joint,w,base=body,secondary=1]=Array.isArray(j)?j:[j,1]
    idx.push(joint,base,body,0);wt.push(w,(1-w)*secondary,(1-w)*(1-secondary),0)
  }
  const seams=[]
  function grid(m,h,fn,wrap=false,reverse=false){
    const base=pos.length/3
    for(let i=0;i<=h;i++){
      const start=base+i*(m+1)
      if(wrap)seams.push(start,start+m)
      for(let j=0;j<=m;j++){
        fn(j/m,i/h)
        if(!i||!j)continue
        const d=start+j,c=d-1,b=d-m-1,a=b-1
        if(reverse)tri.push(a,c,b,b,c,d)
        else tri.push(a,b,c,b,d,c)
      }
    }
    return base
  }
  // Rotation-minimising frames avoid a flipped cross-section at the wrist.
  function sweep(j,path,color,t=1,kind=0,m=n(5,9,15),h=(path.length-1)*n(1,2,4),fold=0){
    let radial,side,p
    const length=path.slice(1).reduce((sum,k,i)=>sum+hypot(k[0]-path[i][0],k[1]-path[i][1],k[2]-path[i][2]),0)
    const uvx=clamp(tau*max(...path.map(k=>k[3]))/(t===3?17:8)),uvy=clamp(length/11)
    grid(m,h,(u,v)=>{
      if(u===0){
        const end=path.length-1,a=v*end
        p=spline(path,a)
        const left=spline(path,max(0,a-.01)),right=spline(path,min(end,a+.01))
        const tangent=norm(right.slice(0,3).map((x,k)=>x-left[k]))
        if(!radial)radial=abs(tangent[1])>.91?[0,0,1]:[0,1,0]
        const d=dot(tangent,radial)
        radial=norm(radial.map((x,k)=>x-d*tangent[k]))
        side=cross(tangent,radial)
      }
      const w=cos(tau*u),r=sin(tau*u)
      const wrinkle=.5+.5*cos(v*31*PI+3.26*w+1.44*r+.74*sin(v*20)+.46*sin(4*tau*u))
      const crease=1-fold*(bell(v-.49,.097)+.81*bell(v-.805,.097))*pow(wrinkle,3)
        +fold*(.65*r*bell(v-.37,.122)-.58*w*bell(v-.68,.112))
      const q=p.slice(0,3).map((x,i)=>x+crease*(radial[i]*w*max(0,p[3])+side[i]*r*max(0,p[4]??p[3])))
      let c=typeof color==='function'?color(v,w,r):paint(color,.89+.11*w)
      let joint=j
      if(fold&&v<.422){
        // Project the proximal ring to the barrel of the rib cage or hip.
        // Separate weights at its outer edge follow rotation in the base
        // of the neck and tail. The braced humerus pushes through a roll
        // of skin rather than cutting directly across the flank.
        const pivot=rig[j],s=Math.sign(pivot.x),hip=pivot.z<0
        const flex=hip?-1:1
        const z=pivot.z+(hip?2.71:2.35)*r*s+.62*w*flex-.23*r*r*flex
        const y=pivot.y+(hip?2.16:1.82)*w-.36-.23*r*s*flex
        const [,center,,upper,lower]=at(spine,z)
        const lat=sp((y-center)/(y>center?upper:lower),1/.76)
        const a=s*Math.acos(min(1,max(-1,lat))),base=back(z,a)
        const span=v/.422,k=ease(span)
        const gathering=pow(.5+.5*cos(v*31*PI+1.31*r+3*w+.89*sin(4*tau*u)),3)*bell(v-.13,.085)
        const flexor=bell(r*s-flex,.65)*bell(v-.18,.113)
        const skin=bell(span-.307,.217)*(.15+.056*w-.082*r*s*flex)
        const lift=-.086*(1-k)+skin-.092*gathering-.118*flexor
        q[1]=mix(base[1],q[1],span)
        q[2]=mix(base[2],q[2],span)
        // Follow the contracting ellipse as it turns into the limb, so
        // the upper and lower folds do not disappear inside the torso.
        const [,y0,,hi,lo]=at(spine,q[2])
        const lat2=sp((q[1]-y0)/(q[1]>y0?hi:lo),1/.76)
        const contact=s*Math.acos(min(1,max(-1,lat2)))
        q[0]=mix(back(q[2],contact)[0],q[0],k)+s*lift
        const [secondary,amount]=bodyBone(z)
        joint=[j,ease((v-.099)/.28),secondary,amount]
        const tone=1-.41*gathering-.198*bell(v-.069,.025)-.31*flexor
        c=blend(flank(q[2],contact),c,ease(v/.32)).map(x=>x*tone)
      }
      point(q,c.map(x=>x*crease**3),joint,t,(t===3?.25:.5)+uvx*(u-.5),.5+uvy*(v-.5),kind)
    },true)
  }
  function oval(j,x,y,z,a,b,c,col,t=3,kind=0,m=n(7,12,20),h=n(4,7,12)){
    const uvx=clamp(tau*max(a,b)/9),uvy=clamp(c/4.5)
    grid(m,h,(u,v)=>{
      const r=sin(v*PI),s=sin(u*tau)*r,k=cos(u*tau)*r
      point([x+a*s,y+b*k,z+c*cos(v*PI)],paint(col,.9+.13*k),j,t,t===3?.25+.5*uvx*(u-.5):.5+uvx*(u-.5),.5+uvy*(v-.5),kind)
    },true)
  }
  // Axial rings define the belly, flexible neck and deep, compressed tail.
  // z, centreline, radius across, dorsal height, ventral depth
  const spine=[
    [14.7,5.64,.01,.01,.01],[13.2,5.58,2.76,1.98,1.84],[11.2,5.33,3.18,2.35,2.38],
    [9.4,5.02,3.32,2.59,2.69],[7.2,4.78,3.84,2.93,3.03],[4,4.57,4.59,3.31,3.57],
    [0,4.49,4.99,3.41,3.76],[-4.3,4.42,4.66,3.39,3.55],[-7.5,4.46,3.87,3.19,3.21],
    [-10,4.29,3.43,3,2.96],[-14,3.76,2.77,2.65,2.54],[-19,3.21,1.94,2.39,2.1],
    [-24,2.62,1.28,2.02,1.73],[-30,1.99,.88,1.57,1.36],[-36,1.31,.51,1.01,.92],
    [-40,.78,.24,.49,.45],[-41,.62,.01,.01,.01]]
  function back(z,a){
    const [,y,w,h,b]=at(spine,z),c=cos(a),s=sin(a)
    const neck=bell(z-10.7,2),t=clamp((-z-8)/20)
    const socket=bell(abs(z)-7.35,1.94)*bell(c,.51)
    const wrinkles=.039*neck*cos(z*7.4+3*c+sin(a*4))+.025*cos(z*6+sin(a*5))*bell(abs(z)-7.5,1.6)*s*s
      +.082*socket+.066*bell(z-11,2.34)*s*s
    return [w*sp(s,.86+ t*.15)*(1+wrinkles),y+(c>0?h:b)*sp(c,.76+t*.22)*(1+wrinkles),z]
  }
  function flank(z,a){
    const c=cos(a),s=sin(a)
    const stripe=sin(z*1.26+sin(z*.42)+2.72*c+.64*sin(7*a)+.27*sin(2.2*z+8*a))
    const fleck=sin(z*4+sin(8*a))*sin(a*13-z*.8)
    const charcoal=ease((stripe+.46*fleck-.23)*1.42)
    const warmth=ease(.42+.44*sin(z*.49+sin(4*a))+.21*cos(z*1.96-4*a)+.23*fleck)
    const shadows=bell(abs(z)-7.5,1.89)*bell(c+.17,.47)
    const k=(1+.17*fleck-.19*shadows)*(.99-.37*charcoal)-.096*bell(c-.45,.19)
    const olive=blend(paint(0x697164,k),paint(0x8a7f5e,k),warmth)
    const mask=.42+.47*clamp(-z/17)+.06*s
    const mantle=blend(olive,paint(0x363d3d,k),mask*charcoal)
    return blend(mantle,paint(0xc9b98c,.91+.094*fleck),ease((.117-c+.143*fleck-.106*charcoal)*1.8))
  }
  const zones=[[14.7,10.2],[10.2,-10.7],[-10.7,-25],[-25,-41]]
  const strips=[[-.91,.91,0],[.91,2.32,1],[2.32,tau-2.32,2],[tau-2.32,tau-.91,1]]
  let previous=[]
  for(const [zone,[start,end]] of zones.entries()){
    const h=[n(8,26,46),n(42,98,182),n(20,48,96),n(16,40,80)][zone]
    const border=[]
    for(const [i,[a0,a1,t]] of strips.entries()){
      const m=t===0?n(24,64,104):n(7,20,32)
      const scaleWidth=[.58,.64,.44,.26][zone]
      const scaleLength=[.34,1,1,1][zone]
      const base=grid(m,h,(u,v)=>{
        // The lateral files of armour grow inwards between ribs and widen
        // over the shoulders. Offset their rows together with the adjoining
        // flank so the atlas boundary follows the actual notches.
        const initial=mix(a0,a1,u),edge=bell(abs(sin(initial))-.79,.209)*ease(cos(initial)*2)
        const depth=sin(PI*v),barrel=zone===1?1:0
        const z=mix(start,end,v)+barrel*depth*(.184*sin(initial*7+v*8)+.119*sin(initial*4-v*14)+.073*sin(16*initial+3*v))
        const shift=barrel*(.053*sin(2.17*z+1.12*sin(4*initial))+.024*cos(4.75*z+initial*7))
        const a=initial+edge*shift*depth+.027*barrel*sin(4*initial+v*7)*sin(PI*u)*depth
        const p=back(z,a),c=cos(a)
        const color=flank(z,a)
        if(t===0&&zone===1){
          // Eight files of osteoderms in fourteen ranks. Low sloping anterior
          // borders, abrupt posterior keels and narrow interscutal furrows.
          const l=u*8,d=v*14,f=l-floor(l),r=d-floor(d)
          const plate=pow(max(0,sin(PI*f)*sin(PI*r)),.31)
          const age=sin(floor(l)*11+floor(d)*3.7+cos(floor(d)*1.46))
          const chip=ease((age-.749)*4.9)
          const crest=bell(f-.5+.076*age+.083*(r-.5),.113+.075*(1+age))
          const fin=crest*sin(PI*r)*(.12+1.21*r)*plate
          const roll=ease((.97-abs(2*u-1))/.27)
          const size=(.69+.37*abs(2*u-1))*(.56+.44*roll)*(1+.29*age-.39*chip)
          const height=(.14*plate+.61*fin)*size
          p[1]+=height;p[0]+=sin(a)*height*.74;p[2]-=.21*fin*size
          for(let q=0;q<3;q++)color[q]*=.54+.41*plate+.24*fin+.207*plate*age
        }else if(t===1&&zone===1){
          const lateral=clamp((c-.12)*2.6)*clamp(min(u,1-u,v,1-v)*16)
          const scale=sin(PI*(v*17+.27*cos(u*7)))**2*sin(PI*(u*5+.2*sin(14*v)))**2
          const h=lateral*scale*(.229+.08*sin(2.61*z))
          p[1]+=c*h;p[0]+=sin(a)*h
          for(let q=0;q<3;q++)color[q]*=1+lateral*.32*(scale-.5)
        }
        if(t===0&&zone!==0)point(p,color,bodyBone(z),t,u,v)
        else{
          const du=.013*sin(3*z+4*a)*sin(PI*u)
          const dv=.008*sin(15*a+z)*sin(PI*v)
          const w=t===2?min(1,scaleWidth*1.3):scaleWidth
          point(p,color,bodyBone(z),t===0?1:t,.5+w*(u-.5)+du,.5+scaleLength*(v-.5)+dv)
        }
      })
      if(previous[i]!=null)for(let j=0;j<=m;j++)seams.push(previous[i]+j,base+j)
      previous[i]=base+h*(m+1)
      border.push({base,m})
    }
    for(let i=0;i<4;i++){
      const a=border[i],b=border[(i+1)%4]
      for(let k=0;k<=h;k++)seams.push(a.base+k*(a.m+1)+a.m,b.base+k*(b.m+1))
    }
  }
  // Paired caudal crests converge into one thin swimming blade distally.
  function keel(z,a,l,h,w){
    grid(n(6,10,16),n(4,8,14),(u,v)=>{
      const t=cos(u*tau),s=sin(u*tau),k=sin(v*PI)
      const p=back(z+l*(.5-v),a)
      const bend=sin(z*4.41+a)*.068,notch=bell(v-.71,.12)*max(0,sin(2.91*z))*.18
      p[0]+=w*s*k*(1-.24*v)+sin(a)*.5*h*max(0,t)*k+bend*k*v
      p[1]+=h*(.37+v-notch)*k*max(-.28,t)-.078
      p[2]-=max(0,t)*h*(.41+bend)*k
      const c=blend(flank(p[2],a),paint(0x56615b,.83+.41*t+.32*sin(z*1.37)),.43+.35*k)
      point(p,c,bodyBone(p[2]),1,.37+u*.2,.44+v*.14)
    },true)
  }
  for(const s of [-1,1]){
    for(const a of [.23,.62])keel(11.03,s*a,1.69,.58,.49)
    keel(12.27,s*.53,1,.41,.36)
  }
  for(let i=0;i<27;i++){
    const z=-11.24-1.49*i+.0145*i*i
    if(z< -40.6)break
    const h=(.79+.63*bell(z+23,6))*clamp((z+41)/11)*(1+.17*sin(i*7.65))
    for(const s of i<11?[-1,1]:[0])keel(z+.082*s*cos(i),s*.63*clamp((11-i)/6),1.78-i*.031,h*(1+.07*s*sin(i)),.49-.013*i)
  }
  // Continuous cranial table and rostrum, with the constriction behind the
  // premaxilla and high cheek margin between the two dominant canines.
  // z, rostral half-width, occlusal line, maxilla height, mandible depth
  const skull=[
    [26,.002,5.36,.002,.002],[25.95,.63,5.35,.39,.43],[25.76,1.12,5.26,.74,.81],
    [25.37,1.57,5.17,1.11,1.18],[24.7,1.74,5.13,1.19,1.34],[24,1.65,5.21,1.04,1.46],
    [23.45,1.57,5.43,.83,1.71],[22.92,1.63,5.38,.93,1.67],[21.5,1.96,5.05,1.41,1.33],
    [20.87,2.07,5.16,1.45,1.47],[19.02,2.26,5.78,1.11,2.09],[18,2.48,5.92,1.37,2.26],
    [16.2,2.87,5.88,2,2.26],[14.5,3.24,5.86,2.23,2.27],[13.1,3.34,5.94,2.09,2.38],
    [11.92,3.12,5.82,1.98,2.19],
    [10.76,1.8,5.5,1.21,1.47],[10.1,.03,5.33,.03,.03]]
  const width=(z,lower)=>at(skull,z)[1]*(lower?.907+.169*bell(z-23.45,.31)+
    .125*bell(z-19.02,1.01)+.094*ease((17-z)/2.2):1)
  const ear=(z,c)=>bell(z-14.21,1.07)*bell(c-.662-.03*sin((z-14)*2.4),.028)
  const hinge=(z,c)=>.29*bell(z-15.18,1.17)*bell(c,.43)-.21*bell(z-16.72,.81)*bell(c,.45)
    -.19*bell(z-13.38,1.18)*bell(c,.46)
  // Paired alveoli determine where the lips protrude and where teeth
  // break the jaw line. Crowns are staggered around the premaxillary notch.
  const maxilla=[[25.989,.33],[25.879,.375],[25.701,.436],[25.363,.647],[24.886,.677],[24.28,.474],
    [22.981,.309],[22.491,.478],[22.014,.581],[21.339,.824],[20.707,.44],[20.163,.396],[19.572,.287],
    [18.868,.415],[18.21,.379],[17.612,.317],[17.01,.305],[16.5,.24],[16.02,.221]]
  const mandible=[[25.57,.26],[24.733,.29],[24.116,.33],[23.466,.644],[22.753,.381],[22.173,.419],
    [21.559,.35],[20.877,.427],[20.291,.461],[19.824,.548],[19.19,.57],[18.488,.463],
    [17.974,.472],[17.259,.36],[16.714,.29],[16.316,.28],[15.81,.198]]
  function sockets(z,lower){
    let swelling=0
    for(const [at,len] of lower?mandible:maxilla){
      if(abs(z-at)<.66)swelling+=len*bell(z-at,.084+.123*len)
    }
    return swelling
  }
  function surface(z,a,lower){
    const [,w,y,h,d]=at(skull,z),c=abs(cos(a))<1e-8?0:cos(a),s=sin(a)
    const x=width(z,lower)*sp(s,.86),ax=abs(x)
    const side=lower?-c:c,cheek=bell(z-14.65,2.09)
    const ridge=bell(ax-1.87,.57)*bell(z-15.92,1.42)
    const trough=bell(ax-1.21,.37)*bell(z-17.8,2.74)
    const run=bell(z-19.4,3.45)*bell(abs(s)-.69,.127)
    const fold=bell(z-12.21,1.53)*sin(7*z+5*side+1.82*sin(6*side))
    const line=bell(side,.232)*ease((z-15)/3)
    const alveolus=line>.001?sockets(z,lower):0
    const root=.64*sin(z*11.57+2*side+.52*cos(5.3*z)+s*.32)+1.19*alveolus
    const plane=sin(z*5.7+3*x)+.64*cos(z*11-3*x)*sin(9*x+z)
    const pits=.034*sin(11*x+cos(z*3))+.029*cos(x*8-z*6)+.017*plane
    const end=clamp(w*.85)
    let py=y+(lower?-1:1)*(.017-.061*line*root)*end*ease((z-14.9)*.83)
    let px=x
    if(side>=0){
      // Temporal buttress, cheek fold and the occlusal scalloping are part
      // of the same surface as the rostrum, including through animation.
      const arch=side-.282-.129*sin(z*1.1)
      const bulge=cheek*(.226*bell(arch,.168)-.121*bell(arch-.21,.073))
      const jawLine=lower?.08*bell(z-15.8,2.2)*bell(side-.21,.2):0
      const tuck=bell(side,.13)*(.061+.119*cheek)
      const round=(.077+.072*alveolus)*bell(side-.152,.134)
      const wrinkles=bell(z-12.88,1.43)*bell(side-.34,.43)*sin(13*z+3*side+1.67*sin(side*12))
      px+=Math.sign(x)*end*(bulge+jawLine+.067*fold+.032*plane+.051*root*line+
        .046*wrinkles+round-tuck)*s*s
      if(!lower){
        const lid=bell(z-14.2,1.11)*bell(c-.737-.032*sin((z-14)*2.4),.076)
        const orbit=bell(z-16.17,.62)*bell(c-.79,.142)
        px+=Math.sign(x)*(.207*lid-.117*ear(z,c)+.197*bell(z-16.06,1.24)*bell(c-.667,.21)-.196*orbit)
      }
    }else{
      // Keep the inner mouth behind the soft edge of the lip. The outer
      // part of the hinge closes over the corner of the dental arcade.
      px-=Math.sign(x)*end*s*s*(.135+.211*cheek)
    }
    if(lower){
      py+=c<0?d*sp(c,.69)+ease(-c*7)*end*(pits*.37+.057*fold):-.12*c
    }else{
      const bumps=.078*max(0,plane)*bell(z-20.93,3.65)
      const canthus=.207*bell(z-16.45,.41)*bell(ax-2.18,.324)
      const crest=.135*bell(z-17.6,1.23)*bell(ax-1.83-.043*sin(z*5),.178)
      const vault=.073*bell(z-14.5,2.18)*sin(z*6+1.35*sin(5*x))-.119*bell(x,.71)*bell(z-15,1.7)
      py+=c>0?h*sp(c,.68)+end*(pits+.616*ridge-.19*trough+.182*run+.05*fold+bumps-canthus+crest+vault)*ease(c*8):.13*c
    }
    // The mouth curves back up into the folds at the thick jaw muscles.
    // Both lip margins follow the same shallow figure-eight seam.
    py+=hinge(z,c)+.05*bell(z-14.6,1.68)*bell(c,.21)*sin(4.62*z+1.63*s)
    return [px,py,z]
  }
  for(const lower of [false,true]){
    const j=lower?jaw:head
    const m=n(16,64,110),h=n(54,180,330)
    const sections=lower?[PI/2,1.5*PI,2.5*PI]:[-PI/2,PI/2,1.5*PI]
    const refs=[]
    for(const inner of [0,1]){
      const k=inner?n(6,12,24):m
      const base=grid(k,h,(u,v)=>{
        const d=v*(.055+.945*v)
        const across=inner?u:u-.42*sin(tau*u)/tau
        const a=mix(sections[inner],sections[inner+1],across),z=mix(26,10.1,d)
        const p=surface(z,a,lower),c=cos(a),x=p[0]
        if(lower)p[2]-=.132*ease((z-24)*.6)
        const mottle=.149*sin(4*x+z)*cos(5*z)+.137*cos(z*2.4-4*x)+.134*cos(z*.84+3*x)
        const shade=(1-.29*bell(z-16.1,1.08)*bell(c-.9,.27))*
          (1-(lower?.64:.43)*bell(z-14.96,2.5)*bell(c,.135))
        const variation=(1+mottle)*(1-.76*bell(c,.097))*(1-.978*ear(z,c))*shade
        const silt=ease(.49+.29*sin(1.02*z-3*x)+.29*cos(1.99*x+.77*z)+.25*cos(16*c+z*1.57))
        const limestone=blend(paint(0x778277,variation),paint(0x90866a,variation),silt)
        const granite=blend(paint(0x79816b,variation),paint(0x606961,variation),1-silt)
        const color=inner?blend(paint(0x191715),paint(0x754537),.65*abs(c)*clamp((z-13)*.5)):
          lower?blend(limestone,paint(0xbdb08b,variation),ease(-c)):
          blend(granite,limestone,bell(c,.49))
        const du=.006*sin(2*z+4*x)*sin(PI*u)
        const dv=.005*sin(4*x+.76*z)*sin(PI*d)
        const joint=lower?[j,ease((z-12)/3.2),head]:j
        point(p,color,joint,inner?4:3,(lower?.506:.006)+.488*(mix(u,across,.73)+du),d+dv,inner?3:0)
      })
      refs.push({base,k})
    }
    const [a,b]=refs
    for(let k=0;k<=h;k++){
      const l=a.base+k*(a.k+1),r=b.base+k*(b.k+1)
      seams.push(l,r+b.k,l+a.k,r)
    }
  }
  // The tongue remains attached to the floor of the mouth.
  oval(jaw,0,5.02,18.77,1.38,.28,5.48,0x65382e,4,3,n(9,22,42),n(8,19,38))
  for(const s of [-1,1]){
    // Eyes set inside a shallow fleshy orbit. Forward-facing lower corneal
    // surface, gold limbus, vertical pupil and a heavy hood above the eye.
    const E=[s*2.079,7.685,15.95],N=norm([s,.37,.56])
    const A=norm([-s*.56,0,1]),B=norm(cross(A,N).map(x=>x*s))
    function local(p,u,v,d){
      return p.map((x,i)=>x+u*A[i]+v*B[i]+d*N[i])
    }
    // A single continuous cornea carries the dark limbal ring, streaked
    // iris and vertical pupil. The eyelids mask the globe at both corners.
    function iris(a){
      const c=cos(a),r=sin(a),top=max(r,0),bottom=max(-r,0)
      return [.502*c+.068*top-.044,.247*top-.178*bottom-.026-.065*c*c+.074*c,
        .472-.13*c*c+.067*top-.021*bottom]
    }
    grid(n(20,64,112),n(7,23,38),(u,v)=>{
      const a=u*tau,[X,Y,D]=iris(a),x=X*v,y=Y*v
      const radius=hypot(x/.328,y/.273),angle=Math.atan2(y,x)
      const fibre=.48+.105*cos(23*angle+radius*3)+.18*sin(angle*39)+.118*sin(angle*17+radius*25)
      const border=ease((radius-.72-.046*sin(8*angle))*4.3)
      const gold=blend(paint(0x705123),paint(0xb29b57),ease(.38+.37*cos(angle*7)+.37*radius))
      const abyss=blend(paint(0x090c09),paint(0x1b231f),ease(y*8+.05))
      const irisDetail=gold.map(c=>c*fibre*(.66-1.7*y))
      const ring=blend(irisDetail,paint(0x171813),border)
      const aperture=1-ease((hypot(x/.116,y/.26)-.92)*12)
      const color=blend(ring,abyss,aperture).map(c=>c*(1-.63*ease(v*6-5)))
      point(local(E,x,y,.583+(D-.583)*v*v),color,head,4,u,v,1)
    },true,s===-1)
    // Variable thickness orbit. The upper lid overhangs a sloped fleshy
    // hood, the lower margin is thin and slightly scalloped.
    grid(n(20,64,112),n(7,17,34),(u,v)=>{
      const a=u*tau,c=cos(a),r=sin(a),top=max(r,0),bottom=max(-r,0)
      const rim=bell(v-.168+.021*sin(6*a),.132)
      const crease=bell(v-.412-.04*sin(4*a),.069)
      const pleat=bell(v-.531+.044*cos(5*a),.091)
      const [X,Y,D]=iris(a)
      const x=X+.577*c*v
      const y=Y+(.57*top-.54*bottom)*v
      const depth=D+.119*rim*ease(v*17)-.056*crease+.057*pleat-.66*v*v+.041*sin(14*a+5*v)*v
      const p=local(E,x,y,depth)
      const k=(.72+.39*rim-.39*crease+.14*pleat+.17*sin(15*a))*(.23+.77*ease(v*8))
      point(p,blend(paint(0xa9a379,k),paint(0x797e6f,k),ease(v*3)),head,3,
        .135+.083*y,.619-.107*x)
    },true,s===-1)
    // Raised valvular nostrils with dark recessed centres.
    grid(n(12,26,46),n(6,16,28),(u,v)=>{
      const a=tau*u,x=.63*v*cos(a),z=.81*v*sin(a),valve=v+.055*sin(a*3)+.067*cos(2*a)
      const y=6.43-.19*x-.14*z+.194*bell(valve-.454,.181)-.425*v*v+.044*sin(6*a)*v
      const color=blend(paint(0x191b17),paint(0x828676),ease((valve-.301)*13))
      point([s*(.692+x+.24*z),y,25.04+z],color,head,3,.28+.055*x,.08+.063*z)
    },true,s===-1)
    // Nile crocodiles expose the enlarged fourth mandibular tooth in a
    // notch in the upper jaw. Teeth emerge at alternating depths and angles.
    for(const down of [true,false]){
      const j=down?head:jaw
      for(const [i,[z,l]] of (down?maxilla:mandible).entries()){
        const r=(.048+.193*l)*(1+.102*cos(i+s)),d=down?-1:1
        const x=width(z,!down)-.67*r-.148*ease((18.99-z)*1.14),y=at(skull,z)[2]+hinge(z,0)-.063*d
        const wear=ease((sin(i*4.23+s)-.6)*2.53)
        const h=l*(.92+.083*sin(7*i+s)-.19*wear),tip=.029+.047*sin(3*i+s)
        const z0=z-.043+(down?.029:-.09)*ease(z-25)
        const enamel=blend(paint(0xebe8df),paint(0xbfac89),clamp(.21+.29*sin(i-s)+.18*wear))
        const lean=(.137+.047*sin(i*3-s))*(1-ease(z-24.82))
        sweep(j,[[s*(x-.04),y-d*.08,z0-.062,r*.79],[s*x,y,z0-.018,r],
          [s*(x+.046),y+d*h*.43,z0-.13*lean,r*.87],[s*(x+.043+tip),y+d*h*.85,z0-.67*lean,r*(.45+.113*wear)],
          [s*(x+.032+tip),y+d*h,z0-.96*lean,r*(.13+.21*wear)],[s*(x+.026+tip),y+d*h*1.026,z0-lean,.001]],
          (v,w,k)=>{
            const growth=(.9+.083*sin(v*27+.85*k)+.13*w+.081*cos(k*17+i))*(.33+.67*ease((z-16.7)*.43))
            return blend(paint(0x4c3926),enamel,ease((v-.196+.043*k)*2.67)).map(c=>c*growth)
          },4,2,n(6,11,18),n(6,10,18))
      }
    }
  }
  for(const s of [-1,1])for(const hind of [true,false]){
    const j=rig.findIndex(x=>x.name===(hind?'hind':'fore')+s)
    const path=hind?[
      [2.28,4.5,-8.54,.48],[3.46,4.38,-7.77,1.53],[4.55,4.07,-6.89,1.57],
      [5.74,3.46,-6.32,1.27],[6.39,2.93,-6.52,1.025],[6.67,2.46,-7.3,1.05],
      [6.9,1.82,-8.48,.86],[7,.95,-9.44,.69],[7.27,.55,-9.62,.4],[7.6,.47,-9.3,.22]
    ]:[
      [2.35,4.88,8.44,.4],[3.41,4.65,7.97,1.14],[4.28,4.15,7.33,1.15],
      [5.06,3.41,6.58,.85],[5.54,3,6.38,.73],[5.85,2.56,6.88,.88],
      [6.13,1.96,7.44,.78],[6.27,1.16,8.16,.59],[6.4,.66,8.46,.43],[6.6,.41,8.68,.24]
    ]
    const pigment=(v,w,r)=>{
      const band=.94+.189*cos(24*v+3*r)+w*.11-.193*sin(19*v-2*w)
      const mantle=blend(paint(0x63674e,band),paint(0x4d594e,band),ease(.57+.36*sin(v*48+2*w+3*r)))
      return blend(mantle,paint(0x988e64),.42*clamp(-w))
    }
    sweep(j,path.map(([x,...p])=>[s*x,...p]),pigment,1,0,n(11,28,46),n(17,74,136),.113)
    const cx=hind?7.49:6.56,cz=hind?-8.9:8.9,fx=hind?.81:.74
    oval(j,s*cx,.442,cz,fx,.38,hind?1.22:.83,0x585943,1)
    const toes=hind?4:5,legs=[]
    for(let i=0;i<toes;i++){
      const angle=hind?-.48+i*.63:-.87+i*.617
      const len=(hind?[1.77,2.5,2.62,2.16]:[1.41,1.67,1.79,1.55,1.08])[i]
      const x=cx+sin(angle)*fx*.73,z=cz+cos(angle)*(hind?.94:.58)
      const toe=(k,y,r)=>[s*(x+k*len*sin(angle+.1*k)),y,z+k*len*cos(angle+.1*k),r]
      const w=hind?.246:.197
      legs.push(toe)
      sweep(j,[toe(-.18,.37,w*.78),toe(.09,.349,w*1.08),toe(.34,.263,w),toe(.54,.295,w*.86),toe(.75,.202,w*.78),toe(.89,.176,w*.66),toe(.97,.14,.01)],0x65644c,1,0,n(5,9,14),n(6,12,22))
      if(i<3){
        sweep(j,[toe(.801,.156,.072),toe(.89,.168,w*.58),toe(1,.142,.091),toe(1.105,.043,.015)],
          v=>blend(paint(0x28231e),paint(0x72634a),v*v),4,2,n(5,8,12),n(3,6,9))
      }
    }
    if(hind)for(let i=1;i<legs.length;i++){
      // Scalloped webbing on the four-toed hind feet only.
      grid(n(4,8,16),n(3,5,10),(u,v)=>{
        const k=v*(.69-.19*sin(PI*u)),y=.326-.118*v-.069*sin(PI*u)
        const p=blend(legs[i-1](k,y,0),legs[i](k,y,0),u)
        point(p,paint(0x80785d,.9+.14*sin(5*PI*u)),j,1,.24+.09*u,.34+.15*v)
      },false,s===1)
    }
  }
  const geometry=new T.BufferGeometry()
  function attribute(name,values,size,Type=Float32Array){
    geometry.setAttribute(name,new T.BufferAttribute(new Type(values),size))
  }
  attribute('position',pos,3);attribute('color',rgb,3);attribute('skinIndex',idx,4,Uint16Array)
  attribute('skinWeight',wt,4);attribute('uv',uv,2);attribute('tissue',tissue,1)
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  // Duplicated seam vertices preserve a smooth silhouette without crossing UV tiles.
  const normals=geometry.attributes.normal.array
  for(let i=0;i<seams.length;i+=2){
    const a=3*seams[i],b=3*seams[i+1]
    const unitNormal=norm([0,1,2].map(k=>normals[a+k]+normals[b+k]))
    normals.set(unitNormal,a);normals.set(unitNormal,b)
  }
  geometry.computeBoundingSphere()
  return {geometry,rig,unit}
}
