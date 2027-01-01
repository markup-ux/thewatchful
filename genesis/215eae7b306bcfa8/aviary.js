import {ara,flexAra} from './ara.js'
import {nile} from './nile.js'
import {agalychnis} from './agalychnis.js'
import {peleides,flexPeleides} from './peleides.js'
import {tissue} from './tissue.js'
const pilots={macaw:ara,crocodile:nile,frog:agalychnis,morpho:peleides}
export const hasMaster=id=>Object.hasOwn(pilots,id)
// Field models for The Watchful. Each species has one shared bind mesh.
// A private skeleton animates the jaw, neck, feet, flight surfaces and tail.
const {sin,cos,PI,hypot,max,min,abs,exp,sqrt}=Math, tau=2*PI, sides=[-1,1]
const cache=new WeakMap()
export const aviaryList=[
  ['macaw','Scarlet macaw','Central and South America',1.18,3.7,2.9],
  ['peacock','Indian peafowl','South Asia',1.86,1],
  ['toucan','Toco toucan','South America',.86,2.8,2.2],
  ['crane','Red-crowned crane','East Asia',1.49,1.25],
  ['flamingo','Greater flamingo','Africa, southern Europe and Asia',1.43,1.1],
  ['penguin','Emperor penguin','Antarctica',1.16,.84],
  ['kiwi','North Island brown kiwi','New Zealand',.59,.87],
  ['hornbill','Great hornbill','South and Southeast Asia',1.42,3.8,3.3],
  ['shoebill','Shoebill','East and Central Africa',1.31,.79],
  ['ostrich','Common ostrich','Africa',2.29,2.35],
  ['hummingbird','Ruby-throated hummingbird','North and Central America',.34,1.7,1.52],
  ['cassowary','Southern cassowary','New Guinea and northeastern Australia',1.72,1.45],
  ['kingfisher','Common kingfisher','Europe, Asia and North Africa',.48,2.8,1.38],
  ['frog','Red-eyed tree frog','Central America',.26,.75],
  ['chameleon','Panther chameleon','Madagascar',.55,.4],
  ['crocodile','Nile crocodile','Africa',3.75,1.28],
  ['komodo','Komodo dragon','Indonesia',2.56,1.26],
  ['morpho','Blue morpho','Central and South America',.34,.94,1.21],
  ['dragonfly','Scarlet skimmer','South and East Asia',.28,1.72,1.07]
].map(([id,name,range,length,speed,lift])=>({id,name,range,length,speed,type:lift?'air':'land',lift}))

const ink=0x111826,jet=0x080d19,cream=0xfff1c9,white=0xf9fbf5,sun=0xffc538,amber=0xee821f,
  scarlet=0xe02a28,teal=0x007884,aqua=0x25d5db,green=0x218044,blue=0x154fa8,indigo=0x173663,
  pink=0xf9a1a8,bone=0xd1b285,slate=0x566878

