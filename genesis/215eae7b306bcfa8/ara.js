// Ara macao. All dimensions in the bind pose are in centimetres.
// Geometry studies below. For the skin texture see Wildlife Studio/Realism/CREDITS.md.
// Charles J. Sharp, CC BY-SA 4.0, head, bill, orbital skin and coverts
// https://commons.wikimedia.org/wiki/File:Scarlet_macaw_(Ara_macao_cyanopterus)_head_Copan.jpg
// Arvind Grover, CC BY-SA 2.0, planform, toes and graduated tail
// https://commons.wikimedia.org/wiki/File:Scarlet_Macaw_(Ara_macao)_in_flight-2.jpg
const {sin,cos,PI,max,min,abs,pow,sqrt,hypot,floor}=Math,tau=PI*2,sides=[-1,1]
const mix=(a,b,t)=>a+(b-a)*t
const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t]
const sub=(a,b)=>add(a,b,-1)
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
const norm=a=>{const d=hypot(...a)||1;return [a[0]/d,a[1]/d,a[2]/d]}
const between=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t)
const curve=(a,b,c,t)=>between(between(a,b,t),between(b,c,t),t)
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1]
function profile(rows,t){
  const last=rows.length-1,k=min(last-1,floor(t)),u=t-k
  const a=rows[max(0,k-1)],b=rows[k],c=rows[k+1],d=rows[min(last,k+2)]
  return b.map((x,i)=>x+.5*u*((c[i]-a[i])+u*((2*a[i]-5*x+4*c[i]-d[i])+u*(3*x-3*c[i]+d[i]-a[i]))))
}
const white=0xedd9bd,pearl=0xf0e3d9,ink=0x1d1817,black=0x090808
const scarlet=0xd22f23,ruby=0xac1921,verm=0xed4328,wine=0x801824,blue=0x22589f,
  cobalt=0x194282,deep=0x14254b,azure=0x2990ad,ochre=0xd28816,gold=0xf6c629
const ray=(s,i)=>'primary'+i+'_'+(s<0?'L':'R')
const insertion=(s,i)=>[s*(25.5+11.65*i/9),12.73-.71*i/9,4.9+2.7*i/9]

// Beat is the existing shoulder oscillator in radians. No state is kept
// between calls so a newly streamed mesh always matches the current pose.
export function flexAra(joints,beat){
  for(const s of sides){
    const phase=beat+.017*s
    const height=sin(phase),velocity=cos(phase)
    const recovery=ease(.5+.5*cos(phase-.23))
    const load=ease(.5-.5*cos(phase-.34))
    // Lead the hand with the elbow. The forearm folds back during
    // recovery and straightens to take the weight on the downstroke.
    joints['wing'+s].rotation.set(-.061*velocity,
      s*(.082*recovery-.028*height),s*(.205+.639*height+.042*sin(2*phase)))
    joints['elbow'+s].rotation.set(-.051*cos(phase-.2),
      s*(.038-.184*recovery),s*(.086*load-.215*recovery-.033*height))
    joints['wrist'+s].rotation.set(-.147*cos(phase-.41),
      s*(.307*recovery-.056*load),s*(.097*load-.336*recovery-.052*height))
    // Each long primary has a different lever arm and phase delay.
    // The outer webs part as pressure rises, then turn edge-on during
    // recovery. Shaft and vane share the same four skin influences.
    for(let i=0;i<10;i++){
      const f=i/9
      const air=cos(phase-.34-.46*f)
      const twist=sin(phase-.81-.28*f)
      const lift=(.03+.098*sin(PI*.86*f))*air
      const fan=(.014+.052*load)*(1.01-2.02*f)*sin(PI*(.07+.88*f))
      joints[ray(s,i)].rotation.set(-.051*air*(1-f)+.047*twist*f,
        s*(fan+.026*twist*f),s*(-lift+.018*twist))
    }
    // The longer central pair lags behind the steering feathers.
    joints['fan'+s].rotation.set(.044*cos(phase-.71),
      -s*(.012+.028*load),s*.025*sin(phase-.53))
  }
  joints.tail.rotation.x=.032*sin(beat-.72)
}

