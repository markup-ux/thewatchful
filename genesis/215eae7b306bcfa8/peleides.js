// Morpho peleides. Forewing and hindwing outlines follow the costal,
// apical and tornal landmarks of the photographed specimen (see CREDITS).
export function peleides(T,info,quality=1){
  const {cos,sin,PI,sqrt,abs,min,max,hypot}=Math,tau=2*PI
  const unit=info.length/100,rig=[],p=[],uv=[],c=[],tri=[],bone=[],w=[],tissue=[]
  const tone=new Map(),black=0x231918,brass=0xba9256
  let joint,abdomen=false,feeler=0
  const ramp=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
  function bind(name,parent,x,y,z){joint=rig.length;rig.push({name,parent,x,y,z})}
  function point(x,y,z,col,t=0,U=.999,V=.999,l=1){
    const i=p.length/3
    if(!tone.has(col))tone.set(col,new T.Color(col))
    const rgb=tone.get(col)
    p.push(x*unit,y*unit,z*unit)
    c.push(rgb.r*l,rgb.g*l,rgb.b*l)
    uv.push(U,V);tissue.push(t)
    if(joint===1||joint===2){
      // Apply the same chord and span field to both membranes, the veins
      // and the cilia. The overlapping lips must never pull apart in flight.
      const bend=ramp((abs(x)-10)/33)
      const sweep=ramp((3.6-z)/26)
      const start=joint===1?3:6
      bone.push(joint,start,start+1,start+2)
      w.push((1-bend)*(1-sweep),bend*(1-sweep),(1-bend)*sweep,bend*sweep)
    }else{
      const secondary=abdomen?9:feeler===-1?10:11
      const mix=abdomen?ramp((-z-2)/6):feeler?ramp((z-5.27)/6):0
      bone.push(joint,mix?secondary:0,0,0);w.push(1-mix,mix,0,0)
    }
    return i
  }
  function oval(x,y,z,a,b,d,col,t=0,n=12){
    if(quality)n+=6*quality
    for(let i=0;i<=n;i++){
      const v=PI*(i/n-.5)
      for(let j=0;j<=n;j++){
        const f=tau*j/n
        const X=x+a*cos(v)*cos(f),Z=z-d*cos(v)*sin(f)
        // Keep the colour of the dorsal stripe and the ochre head bands.
        // The pale cuticle on the underside is shaded by the body itself.
        const k=t===1?point(X,y+b*sin(v),Z,col,t,.758+.228*j/n,.01+.228*i/n,.76+.23*sin(v)):point(X,y+b*sin(v),Z,0xffffff,t,
          (1522+21*X)/4096,(810-24*Z)/4096,.65+.35*sin(v))
        if(i&&j)tri.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
      }
    }
  }
  function rod(a,b,r,s,col,n=6){
    const [x,y,z]=b.map((v,i)=>v-a[i]),d=hypot(x,y,z)||1
    const len=hypot(x,z)||1
    for(let j=0;j<=n;j++){
      const u=tau*j/n
      const dx=z*cos(u)/len-x*y*sin(u)/(d*len),dy=len/d*sin(u),dz=-x*cos(u)/len-z*y*sin(u)/(d*len)
      const k=point(a[0]+dx*r,a[1]+dy*r,a[2]+dz*r,col)
      point(b[0]+dx*s,b[1]+dy*s,b[2]+dz*s,col)
      if(j)tri.push(k-2,k,k+1,k-2,k+1,k-1)
    }
  }
  bind('body',null,0,0,0)
  oval(0,5,.7,2.2,2.04,3.75,0x312221)
  oval(0,5,4.23,1.41,1.39,1.6,black)
  // Tapered tergites with narrow overlapping posterior rims merge into
  // a continuous abdomen. The intersegmental bands curve over the dorsum.
  const segments=[0,1.72,3.6,5.39,7.03,8.54,9.93,11.09,12.13,12.83]
  const sides=[14,30,42][quality],slices=[4,8,11][quality]
  abdomen=true
  for(let i=0;i<=slices*9;i++){
    const j=min(8,Math.floor(i/slices)),f=i/slices-j
    const d=segments[j]+f*(segments[j+1]-segments[j]),t=d/12.83
    const rim=Math.exp(-(((f-.81)*13)**2))
    const width=(2.05+.47*sin(PI*t)-.62*t**3)*sqrt(max(.001,1-t**15))*(.956+.035*sin(f*PI)+.026*rim)
    for(let a=0;a<=sides;a++){
      const phase=tau*a/sides,top=sin(phase)
      const X=width*cos(phase),Z=-.92-d+.23*top*top
      const k=point(X,4.98+.83*width*top-.56*t-.24*t*t,Z,0xffffff,0,
        (1521+X*22)/4096,(810-25.8*Z)/4096,.59+.26*top+.1*sin(f*PI)+.045*rim)
      if(i&&a)tri.push(k-sides-2,k,k-sides-1,k-sides-2,k-1,k)
    }
  }
  abdomen=false
  // Resting proboscis, two labial palps and diminutive foreleg brushes.
  let tip=[0,4.55,5.49]
  for(let j=0;j<=48;j++){
    const f=j/48,r=.63-.57*f,a=tau*2.24*f
    const point=[.18*f,3.82+r*cos(a),5.59+r*sin(a)]
    rod(tip,point,.096-.052*f,.091-.052*f,0x492e1d,5)
    tip=point
  }
  for(const s of [-1,1]){
    oval(s*1.09,5.22,4.55,.75,.84,.89,0x30231e,1,16)
    rod([s*.61,4.19,4.9],[s*.67,4.88,5.85],.21,.15,brass)
    rod([s*.67,4.88,5.85],[s*.56,5.37,6.19],.15,.06,0x392619)
    rod([s*.9,3.79,2.7],[s*1.54,3.47,4.57],.13,.103,0x65442c)
    for(let j=0;j<22;j++){
      const f=j/22
      rod([s*(1.34+.18*f),3.49,4+f*.53],[s*(1.6+.16*f),3.23-.09*sin(j*3.3),4.53+.48*f],.045,.002,brass,3)
    }
    feeler=s
    let last=[s*.51,5.86,5.27]
    for(let i=1;i<=28;i++){
      const u=i/28
      const a=[s*(.5+9.6*u),5.85+3.5*u+.34*sin(u*PI),5.15+9.37*u+1.28*sin(u*PI)]
      rod(last,a,.064+.078*u**7,.059+.085*u**8,i<25?black:0x422c1c)
      last=a
    }
    feeler=0
    for(let i=0;i<2;i++){
      const f=i?-1:1
      const leg=[[s*.86,3.93,1.1*f],[s*1.71,3.31,1.34*f],[s*3.3,3.88,4.47*f],[s*4.89,.47,6.71*f],[s*5.34,.18,7*f],[s*6.06,.15,7.33*f]]
      for(let k=0;k<5;k++){
        const a=leg[k],b=leg[k+1]
        const mid=a.map((x,j)=>x*.89+b[j]*.11)
        rod(a,mid,.196-.024*k,.165-.024*k,0xc18a50)
        rod(mid,b,.166-.022*k,.138-.019*k,0x34201a)
      }
      for(const d of [-1,1])rod(leg[5],[s*6.34,.022,7.44*f+.092*d],.063,.011,black)
    }
    for(let i=0;i<70+quality*570;i++){
      const f=(.5+.46*sin(i*2.39996))*PI,a=PI*.42*sin(i*7.7)
      const x=2.18*cos(a)*abs(cos(f)),z=3.7*sin(a)+.7
      const y=5+2.04*cos(a)*sin(f)
      const h=.19+.13*cos(i*17.87)
      rod([s*x,y,z],[s*(x+h*.76+.11*sin(i*33)),y+h*.83,z-.34-h+.09*sin(i*7.3)],.038,.003,
        i%13?(i%3?0x423431:0x73523b):brass,3)
    }
  }
  const fore=[[1589,774,832],[1692,721,866],[1880,622,912],[2060,546,973],[2230,486,1050],[2335,460,1088],[2360,467,1095],[2380,477,1092],[2418,497,1078],[2440,503,1063],[2490,504,1030],[2560,505,952],[2600,515,891],[2630,523,844],[2705,541,795],[2780,570,729],[2860,610,644],[2878,622,624]]
  const hind=[[1586,838,848],[1590,841,1564],[1618,847,1645],[1635,849,1663],[1685,861,1713],[1761,875,1753],[1874,904,1710],[1995,936,1622],[2143,981,1513],[2254,1028,1370],[2378,1064,1201],[2395,1076,1095]]
  // Each wing uses its own region of the specimen. The left costa has a
  // distinct notch, and a different arrangement of marginal cream spots.
  const leftFore=[[161,611,618],[235,569,669],[330,525,748],[425,508,849],[510,493,952],[535,501,982],[560,520,1009],[588,544,1037],[604,550,1048],[619,546,1057],[652,503,1069],[684,470,1079],[711,458,1082],[740,458,1084],[910,496,1040],[1110,579,970],[1260,651,925],[1440,762,858],[1459,774,832]]
  const leftHind=[[653,1076,1100],[680,1072,1212],[735,1060,1288],[788,1042,1273],[825,1015,1405],[910,989,1519],[1005,967,1622],[1110,922,1663],[1260,888,1757],[1380,857,1717],[1450,852,1688],[1462,849,1655]]
  function sample(rows,x){
    let i=1
    while(i<rows.length-1&&x>rows[i][0])i++
    const a=rows[i-1],b=rows[i],t=(x-a[0])/(b[0]-a[0])
    return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
  }
  // Landmark pairs along the leading/trailing edges of the closed-wing
  // specimen. The two dorsal wings are sampled independently. Only one
  // ventral side is visible on the reference and is shared by both sides.
  const lowerFore=[
    [0,2108,1469,2150,1479],[.12,2040,1303,2150,1310],[.26,1991,1104,2182,1125],
    [.44,1976,879,2203,893],[.57,2003,695,2336,765],[.70,2032,554,2481,621],
    [.79,2080,429,2608,540],[.88,2153,340,2552,396],[.94,2297,265,2415,314],[1,2422,207,2434,219]
  ]
  // Register the underside at the five eyespots, fold, costa and tornus.
  // A single smooth thin plate fit avoids shearing at the veins where the
  // folded and open reference animals have different wing angles.
  const landmarks=[
    [1586,844,2192,1492],[1600,1200,2530,1660],[1603,1600,2930,1691],
    [1635,1663,3018,1673],[1685,1713,3113,1646],[1761,1753,3231,1570],
    [1874,1710,3325,1468],[1940,1660,3350,1350],[1995,1622,3312,1246],
    [2080,1560,3252,1156],[2143,1513,3154,1074],[2254,1370,2938,862],
    [2330,1276,2817,748],[2378,1201,2748,667],[2395,1095,2664,603],
    [2260,1030,2490,634],[2090,959,2267,831],[1800,888,2184,1202],
    [2188,1141,2465,743],[2052,1284,2569,1050],[1910,1450,2860,1255],
    [1807,1470,2905,1426],[1701,1488,2944,1577]
  ]
  function basis(X,Y){
    const p=landmarks.map(([x,y])=>{
      const d=((X-x)**2+(Y-y)**2)*1e-6
      return d*Math.log(d+1e-12)
    })
    return p.concat(1,(X-1586)/1000,(Y-844)/1000)
  }
  const fit=landmarks.map(([x,y,u,v],i)=>{
    const row=basis(x,y)
    row[i]+=.001
    return [...row,u,v]
  })
  const n=landmarks.length
  for(let j=0;j<3;j++)fit.push([...fit.slice(0,n).map(r=>r[n+j]),0,0,0,0,0])
  for(let col=0;col<n+3;col++){
    let pivot=col
    for(let i=col+1;i<n+3;i++)if(abs(fit[i][col])>abs(fit[pivot][col]))pivot=i
    const row=fit[pivot]
    fit[pivot]=fit[col];fit[col]=row
    const scale=row[col]
    for(let j=col;j<n+5;j++)row[j]/=scale
    for(let i=0;i<n+3;i++)if(i!==col){
      const gain=fit[i][col]
      for(let j=col;j<n+5;j++)fit[i][j]-=gain*row[j]
    }
  }
  // The fold of the closed wing compresses each ring differently. Blend
  // the spline with a locally circular map around each of the five pupils.
  // This keeps the ring spacing continuous as the folded margin opens.
  const profiles=[
    [135,.86,1.14],[158,.54,1.54],[85,.28,1.74],[76,.13,1.63],[76,.24,1.25]
  ]
  function ventral(main,u,v,side){
    if(!main){
      const X=1586+809*u,[low,high]=sample(hind,X)
      const Y=low+v*(high-low),factors=basis(X,Y)
      let a=0,b=0
      for(let j=0;j<n+3;j++){
        a+=factors[j]*fit[j][n+3]
        b+=factors[j]*fit[j][n+4]
      }
      for(let i=0;i<5;i++){
        const [x,y,h,k]=landmarks[n-5+i]
        const [r,cosine,sine]=profiles[i]
        const dx=X-x,dy=Y-y
        const mix=.89*ramp(1.37-hypot(dx,dy)*1.37/r)
        const sf=1+side*.029*cos(i*5.3)
        a+=mix*(h+sf*(cosine*dx+sine*dy)-a)
        b+=mix*(k+sf*(cosine*dy-sine*dx)-b)
      }
      return [(a-1700)/4096,(2048+b)/4096]
    }
    const lines=lowerFore
    let k=1
    while(lines[k][0]<u&&k<lines.length-1)k++
    const a=lines[k-1],b=lines[k],f=(u-a[0])/(b[0]-a[0])
    const lerp=j=>a[j]*(1-f)+b[j]*f
    const X=(1-v)*lerp(1)+v*lerp(3)
    const Y=(1-v)*lerp(2)+v*lerp(4)
    return [(X-1700)/4096,(Y+2048)/4096]
  }
  for(const s of [-1,1]){
    bind('wing'+s,'body',s*1.46,5.32,.14)
    for(const rows of [hind,fore]){
      const main=rows===fore
      const M=[56,138,215][quality],N=[16,38,60][quality]
      const split=Math.round(.83*N)
      const left=Math.round(M*(2563-1589)/(2878-1589))
      const right=Math.round(M*(2630-1589)/(2878-1589))
      function coord(u,v,fit=true){
        const X=rows[0][0]+u*(rows.at(-1)[0]-rows[0][0])
        const [lo,hi]=sample(rows,X)
        // Fit a continuous pair of rows to the two lips of the natural
        // split. Relax the neighbouring columns back into the wing grid.
        if(fit&&main&&s>0){
          const i=u*M,blend=min(1,max(0,(i-left+4)/4),max(0,(right+4-i)/4))
          const phase=max(0,min(1,(i-left)/(right-left)))
          const centre=min(hi-13,790+1.04*(X-2563))
          const radius=3+9*phase
          const a=(centre-radius-lo)/(hi-lo),b=(centre+radius-lo)/(hi-lo)
          const j=v*N
          const f=j<=split?a*j/split:j>=split+1?b+(1-b)*(j-split-1)/(N-split-1):a+(b-a)*(j-split)
          v+=blend*(f-v)
        }
        const Y=lo+(hi-lo)*v
        const scallop=(main?5.2:11.5)*(sin((main?42:59)*u+.4)+.36*sin(85*u+.9)+.17*cos(136*u))*v**5
        // Round off the extreme apex and let the distal edge curl back
        // slightly. Small differences between the two wings follow the
        // reference's uneven trailing edges.
        const apex=main?u**9*(.37+1.04*(v-.31)**2):0
        const wear=(.033*sin(41*u+s*2.37)+.042*cos(87*u+s*2.37)+.025*sin(156*u))*v**3
        const x=(X-1524)/27.6-(main?.62:1.38)*Math.exp(-u*9)-apex+wear
        const bow=sin(PI*u)*sin(PI*v)
        const camber=(main?.35:0)+1.68*bow+1.1*u*u+
          .125*bow*sin((main?21:17)*v+.7*sin(u*PI))+.083*sin(17*u)*v**4
          -.42*v**5*sin(PI*u)+.062*sin(56*u+.6*s)*v**4
        let U=X,V=Y
        if(s<0){
          const atlas=main?leftFore:leftHind
          U=atlas.at(-1)[0]*(1-u)+u*atlas[0][0]
          const [top,bottom]=sample(atlas,U)
          V=top+v*(bottom-top)
        }
        // Recover the costal arc across the damaged patches on the dorsal
        // reference. Keep a shallow nick on each side and retain the actual
        // breaks in the outer margin farther back. UVs stay on intact scales.
        let edge=V
        if(main){
          const t=min(1,max(0,(u-.47)/.53))
          const arc=511-256*t+370*t*t
          const leading=s<0?sample(leftFore,U)[0]:lo
          const correction=(arc-leading)*.96*(1-v)**4
          edge+=correction*min(1,max(0,(u-.47)*12))*min(1,(1-u)*10)
        }
        return [s*x,5.17+camber,(815-edge-scallop)/27.6,U/4096,V/4096,v]
      }
      for(const lower of [0,1]){
        for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){
          const u=i/M,v=j/N,[x,y,z,U,V,f]=coord(u,v)
          const [au,av]=lower?ventral(main,u,f,s):[U,V]
          const k=point(x,y-lower*.034,z,0xffffff,lower?5:4,au,av)
          if(i&&j){
            // Leave the actual split in the specimen open through both sides.
            if(main&&s>0&&i>left&&i<=right&&j===split+1)continue
            const a=k-N-2,b=k-1,d=k-N-1
            if((s>0)!==!!lower)tri.push(a,b,k,a,k,d)
            else tri.push(a,k,b,a,d,k)
          }
        }
      }
      if(quality){
        // The narrow brown costal ridge separates the two colour fields
        // and keeps the membrane from vanishing at grazing angles.
        let rim
        for(let i=0;i<=M;i++){
          const u=i/M
          const at=coord(u,0).slice(0,3)
          at[1]-=.014
          const r=(.041+.028*(1-u))*(.90+.10*cos(u*27))
          if(rim)rod(rim,at,r,r*.98,main?0x462f27:0x36231e,5)
          rim=at
        }
        // Marginal cilia follow the scallops. No alpha cards or sorting pass.
        for(let i=0;i<405*quality;i++){
          const u=(i+.5+.29*sin(i*13.03))/(405*quality)
          const [x,y,z]=coord(u,1)
          const l=(.121+.078*cos(i*1.707))*(1+.43*cos(54*u)+.19*sin(94*u))
          rod([x,y,z+.04],[x+s*l*(u+.32*sin(i*4.7)),y+l*.31*cos(i),z-l],.03,.002,
            sin(i*13.4)+sin(121*u)>.95?0xbd996e:0x482920,3)
        }
      }
      // Trace the discal cell and branching radial and median veins in
      // specimen coordinates. Follow the camber independently of UV seams.
      const veins=main?[
        [[1600,784],[1752,741],[1924,704],[2120,681],[2248,639],[2353,600],[2320,551],[2220,510]],
        [[1600,803],[1837,813],[2013,800],[2257,823],[2370,843],[2494,883]],
        [[1924,704],[2057,742],[2248,786],[2397,801],[2528,805]],
        [[2120,681],[2270,690],[2374,727],[2545,755],[2738,728]],
        [[2353,600],[2461,584],[2639,580],[2785,606]]
      ]:[
        [[1593,857],[1632,922],[1669,1069],[1686,1227],[1720,1549]],
        [[1599,857],[1721,914],[1827,1037],[1850,1084],[1909,1262],[1971,1456]],
        [[1850,1084],[1971,1149],[2048,1256],[2110,1300]],
        [[1604,863],[1790,922],[1900,1005],[2088,1101],[2228,1147]]
      ]
      for(const path of veins){
        let last
        const steps=quality?48:17
        for(let j=0;j<=steps;j++){
          const t=j/steps*(path.length-1),i=min(Math.floor(t),path.length-2),f=t-i
          const [X,Y]=path[i].map((b,axis)=>{
            const a=path[max(0,i-1)][axis],c=path[i+1][axis],d=path[min(path.length-1,i+2)][axis]
            return b+.5*f*((c-a)+f*((2*a-5*b+4*c-d)+f*(3*b-a-3*c+d)))
          })
          const [lo,hi]=sample(rows,X)
          const u=(X-rows[0][0])/(rows.at(-1)[0]-rows[0][0])
          const p=coord(u,max(.02,min(.98,(Y-lo)/(hi-lo))),false).slice(0,3)
          p[1]+=.014
          if(last)rod(last,p,.031-.022*u,.030-.022*u,main?0x48354a:0x373149,4)
          last=p
        }
      }
    }
  }
  // Preserve both original wing roots. The outer hind panels inherit
  // the rotation of the trailing edge at the wing base.
  for(const s of [-1,1]){
    bind('costa'+s,'wing'+s,s*15,5.72,5.9)
    bind('trailing'+s,'wing'+s,s*1.46,5.32,.14)
    bind('margin'+s,'trailing'+s,s*14.1,5.64,-12)
  }
  bind('abdomen','body',0,5,-2)
  for(const s of [-1,1])bind('feeler'+s,'body',s*.51,5.86,5.27)
  const geometry=new T.BufferGeometry()
  for(const [key,values,n,Format=Float32Array] of [['position',p,3],['color',c,3],['uv',uv,2],['tissue',tissue,1],
    ['skinIndex',bone,4,Uint16Array],['skinWeight',w,4]])geometry.setAttribute(key,new T.BufferAttribute(new Format(values),n))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return {geometry,rig,unit}
}

// At stroke reversals the tips and trailing edges follow the leading
// spar. Use the same beat as the root controller and the exported clips.
export function flexPeleides(joints,beat){
  const impulse=Math.cos(beat-.31),lift=Math.sin(beat)
  const bend=-.153*impulse-.032*Math.cos(beat*2+.4)
  const twist=.104*impulse+.034*lift
  for(const s of [-1,1]){
    joints['costa'+s].rotation.set(.025*lift,s*.028*impulse,s*bend)
    joints['trailing'+s].rotation.set(-twist,s*.025*lift,-s*.044*impulse)
    joints['margin'+s].rotation.set(-.28*twist,-s*.025*lift,s*1.04*bend)
    joints['feeler'+s].rotation.set(.056*Math.sin(beat-.43+s*.12),s*.026*lift,s*.031*impulse)
  }
  joints.abdomen.rotation.x=-.078+.098*Math.sin(beat-.56)
}