function build(T,info,quality){
  if(hasMaster(info.id)){
    const mesh=pilots[info.id](T,info,quality)
    return {...mesh,...tissue(T,info.id,quality,mesh.geometry),refs:0}
  }
  const {id}=info,air=info.type==='air'
  const pos=[],rgb=[],tri=[],indices=[],weights=[],rig=[],palette=new Map()
  const uv=[],tissues=[],seams=[]
  const detail=quality>0,source=quality>1
  const res=(close,master)=>source?master:close
  const iridescent=['peacock','kingfisher','hummingbird'].includes(id)?4:0
  const mix=(a,b,t)=>a+(b-a)*t
  const saturate=t=>min(1,max(0,t))
  const ramp=t=>{t=saturate(t);return t*t*(3-2*t)}
  const pt=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
  const norm=w=>{const length=hypot(...w)||1;return w.map(x=>x/length)}
  let tile=0,part=iridescent,U=0,V=0,attachment=1
  function surface(t,p=0){tile=t;part=p}
  let joint,unit=1
  function bind(name,parent,x=0,y=0,z=0){
    joint=rig.length
    rig.push({name,parent,x,y,z})
  }
  function pigment(c){
    if(c.isColor)return c
    if(!palette.has(c))palette.set(c,new T.Color(c))
    return palette.get(c)
  }
  function tint(a,b,f){return pigment(a).clone().lerp(pigment(b),saturate(f))}
  function v(x,y,z,c,k=1){
    const col=pigment(c)
    pos.push(x*unit,y*unit,z*unit)
    rgb.push(col.r*k,col.g*k,col.b*k)
    indices.push(joint,0,0,0);weights.push(attachment,1-attachment,0,0)
    if(detail){
      // A small inset isolates each quadrant from its neighbours under
      // filtering. Reserve the smooth corner for lenses, shafts and claws.
      if(tile<0)uv.push(.997+.002*U,.997+.002*V)
      else uv.push((tile%2)*.5+.005+.488*U,(tile>>1)*.5+.005+.488*V)
      tissues.push(part)
    }
  }
  function rings(rows,n,point){
    const stride=n+Number(detail)
    for(let i=0;i<rows;i++){
      const base=pos.length/3
      if(detail)seams.push([base,base+n])
      for(let j=0;j<stride;j++){
        U=j/n;V=i/(rows-1)
        point(i,j*tau/n)
        if(!i||j===n)continue
        const a=base+j,b=base+(j+1)%n
        const right=detail?a+1:b
        tri.push(a-stride,right-stride,a,right-stride,right,a)
      }
    }
  }
  function egg(x,y,z,w,h,d,c,n=12,lean=0,paint,shape){
    if(detail)n=Math.round(n*(n>12?res(1.94,3):res(1.38,2.12)))
    const m=Math.ceil(n*.63)
    rings(m+1,n,(i,a)=>{
      const b=PI*(i/m-.5),r=cos(b)
      const X=r*cos(a),Y=sin(b),Z=-r*sin(a)
      if(detail&&tile===0&&id!=='dragonfly')V=1-V
      const q=shape?shape(X,Y,Z):[X,Y,Z]
      v(x+w*q[0],y+h*q[1]-lean*q[2],z+d*q[2],paint?paint(X,Y,Z):c,detail?.9+.096*Y:.82+.23*Y)
    })
  }
  // Elliptical sections perpendicular to a swept spine. Carry the previous
  // transverse axis forward to avoid sudden flips through S-shaped necks.
  function sweep(path,c,n=10,ref=[1,0,0]){
    // A cubic centreline retains the curvature of a folded neck or hooked
    // bill while the section radii interpolate without overshooting the tip.
    if(detail){
      if(n>=8)n=Math.round(n*res(1.83,2.8))
      if(path.length>=3&&path.length<27){
        const refined=[],divisions=n>=12?res(4,7):res(2,3)
        for(let i=0;i<path.length-1;i++){
          const a=path[max(0,i-1)],b=path[i],c1=path[i+1],d=path[min(i+2,path.length-1)]
          for(let j=0;j<divisions;j++){
            const t=j/divisions,X=[]
            for(let k=0;k<3;k++){
              const dx=c1[k]-b[k]
              X.push(b[k]+t*(dx+(1-t)*((1-t)*(.5*(c1[k]-a[k])-dx)+t*(dx-.5*(d[k]-b[k])))))
            }
            refined.push([...X,mix(b[3],c1[3],t),mix(b[4]??b[3],c1[4]??c1[3],t),
              tint(b[5]??c,c1[5]??c,t)])
          }
        }
        refined.push(path.at(-1));path=refined
      }
    }
    let [u,vv,w]=ref,p,q,r
    rings(path.length,n,(i,a)=>{
      const [x,y,z,width,depth=width,col=c]=path[i]
      if(a===0){
        const lo=path[max(0,i-1)],hi=path[min(path.length-1,i+1)]
        const X=hi[0]-lo[0],Y=hi[1]-lo[1],Z=hi[2]-lo[2],d=hypot(X,Y,Z)||1
        p=(Y*w-Z*vv)/d;q=(Z*u-X*w)/d;r=(X*vv-Y*u)/d
        if(hypot(p,q,r)<.001){
          if(abs(Z/d)>.9){p=0;q=Z/d;r=-Y/d}
          else {p=-Y/d;q=X/d;r=0}
        }
        const m=hypot(p,q,r)||1
        p/=m;q/=m;r/=m
        u=(q*Z-r*Y)/d;vv=(r*X-p*Z)/d;w=(p*Y-q*X)/d
      }
      const f=width*cos(a),g=depth*sin(a)
      v(x+u*f+p*g,y+vv*f+q*g,z+w*f+r*g,col,.89+.12*(vv*cos(a)+q*sin(a)))
    })
  }
  function pin(a,b,d,c,e=.01,n=6){
    sweep([[...a,d],[...b,e]],c,n)
  }
  function bead(x,y,z,r,c,n=7){egg(x,y,z,r,r,r,c,n)}
  function line(a,b,t){return a.map((x,i)=>x+(b[i]-x)*t)}
  // An arched quill with a convex vane, a darker root and a contrasting tip.
  function feather(a,b,d,c,tip=c,ref=[1,0,0],bow=.2){
    if(detail)return plume(a,b,d,c,tip,ref,bow)
    const rows=[]
    for(const [t,k] of [[0,.08],[.24,.69],[.63,1],[.84,.91],[.95,.54],[1,.01]]){
      const pt=line(a,b,t)
      pt[1]+=bow*sin(PI*t)
      rows.push([...pt,k*d,k*d*.19,t>.84?tip:c])
    }
    sweep(rows,c,8,ref)
  }
  // Three-dimensional vanes keep their rachis, asymmetric barbs, parted
  // edges and small tip tears even when silhouetted against a bright sky.
  function plume(a,b,d,c,tip,ref,bow,short=false,kind=iridescent){
    const oldTile=tile,oldPart=part
    surface(1,kind)
    const axis=norm(b.map((x,i)=>x-a[i])),normal=norm(cross(axis,ref)),lateral=norm(cross(normal,axis))
    const eccentric=sin(a[1]*4.2+b[2]*2.7+a[0])
    const n=short?res(6,10):res(16,26),m=short?res(4,6):res(8,12)
    const shaft=[],split=Math.round(n*(.68+.14*eccentric))
    for(let j=0;j<=n;j++){
      const f=1-(1-j/n)**1.46,curve=sin(PI*f),width=d*(.007+curve**.49*(.72+.56*f))
      const core=pt(a,b,f)
      core[1]+=bow*curve
      const shade=tint(c,tip,ramp((f-.75+.084*eccentric)*6))
      if(!short&&j<n)shaft.push([...core,d*(.025-.021*f)])
      for(let k=0;k<=m;k++){
        U=k/m;V=f
        const x=2*U-1
        if(id==='peacock')U*=.482
        const notch=j===split&&k===(eccentric<0?0:m)?.17:0
        const w=x*width*(1+x*.135*eccentric-notch+.022*sin(83*f+eccentric*9))
        const rise=d*x*(.148*x-.084*eccentric)*(1-.68*f)
        const tail=width*x*x*.24*f
        const p=core.map((z,i)=>z+lateral[i]*w+normal[i]*rise+axis[i]*tail)
        const l=pos.length/3
        v(...p,shade,.78+.18*f+.037*eccentric+.05*abs(x))
        if(j&&k)tri.push(l-m-2,l-m-1,l-1,l-m-1,l,l-1)
      }
    }
    if(shaft.length){
      surface(-1,2)
      // Carry a pale central quill with the vane, including in silhouette.
      sweep(shaft,tint(c,cream,.092),5,ref)
    }
    surface(oldTile,oldPart)
  }
  function eyes(x,y,z,d,c,ring=cream){
    if(detail){
      const small=id==='kiwi'||id==='penguin'
      const r=d*(small?.46:id==='ostrich'?.83:.81)
      const dark=id==='toucan'||id==='hornbill'||id==='hummingbird'||id==='kingfisher'
      const iris=id==='flamingo'?0xffed99:id==='shoebill'?0xadbcaa:dark?0x4d3121:0x87512f
      const R=res(40,72),N=res(14,21)
      for(const s of sides){
        // Inset shallow lens. The pupil and radial iris are continuous
        // with the cornea. Catchlights come from the island environment.
        surface(-1,1)
        const x0=s*(x+.18*d),slope=.31
        rings(N+1,R,(i,a)=>{
          const t=i/N,push=r*.53*sqrt(1-t*t),h=r*t*sin(a),f=r*t*cos(a)
          const fibre=.78+.18*sin(a*38+cos(a*13))+.08*sin(81*a)
          const amount=ramp((t-(dark?.67:.51))*14)*ramp((1-t)*7)
          v(x0+s*(push-slope*f),y+.94*h,z+f+push*slope,tint(0x080609,iris,amount*fibre),1-.29*max(0,sin(a))*t)
        })
        surface(2)
        for(const top of sides){
          const path=[]
          for(let j=0;j<=24;j++){
            const a=PI*j/24,t=sin(a),q=cos(a)
            path.push([x0-s*slope*r*q,y+r*(.925*t*top+.035*q),z+r*q,
              r*(.113+.079*t+(top>0?.077:0))])
          }
          sweep(path,ring,7)
        }
        if(id==='ostrich'||id==='hornbill'){
          surface(-1)
          for(let j=-7;j<=7;j++){
            const f=j/8,t=sqrt(1-f*f)
            const X=x0+s*r*(.08-f*slope),Y=y+r*t,Z=z+r*f
            sweep([[X,Y,Z,.035*r],[X+s*.16*r,Y+.21*r,Z+.056*r*f,.021*r],
              [X+s*.44*r,Y+.38*r*t,Z+.18*r*f,.004]],ink,4)
          }
        }
      }
      surface(2,2)
      return
    }
    for(const s of sides){
      egg(s*x,y,z,.38*d,1.27*d,1.33*d,ring,12)
      bead(s*(x+.16*d),y,z,d,c,13)
      egg(s*(x+.92*d),y,z+.29*d,.26*d,.65*d,.68*d,jet,12)
      bead(s*(x+1.11*d),y+.32*d,z+.53*d,d*.18,white)
    }
  }
  function foot(x,y,z,size,c,toes=3){
    if(detail){
      const web=id==='flamingo'||id==='penguin'
      const opposed=id==='toucan',raptor=id==='cassowary'
      const stout=id==='ostrich'||id==='kiwi'||raptor
      const footBase=[x,y,z],tips=[]
      surface(3)
      for(let i=0;i<toes+(toes===3&&!web&&!raptor?1:0);i++){
        const rear=i>=toes||opposed&&i===2
        const f=i>=toes?0:i-(toes-1)*.5
        const length=size*(rear?.54:1-.18*abs(f)),sgn=rear?-1:1
        const X=x+(rear?(i===2?1:-1)*size*.19:f*size*.43),Z=z+sgn*length
        const radius=size*(stout?.125:.084)*(1-.21*abs(f))
        const end=[X,air?y*.72:.8*radius,Z]
        const path=[]
        for(let j=0;j<=12;j++){
          const u=j/12,p=pt(footBase,end,u)
          p[1]+=radius*(.17*sin(PI*u)+.16*sin(3*PI*u)**2)
          path.push([...p,radius*(1.18-.54*u+.15*cos(tau*3*u))])
        }
        sweep(path,c,7)
        tips.push(end)
        surface(-1,2)
        const len=radius*(raptor&&f*x<0?4.3:web?1.14:2.27)
        sweep([[...end,radius*.68],[X,end[1]+radius*.19,Z+len*.49*sgn,radius*.44],
          [X,end[1]*.15,Z+len*sgn,.015]],0x40352e,7)
        surface(3)
      }
      if(web)for(let i=1;i<tips.length;i++){
        const a=tips[i-1],b=tips[i]
        const n=res(9,14)
        for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
          U=k/n;V=j/n
          const p=pt(footBase,pt(a,b,U),V*(1-.22*sin(PI*U)))
          const l=pos.length/3
          v(...p,c,.77+.21*V)
          if(j&&k)tri.push(l-n-2,l-n-1,l-1,l-n-1,l,l-1)
        }
      }
      surface(0,iridescent)
      return
    }
    for(let i=0;i<toes;i++){
      const f=i-(toes-1)*.5,t=z+size*(1-abs(f)*.17)
      const X=x+f*size*.43
      sweep([[x,y,z,.117*size],[X,y*.75,t,.071*size],[X,y*.3,t+size*.12,.004]],c,6)
    }
    if(toes===3)pin([x,y,z],[x,y*.5,z-.45*size],.093*size,c)
  }

  bind('body',null)
  if(detail&&id==='dragonfly')skimmer()
  else if(detail&&(id==='chameleon'||id==='komodo'))squamate()
  else if(id==='morpho'||id==='dragonfly') insect()
  else if(['frog','chameleon','crocodile','komodo'].includes(id)) reptile()
  else bird()

  // Lay shingled contour feathers on an ellipsoid. The insertion is just
  // under the skin and each tip turns outwards. Ostrich, cassowary and
  // kiwi have longer filamentous plumes with exposed free ends.
  function dress(y,z,w,h,d,paint,rows,columns,long=false,head=false,shape){
    for(let j=0;j<rows;j++){
      const angle=-1.18+2.47*(j+.5)/rows
      const count=Math.round(columns*cos(angle))
      for(let k=0;k<count;k++){
        const noise=sin(17.2*k-9.61*j),seed=cos(3.24*j+8*k)
        const a=tau*(k+.51*j+.12*noise)/count
        const b=angle+seed*.051,r=cos(b)
        const X=cos(a)*r,Y=sin(b),Z=-sin(a)*r
        if(head&&(Z>.32||abs(X)>.71&&Y<.47&&Z>-.5))continue
        const tint0=paint(X,Y,Z)
        const delta=(long?.61:head?.38:.36)*(.95+.24*noise)
        const tilt=long?.54:.64
        // Project the down-and-back growth vector into the tangent plane.
        const f=-tilt*Y-Z
        const tangent=norm([-f*X,-tilt-f*Y,-1-f*Z])
        const across=norm(cross(tangent,[X,Y,Z]))
        const p=[X,Y,Z],s=[w,h,d],c=[0,y,z]
        const start=(shape?shape(...p):p).map((x,i)=>c[i]+x*s[i]*.986)
        const reach=norm(p.map((x,i)=>x+tangent[i]*delta))
        const end=(shape?shape(...reach):reach).map((x,i)=>c[i]+x*s[i]*(1+(long?.076:.035)+.023*seed))
        const radius=(head?w*.105:long?w*.025:w*.096)*(1+.15*seed)
        const tip=tint(tint0,cream,(long?.031:.012)*(.5+.5*noise))
        plume(start,end,radius,tint0,tip,across,h*.012,true)
        // Flightless ratites have loose barbs. Split out two slender free
        // ends past the vane instead of closing up into a smooth paddle.
        if(long){
          surface(1)
          for(const side of sides){
            const l=pos.length/3
            for(let j=0;j<=4;j++){
              const t=j/4,f=.19+t*(1.01+.21*side*noise)
              const p=pt(start,end,f)
              p[1]-=h*(.034+.019*seed)*t*t
              for(const k of sides){
                U=.5+.49*k;V=t
                const r=radius*(.84*t*side+.113*k*(1-.93*t))
                v(...p.map((z,i)=>z+r*across[i]),tip,.78+.2*t+.08*noise)
              }
              const a=l+2*j
              if(j)tri.push(a-2,a-1,a,a-1,a+1,a)
            }
          }
          surface(0,iridescent)
        }
      }
    }
  }
  // An ocellus follows its supporting vane. Concentric changes of colour
  // are flush with the feather, with a notch at the base of the centre.
  function trainFeather(x,Y,h,at,breadth,base){
    const radius=hypot(x,Y-h),u=x/radius,wave=(Y-h)/radius
    const n=res(24,39),m=res(24,36)
    const pt=(f,t,offset=0)=>[x*f+wave*t,h+(Y-h)*f-u*t,-8+(at+8)*f+.72*sin(PI*f)+offset]
    surface(1,4)
    for(let j=0;j<=n;j++){
      V=j/n*.32+.68
      const span=(.11+.89*sin(PI*(V-.68)/.32)**.57)*breadth
      for(let k=0;k<=m;k++){
        U=k/m
        const t=2*U-1
        const l=pos.length/3
        const blade=V
        // Reserve the right side of the vane chart for the whole eyespot.
        U=.52+.478*U;V=j/n
        v(...pt(blade,t*span,-t*t*.23),0xffffff,.96+.04*cos(1.32*j+.6*t))
        V=blade
        if(j&&k)tri.push(l-m-2,l-m-1,l-1,l-m-1,l,l-1)
      }
    }
    surface(-1,2)
    const stem=[]
    for(let j=0;j<=14;j++)stem.push([...pt(.77*j/14,0),.145-.006*j])
    sweep(stem,0xad9256,5)
    // Open barbs. Leave space between their tips to break up the outline.
    for(const s of sides)for(let j=0;j<res(12,19);j++){
      const t=.21+.49*j/res(12,19),w=s*breadth*(.29+t+.09*sin(j*7))
      const a=pt(t,0),b=pt(t+.129,w,-.17)
      plume(a,b,breadth*.057,base,tint(base,0xc7bc78,.25),[wave,-u,0],.19,true,4)
    }
    surface(0,4)
  }
  function bird(){
    // Hips, head centre, skull radius, primary plumage, breast and feet.
    const [h,y,z,r,coat,bib,leg,extent]={
      macaw:[9,15,8,5.2,0xd71f27,0xf83d22,slate,81],
      peacock:[17,34,8,3.2,0x1c7063,0x154cab,slate,85],
      toucan:[9,15,7,5.8,ink,white,0x619bb2,75],
      crane:[35,62,12,3.3,white,white,0x464855,67],
      flamingo:[37,64,11,3.1,0xffeae0,0xfff6e8,0xca7377,69],
      penguin:[15,31,2,4.46,0x14181d,white,0x39363a,36.5],
      kiwi:[10,14,11,3.31,0x685649,0x94816e,0x826854,40],
      hornbill:[9,15,8,5,ink,0xedcf8c,slate,83],
      shoebill:[24,40,10,4.92,0x708091,0x9eabb3,slate,48],
      ostrich:[34,67,9,3.35,0x241e21,0x302931,0xc39182,72],
      hummingbird:[8,14,7,3.76,0x657542,0xf9efe3,slate,59],
      cassowary:[22,40,11,3.69,0x1c1c26,ink,0x675d57,52],
      kingfisher:[9,15,7,4.85,0x07668a,0xda762d,amber,64]
    }[id]
    unit=info.length/extent
    const pea=id==='peacock',peng=id==='penguin',pinkbird=id==='flamingo',crane=id==='crane',
      kiwi=id==='kiwi',ost=id==='ostrich',cass=id==='cassowary',shoe=id==='shoebill',
      hum=id==='hummingbird',king=id==='kingfisher',mac=id==='macaw',tou=id==='toucan',horn=id==='hornbill'
    const width=ost?10.6:kiwi?8:peng?7.1:cass?8.8:hum?4.79:air?5.6:7,
      height=peng?14.9:ost?10.4:cass?10.2:kiwi?8:hum?5.7:crane||shoe?8.12:6.9,
      depth=peng?7.2:ost?16:cass?15.5:shoe||pinkbird||crane?13.7:11
    if(detail){
      const trunk=(X,Y,Z)=>{
        // Keel, tapering rump and high shoulders follow the body axis.
        const taper=1+.136*Z-.088*Z*Z-.081*Y
        if(peng)return [X*(1-.092*Y),Y,Z*(1-.093*Y)+.072*Y]
        return [X*taper,Y*(1+.124*Z-.081*Z*Z)+(shoe?.29:air?.17:cass?-.09:.042)*Z,
          Z-.069*Y+.071*max(0,-Y)]
      }
      const body=(X,Y,Z)=>{
        const front=peng?Z-.42+.28*Y*Y:Z*.68-Y*.66-.15
        let color=tint(coat,bib,ramp((front+.06)*(peng?8:4)))
        if(peng)color=tint(color,0xffc048,ramp((Y-.43)*2.47)*ramp((Z-.16)*7))
        if(horn||tou)color=tint(coat,bib,ramp((Z-.54-.19*Y)*8))
        if(king)color=tint(color,0x18b2ce,ramp(Y*4)*ramp((.43-abs(X))*7))
        if(shoe)color=tint(color,0xc1c5c4,ramp(2.7*Z-1.27))
        if(cass||kiwi||ost)color=tint(color,kiwi?0xb19b84:0x535063,.22+.18*sin(19*X+6*Z+sin(Y*16)))
        return color
      }
      if(peng){
        // One continuous chest up to the throat, so the yellow ear patch
        // blends into the breast even at the sides of the neck.
        surface(0)
        const rows=res(82,121)
        rings(rows+1,res(82,126),(i,a)=>{
          const t=i/rows,Y=1.34+29.73*t
          const r=.13+7.42*(1-.19*t)*sin(PI*t*.902)**.44-.61*ramp((t-.83)*6)
          const X=cos(a),Z=-sin(a)
          const beard=ramp((t-.667)*5.63)
          const bib=ramp((Z-.282-.078*(2*t-1)**2-.32*beard+.024*sin(51*t+13*a))*15)
          const gold=ramp((t-.62)*5.1)*(.55+.45*abs(X))
          const dark=tint(0x42454c,ink,ramp((t-.41)*2.51))
          const coat=tint(dark,tint(white,0xffbf51,gold),bib)
          V=1-t
          v(X*r,Y,1.44*beard+Z*r*.99,coat,.925+.067*Z)
        })
      }else egg(0,h,0,width,height,depth,coat,36,0,body,trunk)
      if(!peng&&!pea){
        const loose=kiwi||cass||ost
        dress(h,0,width,height,depth,body,loose?17:11,loose?57:31,loose,false,trunk)
      }
    }else{
      egg(0,h,0,width,height,depth,coat,22)
      egg(0,h-(peng?1:1.3),peng?2.2:2.6,width*.87,height*.92,depth*.88,bib,20)
    }
    if(peng&&!detail){
      egg(0,h+9,4.2,5.6,4.5,2.4,0xf7ce61,16)
      egg(0,h+6,4.3,5.75,5.9,2.6,cream,16)
    }
    if(!peng&&!kiwi){
      bind('tail','body',0,h,-7)
      const end=mac?42:horn?25:hum?18:king?12:cass?12:21
      for(let j=-3;j<=3;j++){
        const shade=mac?(abs(j)>=2?blue:scarlet):pea?green:crane?ink:ost?cream:coat
        feather([j*.57,h+1,-5],[j*1.47,h+(ost?6:crane||shoe?-6:-3),-end+abs(j)*(mac?5:1.47)],1.68,
          shade,horn?white:mac?aqua:shade,[1,0,0],1.42)
      }
      if(pea){
        for(let tier=0;tier<3;tier++){
          const count=23-5*tier
          for(let i=0;i<count;i++){
            const a=(i/(count-1)-.5)*(3.12-tier*.22),u=sin(a),w=cos(a),
              len=41-8.6*tier+sin(4.23*i)*.9,at=-14.8+2.3*tier
            const x=len*u,Y=h+len*w
            if(detail){
              trainFeather(x,Y,h,at,3.48-.51*tier,[0x1b624c,0x317555,0x17624f][(i+tier)%3])
              continue
            }
            feather([0,h,-8],[x,Y,at],3.59-.4*tier,
              [0x0b665c,0x387f49,0x0d7479][(i+tier)%3],0x9cbd5b,[w,-u,0],0)
            pin([0,h,-7.6],[x*.86,h+(Y-h)*.86,at+1.27],.13,0xcea958,.085)
            for(const [k,d,tint] of [[.886,2.1,0xbf8b2d],[.89,1.67,0x34c5bf],[.896,1.21,blue],[.907,.86,jet]]){
              const j=(k-.886)*23
              egg(x*k,h+(Y-h)*k,at+1.8+j,d,d,.25,tint,9)
            }
          }
        }
      }
    }
    for(const s of sides){
      bind('wing'+s,'body',s*width*.65,h+2,2)
      if(air){
        const span=extent*.5
        const palette=mac?[scarlet,sun,blue,indigo]:horn?[ink,ink,white,ink]:
          king?[0x045779,0x11658b,0x084968,0x183e55]:hum?[0x5d6545,0x766257,0x7b665f,0x463732]:[ink,ink,0x25323b,ink]
        const A=[0,0,1]
        if(detail){
          // Fleshy leading edge, broad secondaries and a graduated fan of
          // primaries. Short coverts overlap both the upper and lower web.
          attachment=.93
          sweep([[s*2.6,h+1,3,4,1.86],[s*span*.33,h+1.7,3.1,4.2,1.5],
            [s*span*.57,h+1.35,4.8,2.92,.93],[s*span*.79,h+.51,5.43,1.41,.41],
            [s*span*.97,h-.56,4.51,.09,.06]],palette[0],13,A)
          attachment=1
          const n=hum?15:horn?22:19
          for(let j=0;j<n;j++){
            const t=j/(n-1),primary=saturate((j-n+10)/9)
            const base=[s*span*(.119+.605*t),h+1.63-1.11*t,3.91+2.16*t]
            const reach=.129+.85*t+.095*sin(PI*t)
            const end=[s*span*reach,h-.83*t-.61*primary,
              (hum?-6:-10)+1.41*sin(t*tau)+14.38*primary**1.63+.4*sin(7.72*j)]
            const vane=tint(palette[2],palette[3],horn?.37*primary:.18+.43*primary)
            const axis=[s,0,.26+1.28*primary]
            feather(base,end,(hum?1.32:1.71)*(.89+.31*t),vane,palette[3],axis,.71)
            const margin=1.14-.51*t
            for(let layer=0;layer<2;layer++){
              const H=h+3.21-1.89*t*t-.41*layer
              const X=s*span*(.112+.704*t)
              const root=[X,H-.44,5.8+.22*t-layer*1.23]
              const point=[X+s*(1.5+t*2),H-.58*t,2.21-.76*layer+1.61*t]
              plume(root,point,margin,palette[0],tint(palette[1],cream,.014),[s,0,0],.31,true)
            }
            for(const side of sides)for(let row=0;row<(side===1?2:1);row++){
              const a=pt(base,end,.01),b=pt(base,end,.65-.31*row)
              a[1]+=side*(.94-.41*t)
              b[1]+=side*(.51+.87*row)
              const shade=side===1?palette[1-row]:horn?cream:palette[1]
              plume(a,b,1.72-.27*row,shade,tint(shade,king?0x47cbf2:cream,king?.74:.051),axis,.46*side,true)
            }
          }
        }else sweep([[s*3,h+1,3,5,2],[s*span*.4,h+2,3,6,2],[s*span*.75,h+1,5,4,1.21],[s*span,h-1,1,.08,.08]],palette[0],12,A)
        if(!detail)for(let row=0;row<3;row++){
          const n=12-row
          for(let i=0;i<n;i++){
            const f=i/(n-1),edge=(.26+.74*f)*(1-row*.107)
            feather([s*(5+span*.55*f),h+1+row*.6,4+f*2],
              [s*span*edge,h+row*.61-1.5*f,-10+5.8*row+10*f**3],2.27-row*.23,
              palette[2-row],palette[row===0?3:2-row],[1,0,.4],.41)
          }
        }
      }else if(peng){
        sweep([[s*6,h+8,0,2,1],[s*8,h+5,-.4,3.6,1.25],[s*9,h-2,-1,3.16,.96],
          [s*10,4,-4,1.8,.7],[s*10.45,2,-6,.05,.05]],ink,12,[0,0,1])
      }else if(detail&&(kiwi||cass)){
        // A vestigial wing is tucked under the long flank coverts.
        egg(s*width*.72,h,-1,width*.27,height*.43,depth*.51,coat,14,-1)
        for(let j=0;j<16;j++){
          const t=j/15
          plume([s*width*.87,h+height*.18,3-6*t],[s*width*(.95+.04*cos(j)),
            h-height*(.71+.19*sin(j*8)),-2-6*t],.36,coat,kiwi?0xb48655:ink,[0,0,1],.54,true)
        }
      }else{
        egg(s*width*.77,h+.6,-1,width*.36,height*.7,depth*.87,coat,15,-1)
        for(let row=0;row<3;row++)for(let i=0;i<8;i++){
          const f=i/7,X=s*width*(.84+.23*sin(f*PI))
          const dark=crane?ink:pinkbird?0xe94f62:ost?cream:pea?0x96502e:coat
          const fill=pea?0x237052:ost?ink:pinkbird?0xf68b97:coat
          feather([X*.86,h+2+i*.13,6-10*f],
            [X,h-5+2.82*row+3*f,-3-12*f+2.9*row],1.41,row?fill:dark,
            row===0?dark:pea?bone:kiwi?0xc8a67a:shoe?0x99aebb:fill,[0,1,-.4],s*.12)
        }
        if(detail)for(let i=0;i<21;i++){
          const angle=(i/20)*PI
          const x=s*width*(.98+.16*sin(angle))
          const fin=pea?0x598247:ost?0x433538:crane?0xdce0da:coat
          plume([x*.87,h+height*.51,5.5*cos(angle)],[x,h-height*.22+1.21*sin(i*4.1),
            6.71*cos(angle)-3.31],1.04,coat,fin,[0,0,1],.15,true)
        }
      }
      const X=s*width*.46,K=h-height*.55,Y=air?1.1:.53
      bind('leg'+s,'body',X,K,0)
      const d=air?.47:crane||pinkbird?.52:ost||cass?1.4:1
      surface(3)
      if(peng){
        if(detail)sweep([[X,3.56,-.73,1.12,1.47],[X,1.46,-.58,1.36,1.73],[X,.77,1.61,1.41,.68],
          [X,.52,2.76,1.22,.39],[X,.42,3.37,.58,.21]],leg,13)
        else egg(X,1.1,2,3,1.1,4.5,leg)
      }else if(detail){
        const knee=K*.51,skin=ost?0xb68b7c:leg
        const back=air?-4:0
        sweep([[X,K+1,1,d*1.66],[X,K*.78,-.72,d*1.25],[X,knee+.67,-1.95,d*.99],
          [X,knee,-2,d*1.18],[X,knee-(air?.23:.67),air?-2.57:-1.94,d*.93],[X,Y+(air?.2:.64),back+(air?.37:-.13),d*.76],
          [X,Y,back,d*.95],[X,Y*.76,back,d*.41]],skin,9)
        if(!air){
          surface(0)
          sweep([[X,h,1,d*2.13],[X,K+.74,0,d*2.37],[X,K*.75,-1.1,d*1.35],
            [X,K*.71,-1.22,d*.89]],ost?0x343032:coat,10)
        }
      }else{
        const knee=K*.51
        sweep([[X,K+1,1,d*1.7],[X,knee,-2,d*1.14],[X,knee-.3,-2,d*1.32],[X,Y,air?-4:0,d*.85]],leg,9)
        bead(X,knee,-2,d*1.36,leg)
      }
      foot(X,Y,peng?3:air?-4:0,peng?3.9:air?2.47:ost?6:4.4,leg,ost?2:3)
    }
    const neck=cass?0x174e9b:crane?ink:ost?0xb19f96:pea?0x074193:horn?0xf4ce7a:coat
    const nr=crane?1.92:pinkbird?1.53:ost?1.86:pea?2.42:kiwi?2.93:hum?3.05:peng?3.89:3.8
    const pts=[]
    for(let i=0;i<=20;i++){
      const t=i/20,curve=(pinkbird?5.1:shoe?3.31:crane?2.86:ost?1.78:cass?1.93:.63)*sin(t*tau)
      const rad=detail?nr*(cass?.72:1)+(1-t)**(peng?1.35:2.4)*(peng?3.04:pea||shoe?3.36:1.95)-.27*sin(PI*t):nr+(1-t)**4*(peng?3:1.9)
      const Z=detail&&peng?1.59*t:z*(.58+.42*t)+curve
      let tone=neck
      if(cass)tone=tint(0x191e24,0x0a74bc,ramp(2*t-.36))
      if(pinkbird)tone=tint(0xfdd4cd,0xffeee8,ramp(t*2-.51))
      if(peng)tone=tint(0x35383f,ink,ramp(t*2-.4))
      pts.push([0,h+2+(y-h-2)*t,Z,rad,rad,tone])
    }
    // Neck joins the breast, while the skull retains its own animation.
    joint=0
    surface(cass||ost?2:0,iridescent)
    if(!peng||!detail)sweep(pts,neck,16)
    if(crane)sweep(pts.map(([x,Y,Z,w])=>[x,Y,Z-w*.73,w*.87,w*.36]),white,9)
    if(cass){
      for(const s of sides){
        sweep([[s*1.65,y-3,z+2,1.26],[s*2,y-7,z+3.13,1.15],[s*1.64,y-12,z+2.74,.82],[s,y-13,z+2.4,.05]],scarlet)
      }
    }
    bind('head','body',0,y-r*.63,z-.7)
    surface(0,iridescent)
    const cap=cass?0x2c85c0:ost?0xb2a291:crane?ink:pea?0x0e57b6:horn?0xf1cf74:coat
    if(detail){
      const head=(X,Y,Z)=>{
        const b=abs(X),edge=.018*sin(25*Y+3*Z)+.026*sin(13*Z+X)
        if(tou||hum||king){
          const throat=Z*(tou?.78:.43)-Y-(tou?.24:.43)+edge
          let mantle=tint(cap,hum?0xa63219:white,ramp(throat*11))
          const axis=Y-Z*.12
          if(king){
            mantle=tint(mantle,0xd97530,ramp((b-.49)*7)*ramp((.28-abs(axis+.115))*17))
            mantle=tint(mantle,0xecebd9,ramp((-Z-.37)*11)*ramp((.19-abs(axis+.16))*17))
            mantle=tint(mantle,0x53c2dc,ramp((Y-.23)*6)*ramp((sin(32*Z+sin(8*X))-.32)*3))
          }
          if(hum)mantle=tint(mantle,white,ramp((b-.82)*17)*ramp((.12-abs(axis+.06))*25)*ramp((-Z+.08)*10))
          if(king||hum)mantle=tint(mantle,0x151b26,ramp((b-.49)*7)*ramp((.121-abs(axis-.086))*21))
          if(tou)mantle=tint(mantle,0xfe7720,ramp((.391-hypot(Y-.086,(Z-.36)*.68))*15)*ramp(7*(b-.57)))
          return mantle
        }
        if(peng){
          const patch=hypot((Z+.41)*2.6,(Y+.23)*1.72)
          return tint(cap,tint(0xfab626,cream,.22-Y),ramp((1.12-patch+edge)*3.8)*ramp((b-.5)*7))
        }
        if(pea||crane)return tint(cap,white,max(crane?ramp((-Z-.2)*5):0,ramp((b-.64)*9)*ramp((.19-abs(Y-.14+.13*Z)+edge)*9)))
        if(cass)return tint(cap,0x171c26,ramp((.16-abs(Y+.06-.27*Z))*10)*ramp((b-.54)*7))
        if(horn)return tint(cap,ink,ramp((.36-abs(Y-.15-Z*.18))*9)*ramp((Z+.4)*6))
        if(shoe)return tint(cap,0xb8babe,ramp((-Y+Z*.35-.25)*2.9))
        if(ost)return tint(cap,0xf8eadd,ramp((Y+.16)*2.1))
        return cap
      }
      const skull=(X,Y,Z)=>[X*(1-.084*Z-.057*Y),Y*(ost||king||crane?.81:peng?.94:.89)-.039*Z,
        Z*(ost||king||crane?1.18:1.04)-.12*Y]
      egg(0,y,z,r,r,r*1.1,cap,41,0,head,skull)
      if(!cass&&!peng)dress(y,z,r,r,r*1.1,head,9,28,ost||kiwi,true,skull)
      if(hum||tou||king)for(let j=0;j<4;j++)for(let k=-8;k<=8;k++){
        const a=k*.133+.043*sin(j*3.7)
        const grip=y-r*(.21+.153*j),size=r*(1.026-.092*j)
        plume([size*.88*sin(a),grip,z+size*cos(a)],
          [size*sin(a),grip-r*(.48+.051*cos(k*3.86)),z+size*cos(a)+.46],r*.092,
          hum?0x611e13:cream,hum?0xeb5937:white,[cos(a),0,-sin(a)],.18,true)
      }
    }else{
      egg(0,y,z,r,r,r*1.1,cap,20)
      if(mac||tou||hum||king)egg(0,y-r*.59,z+1,r*.86,r*.75,r*.9,mac?scarlet:hum?0xbd1137:white,16)
    }
    for(const s of sides){
      if(!detail&&(mac||pea||king||crane)){
        egg(s*r*.84,y,z+r*.12,r*.21,r*.43,r*.69,white,14)
        if(mac)for(let j=0;j<3;j++){
          const yy=y-1.55+j*.51
          pin([s*r*1.02,yy,z-.86],[s*r*1.02,yy+.14,z+1.96],.073,scarlet,.043)
        }
      }
      if(!detail&&peng)egg(s*r*.87,y-.59,z-1.43,1,2.72,1.96,sun,13)
      if(!detail&&(hum||king))pin([s*r*.92,y+.36,z+.63],[s*r*.86,y-.32,z-4],.7,ink,.12)
      if(!detail&&king)egg(s*r*.89,y-.6,z,1.16,1.24,2.03,amber,10)
      if(pea||shoe||king)for(let j=0;j<5;j++){
        const X=s*(.36+j*.46),top=y+r+(pea?3.3:king?.67:1.5)-j*.16,Z=z-(pea?2:6.3)-j*.31
        if(detail){
          if(pea)pin([s*.5,y+r*.64,z],[X,top,Z],.062,ink,.037)
          plume(pea?[X,top-.68,Z+.4]:[s*.5,y+r*.64,z],[X,top+.41,Z-.22],pea?.39:.59,
            pea?teal:cap,pea?blue:king?aqua:0x9babb0,[1,0,0],.37,true)
        }else{
          pin([s*.5,y+r*.64,z],[X,top,Z],.27,pea?ink:cap,.17)
          if(pea)egg(X,top,Z,.37,.84,.32,teal,8)
        }
      }
    }
    if(crane)egg(0,y+r*.73,z-.37,r*.68,.43,r*.77,0xb92023)
    if(cass){
      surface(2,2)
      sweep([[0,y+2,z,1.93,3.86],[0,y+5,z-.36,1.42,3.21],[0,y+9,z-2,.6,1.4],[0,y+10,z-3,.05]],0x684230,15)
    }
    const e=ost?.317*r:kiwi?.253*r:peng?.266*r:tou?.188*r:.207*r
    eyes(r*.881,y+.086*r,z+r*.39,e,tou?0x359dc6:ost||kiwi?0x462919:amber,tou?0x3989bc:mac?cream:ink)
    // The crest and upper and lower mandibles have independent profiles.
    const B=z+r*.52
    if(detail){
      surface(2,2)
      if(tou||horn||shoe){
        const d=tou?19:horn?16:13,w=shoe?4.16:tou?2.52:2.28,top=shoe?0xd4ad99:tou?0xffae12:0xffd876
        const hook=tou?0x20191b:shoe?0x77452b:0xc46c24
        const mid=shoe?0xba8771:tou?0xff6514:0xf0b126
        const curve=[[0,y+.18,B,w,2.08],[0,y+.48,B+d*.23,w*1.1,2.68],
          [0,y+.44,B+d*.62,w,2.32,mid],[0,y+.18,B+d*.79,w*.86,1.89,tou?hook:mid],
          [0,y-1.2,B+d,w*.32,.78,hook],[0,y-2.52,B+d-.18,.18,.23,hook],[0,y-2.86,B+d-.4,.023,.044,hook]]
        sweep(curve,top,18)
        sweep([[0,y-1.94,B,w*.92,1.14],[0,y-1.92,B+d*.24,w*.99,1.19],
          [0,y-1.97,B+d*.61,w*.84,.96],[0,y-1.91,B+d*.92,w*.39,.45,tou?hook:mid],
          [0,y-1.92,B+d*.981,.05,.093,tou?hook:mid]],shoe?0xb3927c:tou?0xd83c17:0xe8c063,14)
        if(horn)sweep([[0,y+2.3,B-2,1.79,.73,ink],[0,y+3.5,B,2.1,1.62],
          [0,y+3.88,B+3,2.03,1.81],[0,y+4.33,B+6,1.5,1.22,0xe77f12],
          [0,y+5.12,B+8,.49,.55,0xb6470f],[0,y+5.37,B+8.53,.04]],0xffc640,14)
        for(const s of sides){
          surface(-1)
          sweep([[s*w*.95,y-1.04,B+1,.11],[s*w*.956,y-1.04,B+d*.25,.12],
            [s*w*.84,y-1.13,B+d*.63,.09],[s*w*.48,y-1.61,B+d*.92,.04]],0x49291e,6)
          egg(s*w*.96,y+1.83,B+d*.22,.12,.183,.44,0x3a291b,10,-.07)
          if(tou)for(let j=0;j<17;j++){
            const f=j/17
            const p=[s*w*(.96-.078*f*f),y-1.09-.04*f,B+d*(.23+.42*f)]
            pin(p,[p[0]*1.01,p[1]-.18,p[2]-.09],.064,0xffd76a,.014)
          }
          if(shoe)for(let j=0;j<5;j++){
            const q=.125+j*.128
            sweep([[s*w*q,y+2.51-.79*q,B+d*.23,.072],[s*w*q*.91,y+2.32-.75*q,B+d*.42,.068],
              [s*w*q*.61,y+1.73-.41*q,B+d*.76,.033]],0x976842,5)
          }
        }
      }else if(pinkbird){
        const rows=[[0,y,B,1.71,1.47],[0,y-.18,B+2.72,1.52,1.23],
          [0,y-1.66,B+4.18,1.19,1.22,0x343035],[0,y-4.92,B+5.31,.91,.97,jet],
          [0,y-6,B+5.98,.12,.12,jet]]
        sweep(rows,0xffd5cb,15)
        sweep(rows.map(([x,Y,Z,w,h,c])=>[x,Y-.95,Z-.47,w*.99,h*.71,c]),0xf8bcac,13)
        for(const s of sides)sweep(rows.slice(0,4).map(([x,Y,Z,w,h])=>[s*w*.96,Y-.65,Z-.33,.074]),ink,6)
      }else{
        const d=kiwi?14:crane?12:king?15:hum?17:peng?10.6:ost?6.5:6.7
        const w=kiwi?.72:hum?.37:king?1.59:crane?1.41:pea?1.45:2.18
        const bill=kiwi?0xd2ad78:ost?0xc99172:crane?0x73876d:pea?0x745b46:ink
        const tip=kiwi?2.49:hum?.36:peng?1.39:1.06
        const line=[[0,y,B,w,w*.64],[0,y-.14,B+d*.43,w*(ost?.95:.82),w*.51],
          [0,y-tip*.53,B+d*.86,w*(ost?.79:.32),w*.224],[0,y-tip*.88,B+d*.989,w*.14,w*.104],
          [0,y-tip,B+d,.038,.036]]
        sweep(line,bill,14)
        sweep(line.slice(0,4).map(([x,Y,Z,W,H])=>[x,Y-.68*H,Z,W*.94,H*.74]),peng?0xd97f47:bill,11)
        for(const s of sides){
          surface(-1)
          sweep(line.slice(0,4).map(([x,Y,Z,W,H])=>[s*W*.935,Y-.44*H,Z,W*.046]),0x201518,5)
          if(!hum){
            const fx=kiwi?.268:.715,fy=kiwi?-.47:.32,fz=kiwi?.91:.33
            egg(s*w*fx,y+fy*(kiwi?tip:w),B+d*fz,w*.065,w*.081,w*.165,0x33231a,9,.063)
          }
          if(kiwi)for(let j=0;j<10;j++){
            const t=j/10
            const X=s*(1.23+t),Y=y+.43-.91*t,Z=B+.74
            sweep([[X,Y,Z,.037],[X+s*(.7+t),Y-.22,Z+1.37,.027],
              [X+s*(2+t),Y+(.57-t)*4,Z+3.09+.83*cos(j*3.1),.008]],0x956b4a,4)
          }
        }
      }
    }else if(mac){
      sweep([[0,y+.33,B,2.96,2.64],[0,y+.73,B+2.34,2.69,2.43],[0,y-.26,B+4.6,1.73,1.44],
        [0,y-2.75,B+5.16,.62,.79,ink],[0,y-3.62,B+4.63,.08]],cream,18)
      egg(0,y-1.58,B+1.82,2.39,1.51,2.62,ink)
    }else if(tou||horn||shoe){
      const d=tou?18:horn?15:12,w=shoe?4.12:2.3,top=shoe?bone:sun
      sweep([[0,y,B,w,2.47],[0,y+.38,B+d*.23,w*1.1,3.18],[0,y+.22,B+d*.62,w,2.62,shoe?bone:0xff9b1a],
        [0,y-.26,B+d*.85,w*.78,1.92,tou?ink:top],[0,y-1.48,B+d,w*.38,.84,tou?ink:top],
        [0,y-2.7,B+d,.1,.1,tou?ink:0x754325]],top,17)
      if(horn)sweep([[0,y+2,B-2,2,1],[0,y+4,B+1,2,1.43],[0,y+4.5,B+6,1.56,1.38],[0,y+5,B+9,.05]],0xe77f12,12)
      for(const s of sides){
        sweep([[s*w,y-.78,B+1,.13],[s*w*1.1,y-.74,B+d*.25,.14],[s*w*.96,y-.94,B+d*.63,.11],[s*w*.48,y-1.61,B+d*.92,.06]],0x67361b,6)
        bead(s*w*.86,y+2.16,B+d*.26,.31,0x713e1f)
      }
    }else if(pinkbird){
      sweep([[0,y,B,1.92,1.71],[0,y-.55,B+2.72,1.76,1.46],[0,y-2,B+4.18,1.53,1.51,ink],
        [0,y-4.92,B+5.31,1.13,1.2,jet],[0,y-6,B+5.98,.12,.12,jet]],cream,14)
    }else{
      const d=kiwi?14:crane?12:king?13:hum?15:peng?8.3:ost?5:6.7,w=kiwi?.79:hum?.42:2.18
      const tint=kiwi?bone:ost?pink:crane?0x73876d:pea?slate:ink
      sweep([[0,y,B,w,w*.71],[0,y-.26,B+d*.43,w*.83,w*.52],
        [0,y-(kiwi?1.69:.65),B+d*.86,w*.32,w*.22],[0,y-(kiwi?2.49:1),B+d,.04]],tint,12)
      if(peng||king)pin([0,y-1.1,B+1],[0,y-1,B+d*.95],.53,amber,.16)
    }
  }

  function squamate(){
    const cham=id==='chameleon',h=cham?9:5.6,bodyWidth=cham?3.78:5
    const skin=cham?0x56b77a:0x746a5d,belly=cham?0xbad8aa:0x96816a
    const dark=cham?0x164746:0x423e37
    unit=info.length/(cham?51:61)
    // Longitudinal sections narrow at the tail base and neck. A chameleon
    // has a compressed keel. A monitor has low, broad shoulders.
    const rows=res(74,117),around=res(64,102)
    const shape=t=>{
      const z=-11.8+24*t
      const radial=.47+.57*sin(PI*t)+.104*exp(-(((z-6.2)*.49)**2))
      return [z,bodyWidth*radial,(cham?6.55:4.28)*radial,h+(cham?.69:0)*sin(PI*t)-.8*(1-t)**3]
    }
    surface(0)
    rings(rows+1,around,(i,a)=>{
      const [z,w,r,y]=shape(i/rows),q=sin(a),x=cos(a)
      const fold=sin(z*7.81+3*q)*exp(-(((abs(z)-6.35)*.61)**2))
      const stripe=sin(1.51*z+1.23*q+.53*sin(6.41*q+z)+.23*sin(12*q-4*z)+.17*cos(9*z+q))
      let color=tint(skin,belly,ramp((-q-.34)*3.3))
      if(cham){
        color=tint(color,0x126f68,ramp((stripe+.41)*1.64)*ramp(2.4+3*q))
        color=tint(color,0x203e37,ramp((stripe-.57)*3)*ramp(2.4+3*q))
        color=tint(color,0x84c479,ramp((q-.75)*4))
        color=tint(color,0xe8f4de,ramp((.13-abs(q+.028-.042*sin(1.83*z)))*19))
      }else{
        color=tint(color,0x4d473f,ramp((q-.04)*2)*(.52+.21*sin(z*1.84+q*4)))
      }
      v(x*w*(1+.024*fold),y+q*r,z,color,.91+.075*q+.036*fold+.038*stripe)
    })
    surface(2)
    const n=res(32,54),m=res(18,29)
    for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
      U=k/m;V=j/n
      const [z,w,r,y]=shape(V),a=(U-.5)*1.65
      const l=pos.length/3
      v(w*sin(a),y-r*cos(a)-.15*sin(PI*U),z,belly,.83)
      if(j&&k)tri.push(l-m-2,l-m-1,l-1,l-m-1,l,l-1)
    }
    if(cham){
      surface(1)
      for(let j=0;j<28;j++){
        const t=.03+.79*j/27,[z,w,r,y]=shape(t)
        const height=.31+.061*sin(8.1*j)+.33*t
        sweep([[0,y+r-.43,z,.25,.52],[0,y+r+.12,z-.09,.19,.34],
          [0,y+r+height,z-.37,.024,.047]],j%4?0xa6d394:0x74a570,7)
      }
    }else{
      surface(1)
      // Small enlarged granular scales clustered at the nape and shoulders.
      for(const s of sides)for(let j=0;j<11;j++)for(let k=0;k<5;k++){
        const a=.34+.16*k+.023*cos(5*j+k)
        const [z,w,r,y]=shape(.55+j*.031+.016*(k%2))
        const d=.21+.048*sin(4.6*j-11*k)
        egg(s*w*sin(a),y+r*cos(a),z,d,.19,d*1.29,(j+k)%4?skin:dark,6)
      }
    }
    bind('tail','body',0,h,-8)
    surface(3)
    const tail=[]
    if(cham){
      const n=res(28,48)
      for(let i=0;i<n;i++){
        const t=i/n
        tail.push([0,mix(h,3.25,ramp(t)),-6-10*t,mix(3.14,2.59,t),mix(4.8,2.26,t),
          tint(skin,dark,ramp((sin(t*12.6)+.08)*2))])
      }
    }
    const steps=res(96,172)
    for(let i=0;i<=steps;i++){
      const t=i/steps,a=t*PI*2.29
      const y=cham?10.41-cos(a)*(7.16-5.43*t):h-4.61*t
      const z=cham?-16-sin(a)*(8-6.17*t):-7-27*t
      const w=(cham?2.53:4.25)*(1-t)**1.09+.063
      const ring=ramp((sin(t*(cham?67:31)+.43*sin(17*t))+.12)*2)
      tail.push([cham?0:4*sin(5*t)*t,y,z,w,w*.87,tint(skin,dark,(cham?.91:.41)*ring)])
    }
    sweep(tail,skin,19)
    for(const s of sides)for(const f of sides){
      const z=f*6.2,x=s*(cham?6.15:7.31),w=cham?1.17:1.83
      bind((f>0?'fore':'hind')+s,'body',3*s,h,z)
      surface(3)
      const limb=[[2.4*s,h,z,w*1.14],[x*.72,h*.83,z-f*1.2,w*1.21],
        [x,h*.69,z-f*2.2,w*.91],[x*1.04,h*.56,z-f*1.82,w*.93],
        [x*1.09,1.4,z+.93,w*.67],[x*1.1,.84,z+1.78,w*.61],[x*1.11,.66,z+2.36,w*.51,.4]]
      sweep(limb,skin,12)
      for(let j=0;j<5;j++){
        // Opposing two and three digit bundles in the climbing foot.
        const side=cham?(j<(f>0?2:3)?-.81:.81):(j-2)*.73
        const xi=x*1.11+s*(side+.16*(j-2)),zi=z+2.17
        const length=cham?1.52-.14*abs(j-2):2.84-.41*abs(j-2)
        const bend=cham?-.41*side:.19*side
        const tip=[xi+s*bend,.31,zi+length]
        surface(3)
        sweep([[x*1.1,.71,zi-.64,.38],[xi,.69,zi+.47,.32],
          [xi,.58,zi+.67*length,.246],[...tip,.19]],cham?belly:skin,7)
        surface(-1,2)
        sweep([[...tip,.19],[tip[0],.28,tip[2]+.36,.141],[tip[0]+s*bend,.041,tip[2]+.69,.019]],0x463830,6)
      }
    }
    const y=cham?11:6.5,z=10
    bind('head','body',0,y,z-3)
    surface(1)
    if(cham){
      sweep([[0,y,z-5,2.98,3.95],[0,y+.39,z-2,4.39,4.54],[0,y,z+.59,4.68,4.24],
        [0,y-.24,z+3,4.16,3.39],[0,y-.62,z+5.69,2.39,1.39],[0,y-1,z+6.19,.13,.17]],skin,22)
      sweep([[0,y+1.46,z,4.39,3.4],[0,y+3.67,z-.9,3.34,2.96],
        [0,y+5.52,z-3,.48,1.51],[0,y+5.79,z-4,.12,.25]],0x67a965,13)
      surface(2)
      sweep([[0,y-1,z-4,3.41,3.93],[0,y-2.29,z+.62,4.35,2.04],
        [0,y-2.29,z+3.52,3.61,1.29],[0,y-1.73,z+5.79,1.71,.39],[0,y-1.78,z+5.98,.22,.19]],0xc3d398,18)
      for(const s of sides){
        surface(-1)
        sweep([[4.36*s,y-1.47,z-.41,.11],[4.57*s,y-1.66,z+1.63,.096],
          [3.84*s,y-1.59,z+3.52,.085],[2.36*s,y-1.53,z+5.63,.071],
          [0,y-1.52,z+6.26,.047]],dark,6)
        egg(s*2.38,y-.04,z+5.31,.277,.18,.213,dark,9)
        // A small corneal aperture sits in a conical, independently moving lid.
        const X=s*3.91,Y=y+.86,Z=z+1.59
        bind('eye'+s,'head',X,Y,Z)
        surface(1)
        const n=res(36,62)
        rings(n+1,res(48,76),(j,a)=>{
          const t=j/n,r=(2.51-1.88*t*t)*(1+.028*sin(42*t))
          const mark=.5+.5*sin(11*a+1.47*t+sin(3*a))
          const shade=tint(0x235944,0xe3ab59,mark*t)
          v(X+s*(2.47*t-.25*r*cos(a)),Y+r*sin(a),Z+.62*t+r*cos(a),shade,.93+.069*sin(42*t))
        })
        surface(-1,1)
        egg(X+2.47*s,Y,Z+.62,.23,.71,.71,0xaf8a30,16)
        egg(X+2.64*s,Y,Z+.68,.13,.446,.453,jet,16)
        joint=rig.findIndex(p=>p.name==='head')
      }
    }else{
      const upper=[[0,y,z-4,3.49,2.19],[0,y,z+.11,4.49,2.86],[0,y-.24,z+4,3.76,2.09],
        [0,y-.42,16.84,3.24,1.51],[0,y-.38,18.27,2.52,1.36],[0,y-.65,19.27,.78,.65],[0,y-.82,19.42,.11,.13]]
      sweep(upper,skin,21)
      for(const s of sides){
        surface(1)
        sweep([[s*3.17,y+1.39,z+.08,.82],[s*3.67,y+1.76,z+1.97,.61],
          [s*3.21,y+1.53,z+3.43,.42],[s*2.94,y+.87,z+4.51,.092]],dark,9)
        surface(-1)
        egg(s*4.32,y+.41,z-.84,.16,.63,.43,dark,12,-.09)
        egg(s*2.29,y+.18,18.08,.39,.27,.37,0x2c2016,9)
        sweep([[s*4.16,y-1.17,z,.12],[s*3.61,y-1.24,14.2,.086],[s*2.88,y-1.271,17.61,.076],
          [s*1.39,y-1.35,18.8,.063],[0,y-1.29,19.14,.037]],0x2c2016,6)
        surface(-1,1)
        egg(s*3.89,y+1.09,z+1.91,.55,.57,.72,0xa78346,16)
        egg(s*4.31,y+1.12,z+2.03,.23,.37,.41,0x0e0c09,14)
      }
      bind('jaw','head',0,y-1.7,z+1)
      surface(2)
      sweep(upper.map(([X,Y,Z,W,H])=>[X,Y-2.25,Z-.21,W*.99,H*.68]),belly,17)
      surface(-1,3)
      sweep([[0,y-1.88,16,.38],[0,y-1.92,19,.32],[0,y-1.91,21,.22]],0xd79987,9)
      for(const s of sides)sweep([[0,y-1.91,21,.218],[.34*s,y-2.13,22.73,.117],[s,y-2.64,24,.031]],0xf1c7a4,7)
    }
  }

  function reptile(){
    const frog=id==='frog',cham=id==='chameleon',croco=id==='crocodile'
    const coat=frog?0x6db927:cham?0x23ad72:croco?0x5d653e:0x77654e
    const dark=cham?0x086965:croco?0x38452c:0x443b35
    const h=frog?6:cham?9:5.6
    unit=info.length/(frog?24:cham?51:croco?67:61)
    egg(0,h,0,5,frog?4:cham?7:4.38,frog?7:12,coat,19)
    egg(0,h-1.52,1,4.52,cham?5.87:3.32,frog?6.3:10.6,frog?cream:cham?0xbad243:bone,17)
    if(frog){
      for(const s of sides){
        egg(4.21*s,h,-1,.81,2.5,4.4,blue)
        for(let i=-2;i<=2;i++)pin([4.87*s,h+1.4,i*1.3],[4.94*s,h-1.51,i*1.3-.83],.39,cream,.21)
      }
    }else{
      for(const s of sides)for(let i=-5;i<=5;i++){
        const z=i*1.76,x=5*sqrt(1-z*z/144)
        if(cham){
          for(let j=-4;j<=4;j++){
            const Y=j*1.23,X=5*sqrt(max(.01,1-z*z/144-(Y/7)**2))
            egg(s*X,h+Y,z+.26*sin(j+i),.39,.81,.79,
              j===-1?cream:i%2?teal:j>1?0xb7d341:0x2cbb70,7)
          }
          pin([0,h+x*1.32,z],[0,h+x*1.63,z-.53],.62,amber)
        }else for(let j=0;j<4;j++){
          const a=.15+j*.4
          egg(s*x*sin(a),h+x*.87*cos(a),z,.78,j===0?.84:.53,.86,(i+j)%3?coat:dark,7)
        }
      }
      bind('tail','body',0,h,-8)
      const trail=[]
      for(let i=0;i<=34;i++){
        const t=i/34,a=t*PI*2.29
        const Y=cham?10.41-cos(a)*(7.16-5.43*t):h-3.9*t
        const z=cham?-16-sin(a)*(8-6.17*t):-7-(croco?32:27)*t
        const X=cham?0:4*sin(5*t)*t
        const r=3.45*(1-t)**1.14+.04
        if(cham&&i===0)trail.push([0,h,-6,3.22],[0,4.12,-12,2.92])
        trail.push([X,Y,z,r,r*.86,cham?(i%4<2?teal:coat):i%7<2?dark:coat])
        if(croco&&i%2===0)pin([X,Y+r*.7,z],[X,Y+r*1.43,z-.86],r*.32,dark)
      }
      sweep(trail,coat,12)
    }
    for(const s of sides)for(const f of sides){
      const Z=f*(frog?3:6.2),X=s*(frog?7:7.31),W=frog?2:1.73
      bind((f>0?'fore':'hind')+s,'body',3*s,h,Z)
      sweep([[3*s,h,Z,W],[X,h*.69,Z-f*2,W],[X*1.1,1.34,Z+1.1,W*.74],[X*1.12,.78,Z+2.2,.77]],coat,9)
      if(frog&&f<0)egg(6*s,4.37,Z,2.64,2.49,4.27,coat)
      for(let i=-1;i<=(frog?2:1);i++){
        const xx=X*1.12+i*1.12,zz=Z+4.38-abs(i)*.45
        pin([X*1.12,.77,Z+1.85],[xx,.39,zz],.47,frog?amber:coat,.25)
        if(frog)egg(xx,.4,zz,.68,.34,.72,0xff761e,8)
        else pin([xx,.39,zz],[xx,.09,zz+.8],.26,ink)
      }
    }
    const y=frog?9:cham?11:6.5,z=frog?5:10
    bind('head','body',0,y,z-3)
    if(frog||cham){
      egg(0,y,z,5.8,4.24,5.61,coat,18)
      egg(0,y-1.75,z+1.13,5.36,2.81,4.92,cream,16)
      if(cham)sweep([[0,y+1,z,5,4],[0,y+4,z-1,4.3,3],[0,y+6,z-3,.33,.42]],0x65ac41)
      const smile=[]
      for(let i=0;i<=16;i++){
        const a=i*PI/16
        smile.push([5.45*cos(a),y-1.14-.41*sin(a),z+1.11+4.94*sin(a),.109])
      }
      sweep(smile,ink,6,[0,1,0])
      for(const s of sides){
        const x=frog?3.68:5.08,Y=y+(frog?2.5:.98),Z=z+2.38
        bind('eye'+s,'head',s*x,Y,Z)
        bead(s*x,Y,Z,2.45,coat,14)
        bead(s*(x+.84),Y+.3,Z+1.19,1.88,frog?0xed4021:sun,14)
        egg(s*(x+1.65),Y+.31,Z+2.49,.69,1.43,.64,jet)
        bead(s*(x+1.82),Y+.88,Z+2.98,.28,white)
        bead(s*1.42,y+.47,z+5.26,.28,dark)
      }
    }else{
      const end=croco?26:19
      const curve=[[0,y,z-3,3.5,2.5],[0,y,z+1,4.51,2.8],[0,y-.21,z+4,3.72,1.92],
        [0,y-.32,end-3,2.51,1.4],[0,y-.16,end-1,2.78,1.55],[0,y-.26,end,.1,.17]]
      sweep(curve,coat,16)
      for(const s of sides){
        bead(s*2.93,y+1.98,z+2,1.85,dark,12)
        egg(s*3.69,y+2.28,z+2.86,1,.78,1,sun)
        egg(s*4.14,y+2.22,z+3.33,.61,.69,.61,jet)
        bead(s*4.37,y+2.55,z+3.78,.18,cream)
        egg(s*1.29,y+1.16,end-1.82,.52,.22,.78,ink)
        if(croco)for(let i=0;i<12;i++){
          const Z=z+3+i*.96,X=s*(3.39-i*.091)
          pin([X,y-1.14,Z],[X,y-2.43-(i%3===0?.6:0),Z+.15],.35,cream)
        }
      }
      bind('jaw','head',0,y-1.7,z+1)
      sweep(curve.map(([X,Y,Z,W,H])=>[X,Y-2.42,Z,W*.98,H*.61]),0xb99d74,14)
      if(!croco)for(const s of sides)sweep([[0,y-2,end-2,.32],[0,y-2,end+2,.26],[s,y-2.52,end+5,.06]],0xf7b7a5)
    }
  }

  function skimmer(){
    unit=info.length/47
    const h=5,bronze=0x643328,copper=0xbe4620
    // Ten closely fitted abdominal tergites with thickened leading rims.
    const stops=[0,.83,2.24,4.37,6.81,9.26,11.71,13.92,15.46,16.53,17.16]
    const width=[.89,1.11,1.19,1.14,1.19,1.16,1.01,.91,.8,.65,.41]
    surface(0)
    for(let j=0;j<10;j++){
      const n=res(10,17)
      rings(n+1,res(26,42),(k,a)=>{
        const f=k/n,d=mix(stops[j],stops[j+1],f),e=exp(-(((f-.18)*11)**2))
        const r=mix(width[j],width[j+1],f)*(.959+.066*e+.043*sin(PI*f))
        const stripe=ramp((sin(a)-.89)*17)*(.46+.28*cos(PI*f))
        v(r*cos(a),h+.91*r*sin(a)-.0016*d*d,1.91-d,
          tint(0xdf4721,bronze,stripe),.81+.14*sin(a)+.048*e)
      })
    }
    surface(3,4)
    egg(0,h,3.27,1.62,1.88,2.46,copper,19,.16,
      (x,y,z)=>tint(0xbf351d,0xf69a3a,ramp((sin(y*12+z*6)-.49)*2)*abs(x)))
    egg(0,h+.18,5.69,1.18,1.18,1.24,0xae2c20,16)
    egg(0,h-.27,7.19,1.12,.78,.69,0xd53d17,14,.17)
    for(const s of sides){
      surface(2,1)
      egg(s*.94,h+.68,6.47,1.21,1.25,1.12,0x911528,22,.17,
        (x,y,z)=>tint(0xcc5139,0x781228,ramp(1.31*y+.46)))
      surface(-1,2)
      sweep([[s*.32,h+1.16,7.16,.073],[s*.49,h+1.68,7.47,.047],
        [s*.73,h+2.17,7.79,.013]],bronze,6)
      pin([s*.21,h-.36,-15.1],[s*.47,h-.28,-16.22],.158,0x502b1d)
      for(let j=0;j<3;j++){
        const z=2.21+j*1.32
        const knee=[s*(2.86-.35*j),h-1.91,z-1.67+.61*j]
        const ankle=[s*(3.37-.52*j),h-3.91+.47*j,z+.66]
        sweep([[s*.67,h-.87,z,.26],[s*1.46,h-1.44,z-.22,.193],
          [...knee,.16],[...ankle,.108],[s*(2.81-.52*j),ankle[1]-.14,z+1.28,.062],
          [s*(2.39-.51*j),ankle[1],z+1.46,.024]],0x381b15,8)
        for(let k=1;k<=7;k++){
          const a=pt(knee,ankle,k/8)
          pin(a,[a[0]-.17*s,a[1]-.14,a[2]+.31],.039,ink,.008,4)
        }
      }
      bind('wing'+s,'body',0,h+.82,1)
      for(const f of sides){
        const hind=f<0
        const wing=(u,v)=>{
          const half=(hind?2.27:1.72)*sin(PI*u)**.44*(hind?1.1-.19*u:.72+.48*u)
          const chord=(hind?2.26:4.32)+u*(hind?-5.3:1.87)+.48*sin(PI*u)
          const rib=.062*cos(34*v+u*4.2)*sin(PI*u)
          return [s*(.88+(hind?20.41:22.19)*u),h+1.31+u*1.42+.27*v*v+.44*sin(PI*u)+rib,
            chord+v*half+.21*sin(9*u)*v*v]
        }
        surface(1,5)
        const n=res(74,113),m=res(24,42)
        for(let j=0;j<=n;j++)for(let k=0;k<=m;k++){
          U=j/n;V=k/m
          const l=pos.length/3
          v(...wing(U,V*2-1),tint(0xd58b2e,0xfff6e5,ramp(U*(hind?4.8:9))))
          if(j&&k)tri.push(l-m-2,l-m-1,l-1,l-m-1,l,l-1)
        }
        surface(-1,2)
        // Costa, radial veins, median, cubital fork and crossveins.
        const edge=res(36,58)
        for(let j=0;j<=8;j++){
          const path=[]
          for(let k=0;k<=edge;k++){
            const u=k/edge,w=-1+j/4,outer=j===8||j===0
            const t=outer?w:w*(.35+.65*u)+.33*(1-u)
            path.push([...wing(u,t),outer?.033:.028-.013*u])
          }
          sweep(path,j===8?copper:bronze,5,[0,0,1])
        }
        for(let j=0;j<24;j++){
          const u=.06+.0359*j,w=.17+.067*cos(13*j)
          pin(wing(u,.68),wing(u+.009,1),.016,bronze,.014,4)
          pin(wing(u,-.68),wing(u+w*.2,-1),.014,bronze,.011,4)
        }
        sweep([[...wing(.802,.89),.06],[...wing(.841,.89),.13],[...wing(.892,.91),.074]],0x9e4a22,6)
      }
      joint=0
    }
  }

  function insect(){
    const bluewing=id==='morpho'
    unit=info.length/(bluewing?41:47)
    const h=5
    for(let i=0;i<(bluewing?11:16);i++){
      const d=i<4?1.55:bluewing?.92:.64
      egg(0,h,5-i*1.21,d,d,1.27,bluewing?ink:i%3?scarlet:0xb62b16,10)
    }
    for(const s of sides){
      bead(s,h+.3,6.5,1.1,bluewing?slate:0x7a1a25,12)
      bead(s*1.43,h+1.06,7,.19,white)
      if(bluewing){
        sweep([[0,h,6,.17],[s*1.7,h+2,8,.13],[s*3,h+2.81,12,.09]],jet,6)
        bead(s*3,h+2.81,12,.23,jet)
      }
      for(let i=0;i<3;i++)sweep([[0,h,1+i,.22],[s*2.1,h-1,3*i-1,.14],[s*3.42,.18,4*i-2,.09]],ink,6)
      bind('wing'+s,'body',0,h+.82,1)
      for(const f of sides){
        const span=bluewing?(f>0?19:14):22
        const base=f>0?3:.12
        const pt=(u,v)=>{
          const w=bluewing?6.49:1.78
          const center=base+f*(bluewing?(f>0?5:8):2)*u
          const curve=sin(PI*u)**.51*(.32+1.42*u)*w
          return [s*(.5+span*u),h+.81+u*1.77+v*v*.45+sin(PI*u)*.64,
            center+v*curve*(1+.034*sin(31*u))]
        }
        for(let i=0;i<=29;i++)for(let j=0;j<=16;j++){
          const u=i/29,k=j/8-1
          const edge=abs(k)>.85||i>25||i<3
          const col=bluewing?edge?ink:abs(k)>.61||i>23?indigo:j%4===0?blue:i<18?0x168bea:0x56c8ff:
            edge?0xa85a31:(i+j)%3?0xb4cfca:0x94bfc2
          const index=pos.length/3
          v(...pt(u,k),col)
          if(i&&j)tri.push(index-18,index-17,index,index-18,index,index-1)
        }
        for(let j=-4;j<=4;j++){
          const curve=[]
          for(let i=0;i<=12;i++){
            const p=pt(.11+.83*i/12,j/4*(.37+.63*i/12))
            curve.push([...p,.042])
          }
          sweep(curve,bluewing?indigo:0x854634,5,[0,0,1])
          if(bluewing&&j%2===0){
            const [X,Y,Z]=pt(.93,j/5)
            egg(X,Y,Z,.46,.27,.63,cream,8)
          }
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  for(const [key,values,n,Format=Float32Array] of [['position',pos,3],['color',rgb,3],
      ['skinIndex',indices,4,Uint16Array],['skinWeight',weights,4]]){
    geometry.setAttribute(key,new T.BufferAttribute(new Format(values),n))
  }
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  if(detail){
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2))
    geometry.setAttribute('tissue',new T.BufferAttribute(new Float32Array(tissues),1))
    // Identical seam positions share the normal, retaining their two UVs.
    const normal=geometry.attributes.normal
    const a=new T.Vector3(),b=new T.Vector3()
    for(const [left,right] of seams){
      a.fromBufferAttribute(normal,left).add(b.fromBufferAttribute(normal,right)).normalize()
      normal.setXYZ(left,a.x,a.y,a.z)
      normal.setXYZ(right,a.x,a.y,a.z)
    }
    return {geometry,...tissue(T,id,quality,geometry),rig,unit,refs:0}
  }
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68})
  return {geometry,material,rig,unit,refs:0}
}