export function ara(T,info,quality=1){
  const q=quality>=2?2:quality<=0?0:1
  const res=(low,high,bake)=>q===0?low:q===1?high:bake
  const unit=info.length/118,rig=[]
  const pos=[],rgb=[],uv=[],tissue=[],skin=[],weight=[],index=[],colors=new Map()
  const bind=(name,parent,x,y,z)=>rig.push({name,parent,x,y,z})-1
  const body=bind('body',null,0,0,0),tail=bind('tail','body',0,9,-9)
  const wing={},foot={}
  for(const s of sides){
    wing[s]=bind('wing'+s,'body',s*4.4,12.45,3.4)
    foot[s]=bind('leg'+s,'body',s*2.81,5.45,-3.1)
  }
  const head=bind('head','body',0,13.5,10.2)
  const elbow={},wrist={},fan={},rays={}
  // Append all new pivots after the original skeleton in every LOD.
  for(const s of sides){
    elbow[s]=bind('elbow'+s,'wing'+s,s*15.7,12.43,1.3)
    wrist[s]=bind('wrist'+s,'elbow'+s,s*29.7,11.87,5.87)
    rays[s]=Array.from({length:10},(_,i)=>bind(ray(s,i),'wrist'+s,...insertion(s,i)))
    fan[s]=bind('fan'+s,'tail',s*.41,9.4,-10.8)
  }
  let joint=body,amount=1
  function color(c){
    if(Array.isArray(c))return c
    if(!colors.has(c)){
      const {r,g,b}=new T.Color(c)
      colors.set(c,[r,g,b])
    }
    return colors.get(c)
  }
  function tint(a,b,t){return between(color(a),color(b),t)}
  function vertex([x,y,z],c,light=1,u=.999,v=.999,kind=0){
    const [r,g,b]=color(c)
    pos.push(x*unit,y*unit,z*unit)
    rgb.push(min(1,light*r),min(1,light*g),min(1,light*b))
    uv.push(u,v)
    tissue.push(kind)
    skin.push(joint,0,0,0)
    weight.push(amount,1-amount,0,0)
  }
  function grid(n,m,fn,flip=false){
    for(let i=0;i<=n;i++){
      const start=pos.length/3
      for(let j=0;j<=m;j++){
        fn(i/n,j/m,i,j)
        if(i&&j){
          const k=start+j,a=k-m-2,b=a+1,d=k-1
          if(flip)index.push(a,d,b,b,d,k)
          else index.push(a,b,d,b,k,d)
        }
      }
    }
  }
  // Tubular sections transport the transverse basis along the rachis,
  // skin folds or digit. The second section axis follows the first.
  function tube(rows,c,kind=0,m=6,normal=X){
    let U=normal,V
    grid(rows.length-1,m,(t,f,i,j)=>{
      const [x,y,z,w,h=w,paint=c]=rows[i]
      if(!j){
        const axis=norm(sub(rows[min(i+1,rows.length-1)],rows[max(i-1,0)]))
        let v=cross(axis,U)
        if(hypot(...v)<.01)v=cross(axis,abs(axis[2])>.7?Y:Z)
        V=norm(v);U=norm(cross(V,axis))
      }
      const p=add(add([x,y,z],U,w*cos(tau*f)),V,h*sin(tau*f))
      if(kind===2||kind===3)vertex(p,paint,.92+.08*t,kind===2?.504+.324*f:.843+.148*f,.504+.49*t,kind)
      else vertex(p,paint,.92+.08*t,.999,.999,kind)
    })
  }
  // Feathers are laid out from calamus to tip, with the midrib at the
  // horizontal midpoint of its atlas tile. V increases from base to tip.
  function plume(a,b,c,up,r,base,tip,flight=false,skew=0,mark=.76,layer){
    const across=norm(cross(sub(c,a),up))
    const normal=norm(cross(across,sub(c,a)))
    const mantle=!flight&&r>1.2
    const rows=flight?res(8,24,39):mantle?res(6,12,19):res(4,7,12)
    const cols=flight?res(4,8,14):mantle?res(2,6,10):res(2,4,6)
    const shaft=[],edge=[]
    const seed=sin(2.6*a[0]-.8*b[1]+c[2]*1.42)
    const taper=flight?max(0,abs(skew)-.15)*2.5:0
    const splitAt=Math.round((.58+seed*.121)*rows)
    const delta=sub(c,a),longAxis=norm(delta),size=hypot(...delta)
    // Bias sections toward the distal margin. This gives each intact
    // web a rounded tip, with a few shallow tears on the exposed flank.
    const step=f=>1-(1-f)**(flight?1.77:1.56)
    const wear=sin(4.41*b[0]+c[1]*8.31)
    const shaftMark=.014*seed
    const hand=flight&&abs(skew)>.18
    const upper=layer!==undefined&&up[1]>0
    let center,width,shade
    grid(rows,cols,(f,u,i,j)=>{
      const t=step(f)
      if(!j){
        center=curve(a,b,c,t)
        const swept=hand?.47:flight?.21:.079
        center=add(center,across,swept*(seed*.67+.33*wear)*sin(PI*t)*t)
        width=r*(.004+pow(max(0,sin(PI*t)),flight?.435:.397)*(.72+.57*t))
        if(!flight)width*=.57+.81*t
        // Outer primaries have a narrowing vane beyond the emargination.
        else width*=1-.4*taper*ease((t-.57-seed*.037)/.29)
        const dye=ease((t-mark+.072+.061*seed)/.195)
        shade=tint(base,tip,dye)
        if(layer===0||layer===1)shade=tint(scarlet,shade,ease((t-.25)*3.04))
      }
      const k=u*2-1,barb=abs(k)
      const split=q&&barb>.93&&((i===splitAt&&seed*k>0)||(i===splitAt+4&&wear*k<-.39))
      const notch=split?(flight?.152:.072)*(1+.52*wear):0
      const rough=1+.032*barb*barb*sin(i*4.72+seed*25+3*k)
      const offset=width*(1-skew*k)*(1-notch)*rough
      // The barbs angle towards the tip on either side of the rachis.
      const p=add(add(add(center,across,k*offset),normal,
        width*(.146*(1-k*k)+k*(.097+.058*seed)+.031*cos(PI*6*t)*barb)),
        longAxis,barb*min(.105*offset,size*.18*(1-t)))
      // Consecutive rows rest on the same airfoil so that a long covert
      // cannot clip through a shorter feather from the layer above it.
      if(layer!==undefined){
        const f=max(0,min(1,(abs(p[0])-4.8)/34))
        const d=max(0,(4.1+4.49*ease(f)-p[2])/(15.5-2.1*f))
        // Lift the covert saddle over the wrist, keeping the yellow
        // shoulder band above the first two remiges as the manus twists.
        const saddle=up[1]>0?.58*ease((f-.46)/.28)*ease((1.06-f)/.25)*ease(d*3):0
        const arch=(2.25-1.13*f)*(1.11-.44*d*d)+saddle
        const depth=layer*(.236+.023*wear)*ease(d*3.21)
        const bevel=.139*(1-k*k)+.107*k+.027*seed
        const rootSink=(1-ease(d*6))*.39
        p[1]=12.48-1.04*f-.51*d+up[1]*(arch+depth+bevel-rootSink)
      }
      // Overlap shadows collect beside the rachis of the neighbouring
      // feather. The outer vane bleaches and frays first near the tip.
      const overlap=barb*barb*(.5-k*.41)
      const root=ease((t-(upper?.16:.08))*2.39)
      const sunlit=ease((t-.74)*4)*(.5+.38*wear)
      const edgeLight=1-(.173+.052*seed)*barb-.32*overlap-.32*notch
      const tone=(.43+.57*root)*edgeLight*(.956+.073*seed+.052*wear)
      const painted=hand?tint(shade,k*skew>0?azure:deep,.27*barb+.16*sunlit):
        upper?tint(shade,layer===0?azure:layer===1?ochre:wine,(.1+.13*sunlit)*barb):shade
      // Keep the atlas projection locally planar as the web narrows,
      // preventing chevrons where a full row of texels met a single tip.
      const acrossUv=k*min(.243,offset/r*(flight?.169:.189))*(seed<0?-1:1)
      const alongUv=.035+shaftMark+.018*wear+(.414-.026*wear+.017*seed)*t
      vertex(p,painted,tone,(flight?.25:.75)+acrossUv,min(.496,alongUv))
      if(flight&&q&&j===cols/2)shaft.push([...p,r*(.023-.021*t),undefined,tint(shade,deep,.52)])
      if(flight&&q&&j===(seed>0?cols:0)&&t>.33&&t<.89)edge.push({p,t})
    })
    if(shaft.length){
      // Hold the narrow ridge against the top of its web. Keep the
      // pigment and roughness sampled from that same longitudinal strip.
      const start=uv.length,segments=q===1?4:6
      tube(shaft,base,0,segments)
      for(let i=0;i<shaft.length;i++)for(let j=0;j<=segments;j++){
        const k=start+2*(i*(segments+1)+j)
        uv[k]=.246+j*.008/segments
        uv[k+1]=.036+shaftMark+.018*wear+(.413-.026*wear+.017*seed)*step(i/rows)
      }
      // Small islands of separated barbs break the silhouette along
      // individual flight feathers. Keep their weighting on the vane.
      for(let i=1;i<edge.length;i+=q===2?1:2){
        const {p}=edge[i],prev=edge[i-1].p
        const side=seed>0?1:-1
        const root=add(between(prev,p,.86),across,-.13*side)
        const tip=add(add(p,across,(.026+.045*abs(sin(i+seed)))*side),longAxis,.057)
        tube([[...root,.019],[...tip,.001]],tint(base,white,.049),0,3)
      }
    }
  }

  // Sagittal sections [distance aft/forward, centre height, width, depth].
  // Neck and crown continue the same breast surface and blend into the head rig.
  const trunk=[
    [-18.4,8,.26,.15],[-15,8.12,2.83,1.49],[-11,8.4,4.81,3.55],
    [-6,8.7,6.06,5.52],[0,9.1,6.75,6.87],[4.7,9.84,6.6,7.32],
    [7.8,11.82,5.87,6.91],[10.2,13.46,5.29,5.95],[12.6,14.61,4.76,5.01],
    [14.85,15.19,4.38,4.25],[16.65,15.41,3.69,3.44],[18.1,15.42,2.74,2.64],
    [19.33,15.22,1.36,1.35],[19.66,15.16,.048,.074]
  ]
  function section(z){
    let i=0
    while(i<trunk.length-2&&trunk[i+1][0]<z)i++
    const t=(z-trunk[i][0])/(trunk[i+1][0]-trunk[i][0])
    const row=profile(trunk,i+max(0,min(1,t)))
    return row
  }
  function coat(z,a,offset=0){
    const [,h,w,d]=section(z)
    return [(w+offset)*cos(a),h+(d+offset)*sin(a),z]
  }
  const plumage=(z,a)=>tint(sin(a)<-.15?ruby:scarlet,sin(a)>.21?verm:0xbf291b,ease((z+8)/18))
  const neckWeight=z=>ease((z-6.2)/5.4)
  joint=head
  grid(res(24,52,93),res(19,42,68),(t,u)=>{
    const z=mix(-18.4,19.66,t),a=tau*u
    amount=neckWeight(z)
    vertex(coat(z,a),plumage(z,a),.82+.15*sin(a),.006+.487*u,.505+.487*t)
  })
  // Overlapping breast and scapular tracts. Stagger roots to break up
  // the outline, with shorter, narrower contour feathers along the nape.
  const rows=res(8,15,23)
  for(let i=0;i<rows;i++){
    const station=mix(-11,16.9,i/(rows-1)),count=res(12,23,32)
    for(let j=0;j<count;j++){
      const z=station+.49*cos(j*8.1-i*1.43),[,,w]=section(z)
      const a=(j+.5*(i%2)+.19*sin(i+j*31.17))*tau/count
      if(z>6)continue
      const next=max(-17.7,z-(z<8?res(6.7,5.1,4.05):3.8)+.45*cos(5*a+i))
      const up=[cos(a),sin(a),0],b=(next+z)*.5
      amount=neckWeight(b)
      const paint=plumage(z,a)
      const tip=tint(paint,sin(a)>0?verm:wine,.21+.11*cos(5*a))
      plume(coat(z,a,-.06),coat(b,a+.025,.265),coat(next,a+.048,.082),
        up,max(.28,w*4.55/count),paint,tip)
    }
  }
  // Small, backward-swept crown feathers. Anchor each along the actual
  // curvature of the skull and nape. Forked ends break the edge in profile.
  const strands=[]
  function strand(a,b,c,normal,r,col,fade,tip=col,filament=false) {
    const side=norm(cross(sub(c,a),normal))
    const start=pos.length/3
    if(filament)strands.push([start,norm(normal)])
    for(let i=0;i<4;i++){
      const t=i/3,mid=curve(a,b,c,t),half=r*[.19,1,.79,.015][i]
      const hue=tint(col,tip,t*t)
      for(const s of sides){
        const point=add(mid,side,half*s)
        if(filament)vertex(point,hue,fade*(.83+.14*t+.084*s),.25+s*.009,.654+.232*t)
        else vertex(point,hue,fade*(.78+.21*t+.041*s),.75+s*.148,.043+.429*t)
      }
      if(i){
        const j=start+i*2
        index.push(j-2,j-1,j,j-1,j+1,j)
      }
    }
  }
  const groom=res(281,3320,7570)
  for(let i=1;i<=groom;i++){
    const f=i/groom,z=3.93+f*15.55
    const sweep=.846+.74*ease((z-15.6)/3.3)+1.89*(1-ease((z-7.9)/4.3))
    const a=PI/2+(2*(i*.61803398875%1)-1)*sweep
    const curl=sin(i*17.271),s=cos(a),size=(2.15-1.21*f+.36*curl)*res(1.35,1,.82)
    const from=coat(z,a,-.046)
    const b=coat(z-.51*size,a-.025*s,.164+.039*curl)
    const c=coat(z-size,a-.054*s+.015*curl,.119+.039*cos(i*71.7))
    const paint=tint(scarlet,verm,.31+.26*sin(i*2.87))
    amount=neckWeight(z-.51*size)
    const normal=[s,sin(a),.87*ease((z-15.3)/3.67)]
    strand(from,b,c,normal,(.129-.064*f)*res(1.6,1,.79),paint,1+.097*curl,scarlet,true)
    if(q&&i%2===0){
      const barb=coat(z-size*1.16,a-.054*s+.022*curl,.121+.061*sin(i*5))
      strand(b,c,barb,normal,.024,paint,1.03,ruby,true)
    }
  }
  amount=1
  // Graduated rectrices, with the two central scarlet feathers extending
  // well past the turquoise rump and the shorter blue outer streamers.
  joint=tail
  for(const s of sides)for(let j=5;j>=0;j--){
    const start=skin.length
    const len=[63,57.61,48.2,40.4,34.7,29.6][j]+.68*sin(j*3.63+s*1.76),x=s*(1.07+j*1.16)
    plume([s*(.31+j*.43),9.55,-9],[x*.96,7.23,-len*.63],[x,6.44-.15*j,-len],
      Y,1.99-.115*j,j<3?ruby:blue,j<2?scarlet:azure,true,s*.063,.44)
    for(let k=start;k<skin.length;k+=4){
      const t=(-pos[k/4*3+2]/unit-9)/(len-9)
      const open=ease(t)*(.037+.96*ease(j/5))
      skin[k+1]=fan[s]
      weight[k]=1-open
      weight[k+1]=open
    }
    plume([s*(.18+j*.5),12.3,-8.9],[x*.57,11,-15.55],[x*.62,9.3,-25+j*.66],
      Y,1.27,blue,azure,false)
  }

  // Radial remiges attach to the hand and open into a graded fan.
  const primaries=[
    [33.41,-15.38],[36.97,-15.13],[40.36,-14.71],[44.31,-13.97],[48.67,-12.23],
    [52.71,-10.31],[56.27,-7.93],[58.83,-5.18],[59.12,-2.11],[56.25,.57]
  ]
  for(const s of sides){
    joint=wing[s]
    const wingStart=skin.length
    // Leading edge over the radius and folded hand.
    const arm=[[2.28,12.19,1.35,2.31,1.89],[6,12.24,1.42,5.18,2.91],
      [13.8,12.46,1.48,5.91,2.17],[22,12.05,3.49,5.35,1.76],
      [29,11.86,5.76,4.17,1.53],[33.8,11.62,6.89,3.09,1.22],
      [40.2,11.31,6.07,2.47,.98],[46.5,10.94,4.84,1.83,.5],[54,10.55,1.87,.12,.07]]
    grid(res(17,34,62),res(9,16,24),(t,u)=>{
      const [x,y,z,w,h]=profile(arm,t*(arm.length-1)),a=tau*u
      const shade=tint(scarlet,blue,ease((x-33)/9))
      vertex([s*x,y+h*cos(a),z+w*sin(a)],shade,.78+.21*cos(a),.005+.49*u,.505+.49*t)
    },s<0)
    for(let i=0;i<11;i++){
      const f=i/10,a=4+f*20,x=4.88+f*25.27,z=-12.15-4.4*sin(PI*f*.73)
      const wear=.39*cos(i*2.79+.41*s)+.25*sin(i*5.13)
      plume([s*a,12.56,1+4*f*f],[s*(x*.98),13.19,-6.31],[s*x,10.51-.38*f+.26*wear,z+wear],
        Y,2.53+.15*wear,tint(blue,azure,.17+.116*sin(i*3.4)),cobalt,true,.18*s,.72)
    }
    primaries.forEach(([x,z],i)=>{
      const f=i/9,o=25.5+11.65*f,wear=.48*cos(5.12*i+2.31*s)
      joint=rays[s][i]
      const a=insertion(s,i),b=[s*(x*.56+o*.44+1.7),12.42,(z+8)*.5+.71]
      const c=[s*(x+wear),9.43+.75*f+.28*cos(2*i+s*.36),z+.49*wear]
      plume(a,b,c,Y,2.46-.71*f,
        tint(blue,cobalt,.21+.137*cos(i*2.9)),deep,true,s*(.18+.21*f),.739+.126*f+.068*sin(i*3.4))
      // The greater primary coverts cup the broad proximal vanes. They
      // follow each finger's pivot, leaving only its distal web exposed.
      const reach=.558-.099*f+.026*wear
      const saddle=curve(a,b,c,reach*.57),tip=curve(a,b,c,reach)
      if(i>=2)plume(add(a,Y,-.51),add(saddle,Y,.72),add(tip,Y,.331),Y,1.99-.52*f,
        tint(blue,azure,.25+.21*wear),tint(blue,cobalt,.43+.29*wear),false,s*.119,.61)
      if(q)plume(add(a,Y,-.19),add(saddle,Y,-.84),add(tip,Y,-.27),[0,-1,0],
        2.07-.31*f,tint(ruby,deep,ease((f-.66)*3)),tint(wine,deep,.28+.66*f),false,s*.076,.76)
    })
    joint=wing[s]
    // Red lesser coverts overlap a golden band. Blue-green tips are
    // strongest along the transition to the hand and the rear margin.
    for(const face of sides)for(let row=0;row<(face<0?2:4);row++){
      const n=res(10,16,20)+row*2
      for(let i=0;i<n;i++){
        const wobble=.68*sin(i*8.42+.87*row+2.1*face+.24*s)+.32*cos(i*3.57+s*.17)
        const f=(i+.149*wobble)/(n-1),x=4.8+f*(32.4-1.2*row),y=12.5-1.02*f
        const a=1.58+4.49*ease(f),span=13.66-3.12*row-1.73*f+.69*wobble+.39*sin(6*f+row*1.71)
        const shift=(.37+5.39*f)*(1-.12*row)
        const lift=face*(2.32-1.16*f+.093*row+.11*sin(i*3.177+row*.342))
        const warmth=.203+.19*sin(i*3.81+row*2.2)
        const color=face<0?ruby:row>1||f>.82-.023*row?tint(scarlet,ruby,warmth):
          row?tint(gold,ochre,warmth):tint(ochre,gold,warmth)
        const handTip=tint(row?gold:tint(0x268473,blue,f),blue,ease((f-.76)/.19))
        const tip=face<0?scarlet:row>1?tint(verm,ruby,warmth):handTip
        plume([s*x,y+lift*.51,a+2.13],[s*(x+shift*.73),y+lift*1.66,a-span*.42],
          [s*(x+shift+.23*wobble),y+lift*.63-.69+face*.23*row,a-span+.23*cos(i*2.51+row*.83)],
          [0,face,0],(.81*f+1.13)*(res(1.46,1,.92))+.63+.107*wobble,color,tip,false,.07*s,.72+warmth*.41,row)
      }
    }
    if(q){
      // Small, tightly laid coverts envelop the leading edge between
      // the shoulder and carpus, toward the forward-facing alula.
      const n=res(0,22,31)
      for(let j=0;j<n;j++){
        const stagger=sin(j*2.7+.32*s)
        const f=(j+.21*stagger)/(n-1)
        const [x,y,z,w,h]=profile(arm,1+4.79*f)
        const a=[s*x,y+h*.59,z+w*.78]
        const b=[s*(x+.31+.66*f),y+h*1.12+.07,z+w*.52]
        const c=[s*(x+.61+2.17*f+.34*stagger),y+h*1.015+.01,z+w*(.03+.162*stagger)]
        const col=tint(scarlet,blue,ease((f-.79)/.22))
        plume(a,b,c,Y,res(1,1.41,.998)+.118*stagger,col,tint(col,wine,.09),false)
      }
      // Small, swept coverts occupy the gaps above the carpal ridge.
      // Each pair follows a slightly different course through the tract.
      for(let j=0;j<res(0,36,66);j++){
        const v=sin(j*6.73+.51*s),t=cos(j*3.95)
        const f=(j+.24*v)/res(1,36,66)
        const [x,y,z,w,h]=profile(arm,.97+4.48*f)
        const base=tint(scarlet,blue,ease((f-.83)/.26))
        const pt=(u,r,d)=>[s*(x+d),y+(h+r)*cos(u),z+(w+r)*sin(u)]
        plume(pt(1.03+.17*t,-.05,0),pt(.68+.22*t,.32,.34+.36*f),
          pt(.18+.24*t+.09*v,.191,.71+1.32*f+.19*v),Y,.788+.148*v,
          tint(base,ruby,.22),tint(base,verm,.15),false,.149*s)
      }
      for(let i=1;i<=res(0,368,611);i++){
        const f=i/res(1,368,611),v=(i*.61803398875)%1
        const [x,y,z,w,h]=profile(arm,.79+5.4*f)
        const a=.31+1.28*v
        const surf=(u,r,d)=>[s*(x+d),y+(h+r)*cos(u),z+(w+r)*sin(u)]
        const l=.63+.27*sin(3.7*i)
        const paint=tint(scarlet,blue,ease((f-.74)/.24))
        strand(surf(a,-.004,0),surf(a-.14*l,.079,.37),surf(a-.35*l,.052,.72+.51*f),
          [0,cos(a),sin(a)],.147,paint,.986+.093*sin(i*1.58),tint(paint,verm,.09))
      }
    }
    for(let i=0;i<5;i++)plume([s*33,12.19,7.81],[s*(38+i),12.62,6.31],
      [s*(42+i*1.75),11.34,1.7+i*.41],Y,1.07,blue,cobalt,false)
    // Paint after assembly so feathers, attachments and individual barbs
    // receive the same continuous elbow and carpal gradients at any LOD.
    // Distal webs also inherit a local pivot along their projected shaft.
    const bases=primaries.map(([x,z],i)=>{
      const [a,,b]=insertion(1,i),dx=x-a,dz=z-b
      return {a,b,dx,dz,inv:1/(dx*dx+dz*dz)}
    })
    for(let k=wingStart;k<skin.length;k+=4){
      const p=k/4*3,x=abs(pos[p]/unit),z=pos[p+2]/unit
      const radius=ease((x-8.74)/13.9),hand=ease((x-21.7)/15.66)
      const digit=rays[s].indexOf(skin[k])
      let spread=0
      if(digit>=0){
        const {a,b,dx,dz,inv}=bases[digit]
        const along=((x-a)*dx+(z-b)*dz)*inv
        spread=ease((along-.23)/.79)*ease((x-24)/13)
      }
      skin[k]=wing[s]
      skin[k+1]=elbow[s]
      skin[k+2]=wrist[s]
      skin[k+3]=digit>=0?rays[s][digit]:0
      weight[k]=(1-spread)*(1-radius)
      weight[k+1]=(1-spread)*radius*(1-hand)
      weight[k+2]=(1-spread)*radius*hand
      weight[k+3]=spread
    }
    // Zygodactyl toes curve two forward and two backward. Each ends in
    // a sharply inflected claw. Raised scutes follow the digital joints.
    joint=foot[s]
    tube([[s*2.82,6.38,-2.57,1.09],[s*2.77,3.39,-4.91,.81],
      [s*2.66,2.47,-6.32,.66],[s*2.55,2.11,-6.96,.73]],0x514c48,2,res(7,11,15))
    for(let j=0;j<4;j++){
      const dir=j<2?1:-1,x=s*(2.56+(j%2?.51:-.51)),len=(j===0||j===3?3.65:2.91)
      const toe=t=>[x+s*(j%2?1:-1)*t*.51,2.27-1.05*sin(t*1.7),-6.43+dir*len*t]
      const parts=Array.from({length:res(5,11,16)},(_,k)=>k)
      tube(parts.map(k=>{const t=k/(parts.length-1);return [...toe(t),.39-.117*t+.043*cos(7*PI*t)]}),0x55504b,2,res(5,8,11))
      if(q)for(let k=0;k<7;k++){
        const t=.13+k*.124,w=.34-t*.081,P=toe(t)
        const row=[]
        for(let l=0;l<=6;l++)row.push([P[0]+cos(l*PI/6)*w,P[1]+sin(l*PI/6)*w,P[2],.065])
        tube(row,0x766862,2,4,Z)
      }
      const [X1,Y1,Z1]=toe(1)
      tube([[X1,Y1,Z1-dir*.15,.272],[X1,1.21,Z1+dir*.46,.243],
        [X1,.89,Z1+dir*.96,.176],[X1,.44,Z1+dir*1.08,.089],[X1,.073,Z1+dir*.93,.006]],0x221d1b,2,res(6,10,16))
    }
  }

  joint=head
  // The pale cheek is a curved skin patch following the skull, rather
  // than an eye disc. Curves run from the gape to the brow on each side.
  const facial=(s,y,z,raised=0)=>{
    const [,h,w,d]=section(z),f=(y-h)/d
    return [s*(w*sqrt(max(.015,1-f*f))+.087+raised),y,z]
  }
  for(const s of sides){
    const mask=(t,u,lift=0)=>{
      const lo=mix(10.21,12.18,u)+.14*sin(PI*u)
      const hi=mix(17.22,16.51,u)+.73*sin(PI*u)+.046*sin(15.84*u)
      const left=mix(10.81,12.68,t)-.72*sin(PI*t)+.87*pow(1-t,6)+.36*pow(t,5)
      const right=mix(15.82,17.95,t)+.45*sin(PI*t)-.67*pow(t,7)
      return facial(s,mix(lo,hi,t),mix(left,right,u),lift)
    }
    grid(res(10,25,47),res(12,26,46),(t,u)=>{
      const corner=sin(PI*t)*sin(PI*u)
      const wrinkle=.012*sin(52*t+2*cos(u*6)+sin(32*u))*corner
      const tinting=.73+.24*t+.04*cos(29*u+22*t)
      // Place the open eye socket over the excluded orbit on the skin atlas.
      const px=448+275*u+70*t**6*(1-u)
      const py=179+(1-t)*(465-182*u)*(1-.44*t)
      vertex(mask(t,u,wrinkle),0xfffaf8,tinting,(3100+px)/4096,(2100+py)/4096,3)
    },s>0)
    if(q){
      // The transition from bare skin to the small feathers on the cheek
      // and brow carries a narrow fringe directed back towards the nape.
      const brows=res(0,519,1012)
      for(let i=1;i<=brows;i++){
        const u=i/brows,v=i*.61803398875%1,w=sin(i*11.14)
        const root=mask(1,u,.036)
        const at=(t,offset)=>facial(s,
           root[1]+.86*v+.104*w-.324*t-.047*t*sin(u*21),
           root[2]+.46+.16*w-t*(.69+.16*v),offset)
        strand(at(0,.006),at(.54,.063),at(1,.058+.033*w),[s,.28,.21],
          .018+.009*v,tint(ruby,scarlet,.6+.29*w),1.08+.082*w,verm,true)
      }
      // Fine red feather tips along the transition from the forehead to
      // the cere, following the curve of the adjoining bare patch.
      for(let i=0;i<res(0,245,440);i++){
        const f=i/res(1,245,440),v=i*.61803398875%1,w=sin(i*6.71)
        const z=17.64+f*1.87
        const a=.11+v*.96-.17*f
        const at=(dz,da,h)=>coat(z+dz,s>0?a+da:PI-a-da,h)
        strand(at(.107,.006,.004),at(-.24,.01,.132),at(-.48-.12*w,-.076,.114),
           [s, sin(a),.58],.031,tint(ruby,scarlet,.63+.26*w),1.03+.156*w,verm,true)
      }
      for(let i=0;i<res(0,295,471);i++){
        const t=i/res(1,295,471),w=sin(i*14.12),root=mask(t,.003,.033)
        const end=facial(s,root[1]-.47+.19*w,root[2]-.88,.078)
        const start=mask(t,.024+.018*w,.017)
        strand(start,root,end,[s,0,0],.021+.008*w,ruby,1+.22*w,scarlet,true)
      }
      // Fine folds form half-rings below and behind the eye. A few isolated
      // red filaments cross them near the back of the cheek.
      for(let j=0;j<5;j++){
        const arc=u=>.06+j*.087+.073*sin(3.84*u+j*.26)+.008*sin(16*u+j)
        for(let i=0;i<14;i++){
          const u=.14+i*.049-.012*sin(j*17+i*.52)
          if((j===6&&i>2)||sin(7.2*i+j*51)>.46)continue
          const tinting=tint(0x913527,0xf1d8c1,.48+.28*sin(i*4-j*1.9))
          const end=u-.073-.012*sin(i*4+j)
          strand(mask(arc(u),u,.029),mask(arc(u-.035),u-.035,.063),
            mask(arc(end)-.008,end,.052),[s,0,0],.009,tinting,1.07)
        }
      }
    }
    const eyeY=15.73,eyeZ=14.67
    const pole=facial(s,eyeY,eyeZ,.139)
    const axis=norm([s,.091,.287]),up=norm(cross(Z,axis)),right=norm(cross(axis,up))
    // Annular cornea, pupil, flecked straw iris, dark limbus and folded lids.
    const orbit=[[.001,.286,0x08090d],[.13,.27,0x070709],[.186,.25,0x080809],[.211,.245,0x655948],
      [.245,.237,0xbeb090],[.31,.228,0xe9dcca],[.394,.192,0xe8dcbc],[.435,.17,0xcbbf9b],
      [.464,.157,0x655b43],[.486,.137,ink],[.501,.119,black],[.518,.137,0x9c7964],
      [.548,.147,0xe4c8a5],[.59,.115,0xc39c82],[.615,.055,0x8c7065],[.658,.08,0xd8baab],
      [.709,.021,0xa28274],[.759,.019,0xd4b3a5],[.88,-.169,pearl]]
    const optic=(h,dy,dz)=>add(add(add(pole,axis,h),up,s*dy),right,dz)
    grid(orbit.length-1,res(20,76,124),(t,u,i)=>{
      const [r,h,col]=orbit[i],a=tau*u
      const wet=i<11,lid=ease((r-.435)/.21),sky=cos(a),corner=sin(a)
      const height=h+lid*(.018*sin(a*7)+.015*cos(a*11+3*r))
      const point=optic(height,r*sky*(1-.093*lid)+.051*lid*corner,
        r*corner*(1+.189*lid*corner*corner))
      const shadow=1-(wet?.27:.085)*max(0,sky)**2
      const fiber=sin(27*a+.82*sin(17*a))+sin(34*a+sin(14*a)+7*r)+.69*sin(12*a+2.8*r)
      const pigment=i>=4&&i<=8?.90+.073*fiber:1
      const reflected=wet&&i<=3?.052*max(0,sky+.2*corner)**2:0
      vertex(point,tint(col,0x8da9bc,reflected),pigment*shadow,.999,.999,wet?1:3)
    },s>0)
    if(q){
      // A narrow fold of the upper lid casts a soft shadow on the iris.
      const brow=[]
      for(let j=0;j<=22;j++){
        const a=(j/22-.5)*PI*.92,weight=sin(j/22*PI)
        brow.push([...optic(.108+.028*weight,.511*cos(a)+.051*sin(a),.691*sin(a)),.003+.048*weight])
      }
      tube(brow,0xcfaa8c,3,5)
      // Small catchlight in the corneal dome, graded at the perimeter.
      grid(2,12,(t,f,i)=>{
        const p=optic(.269+.006*(1-t),.142+.031*t*cos(tau*f),.101+.046*t*sin(tau*f))
        vertex(p,[0xf2efde,0xc8cfc6,0x131514][i],1,.999,.999,1)
      },s>0)
    }
    // Front edge of the cheek and the narrow cere above the culmen.
    const edge=[]
    for(let j=0;j<8;j++)edge.push([...mask(.08+.072*j,.98,.02),.046])
    tube(edge,0x866052,3,5,Y)
  }
  // Horn sheath. Each section carries its own orientation so the tomium
  // turns in toward the chin while the outer ridge remains convex.
  function bill(rows,lower=false){
    grid(res(11,24,47),res(15,31,57),(t,f)=>{
      const [z,y,width,depth,angle]=profile(rows,t*(rows.length-1)),a=tau*f
      const x=width*cos(a),side=sin(a)
      const d=depth*side
      const p=[x,y+d*cos(angle),z+d*sin(angle)]
      const streak=sin(7*a+.55*sin(9*t))*.051
      const keratin=tint(0xfff4ea,0xae8866,.04+.34*t+.069*sin(4*a+t))
      const jaw=ease((.33-t+.038*sin(5*t))/.139)*ease((.17-side)/.54)
      const c=lower?tint(0x131312,0x4b4033,.37+.21*sin(a*4.8)+.083*sin(a*18+t*4)):
        tint(keratin,ink,max(jaw,1-ease((t-.093+.12*side)/.17),ease((t-.63+.068*(1-side))/.228)))
      vertex(p,c,.91+.09*side+streak,.506+.325*f,.505+.488*t,2)
    })
  }
  const upper=[[14.84,13.47,1.66,1.09,0],[15.73,13.3,3.48,1.82,.08],
    [17.21,13.04,3.41,2.08,.26],[18.68,12.53,2.82,2.24,.65],
    [19.07,11.28,2.34,2.31,1.33],[18.85,9.55,1.58,1.91,1.83],
    [18.04,8.02,.91,1.08,2.18],[17.13,7.04,.37,.36,2.42],[16.47,6.41,.04,.053,2.61]]
  bill(upper)
  bill([[10.17,10.44,.51,.46,0],[11.64,10.51,3.55,1.51,.04],[13.34,10.31,3.86,2.43,.07],
    [14.96,10.33,3.64,2.57,.12],[16.28,10.53,3.03,2.33,.14],[17.55,10.54,.47,1.46,.12]],true)
  for(const s of sides){
    // Sample the horn itself for the raised cere and recessed naris.
    function horn(t,a,h){
      const [z,y,w,d,b]=profile(upper,t)
      return [s*(w+h)*cos(a),y+(d+h)*sin(a)*cos(b),z+(d+h)*sin(a)*sin(b)]
    }
    const lip=[]
    for(let i=0;i<=14;i++)lip.push([...horn(2.05+.34*i/14,.46+i*.079,.022),.105])
    tube(lip,0x9a785f,3,res(5,7,10),Y)
    const nose=[[.002,.029,black],[.62,.038,ink],[.7,.075,0x4e3528],[.79,.119,0x886750],
      [.92,.129,0xbaa189],[1.18,.074,0xac8c70],[1.4,-.016,0x725541]]
    grid(nose.length-1,res(12,22,38),(t,f,i)=>{
      const [r,h,col]=nose[i],a=tau*f
      vertex(horn(2.42+.14*r*cos(a),.61+.067*r*sin(a),h),col,1,.999,.999,2)
    },s<0)
  }

  const geometry=new T.BufferGeometry()
  for(const [name,values,n,Format=Float32Array] of [['position',pos,3],['color',rgb,3],['uv',uv,2],
      ['tissue',tissue,1],['skinIndex',skin,4,Uint16Array],['skinWeight',weight,4]]){
    geometry.setAttribute(name,new T.BufferAttribute(new Format(values),n))
  }
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Cambered fibres inherit the skin's mean normal, retaining the local
  // strand tilt without pinpoints of darkness at bifurcated tips.
  const normals=geometry.attributes.normal
  for(const [start,N] of strands){
    for(let i=start;i<start+8;i++){
      const n=[normals.getX(i),normals.getY(i),normals.getZ(i)]
      normals.setXYZ(i,...norm(between(n,N,.61)))
    }
  }
  geometry.computeBoundingSphere()
  return {geometry,rig,unit}
}

