// Agalychnis callidryas. Original lofts, tissue profiles and pigmentation.
// Native atlas samples from Brian Gratwicke. Gieschenp provided a pose reference.
// Brian Gratwicke (CC BY 2.0) https://www.flickr.com/photos/briangratwicke/5414960070/
// Gieschenp (public domain) https://commons.wikimedia.org/wiki/File:Agalychnis_callidryas.JPG
const {sin,cos,PI,max,min,sqrt,hypot,abs,exp}=Math, tau=2*PI
const mix=(a,b,t)=>a+(b-a)*t
function smooth(x,a,b){
  const t=max(0,min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const bell=(x,w)=>exp(-x*x/(w*w))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
function normal(a){
  const d=hypot(...a)||1
  return a.map(n=>n/d)
}
function sample(path,t){
  const j=min(path.length-2,Math.floor(t)),u=t-j
  const prev=path[max(0,j-1)],a=path[j],b=path[j+1],next=path[min(path.length-1,j+2)]
  return a.map((v,k)=>v+.5*u*(b[k]-prev[k]+u*(2*prev[k]-5*v+4*b[k]-next[k]+u*(3*(v-b[k])+next[k]-prev[k]))))
}

export function agalychnis(T,info,quality=1){
  const q=quality>=2?2:quality>0?1:0,unit=info.length/24
  const detail=(low,high,master)=>[low,high,master][q]
  const rig=[{name:'body',parent:null,x:0,y:0,z:0}]
  for(const s of [-1,1]){
    rig.push({name:'hind'+s,parent:'body',x:3*s,y:6,z:-3},
             {name:'fore'+s,parent:'body',x:3*s,y:6,z:3})
  }
  rig.push({name:'head',parent:'body',x:0,y:9,z:2})
  for(const s of [-1,1])rig.push({name:'eye'+s,parent:'head',x:3.22*s,y:8.94,z:6.56})
  const bones=Object.fromEntries(rig.map((b,i)=>[b.name,i]))
  const p=[],rgb=[],tex=[],skin=[],mass=[],tissue=[],tri=[],welds=[],spherical=[]
  const palette=new Map()
  const color=c=>{
    if(typeof c!=='number')return c
    if(!palette.has(c)){
      const t=new T.Color(c)
      palette.set(c,[t.r,t.g,t.b])
    }
    return palette.get(c)
  }
  const blend=(a,b,t)=>{
    const x=color(a),y=color(b)
    return [mix(x[0],y[0],t),mix(x[1],y[1],t),mix(x[2],y[2],t)]
  }
  const leaf=0x92af44,deep=0x586923,lime=0x98c442,lip=0xf6da68,orange=0xf78618
  const back=0,limbs=1,belly=2,face=3
  let joint=bones.body
  function vertex(point,c,patch,u,v,k=1,wet=0,influence=1){
    const tint=color(c)
    rgb.push(k*tint[0],k*tint[1],k*tint[2])
    p.push(point[0]*unit,point[1]*unit,point[2]*unit)
    tissue.push(wet)
    if(wet===1)tex.push(u/4096,(2048+v)/4096)
    else if(wet===3)tex.push(.999,.999)
    else tex.push((patch%2)*.5+.009+.482*u,(patch>>1)*.5+.009+.482*(patch===belly?.34+.66*v:v))
    skin.push(joint,0,0,0)
    mass.push(influence,1-influence,0,0)
  }
  // Duplicate the atlas seams, weld their normals after the final skin build.
  function grid(m,n,point,wrap=false,reverse=false){
    const first=p.length/3
    for(let i=0;i<=m;i++){
      const row=p.length/3
      for(let j=0;j<=n;j++){
        point(i/m,j/n,i,j)
        if(i&&j){
          const a=row+j,b=a-1,c=a-n-1,d=c-1
          if(reverse)tri.push(d,b,c,c,b,a)
          else tri.push(d,c,b,c,a,b)
        }
      }
      if(wrap)welds.push([row,row+n])
    }
    return first
  }

  // Sagittal sections from the sacrum to the tip of the nose.
  // z, breadth, lateral seam (the upper lip at the snout), roof, floor.
  const spine=[
    [-9.22,.02,2.64,2.68,2.60],[-8.94,1.18,2.52,3.35,1.91],
    [-7.87,2.08,2.37,4.02,1.28],[-6.21,2.74,2.18,4.60,.82],
    [-4.48,3.16,2.13,4.98,.57],[-2.55,3.45,2.33,5.48,.61],
    [-.67,3.66,2.93,5.99,.88],[1.16,3.64,3.72,6.53,1.57],
    [2.56,3.63,4.61,7.18,2.57],[3.63,3.85,5.18,7.76,3.31],
    [4.72,4.09,5.66,8.19,4.12],[5.96,4.11,6.18,8.78,4.97],
    [7.03,3.84,6.67,9.17,5.51],[8.23,3.21,7.05,9.24,6.06],
    [9.21,2.37,7.31,8.99,6.49],[9.92,1.36,7.52,8.54,6.99],
    [10.23,.69,7.62,8.19,7.32],[10.36,.014,7.69,7.72,7.66]
  ]
  // Throat folds run in arcs between the two lower jaws. Each terminates
  // just before the arm socket, with a narrower satellite crease.
  function throat(x,z){
    const fold=z-4.15+.077*x*x-.061*cos(1.58*x)
    return .111*bell(fold,.161)-.074*bell(fold+.23,.232)
      +.065*bell(fold+.628,.124)*bell(x,2.81)
      +.044*bell(fold-.683,.098)*bell(x,1.76)
  }
  const headWeight=z=>smooth(z,1.04,4.62)
  const bars=[[-6.55,.21,1.15],[-5.01,.21,.91],[-3.31,.32,1.41],[-1.64,.24,1.5],[-.15,.35,1.55],[1.2,.18,1.15]]
  function dorsum(x,y,z,u){
    const side=x>0?1:-1,f=min(u,1-u)
    const flank=smooth(z,-8.1,-6.92)*smooth(z,2.97,1.49)
    const pearl=.11*sin(3.97*z+.92*x+.57*sin(2.8*x))*sin(2.7*x-z)+.098*sin(7.9*z-3.7*x)*sin(3.1*x+2.4*y)
    const pigment=.41+.24*sin(.67*z+.61*x)+.14*sin(.49*z-1.32*x)+.15*bell(z-7,2)+pearl
    let c=blend(0x637d26,0x98b83f,pigment)
    c=blend(c,deep,.31*bell(z-6,2.9)*bell(abs(x)-3.49,1.34))
    if(flank>0){
      const boundary=.167+.021*sin(.67*z+.2*side)+.008*sin(2.61*z)
      const mask=flank*smooth(f,boundary,boundary-.022)
      let mark=blend(0x253b52,0x497694,.19+.65*bell(f-.091,.084))
      for(const [base,width,height] of bars){
        const dx=z-base-f*5.43+.12*sin(f*26+base)+side*.083*sin(2.3*base)
        const span=width*(.66+.52*sin(15*f+.61*base))
        const stripe=smooth(abs(dx),span+.112,span-.098)*smooth(f,.138*height,.094*height)
        mark=blend(mark,0xf2cd45,stripe)
      }
      c=blend(c,mark,mask)
      c=blend(c,lime,.53*flank*bell(f-boundary,.017))
    }
    if(z>3.8){
      const rim=smooth(z,3.8,5.44)
      c=blend(c,0xc3cf45,.87*rim*bell(f,.021))
      c=blend(c,0x283719,.97*rim*bell(f,.0041))
    }
    // Flattened iridophore flecks follow the back, never the throat.
    for(const [cx,cz,r] of [[-1.8,-2.64,.367],[1.39,-5.01,.147],[2.21,.53,.176],[-.31,-6.13,.104]]){
      if(abs(z-cz)<.69)c=blend(c,0xf8e590,smooth(hypot(x-cx,(z-cz)*.74),r,r*.62))
    }
    return c
  }


  // A single continuous dermis runs from sacrum through the limbs, head,
  // and orbital ridges. Blend the volumes before meshing so articulations
  // have a real fold, with shared positions and weights across UV islands.
  const step=detail(.28,.155,.091)
  const side=Math.ceil(7.8/step),X=2*side+1,Y=Math.ceil(11.8/step)+3,Z=Math.ceil(21.7/step)
  const plane=X*Y,count=plane*Z
  const field=new Float32Array(count).fill(3)
  const zone=new Uint8Array(count)
  const profile=[]
  const union=(a,b,r)=>min(a,b)-max(0,r-abs(a-b))**2/(4*r)
  const intersection=(a,b,r)=>-union(-a,-b,r)
  const radius=1.565,pitch=.128,yaw=.86
  function section(z){
    let l=0,h=17
    for(let n=0;n<13;n++){
      const j=(l+h)/2
      if(sample(spine,j)[0]<z)l=j
      else h=j
    }
    return sample(spine,l)
  }
  const xx=i=>(i-side)*step,yy=j=>(j-3)*step,zz=k=>k*step-10.52
  const sx=sin(yaw)*cos(pitch),sy=sin(pitch),sz=cos(yaw)*cos(pitch)
  for(let k=0;k<Z;k++){
    const z=zz(k),row=profile[k]=section(z)
    const [,w,seam,roof,floor]=row
    if(z<-9.23||z>10.361)continue
    const eyeRange=z>3.96&&z<9.31
    for(let i=side;i<X;i++){
      const x=xx(i)
      if(x>5.7)continue
      const bridge=.22*bell(x-1.28,.43)*bell(z-8.92,.62)
      const ridge=1.19*bell(z-6.18,2.22)*bell(x-2.77,1.28)
      const nare=sqrt(((x-1.16)*1.04)**2+((z-9.04)*1.22)**2)
      const up=roof-seam+bridge+ridge+.186*bell(nare-.225,.121)-.36*bell(nare,.145)
      const down=seam-floor+.369*bell(z-5.42,1.75)-throat(x,z)
      const ex=x-3.22,ez=z-6.56
      const ring=(1.12*(z-4.27))**2
      for(let j=1;j<Y-1;j++){
        const y=yy(j),dy=y-seam
        const h=dy>0?up:down
        let d=(sqrt((x/w)**2+(dy/h)**2)-1)*min(w,h)
        if(eyeRange&&x>.61&&y>6.01){
          const ey=y-8.94,depth=ex*sx+ey*sy+ez*sz
          const r2=ex*ex+ey*ey+ez*ez
          const orb=sqrt(r2)-1.775
          const off=sqrt(max(0,r2-depth*depth))
          const rim=depth-(.558+.158*(ey/1.7)**2+.032*ex-.02*ez)
          d=union(d,orb,.695)
          // Sculpt out the palpebral opening and a narrow lower crease.
          d=intersection(d,union(rim,1.693-off,.16),.107)
          if(ey<-.31){
            const lower=smooth(-ey,.31,1.24)*bell(depth-.18,.67)
            d+=lower*(.094*bell(off-1.99,.133)-.115*bell(off-1.799,.164))
          }
        }
        if(x>3&&ring<1.4&&y>5.7){
          const t=sqrt(ring+(y-6.64-.12*(z-4.27))**2)
          d+=.068*bell(t,.394)-.084*bell(t-.512,.121)
          d+=.064*bell(y-6.1-.35*(z-4.12),.127)*bell(z-4.39,.86)
        }
        if(z>3.24&&abs(dy)<.52){
          d+=.072*bell(dy-.017,.08)-.063*bell(dy+.163,.113)-.036*bell(dy-.194,.144)
        }
        const idx=j*X+k*plane
        field[idx+i]=field[idx+2*side-i]=d
      }
    }
  }

  // Local raster of the tapering muscle paths. Adjacent volumes share a
  // compact blend near the stifle, hock and wrist, leaving a deep knee fold.
  function muscle(path,id,r){
    const segments=(path.length-1)*3
    let a=path[0]
    for(let t=1;t<=segments;t++){
      const b=sample(path,t/3),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
      const scale=(a[4]+b[4])*.5,den=dx*dx+dy*dy/(scale*scale)+dz*dz
      const pad=max(a[3],b[3])+.8
      const low=max(side,Math.floor((min(a[0],b[0])-pad)/step)+side)
      const high=min(X-1,Math.ceil((max(a[0],b[0])+pad)/step)+side)
      for(let k=max(0,Math.floor((min(a[2],b[2])+10.52-pad)/step));k<Z&&zz(k)<max(a[2],b[2])+pad;k++){
        for(let j=max(0,Math.floor((min(a[1],b[1])-pad)/step)+3);j<Y&&yy(j)<max(a[1],b[1])+pad;j++){
          const y=yy(j)-a[1],z=zz(k)-a[2]
          for(let i=low;i<=high;i++){
            const x=xx(i)-a[0],u=max(0,min(1,(x*dx+y*dy/(scale*scale)+z*dz)/den))
            const distance=sqrt((x-u*dx)**2+((y-u*dy)/scale)**2+(z-u*dz)**2)-mix(a[3],b[3],u)
            const key=i+j*X+k*plane
            const previous=field[key],blend=zone[key]===id?.063:r
            if(distance>previous+blend)continue
            const other=key-2*(i-side)
            const d=union(previous,distance,blend)
            field[key]=field[other]=d
            if(distance<previous){
              zone[key]=zone[other]=id
            }
          }
        }
      }
      a=b
    }
  }
  muscle([[1.48,2.94,-7.8,.77,.95],[2.61,2.68,-7.27,1.25,1.04],[3.64,2.37,-5.98,1.38,1.04],
    [4.36,2.25,-4.11,1.37,1.11],[5.07,2.34,-2.49,1.21,1.07],[5.61,2.61,-1.78,.96,.95]],1,.24)
  muscle([[5.55,2.64,-1.64,.92,.94],[5.94,2.97,-2.24,1.08,.98],[6.25,3.3,-3.33,1.16,.99],
    [6.18,3.85,-5.25,1.16,1],[5.75,4.13,-7,1.03,.95],[5.3,3.96,-8.11,.83,.97],[5.1,3.59,-8.81,.72,.91]],2,.126)
  muscle([[5.09,3.74,-8.66,.71,.94],[4.98,3.09,-9,.79,.974],[5.19,2.03,-8.46,.8,.923],
    [5.72,1.25,-7.48,.85,.91],[6.12,.82,-6.27,.645,.83],[6.36,.51,-5.35,.64,.64],[6.42,.39,-4.86,.68,.49]],3,.178)
  muscle([[2.29,4.77,2.76,.89,.97],[3.24,4.26,2.67,1.01,.95],[4.15,3.47,2.26,.89,.94],
    [5.22,2.63,1.21,.7,1],[5.97,2.07,.58,.636,.993],[6.24,1.92,.41,.6,.95]],4,.56)
  muscle([[6.24,1.92,.41,.642,.95],[6.13,1.77,1.39,.906,.945],[5.96,1.31,2.48,.866,.926],
    [5.89,.87,3.61,.65,.91],[5.82,.6,4.36,.54,.86],[5.82,.41,4.95,.75,.483],[5.86,.36,5.23,.659,.423]],5,.184)

  // Short folds gather on the inside of each bent joint.
  function crease(t){return .102*bell(t,.129)-.057*bell(t-.186,.18)+.058*bell(t-.454,.097)}
  function flexure(x,y,z){
    if(x<2.98)return 0
    if(z< -7.1)return bell(y-3.35,.72)*crease(z+8.38+.44*(y-3)+.14*(x-5))
    if(z< -.75&&z> -3.7)return bell(x-5.56,1.02)*bell(y-2.67,.58)*crease(z+2.43+.37*(x-5.5)-.29*(y-2.44))
    if(z>-.42&&z<2.18)return bell(x-5.78,.99)*bell(y-2.26,.61)*crease(z-.99-.53*(x-5.58)-.37*(y-2.03))
    if(z>3.45&&z<5.41)return bell(x-5.8,.74)*bell(y-1.05,.54)*crease(z-4.13+.27*(x-5.94))
    if(z>=2.18&&z<3.47)return bell(y-4.08,.92)*bell(x-3.52,.672)*crease(z-2.72+.23*(y-4.08)-.32*(x-3.51))
    return 0
  }
  for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=side;i<X;i++){
    const key=k*plane+j*X+i
    if(abs(field[key])>.34||!zone[key])continue
    const hollow=flexure(xx(i),yy(j),zz(k))
    field[key]+=hollow
    field[key-2*(i-side)]+=hollow
  }
  const ids=new Int32Array(count),dirs=[1,X,plane],offsets=[0,1,X,X+1,plane,plane+1,plane+X,plane+X+1]
  const coords=[],area=[],rigs=[],tints=[],smoothNormals=[]
  const faceIds=[]
  function identify(x,y,z,index,k){
    const s=x>0?1:-1,A=abs(x),part=zone[index]
    const f=max(0,min(1,(z-zz(k))/step))
    const seam=mix(profile[k][2],profile[k+1][2],f),roof=mix(profile[k][3],profile[k+1][3],f)
    const dy=y-seam
    let tile=dy<0?belly:z>2.48?face:back
    let joint=bones.head,influence=headWeight(z)
    let c=dorsum(x,y,z,max(0,Math.asin(min(1,max(0,dy/(roof-seam))))/PI))
    const lipzone=smooth(z,2.96,4.34)
    const underside=blend(0xffebc2,0xf5a451,.131+.51*bell(x,3.55)*bell(z-5.12,3.05)+.72*throat(A,z))
    c=blend(c,underside,smooth(dy,.057,-.167))
    c=blend(c,lip,lipzone*.98*bell(dy+.16,.198))
    c=blend(c,0xc6df47,.84*lipzone*bell(dy-.174,.291))
    if(z>3.44&&y>5.75){
      const ex=A-3.22,ey=y-8.94,ez=z-6.56
      const depth=ex*sx+ey*sy+ez*sz
      const dist=hypot(ex,ey,ez)
      const fold=bell(dist-1.703,.185)*smooth(depth,-.109,.528)
      c=blend(c,ey>0?0x647e2c:0xc8d443,fold)
      c=blend(c,0x392b19,fold*smooth(depth,.419,.678))
      c=blend(c,0x364420,.48*bell(dist-2.024,.12)*bell(ey+1.56,.563))
      const ear=hypot((z-4.27)*1.12,y-6.64-.12*(z-4.27))
      c=blend(c,0x61613b,.93*smooth(ear,.61,.39))
      c=blend(c,0x95ad38,.45*bell(ear-.575,.088))
      const nostril=y>8.01?hypot((A-1.16)*1.04,(z-9.04)*1.22):2
      c=blend(c,0xbed043,.76*bell(nostril-.218,.078))
      c=blend(c,0x42351a,smooth(nostril,.235,.107))
    }
    if(part){
      tile=limbs
      joint=bones[(part<=3?'hind':'fore')+s]
      influence=part===1?smooth(A,1.58,3.823):part===4?smooth(A,2.28,4.73):1
      let pigment
      if(part===1) pigment=blend(blend(leaf,0x284775,smooth(y,3.16,2.42)),0xeeb944,smooth(y,2.01,1.12))
      if(part===2) pigment=blend(0x91ab47,deep,.14+.21*bell(z+2.69,2.51))
      if(part===3) pigment=blend(leaf,orange,max(smooth(z,-6.23,-4.91),smooth(y,1.09,.32)))
      if(part===4) pigment=blend(0xf89d33,0xffc35b,.34+.41*bell(y-3.45,.99))
      if(part===5){
        const outward=(A-5.89)*.899+.473*(y-1.11)
        pigment=blend(blend(leaf,0xd5ce55,smooth(outward,.104,-.33)),orange,
          max(smooth(outward,-.1,-.58),smooth(z,3.47,4.69)))
      }
      c=blend(c,blend(pigment,0x563819,max(0,flexure(A,y,z))*2.46),influence)
    }
    coords.push([x,y,z]);area.push(tile)
    const weights=[0,0,0,0,0,0]
    weights[joint]=influence;weights[0]=1-influence
    rigs.push(weights);tints.push([...c])
  }
  // Dual surface extraction. One area-weighted normal is shared across
  // atlas seams. Adjacent voxels supply each quad's four corner points.
  for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){
    const key=i+j*X+k*plane,v=field[key],inside=v<0
    let mixed=false
    for(let n=1;n<8;n++)if((field[key+offsets[n]]<0)!==inside){mixed=true;break}
    if(!mixed)continue
    let x=0,y=0,z=0,hits=0,best=key
    for(let a=0;a<8;a++){
      const node=key+offsets[a],d=field[node]
      if(abs(field[best])>abs(d))best=node
      for(let l=0;l<3;l++){
        if(a&(1<<l))continue
        const other=field[node+dirs[l]]
        if((d<0)===(other<0))continue
        const t=d/(d-other)
        x+=(a&1)+(l===0?t:0);y+=((a>>1)&1)+(l===1?t:0);z+=((a>>2)&1)+(l===2?t:0)
        hits++
      }
    }
    const current=coords.length
    ids[key]=current
    identify(xx(i+x/hits),yy(j+y/hits),zz(k+z/hits),best,k)
    for(let l=0;l<3;l++){
      if((field[key+dirs[l]]<0)===inside)continue
      const a=dirs[(l+1)%3],b=dirs[(l+2)%3]
      const B=ids[key-a],C=ids[key-a-b],D=ids[key-b]
      if(inside)faceIds.push(current,B,C,current,C,D)
      else faceIds.push(current,D,C,current,C,B)
    }
  }
  // Smooth sampling error, preserving the subtler lip and lid creases.
  const size=coords.length
  const accum=Array.from({length:size},()=>[0,0,0,0])
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<faceIds.length;i++){
      const a=faceIds[i],b=faceIds[i%3===2?i-2:i+1]
      const v=accum[a]
      for(let j=0;j<3;j++)v[j]+=coords[b][j]
      v[3]++
    }
    for(let i=0;i<size;i++){
      const v=accum[i],a=coords[i]
      const f=a[2]>3?.32:.5
      for(let j=0;j<3;j++)a[j]=mix(a[j],v[j]/max(1,v[3]),f)
      v.fill(0)
    }
  }
  // Diffuse skin influences along connected edges. A point at the
  // shoulder can follow the neck, torso and humerus at the same time.
  function relax(values,channels,n,factor){
    const buffer=new Float32Array(size*channels),count=new Uint8Array(size)
    for(let pass=0;pass<n;pass++){
      buffer.fill(0)
      for(let i=0;i<faceIds.length;i++){
        const a=faceIds[i],b=faceIds[i%3===2?i-2:i+1]
        if(!pass)count[a]++
        for(let k=0;k<channels;k++)buffer[a*channels+k]+=values[b][k]
      }
      for(let i=0;i<size;i++)for(let k=0;k<channels;k++){
        values[i][k]=mix(values[i][k],buffer[i*channels+k]/max(1,count[i]),factor)
      }
    }
  }
  relax(rigs,6,detail(7,15,22),.8)
  relax(tints,3,detail(1,2,4),.35)
  for(let i=0;i<size;i++)smoothNormals.push([0,0,0])
  for(let i=0;i<faceIds.length;i+=3){
    const a=coords[faceIds[i]],b=coords[faceIds[i+1]],c=coords[faceIds[i+2]]
    const n=cross(b.map((v,j)=>v-a[j]),c.map((v,j)=>v-a[j]))
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)smoothNormals[faceIds[i+j]][k]+=n[k]
  }
  relax(smoothNormals,3,detail(1,2,3),.41)
  // Probe the same field used to shape the animal. A fold facing the
  // thigh or torso receives less sky fill than exposed skin.
  function clearance(x,y,z){
    const a=x/step+side,b=y/step+3,c=(z+10.52)/step
    if(a<=0||b<=0||c<=0||a>=X-1||b>=Y-1||c>=Z-1)return 3
    const i=Math.floor(a),j=Math.floor(b),k=Math.floor(c)
    const f=a-i,g=b-j,h=c-k
    const o=k*plane+j*X+i,back=o+plane
    const low=mix(mix(field[o],field[o+1],f),mix(field[o+X],field[o+X+1],f),g)
    const high=mix(mix(field[back],field[back+1],f),mix(field[back+X],field[back+X+1],f),g)
    return mix(low,high,h)
  }
  const exposure=new Float32Array(size)
  for(let i=0;i<size;i++){
    const [x,y,z]=coords[i],direction=normal(smoothNormals[i])
    const [a,b,c]=direction
    const d=clearance(x,y,z)
    const near=clearance(x+.41*a,y+.41*b,z+.41*c)-d
    const far=clearance(x+1.32*a,y+1.32*b,z+1.32*c)-d
    exposure[i]=1-.251*smooth(near,.308,-.183)-.432*smooth(far,1.03,-.44)
    smoothNormals[i]=direction
  }
  const chartCount=10
  const copies=new Int32Array(size*chartCount).fill(-1)
  function emit(id,chart){
    const key=id*chartCount+chart
    const tile=chart===9?belly:chart>3?limbs:chart
    if(copies[key]>=0)return copies[key]
    const pt=coords[id],[x,y,z]=pt
    joint=0
    const index=p.length/3
    let u=.5+x/13,v=.5+z/22
    const f=(z+10.52)/step,k=Math.floor(f)
    const dh=y-mix(profile[k][2],profile[k+1][2],f-k)
    if(tile===limbs){
      // Equal sampling density around the wrist and shin. Keeping the
      // two folded legs in their own longitudinal charts avoids shrinking
      // the grains transversely when a leg straightens.
      u=.5+(abs(x)-4.82)/10.8
      v=.5+(z+(chart>=6?5.1:-2.65))/11.3
      if(chart===4||chart===7)u=.5+(y-2.85)/10.8
      if(chart===5||chart===8)v=.5+(y-2.85)/11.3
    }
    if(tile===back){u=.5+x*.058+Math.atan2(x,dh+.59)*.122;v=.5+(z+3.1)/14.72}
    if(tile===face){
      const radius=hypot(x,dh,z-6.37)
      const d=.062+.132/sqrt(radius*(radius+dh))
      u=.5+x*d;v=.5+(z-6.37)*d-.031*(y-7.9)
    }
    if(tile===belly){
      // Unroll the raised gular pouch along the direction of the jaw.
      // The old polar chart compressed the nose into a single point.
      u=.5+.074*x+.071*Math.atan2(x,.55-dh)
      v=chart===9?.5+(.765*(z-5.81)+.645*(y-4.59))/13.81:.5+(z+4.27)/12.33
    }
    let C=tints[id]
    if(tile===face){
      const r=hypot((abs(x)-1.16)*1.04,(z-9.04)*1.22)
      if(y>8)C=blend(C,0x423518,smooth(r,.199,.083))
    }
    if(tile===belly||tile===limbs){
      const area=bell(abs(x)-3.44,.662)*bell(y-4.03,1.08)*bell(z-2.63,1.05)
      C=blend(C,0xe99a52,.65*area)
    }
    vertex(pt,C,tile,min(.994,max(.006,u)),min(.994,max(.006,v)),exposure[id])
    let slot=0
    for(let b=0;b<6;b++)if(rigs[id][b]>0){
      skin[index*4+slot]=b;mass[index*4+slot]=rigs[id][b];slot++
    }
    copies[key]=index
    return index
  }
  for(let i=0;i<faceIds.length;i+=3){
    const a=faceIds[i],b=faceIds[i+1],c=faceIds[i+2]
    let tile=area[b]===area[c]?area[b]:area[a]
    if(tile===limbs){
      const N=normal(smoothNormals[a].map((v,j)=>v+smoothNormals[b][j]+smoothNormals[c][j]))
      if(abs(N[0])>abs(N[1])&&abs(N[0])>abs(N[2]))tile=4
      else if(abs(N[2])>abs(N[1]))tile=5
      if(coords[a][2]+coords[b][2]+coords[c][2]<-1.5)tile=tile===1?6:tile+3
    }
    if(tile===belly&&coords[a][2]+coords[b][2]+coords[c][2]>3.93)tile=9
    tri.push(emit(a,tile),emit(b,tile),emit(c,tile))
  }

  // Parallel transport avoids twisting a skin island at a bent wrist or knee.
  function tube(path,shade,n=detail(8,16,22),m=detail(2,4,7),patch=limbs,wet=0,ref=[1,0,0],blendRoot=false){
    let X=ref,Y,P,R,S
    return grid((path.length-1)*m,n,(u,v,i,j)=>{
      if(!j){
        const t=u*(path.length-1)
        P=sample(path,t)
        const a=sample(path,max(0,t-.017)),b=sample(path,min(path.length-1,t+.017))
        const tangent=normal([b[0]-a[0],b[1]-a[1],b[2]-a[2]])
        Y=cross(tangent,X)
        if(hypot(...Y)<.001)Y=cross(tangent,[0,1,0])
        Y=normal(Y);X=normal(cross(Y,tangent))
        R=P[3];S=P[4]??R
      }
      const a=tau*v,A=cos(a),B=sin(a)
      const pos=[0,1,2].map(k=>P[k]+X[k]*R*A+Y[k]*S*B)
      const up=X[1]*A+Y[1]*B
      const c=typeof shade==='function'?shade(u,up,pos,v):shade
      vertex(pos,c,patch,v,u,.9+.096*up,wet,blendRoot?smooth(u,0,.33):1)
    },true)
  }
  // Each digit is a continuous loft. A pair of fleshy knuckles narrows
  // toward the terminal phalanx, then fans into the compressed toe pad.
  function toes(s,front){
    const x=front?5.82:6.42,z=front?4.96:-4.97
    const ends=front?
      [[3.27,6.71,.47],[4.39,8.71,.529],[6.84,9.06,.553],[8.64,7.01,.458]]:
      [[4.46,-3.34,.346],[5.43,-1.85,.392],[7.18,-1.29,.401],[9.21,-1.83,.429],[9.95,-3.49,.371]]
    const sides=detail(9,16,23),subdivisions=detail(1,1,2)
    const rays=ends.map(([ex,ez,r],i)=>{
      const phase=i*2.41+s*1.15+(front?.57:2.7)
      const bend=(i-(ends.length-1)*.5)/ends.length
      const dx=ex-x+.178*sin(phase),dz=ez-z+.203*cos(1.21*phase)
      const length=hypot(dx,dz),dxn=dx/length,dzn=dz/length
      const width=r*(.973+.059*sin(phase)),depth=width*(1.16+.083*cos(phase))
      const heel=1-depth*1.32/length
      const flex=.041*sin(2.68*phase)
      function pt(u){
        const side=(.29*bend+.206*sin(phase))*sin(PI*u)+.09*sin(PI*2*u)*cos(phase)
        const height=.29+.089*cos(PI*u)+(.13+flex)*bell(u-.72,.145)+.048*bell(u-.38,.086)
        return [s*(x+u*dx+dzn*side),height,z+u*dz-dxn*side]
      }
      // Along the shaft the rows denote the changing breadth and thickness
      // of each joint. The terminal rows are offsets from the contact centre.
      const points=[[0,.387,.273],[.17,.332,.226],[.33,.251,.174],
        [.44,.267,.183],[.51,.244,.158],[.556,.211,.147],[.602,.225,.151],
        [.72,.182,.134],[.818,.183,.133],[.9,.217,.154],[.965,.211,.144]]
        .map(([u,w,h])=>[u*heel,pt(u*heel)[1],w*(1+.05*cos(phase)),h,0])
      const terminal=[
        [-1.32,.321+flex,.43,.128],[-1.19,.266,.417,.119],
        [-1.07,.211,.431,.114],[-.93,.187,.501,.121],
        [-.78,.163,.617,.133],[-.54,.153,.774,.14],[-.24,.146,.913,.136],
        [.105,.143,1,.137],[.39,.14,.97,.128],[.632,.131,.859,.12],
        [.805,.125,.66,.108],[.91,.123,.478,.093],[.963,.124,.324,.067],
        [.991,.128,.182,.041],[1,.13,.004,.002]
      ]
      for(const [offset,h,w,d] of terminal){
        points.push([1+depth*offset/length,h,w*width,d,smooth(offset,-1.3,-.57)])
      }
      const shade=.047*cos(phase*1.3)
      const origin=.165+.127*i+(front?0:.073),start=s>0?.133:.527
      grid((points.length-1)*subdivisions,sides,(t,v)=>{
        const [u,height,w,h,pad]=sample(points,t*(points.length-1))
        const centre=pt(u)
        const prev=pt(u-.017),next=pt(u+.017)
        const tx=next[0]-prev[0],tz=next[2]-prev[2],l=hypot(tx,tz)
        const a=tau*v,A=cos(a),B=sin(a)
        const skew=1+pad*(.067*A*sin(phase)+.033*cos(3*a+.41*phase))
        const across=w*A*skew
        const raised=pad*.069*max(0,cos(phase+1.1))*smooth(u,1,1+depth/length)
        const rim=pad*bell(B+.164,.172)
        const fold=pad*bell(B-.225,.159)
        const contact=pad*smooth(B,-.05,-.66)
        const cushion=.016*contact*bell(A,.5)
        const crease=.016*rim-.011*fold
        const f=1+crease*min(1,w/.19)
        const y=max(.006,height+h*B+raised+cushion+.023*A*pad*sin(phase)*max(0,B))
        const pos=[centre[0]+across*f*tz/l,y,centre[2]-across*f*tx/l]
        const knuckle=bell(u/heel-.53,.035)+bell(u/heel-.946,.036)
        const vessel=bell(A-.12*sin(phase+u*13),.127)*max(0,B)
        let tint=blend(0xb85327,0xf9a043,.57+.25*B+.06*sin(7*u+phase)+shade)
        tint=blend(tint,0xb8502c,.25*knuckle+.144*vessel+.28*fold)
        tint=blend(tint,0xffbc6f,.39*rim+.34*contact)
        const U=origin+v*.099,V=start+u*length*.064
        // Wet contact surface under a rougher, pigmented dorsal fold.
        vertex(pos,tint,limbs,U,V,.956+.041*B,contact>.53?2:0)
      },true)
      return pt
    })
    // Scalloped webs stretch in shallow folds between the digits. The
    // outer film thins at the margin and curves down to meet the flanks.
    for(let i=1;i<rays.length;i++){
      grid(detail(4,8,13),detail(5,11,16),(t,v)=>{
        const free=sin(PI*v),lip=bell(t-.945,.062)
        const u=.047+t*((front?.513:.632)-(.206+.047*sin(i+s))*free)
        const a=rays[i-1](u),b=rays[i](u)
        const at=a.map((k,j)=>mix(k,b[j],v))
        at[1]+=free*(.102-.061*t+.027*lip+.024*sin(t*5+i))
        const pigment=blend(0xcf632b,0xffaf4e,.39+.27*free+.24*lip)
        vertex(at,pigment,limbs,.13*i+t*.093,.53+v*.087,.96)
      },false,s>0)
    }
  }
  for(const s of [-1,1]){
    joint=bones['hind'+s]


    toes(s,false)
    joint=bones['fore'+s]
    toes(s,true)
  }
  for(const s of [-1,1]){
    joint=bones.head
    const margin=Array.from({length:49},(_,i)=>{
      const t=i/48
      const [z,x,y]=sample(spine,8.835+8.165*t)
      const fullness=smooth(t,0,.092)*smooth(t,1,.737)
      return [i===48?0:(x+.006)*s,y+.009+.008*sin(14.85*t)*fullness,z+.006,
        .012+.015*fullness,.022+.003*fullness]
    })
    tube(margin,(t,h)=>blend(0x87572c,0xb89337,.29+.163*h+.12*cos(t*15)),detail(5,7,9),detail(1,2,3),face,3,[0,1,0])
    const centre=[3.22*s,8.94,6.56]
    const right=[cos(yaw)*s,0,-sin(yaw)]
    const up=[-sin(yaw)*sin(pitch)*s,cos(pitch),-cos(yaw)*sin(pitch)]
    const out=[sx*s,sy,sz]
    // The narrow folded edge of the lid stays on the head, free of the
    // moving eye. Its dark inner margin fades into a golden lower fold.
    const roll=[[-.045,-.102],[-.011,.046],[.014,.083],[.055,.094],
      [.092,.081],[.144,.033],[.17,-.046],[.192,-.191]]
    grid(roll.length-1,detail(34,86,141),(u,v,i)=>{
      const a=tau*v,H=sin(a),X=cos(a)
      const depth=.561+.137*H*H+.054*X
      const width=.65-.119*H+.19*cos(a*3+.23*s)
      const r=sqrt(radius*radius-depth*depth)+roll[i][0]*width
      const d=depth+roll[i][1]*width
      const pos=centre.map((n,k)=>n+r*(right[k]*X+up[k]*H)+out[k]*d)
      const lower=smooth(H,.45,-.85)
      const c=blend(0x362617,blend(0x798136,0xb8c741,lower),smooth(u,.24,.726))
      vertex(pos,c,face,.49+.16*r*X,.52+.16*r*H,.859+.12*lower)
    },true,s>0)
    joint=bones['eye'+s]
    // The source iris is viewed obliquely. Undo its tilt and pupil offset
    // in UV space, preserving every texel of the original cap in the atlas.
    const base=grid(detail(14,29,45),detail(43,93,143),(t,v)=>{
      const a=tau*v,P=t*1.594
      const u=sin(P)*cos(a),w=sin(P)*sin(a),d=cos(P)
      const point=centre.map((n,i)=>n+radius*(right[i]*u+up[i]*w+out[i]*d))
      const M=1.045
      const U=M*(u*.969-w*.249),V=M*(-w*.969-u*.249)
      const X=328+254*U-74*d*d,Y=328+254*V+2
      vertex(point,0xffffff,face,X,Y,1,1)
    },true,s>0)
    spherical.push({base,end:p.length/3,centre:centre.map(x=>x*unit)})
  }

  const geometry=new T.BufferGeometry()
  for(const [key,values,n,Type=Float32Array] of [['position',p,3],['color',rgb,3],
    ['skinIndex',skin,4,Uint16Array],['skinWeight',mass,4],['uv',tex,2],['tissue',tissue,1]]){
    geometry.setAttribute(key,new T.BufferAttribute(new Type(values),n))
  }
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  const normals=geometry.attributes.normal.array
  for(let i=0;i<size;i++){
    const vector=smoothNormals[i]
    for(let j=0;j<chartCount;j++){
      const index=copies[chartCount*i+j]
      if(index>=0)normals.set(vector,3*index)
    }
  }
  for(const [a,b] of welds){
    const dir=normal([0,1,2].map(j=>normals[3*a+j]+normals[3*b+j]))
    normals.set(dir,a*3)
    normals.set(dir,b*3)
  }
  // Preserve a continuous corneal highlight across pupil and limbus.
  for(const {base,end,centre} of spherical){
    for(let i=base;i<end;i++)normals.set(normal(centre.map((v,j)=>p[i*3+j]-v)),i*3)
  }
  geometry.computeBoundingSphere()
  return {geometry,rig,unit}
}