export function aviary(T,id,quality=1){
  const info=aviaryList.find(row=>row.id===id)
  if(!info)throw RangeError('Unknown wildlife species '+id)
  if(!cache.has(T))cache.set(T,new Map())
  const store=cache.get(T)
  const key=id+quality
  if(!store.has(key))store.set(key,build(T,info,quality))
  const data=store.get(key)
  data.refs++
  const {geometry,material,unit,rig}=data
  const root=new T.Group(),mesh=new T.SkinnedMesh(geometry,material)
  mesh.castShadow=mesh.receiveShadow=true
  root.name=info.name
  root.add(mesh)
  const joints={},order=[]
  for(const {name,parent,x,y,z} of rig){
    const bone=new T.Bone(),p=rig.find(j=>j.name===parent)
    bone.name=name
    bone.position.set((x-(p?.x||0))*unit,(y-(p?.y||0))*unit,(z-(p?.z||0))*unit)
    joints[name]=bone
    order.push(bone)
    ;(joints[parent]||mesh).add(bone)
  }
  mesh.bind(new T.Skeleton(order))
  mesh.boundingSphere=geometry.boundingSphere.clone()
  mesh.boundingSphere.radius*=1.45
  const air=info.type==='air',frog=id==='frog',fly=id==='dragonfly',hum=id==='hummingbird',
    bluewing=id==='morpho',pea=id==='peacock',peng=id==='penguin',cham=id==='chameleon'
  const phase=(data.refs*2.39996)%tau
  let moving=0,live=true
  function update(dt,time,mode){
    if(!live)return
    const t=time+phase
    moving+=((mode==='move'?1:0)-moving)*(1-exp(-min(.15,max(0,dt))*12))
    const stride=t*(cham?3.6:peng?9:frog?6.8:6.5),sway=sin(stride)*moving
    const beat=t*(hum?46:fly?39:bluewing?11:13)
    const leap=frog?max(0,sin(stride))*moving:0
    joints.body.position.y=unit*(air?.68*sin(t*3)+.41*cos(beat):frog?leap*6.43:.42*sway*sway)
    joints.body.rotation.z=sway*(peng?.113:.024)
    if(joints.head)joints.head.rotation.set(.063*sin(2.6*t)-leap*.26,.154*cos(t*1.48),.038*sin(2.35*t))
    if(joints.tail)joints.tail.rotation.y=(cham?.07:pea?.056:.17)*sin(2*t)+sway*(cham||pea?.04:.19)
    if(joints.jaw){
      const breath=1+sin(t*1.44)
      joints.jaw.rotation.x=id==='crocodile'?.001+(.0015+moving*.032)*breath:.04+.11*breath
    }
    for(const s of sides){
      const wing=joints['wing'+s],leg=joints['leg'+s],eye=joints['eye'+s]
      if(wing)wing.rotation.z=s*(air?(fly?.15:bluewing?.63:.27)+(fly?.25:.57)*sin(beat):
        peng?.105+.26*sway:.023*sin(t*2))
      if(leg)leg.rotation.x=air?.19*sin(3*t):s*sway*(peng?.17:.35)
      if(eye)eye.rotation.y=.17*sin(t*1.51+s)
      const fore=joints['fore'+s],hind=joints['hind'+s]
      if(fore){
        fore.rotation.x=.32*s*sway
        // The tree frog has one joint per folded hind limb. Keep its
        // shank below the back during the hop instead of flipping it up.
        hind.rotation.x=frog?-.09*s*sway+leap*.28:-.31*s*sway+leap*.92
        fore.rotation.y=-.29*sway
        hind.rotation.y=.27*sway
      }
    }
    if(id==='macaw')flexAra(joints,beat)
    if(bluewing)flexPeleides(joints,beat)
  }
  function dispose(){
    if(!live)return
    live=false
    root.removeFromParent()
    mesh.skeleton.dispose()
    if(--data.refs===0){
      geometry.dispose()
      if(data.release)data.release()
      else material.dispose()
      store.delete(key)
    }
  }
  return {root,update,dispose,ready:data.ready}
}

