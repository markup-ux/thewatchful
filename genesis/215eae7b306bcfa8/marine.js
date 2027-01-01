import {tissue} from './tissue.js'
// The lengths here are camera extents in game metres. Use the wingspan
// for a ray and the whole vertical silhouette for a jelly or seahorse.
export const marineList=[
  ['humpback','Humpback whale','Oceans worldwide',7.8,1.64,1.48],
  ['orca','Orca','Oceans worldwide',5.65,2.13,1.29],
  ['dolphin','Bottlenose dolphin','Warm and temperate seas',2.58,2.57,.82],
  ['whaleShark','Whale shark','Tropical and warm temperate seas',6.66,1.12,1.75],
  ['reefShark','Blacktip reef shark','Indo-Pacific reefs',1.73,1.31,1.14],
  ['manta','Reef manta ray','Tropical Indo-Pacific',3.88,1.26,1.83],
  ['greenTurtle','Green sea turtle','Tropical and subtropical seas',1.42,.61,.93],
  ['octopus','Common octopus','Mediterranean and eastern Atlantic',1.06,.29,2.28],
  ['moonJelly','Moon jelly','Coastal waters worldwide',.69,.137,1.3],
  ['seahorse','Lined seahorse','Western Atlantic',.29,.11,1.38],
  ['clownfish','Ocellaris clownfish','Indo-West Pacific reefs',.226,.31,1.38],
  ['angelfish','Emperor angelfish','Indo-Pacific reefs',.41,.425,1.87],
  ['blueTang','Regal blue tang','Indo-Pacific reefs',.36,.54,1.16],
  ['lionfish','Red lionfish','Indo-Pacific reefs',.495,.29,1.99],
  ['butterflyfish','Threadfin butterflyfish','Indo-Pacific reefs',.32,.36,1.45],
  ['parrotfish','Stoplight parrotfish','Caribbean and western Atlantic',.57,.46,1.67]
].map(([id,name,range,length,speed,depth])=>({id,name,range,length,speed,depth,type:'sea'}))

const {PI,sin,cos,sqrt,hypot,abs,min,max,exp}=Math,tau=PI*2
const cache=new WeakMap()
const sides=[-1,1]
const add=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz]
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const arc=(a,b,c,t)=>lerp(lerp(a,b,t),lerp(b,c,t),t)
const clip=x=>min(1,max(0,x))
const path=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const ink=0x061123,ivory=0xfff8df,white=0xf4fdff,gold=0xffca4c,coral=0xff793e

// Measured in hundredths of the silhouette length from tail to snout.
// [axial position, half breadth, half depth, elevation of lateral axis].
// Eye centres use the local section rather than a flat side projection.
// The atlas baker uses these same stations for optical pattern registration.
export const reefProfiles={
  clownfish:{
    eye:[38.6,.327,3.61,0x994515],gill:22,lip:0xed8849,
    shape:[[-32,0,0],[-29,2.3,5.3],[-23,3.7,6.2],[-16,4.7,7.3],[-9,5.9,10.7],[1,7.5,14.3],[15,8.86,16.65],[26,8.42,16.28,-.29],[34,7.34,13.46,-.61],[40,5.6,9.57,-.57],[46,3.82,4.43,-.42],[48.8,2.41,1.81,.1],[50,.06,.17,.26]]
  },
  blueTang:{
    eye:[37.4,.432,3.07,0x383647],gill:23,lip:0x5581ad,
    shape:[[-32,0,0],[-28,2.1,4.37],[-23,2.7,5.02],[-15,3.56,10.6],[-6,4.86,15.43],[5,6.23,18.52],[17,6.4,19.07],[28,5.84,16.49],[36,5.2,12.02,-.23],[43,3.78,6.58,-1.52],[47,2.53,3.17,-2.37],[49.2,1.4,1.32,-2.68],[50,.05,.1,-2.72]]
  },
  angelfish:{
    eye:[36.24,.334,2.93,0x413425],gill:23,lip:0x86b8c9,
    shape:[[-32,0,0],[-29,1.69,6.21],[-24,2.71,7.76],[-15,4.56,14.81],[-4,6.3,20.63],[11,8.3,24.31],[22,8.05,23.65],[32,6.59,19.28,-.28],[39,5.31,13.42,-1.44],[44,4.12,7.68,-3.8],[47,2.9,3.43,-5.19],[49.21,1.52,1.67,-5.53],[50,.06,.12,-5.52]]
  },
  butterflyfish:{
    eye:[33,.292,3.3,0x312e26],gill:21,lip:0xd8cbc2,
    shape:[[-32,0,0],[-27.2,1.93,5.22],[-22,2.76,6.1],[-15,3.75,12.43],[-3,5.12,20.26],[12,6.29,24.86],[22,5.76,23.96],[30,5.22,18.49],[37,3.97,11.57,-1.44],[42,2.82,5.08,-4.31],[46,1.81,2.44,-5.25],[49.3,1.1,1.26,-5.34],[50,.06,.1,-5.41]]
  },
  parrotfish:{
    eye:[34.8,.416,2.43,0xc2be82],gill:21.3,lip:0x59a59a,
    shape:[[-32,0,0],[-28,2.76,5.27],[-22,4.02,5.85],[-11,5.7,9.81],[3,8.78,13.57],[19,9.91,15.73],[29,9.56,14.78,.34],[38,8.26,12.59,.39],[44,6.2,8.59,-.84],[47.4,4.43,4.8,-2.25],[49.16,2.74,2.16,-3.04],[50,.07,.13,-3.23]]
  },
  lionfish:{
    eye:[36.2,.466,4.02,0x683526],gill:18.6,lip:0xc9917b,
    shape:[[-32,0,0],[-29,2.49,4.82],[-23,3.41,5.61],[-11,5.7,9.98],[5,8.8,15.1],[19,12.1,18.62],[30,11.32,17.56,-.92],[37,9.14,14.18,-1.61],[43,6.58,8.71,-4.26],[47,4.7,5.13,-5.23],[49.05,2.38,2.12,-5.36],[50,.07,.12,-5.32]]
  }
}
export function reefSection(stations,z){
  let i=0
  while(i+2<stations.length&&z>stations[i+1][0])i++
  const a=stations[max(0,i-1)],b=stations[i],d=stations[i+1],e=stations[min(i+2,stations.length-1)]
  const t=clip((z-b[0])/(d[0]-b[0]))
  const f=k=>{
    const B=b[k]||0,D=d[k]||0,L=(D-(a[k]||0))*.5,R=((e[k]||0)-B)*.5
    return B+t*(L+t*(3*(D-B)-2*L-R+t*(2*(B-D)+L+R)))
  }
  return [max(.001,f(1)),max(.001,f(2)),f(3)]
}

// The markings use undeformed skin coordinates, so the outlines follow
// the animal when it swims. A single shader program serves the whole reef.
// The same markings are evaluated in the 4K baker and on the distance
// mesh. This keeps the GPU program independent of the six pigment fields.
export function reefPaint(id){
  const {shape,eye,gill}=reefProfiles[id]
  const [ez,eb]=eye,[,eh,ec]=reefSection(shape,ez)
  const ey=eh*eb+ec
  const clamp=clip,bell=x=>exp(-x*x),fade=x=>{x=clip(x);return x*x*(3-2*x)}
  const mix=lerp,cream=[251,248,233],sun=[255,197,15]
  function field(z,y,b,t,dy,rim,k){
    const eddy=.09*sin(z*3.21+y*1.86)+.073*cos(y*3.31+.47*z)+.12*sin(1.32*y+z*.32)
    const upper=fade(b+.21)
    if(id==='clownfish'){
      // Narrow sepia piping outlines the bars. The second has a
      // characteristic forward tongue over the base of the pectoral.
      const cheek=abs(z-26.63+3.1*sin(2.27*b)+1.41*b*b)-3.64+.36*b
      const saddle=abs(z+.58-6.14*bell((b-.06)*2.68)-1.3*b)-3.73-1.88*bell(b*2.8)
      const peduncle=abs(z+21.43+.87*b)-2.81+.24*b
      const d=min(cheek,saddle,peduncle)+eddy
      const blaze=mix([255,126,28],[194,48,10],upper*.71+.17*bell((z-11)*.11))
      const border=mix([31,16,16],blaze,fade((d-.5-.33*upper)*2.02))
      return mix(mix([255,245,218],[186,207,224],upper*.84),border,fade((d+.14)*2.74))
    }
    if(id==='blueTang'){
      // A black palette runs back from the eye and forks around the
      // island of blue. The yellow triangle starts ahead of the spine.
      const blue=mix([88,155,246],[44,64,205],fade(b+.86))
      const ink=[10,15,42]
      const arch=.214+.008*(z-10)+.00009*(z-8)**2
      const bar=.11+.0116*(z+9)-.19*bell((z+9)*.11)
      const eyeBridge=ey+.32*(ez-z)-.011*(z-ez)**2
      const band=max((b-arch)*17,(2.86+.034*(20-z)-abs(y-bar*15))*fade((29-z)/6))
      let p=mix(blue,ink,fade(band+.55+eddy)*fade((27-z)/6))
      p=mix(p,ink,fade((y-eyeBridge+.92+eddy)*1.5)*fade((ez+1-z)/5)*fade((z-18)/5))
      const island=((z-2.65)/11.47)**2+((y-7.18-.038*z)/3.01)**2
      p=mix(p,[29,79,191],fade((1-island)*8+eddy))
      p=mix(p,ink,fade((.84-abs(b))*6)*fade((-z-13)*.43))
      return mix(p,[255,207,23],fade(((-z-12.8)*.456-abs(y+.13)+eddy)*1.36))
    }
    if(id==='angelfish'){
      // Adult emperor. Irregular blue filaments follow the curved
      // yellow stripes, the snout and the rear margin of the operculum.
      const arc=y+.18*z-.0053*z*z+.058*y*cos((z+24)*.092)
      const stripe=sin(arc*1.49+.21*eddy+.18*sin(.44*z+arc*.19))
      let p=mix([29,74,163],[247,210,56],fade(.52+stripe*1.7))
      const side=z-19-.176*y-.0138*y*y+eddy
      const bib=min(side,30.1+.21*y-z,y+15.1)
      p=mix(p,[55,163,233],fade((bib+1.51)*1.53))
      p=mix(p,[9,25,56],fade(bib*1.9))
      const white=fade((z-29.9-.21*y)*1.6)
      p=mix(p,mix([205,224,231],[118,173,221],fade((y+4)*.17)),white)
      const mask=((z-ez-.29*(y-ey))/6.43)**2+((y-ey)/6.06)**2+.05*eddy
      p=mix(p,[81,177,248],fade((1.42-mask)*4))
      p=mix(p,[9,19,47],fade((1.07-mask)*6))
      return mix(p,[231,209,64],fade((y-12.7+(z-33)*1.07)*.9)*fade((z-21)*.42))
    }
    if(id==='lionfish'){
      const cheek=fade((z-23)*.2)
      const j=z+.26*y-1.33*sin(z*.186+y*.082)+.31*sin(.72*y+.22*z)
      const ray=(z-ez)*.77+(y-ey)*.46
      const line=(j*.755+.261*eddy)*(1-cheek)+(ray+.59*sin(y*.6))*cheek
      const sepia=mix([80,31,31],[167,71,45],.47+.38*sin(.35*j)+.11*k)
      const fine=fade((cos(3*line+.6*sin(.58*y))-.76)*7)
      const chalk=fade((cos(line)-.24+.06*k)*5)
      const d=((z-ez)/6.51)**2+((y-ey)/6.74)**2
      return mix(mix(sepia,[227,171,134],fine*.77),cream,clamp(chalk-.84*bell(d)))
    }
    if(id==='butterflyfish'){
      const line=cos((z+.86*abs(y-.14*z-1.17)-.22*y+.28*eddy)*1.36)
      const slash=fade((line-.721)*5)*fade((29-z)/7)
      let p=mix(cream,[62,51,40],slash)
      p=mix(p,sun,fade((.66*y-3.71-z+eddy)*.51))
      const mask=abs(z-ez+.34*(y-ey)+.006*(y-ey)**2)-3.86+.081*(ey-y)+eddy
      return mix(p,[24,22,24],fade((.27-mask)*1.88))
    }
    // Terminal-phase stoplight parrotfish. Each plate has its own
    // crescent of teal, a pink centre and a dark leading edge.
    let p=mix([29,111,92],[47,174,133],.26+.4*t+.23*k)
    p=mix(p,[150,94,91],.59*bell((t-.29)*3.8)*bell(dy*3.8))
    p=mix(p,[93,199,155],.67*rim)
    const cheek=z-gill+3.22*cos(b*3.4)+eddy
    const orbit=Math.atan2(y-ey,z-ez)
    const radial=fade((sin(orbit*8+.22*y)-.49)*6)*bell((z-ez)/6.7)*bell((y-ey)/5.7)
    const branch=abs(y+3.11+.16*(z-45)-2.55*sin(.29*(z-42)))
    const streak=min(branch,abs(y+8.7+.44*(z-31)+1.23*cos(.41*z)))
    let face=mix([42,151,133],[188,129,97],clamp(radial*.44+.72*fade((1.42-streak+eddy)*1.77)))
    face=mix(face,[135,60,49],fade((-b-.71)*7))
    p=mix(p,face,fade(cheek*.59))
    const signal=((z-20.82)/2.24)**2+((y-2.04)/1.68)**2
    const caudal=((z+25.41)/3.46)**2+((y-1.7)/4.96)**2
    return mix(p,[255,199,41],fade((1-min(signal,caudal))*3.8))
  }
  return field
}

const marked=['orca','whaleShark']
function markings(material,species){
  const prepare=material.onBeforeCompile,baseKey=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>baseKey+'-watchful-reef-v2'
  material.onBeforeCompile=(shader,renderer)=>{
    prepare.call(material,shader,renderer)
    shader.uniforms.reefKind={value:species}
    shader.vertexShader='attribute vec3 patternPoint; varying vec3 reefCoord;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nreefCoord = patternPoint;')
    shader.fragmentShader=`
      varying vec3 reefCoord;
      uniform int reefKind;
      float reefBand(float value,float width){
        float aa=min(.31,max(.0001,.51*fwidth(value)));
        return 1.-smoothstep(width-aa,width+aa,abs(value));
      }
      void reefPigment(float z,float b,inout vec3 resultColor){
        vec3 cream=vec3(.94,.975,1.);
        if(reefKind==1){
          vec2 p=vec2((z+27.)*.401+.114*sin(4.5*b+.52*z),asin(clamp(b,-1.,1.))*4.44+1.86);
          vec2 cell=floor(p+.5);
          vec2 c=p-cell-.226*vec2(sin(dot(cell,vec2(1.37,4.7))),cos(dot(cell,vec2(1.14,1.94))));
          float r=.116+.035*sin(cell.x*1.37+cell.y*2.5);
          float stripe=abs(fract(p.x*.5+.5)-.5);
          float rib=(1.-smoothstep(.002,.034,stripe))*(.57+.29*cos(z*.54+b*18.));
          float spot=reefBand(length(c*vec2(1.,.89)),r);
          float fade=smoothstep(-.59,-.39,b)*smoothstep(-31.,-18.,z)*(1.-smoothstep(39.,48.,z));
          resultColor=mix(resultColor,vec3(.42,.55,.52),fade*(spot+(1.-spot)*rib*.165));
          return;
        }
        if(reefKind==0){
          vec2 eyeSpot=vec2((z-28.)/5.33,(b-.28+.011*(z-28.))/.169);
          float mark=reefBand(length(eyeSpot),1.);
          vec3 col=mix(vec3(.003,.006,.009),cream,mark);
          float cape=.36+.006*(z+9.)*(z+9.);
          float saddle=smoothstep(cape,cape+.126,b)*(1.-smoothstep(.77,.968,b))*
            (1.-smoothstep(.0,1.0,abs(z+9.)/8.));
          col=mix(col,vec3(.27,.33,.38),saddle*.66);
          float boundary=max(-.72,-.655+.021*max(0.,z-23.));
          boundary=max(boundary,-.337-.007*(z+9.)*(z+9.));
          resultColor=mix(cream,col,smoothstep(boundary-.012,boundary+.012,b));return;
        }

      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 reefGlaze=diffuseColor.rgb;
      #include <color_fragment>
      if(reefCoord.z>.5){
        float h=reefCoord.y;
        vec3 resultColor=diffuseColor.rgb;
        reefPigment(reefCoord.x,h,resultColor);
        diffuseColor.rgb=(reefKind==1?resultColor:reefGlaze*resultColor)*(.94+.08*h);
      }
    `)
  }
}


// A single pass keeps the opaque bodies in the depth buffer. The soft
// fin membranes take light from behind and the hydrated cornea reflects
// the incident sky. No scene copy or additional transparent draw.
function wetSurface(material,reef){
  const prepare=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-ocean-'+Number(reef)
  material.onBeforeCompile=(s,renderer)=>{
    prepare.call(material,s,renderer)
    if(!material.map)return
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec3 seaSight=normalize(vViewPosition);
      float seaAngle=max(0.,dot(seaSight,normal));
      vec3 skyRay=reflect(-seaSight,normal);
      float seaSky=smoothstep(.03,.75,skyRay.y);
      reflectedLight.indirectSpecular+=eye*vec3(.65,.82,.96)*seaSky*(.048+.18*pow(max(0.,1.-seaAngle),3.));
      #if NUM_DIR_LIGHTS > 0
        vec3 seaSun=directionalLights[0].direction;
        float sunSpot=pow(max(0.,dot(skyRay,seaSun)),240.);
        reflectedLight.directSpecular+=eye*directionalLights[0].color*.56*sunSpot;
        ${reef?`
          float film=1.-step(.4,abs(skinPart-5.));
          float gleam=pow(max(0.,1.-seaAngle),2.);
          float lightThrough=max(0.,dot(-normal,seaSun));
          reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*
            (.145*lightThrough*film+.04*gleam*coatMask*(1.-eye));
          reflectedLight.indirectSpecular+=vec3(.012,.024,.029)*gleam*coatMask*(1.-eye);
        `:''}
      #endif
    `)
  }
}

// All forms are drawn in a 100-unit space. The geometry and bind pose
// are shared by species, while every individual owns its motion and bones.
function sculpt(T,id,size,quality){
  const p=[],rgb=[],ix=[],joints=[],weights=[],rig=[],colors=new Map()
  const uv=[],tissues=[],seams=[]
  const close=quality>0,source=quality>1
  const detail=(n,k=2)=>close?Math.ceil(n*k*(source?1.53:1)):n
  const mark=id==='whaleShark'&&!close?-1:marked.indexOf(id), coords=[]
  const jelly=id==='moonJelly',reef=reefProfiles[id]
  let opacity=1,part=0
  const scale=size/100
  function bone(name,parent,x,y,z){
    rig.push({name,parent,x:x*scale,y:y*scale,z:z*scale})
    return rig.length-1
  }
  const body=bone('body',null,0,0,0)
  let skin=body
  function pigment(c){
    if(c.isColor)return c
    if(!colors.has(c))colors.set(c,new T.Color(c))
    return colors.get(c)
  }
  const sample=new T.Color()
  const blend=(a,b,t)=>sample.copy(pigment(a)).lerp(pigment(b),clip(t))
  function vertex(pos,c,shade=1){
    const color=pigment(c)
    p.push(pos[0]*scale,pos[1]*scale,pos[2]*scale)
    rgb.push(color.r*shade,color.g*shade,color.b*shade)
    if(jelly)rgb.push(opacity)
    const joint=typeof skin==='function'?skin(pos):skin
    if(Array.isArray(joint)){
      const [a,b,t]=joint
      joints.push(a,b,0,0);weights.push(1-t,t,0,0)
    }else{
      joints.push(joint,0,0,0);weights.push(1,0,0,0)
    }
    return p.length/3-1
  }
  // Each patch owns its UV seam. Duplicate the UV edge but weld the
  // corresponding normals after the entire surface has been triangulated.
  // Row 0 of the image is v=0 in both the engine and the GLB.
  function grid(rows,n,fn,wrap=true,tile=2,project=null,reverse=false){
    const seam=wrap&&close, stride=n+Number(seam),loop=wrap&&!seam
    const x0=.5*(tile&1),y0=.5*(tile>>1)
    for(let i=0;i<=rows;i++){
      const row=p.length/3
      for(let j=0;j<stride;j++){
        const t=i/rows,w=j/(wrap?n:n-1)
        fn(t,j===n?0:w,i,j===n?0:j)
        if(close){
          const [s,r]=project?project(t,w):[t,w]
          uv.push(x0+.002+.496*s,y0+.002+.496*r)
          tissues.push(part)
        }
        if(i&&(loop||j<stride-1)){
          const a=row+j,b=row+(j+1)%stride
          if(close&&reverse)ix.push(a-stride,b,a,b,a-stride,b-stride)
          else ix.push(a-stride,a,b,b,b-stride,a-stride)
        }
      }
      if(seam)seams.push(row,row+n)
    }
  }
  function oval([x,y,z],w,h,d,c,n=12,tile=2){
    n=detail(n,n>=12?1.62:1.14)
    grid(Math.ceil(n*.56),n,(v,u)=>{
      const a=tau*u,b=PI*(v-.5)
      vertex([x+w*cos(a)*cos(b),y+h*sin(b),z+d*sin(a)*cos(b)],c,.72+.32*v)
    },true,tile)
  }
  function bead(o,r,c,n=6){oval(o,r,r,r,c,n)}
  // A swept cross-section for lips, fin rays, gills and articulated arms.
  function tube(points,r,c,n=6,tile=2){
    n=detail(n,1.43)
    grid(points.length-1,n,(v,u,i)=>{
      const a=points[max(0,i-1)],b=points[min(i+1,points.length-1)]
      const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=hypot(dx,dy),l=hypot(h,dz)||1
      const fx=h?dy/h:1,fy=h?-dx/h:0,w=typeof r==='function'?r(v,u):r
      const A=w*cos(u*tau),B=w*sin(u*tau)
      vertex(add(points[i],fx*A-fy*dz*B/l,fy*A+fx*dz*B/l,-h*B/l),
        typeof c==='function'?c(v,u,i):c)
    },true,tile,null,true)
  }
  function eye(o,s,r,iris=gold,profile){
    // Corneal curvature and the limbus share a surface. Tilt each
    // socket onto its section normal so the iris is not sliced in half
    // by the taper of the head in oblique views.
    const whale=mammal||shark, h=mammal?.65:shark?.79:turtle?.85:.984
    const radius=r*(whale?.79:id==='seahorse'?.87:turtle?.91:.925)
    const w=radius*(mammal?1.26:shark?1.16:1)
    const pupil=shark?.49:mammal?.69:turtle?.77:id==='clownfish'?.665:
      id==='blueTang'||id==='angelfish'||id==='butterflyfish'?.793:id==='parrotfish'?.54:.588
    const lid=turtle?0x685035:mammal?0x27333a:shark?0x71817c:id==='seahorse'?0xaf7334:
      id==='clownfish'?0xb24215:id==='parrotfish'?0x276653:id==='lionfish'?0x633329:0x1b2638
    const pitch=profile?.pitch||0,yaw=profile?.yaw||0
    const point=(a,t,d)=>{
      const y=radius*h*t*sin(a),z=w*t*cos(a)
      return add(o,s*(radius*d-y*pitch-z*yaw),y+d*radius*pitch,z+d*radius*yaw)
    }
    part=2
    grid(detail(5),detail(17),(v,u)=>{
      const t=.872+(reef?.317:.526)*v
      vertex(point(u*tau,t,.095+(reef?.081:.121)*sin(v*PI)-.492*v*v),lid,.79+.22*sin(u*tau))
    },true,2,null,s>0)
    part=1
    grid(detail(12,2.06),detail(21,2.41),(t,u)=>{
      const a=tau*u
      const f=t*(1+.009*cos(11*a)+.011*cos(8*a+2))
      const c=f<pupil?0x020508:f>.918?0x0e161d:f<pupil+.047?0x32211a:iris
      const shade=(.88+.182*cos(23*a+t*3.2)+.13*sin(11*a+t*t))*(1-.48*max(0,sin(a))*t)
      vertex(point(a,t,.085+.341*sqrt(1-.94*t*t)),c,shade)
    },true,3,null,s>0)
    part=0
    if(close){
      for(const top of [-1,1])tube(path(detail(14),t=>{
        const a=top*PI*t
        return point(a,1.044-.038*sin(PI*t),.134+.023*sin(PI*t))
      }),t=>radius*(.018+(reef?top>0?.069:.031:top>0?.127:.072)*sin(PI*t)),lid,7)
    }
  }
  // Paired leading and trailing curves, a foil cross-section and a sharp
  // trailing edge. Thin fins are closed to keep them readable edge-on.
  function fin(lead,trail,normal,thickness,color,steps=15,n=14){
    const rays=finRays[id]||0
    const taper=close&&rays
    const fan=steps>=26&&normal[0]!==0&&id!=='lionfish'
    grid(detail(steps,taper?2.75:1.9),detail(n,taper?3:2),(v,u)=>{
      const f=.5-.5*cos(tau*u),l=fan?v:f
      const groove=taper?.5+.5*cos(tau*rays*l+.32*sin(7*v)):0
      const b=sin(tau*u)*thickness*sqrt(1-v)*(.99-.44*f)*(1+.17*groove)
      const point=lerp(lead(v),trail(v),f)
      vertex(add(point,normal[0]*b,normal[1]*b,normal[2]*b),
        typeof color==='function'?color(v,f,u):color,.88+.12*(1-f)-.095*groove)
    },true,1,(v,u)=>fan?[.5+.5*cos(tau*u),v]:[v,.5-.5*cos(tau*u)])
  }
  function spine(){
    const waist=bone('waist',body,0,0,-5),tail=bone('tail',waist,0,0,-21),tip=bone('tip',tail,0,0,-33)
    return ([x,y,z])=>z>-13?[body,waist,clip((4-z)/17)]:
      z>-26?[waist,tail,clip((-13-z)/13)]:[tail,tip,clip((-26-z)/11)]
  }
  function shell(stations,c,n=42,rows=80){
    // Interpolate breadth and elevation smoothly while retaining exact
    // section positions for features applied to the skin afterwards.
    const section=z=>reefSection(stations,z)
    const first=stations[0][0],last=stations.at(-1)[0]
    grid(detail(rows,spotted?3.72:2.31),detail(n,hump?4:spotted?3.45:2.47),(v,u,i,j)=>{
      const z=first+(last-first)*v,[w,h,y]=section(z),b=sin(u*tau),x=w*cos(u*tau)
      if(mark>=0)coords.push(z,b,1)
      const relief=close&&hump&&b<-.38&&z>3&&z<45?
        .13*clip((z-3)/7)*clip((45-z)/6)*clip((-b-.38)*3)*(cos(57*tau*u)+1):0
      const keel=close&&spotted&&b>-.15&&z<25&&z>-30?
        .174*clip((25-z)/8)*clip((z+30)/8)*max(0,cos(21*(b-.12)))**4:0
      const point=[x*(1+keel/w),y+(h+relief)*b,z]
      vertex(point,c(z,b,x,i,j),.92+.091*b+.022*sin(j*1.8+i*1.9)-relief*.41)
    },true,0,null,true)
    return (s,z,b,offset=0)=>{
      const [w,h,y]=section(z)
      return [s*(w*sqrt(max(0,1-b*b))+offset),y+b*h,z]
    }
  }
  const hump=id==='humpback',orca=id==='orca',dolphin=id==='dolphin'
  const spotted=id==='whaleShark',shark=spotted||id==='reefShark'
  const ray=id==='manta',turtle=id==='greenTurtle'
  const mammal=hump||orca||dolphin
  const finRays={clownfish:14,angelfish:18,blueTang:13,lionfish:7,butterflyfish:16,parrotfish:14,seahorse:19}
  if(mammal||shark){
    const back=hump?0x242c31:orca?0x0b1118:dolphin?0x4d565d:spotted?0x244049:0x776e65
    const side=hump?0x495159:orca?0x121f2e:dolphin?0x868b8d:spotted?0x385e65:0xaba49a
    const under=hump?0xabaea9:orca?white:0xe2ded2
    const data=hump?
      [[-42,0,0],[-38,2,1],[-31,2.3,2.8],[-17,4,5.5],[-4,6.4,8],[12,8.1,9.3],[25,8.35,8.25],[34,7.61,6.87,-.46],[40,6.21,5.66,-.82],[47,3.7,3.34,-.84],[49.3,1.9,1.92,-.76],[50,0,0,-.73]]:
      orca?[[-41,0,0],[-35,1.86,2.29],[-21,3.6,4.83],[-4,6.67,8.59],[13,8.82,10.3],[27,8.96,9.93],[39,7.66,8.52,.58],[44,6.46,6.4,.58],[47,4.7,4.42,.3],[49,2.99,2.56,-.44],[50,0,0,-.7]]:
      dolphin?[[-40,0,0],[-35,2.15,1.82],[-23,3.44,4.44],[-3,5.56,6.25],[16,6.66,7.73],[28,6.24,6.78],
        ...(close?[[34,5.61,5.99,.04],[37,4.71,4.91,-.34],[39.38,3.57,2.62,-1.32],[41.33,2.67,1.64,-2.13]]:[[36,5.25,5.39],[40,3.21,2.05,-1.75]]),
        [47.2,1.91,1.26,-2.39],[49.36,1.31,.87,-2.46],[50,.02,.05,-2.39]]:
      spotted?[[-36,0,0],[-31,2.3,2.2],[-17,3.66,4.51],[-2,5.98,6.21],[15,7.67,7.75],[28,9.31,7.04],[43,9.06,4.85],[48,7.63,3.72],[49.46,5.84,1.92,-.18],[50,.07,.04,-.46]]:
      [[-32,0,0],[-29,1.89,2],[-18,3.34,3.51],[-1,5.27,5.69],[17,6.46,7.18],[31,5.8,5.6],[41,3.93,3.35],[48,1.9,1.34,-.33],[50,0,0,-.33]]
    skin=spine()
    const at=shell(data,(z,b,x)=>{
      if(close&&!orca){
        const boundary=dolphin?.47-.16*cos(z*.21):.19+.093*sin(z*.16)
        const shade=blend(side,back,(b-boundary+.37)*1.37)
        shade.lerp(pigment(under),clip((-b-(shark?.28:.396))*(shark?3.5:2.36)))
        if(dolphin){
          const line=abs(b+.08+.016*(37-z))
          shade.lerp(pigment(0x393e40),.86*clip((z-13)/7)*clip((40-z)/5)*clip(1.4-line*8))
        }else if(hump){
          const patch=sin(z*1.37+8*x)+sin(x*.54+z*.51)
          shade.lerp(pigment(ivory),.48*clip(patch-.72)*clip((-b-.4)*5))
        }else if(spotted){
          // Persist the markings on the skin for viewers without our
          // fragment shader. The game resolves the fine edges per pixel.
          const u=(z+27)*.401+.11*sin(4.5*b+.52*z),v=Math.asin(b)*4.44+1.86
          const m=Math.round(u),n=Math.round(v)
          const a=u-m-.226*sin(m*1.37+n*4.7),d=v-n-.226*cos(m*1.14+n*1.94)
          const r=.116+.035*sin(m*1.37+n*2.5)
          const spot=clip((r+.049-hypot(a,d*.89))*8)
          const fade=clip((b+.59)*5)*clip((z+31)/13)*clip((48-z)/9)
          shade.lerp(pigment(0xb2cec8),spot*fade*.72)
        }
        return shade
      }
      if(orca){
        if(((z-29)/6.11)**2+((b-.33+.013*(z-29))/.206)**2<1)return white
        if(z< -2&&z> -16&&b>.32+(.62*(z+9)/8)**2&&b<.825)return 0x8494a2
        if(z>16&&b<-.66+.013*max(0,z-28)||b<-.731||
          z<3&&z> -20&&b<-.38-.009*(z+10)**2)return white
      }
      if(dolphin&&z>17&&z<38&&abs(b+.08+.016*(37-z))<.079)return 0x385263
      if(hump&&b<-.41&&sin(z*1.37+8*x)+sin(x*.54+z*.51)>1.21)return ivory
      if(spotted&&b>-.55&&sin(z*1.212+b*.83)>.943)return 0x72929c
      return b<-.626?under:b<.32+.102*sin(z*.163)?side:back
    },42,89)
    for(const s of sides){
      const z=hump?28:orca?35.1:dolphin?33.94:spotted?42.6:40.71
      eye(at(s,z,hump?-.16:shark?.013:-.062),s,dolphin?.754:orca?.49:spotted?.428:hump?.512:.741,shark?0xaaa286:0x48342b,{yaw:.143})
      if(shark){
        for(let i=0;i<5;i++){
          const gill=t=>at(s,(spotted?28.1:25.31)-i*(spotted?1.86:1.36)+(spotted?1.1:.76)*sin(t*PI),-.51+(spotted?1.08:.66)*t,.041)
          tube(path(detail(12),gill),v=>.024+(spotted?.187:.096)*sin(v*PI),0x253840)
          if(close)tube(path(21,t=>add(gill(t),.04*s,0,.292)),v=>.146*sin(PI*v),side)
        }
        tube(path(detail(18),t=>at(s,spotted?49.1-t*3.3:45-9*t,-.952+.52*t,.14)),.178,ink)
        if(close){
          const nostril=at(s,spotted?47.5:46,spotted?-.234:-.427,.015)
          oval(nostril,.139,.186,.48,ink,12)
          tube(path(12,t=>add(nostril,s*.088,.16*sin(t*PI),t-.5)),.067,side)
        }
        if(spotted){
          if(!close)for(let j=0;j<6;j++)for(let i=0;i<26;i++){
            const zz=-27+2.82*i+.8*cos(j*3+i*.6),b=sin(-.45+.363*j+.03*sin(i*.7))
            bead(at(s,zz,b),.248+.147*(.5+.5*sin(i*13+j)),0xc5e2dc,5)
          }
          if(s===1&&close){
            const lip=t=>[13.46*t-6.73,-.497+.34*sin(t*PI),49.949-.93*(2*t-1)**2]
            tube(path(44,lip),t=>.44+.158*sin(PI*t),ink,11)
            tube(path(44,t=>add(lip(t),0,.494,-.052)),.23,side,8)
            tube(path(44,t=>add(lip(t),0,-.516,-.099)),.267,under,8)
          }else if(!close)oval([0,-.64,49.38],6.64,.69,.72,ink,18)
        }
      }else{
        const start=hump?26.5:orca?34.61:33.6
        tube(path(22,t=>at(s,start+(49.84-start)*t,dolphin?-.216-.212*sin(t*5.82):hump?-.31+.41*sin(t*PI):-.236+.104*sin(t*PI),.069)),
          v=>.081+.069*sin(PI*v),ink)
        if(hump){
          for(let j=0;j<10;j++){
            const z=32+j*1.72
            bead(at(s,z,.277+.23*sin(j*.37)),.408+.18*sin(j*1.9),side)
          }
          if(!close)for(let i=0;i<8;i++)tube(path(23,t=>at(s,5+i*.62+(40-i*.6)*t,-.99+.01*i+.0095*i*i*(.32+t*.58),.059)),.11,0x8096ab)
          if(close)for(let j=0;j<8;j++){
            const z=30+j*2.45
            oval(at(s,z,.83+.07*sin(j)),.32,.27,.49,back,9)
          }
        }
      }
      const base=shark?18:21,X=hump?26:orca?19:spotted?21:15, Z=hump?-7:orca?4:shark?-1:5
      const tip=[s*X,hump?-11:orca?-12:dolphin?-10:-7,Z], width=shark?4.88:6.21
      const lead=t=>arc([s*width,-2.49,base+4],[s*(X-.22),-4.63,base+1],tip,t)
      const trail=t=>arc([s*width*.66,-4.01,base-(orca?11:9)],[s*(X*.82),hump?-12:orca?-14:-9.9,orca?-2:Z+3],tip,t)
      const arm=bone('arm'+s,body,s*width,-3.21,base)
      const save=skin
      skin=([x])=>[body,arm,clip((abs(x)-width+1)*.24)]
      fin(lead,trail,[0,1,0],hump?.97:1.24,(v,f)=>{
        if(hump)return close?blend(side,0xbec3b7,max((.38-f)*3.7,(v-.17)*3.54)):
          f<.22||v>.384?ivory:side
        if(spotted&&close){
          const m=sin(v*PI*23+f*3)+cos(f*PI*12+sin(v*8))
          return blend(back,0xabbfb9,(m-1.09)*.91)
        }
        if(!spotted&&shark&&v>.761)return ink
        return f>.94?side:back
      })
      if(hump)for(let j=0;j<8;j++)bead(lead(.14+j*.099),.55-.032*j,0xc6c9be)
      if(spotted&&!close)for(let j=0;j<24;j++)bead(add(lerp(lead(j/28),trail(j/28),.37+.29*sin(j*4)),0,.81*sqrt(1-j/28),0),.306,ivory,5)
      skin=save
      if(shark){
        fin(t=>lerp([s*3,-2.3,-5],[s*8,-4.2,-14],t),t=>lerp([s*2,-3.61,-13],[s*8,-4.2,-14],t),[0,1,0],.49,back,7)
        const high=s===1, end=[0,high?(spotted?17.6:14.81):(spotted?-12.3:-8.6),high?-50:-43]
        fin(t=>arc([0,2*s,-25],[0,7*s,-34],end,t),
          t=>arc([0,0,-34],[0,3*s,-33],end,t),[1,0,0],1.43,(v,f)=>spotted?blend(back,0x97adae,(cos(v*38+f*4)+sin(f*23+v*6)-1.5)*.94):v>.842?ink:back)
      }else{
        const tip=[s*(hump?18:dolphin?11:14),.42,-49.9]
        fin(t=>arc([0,0,-32],[s*11,.87,-33],tip,t),
          t=>arc([0,0,-42],[s*7,-.75,-46],tip,t),[0,1,0],1.39,(v,f,u)=>
          hump&&u>.5&&f<.9?ivory:f>.94?side:back)
      }
    }
    const base=hump?-9:shark?1:5, rise=hump?9.4:orca?27.4:dolphin?14.6:spotted?16.34:15.69
    const cap=[0,rise,base-(orca?8:10)]
    fin(t=>arc([0,hump?6:5,base+7],[0,rise,base-1],cap,t),
      t=>arc([0,hump?4:3,base-12],[0,rise*.68,base-4],cap,t),[1,0,0],1.126,
      v=>shark&&!spotted&&v>.63?ink:shark&&!spotted&&v>.53?white:back,20)
    if(shark)fin(t=>lerp([0,2,-17],[0,6.07,-23],t),t=>lerp([0,1.9,-24],[0,6.07,-23],t),[1,0,0],.54,v=>!spotted&&v>.74?ink:back,8)
    if(mammal&&close){
      const z=hump?22:28,p=at(1,z,1)
      for(const s of (hump?sides:[0])){
        const opening=t=>add(p,s*(.24+.276*t)+(hump?0:1.53*(t-.5)),
          .033-.141*(t-.5),hump?1.66*(t-.5):.231*sin(PI*t))
        tube(path(14,opening),t=>.026+.16*sin(t*PI),ink,9)
        tube(path(14,t=>add(opening(t),s*.18,0,hump?0:.19)),t=>.14*sin(t*PI),side,8)
      }
    }else if(mammal)oval([0,hump?8.81:orca?9.82:6.68,hump?22:orca?28:28],.81,.314,1.16,ink)
  }
  if(ray){
    const deep=0x151f25, slate=0x202f37
    const at=shell([[-28,0,0],[-23,4,1.49],[-13,9.61,2.51],[1,13.21,4.73],
      [12,12.11,4.61],[17.94,9.15,2.64],[20,6.1,1.31],[21,0,0]],
      (z,b,x)=>b<-.35?blend(0xe1e0d9,deep,clip((sin(x*2.6+z*.8)+cos(z*2.35-x*.76)-1.81)*6)*clip((-z+8)/6)):blend(deep,slate,clip((b-.12)*1.47)*clip((z+1)/16)),42,60)
    oval([0,.49,20.16],7.94,1.88,.893,ink)
    tube(path(22,t=>[14.9*t-7.45,1.65+.483*sin(t*PI),19.99+.755*sin(PI*t)]),.285,white)
    for(const s of sides){
      eye(at(s,16,.32),s,1.14,0x56564b,{yaw:.29,pitch:.17})
      // Curled feeding fins either side of the broad mouth.
      if(close){
        // The two open feeding funnels are curved sheets, with a
        // thickened leading edge and a thin inward-rolled return.
        const curl=(t,v)=>{
          const a=.28+v*(3.62+t*1.39),r=2.59-1.02*t
          return [s*(8.43-3.45*t+2*sin(t*PI)+r*cos(a)),.48-1.26*sin(t*PI)+r*sin(a),16+11.64*t]
        }
        grid(detail(23),detail(17),(t,v)=>vertex(curl(t,v),blend(slate,0xb3c8c6,v*1.3-.31)),false,1)
        for(const rim of [0,1])tube(path(34,t=>curl(t,rim)),t=>.243-.136*t,rim?0xa9bcc1:deep,8)
        const spiracle=at(s,14.28,.53,.06)
        oval(spiracle,.36,.41,1.04,ink,15)
      }else tube(path(18,t=>[s*(8.3-4.1*t+2*sin(t*PI)),.68-1.43*sin(PI*t),16+11.6*t]),
        t=>2.45-1.47*t,(t,u)=>u>.41?white:slate,16)
      for(let i=0;i<5;i++)tube(path(10,t=>at(s,10-i*1.73-.631*sin(t*PI),-.934+.215*t,-.095)),.176,deep)
      const shoulder=bone('arm'+s,body,s*8,0,0),tip=bone('fan'+s,shoulder,s*29,0,-2)
      skin=([x])=>abs(x)<19?[body,shoulder,clip((abs(x)-6)/13)]:[shoulder,tip,clip((abs(x)-19)/18)]
      const end=[s*50,1.6,-5.8]
      const lead=t=>arc([s*8,1.12,15.14],[s*33,2.16,11],end,t)
      const trail=t=>arc([s*6,0,-21.54],[s*29,.81,-4.55],end,t)
      fin(lead,trail,[0,1,0],3.23,(v,f,u)=>{
        if(close){
          if(u>.5){
            const edge=max((v-.898)*11,(f-.81-.052*sin(v*7.21))*11,(sin(v*61+f*23)+cos(f*78)-1.82)*6*clip((f-.24)*8))
            return blend(0xc9cfce,slate,edge)
          }
          const c=blend(slate,deep,f*4)
          const saddle=min(f-.079-.017*sin(25*v),.414-.47*v-f)
          c.lerp(pigment(0xaabfcb),clip(12*saddle)*clip((.63-v)*6))
          return c.lerp(pigment(0x7396ae),clip((.12-f)*11))
        }
        if(u>.5)return v>.813||f>.8+.062*sin(v*7.21)?slate:ivory
        if(f<.059)return 0x7396ae
        if(v<.55&&f>.079+.017*sin(25*v)&&f<.487-.67*v)return white
        return f<.238?slate:deep
      },34,36)
      skin=body
      fin(t=>lerp([s*3,0,-17],[s*11,0,-25],t),t=>lerp([s*2,0,-26],[s*11,0,-25],t),[0,1,0],.89,deep)
    }
    fin(t=>lerp([0,1.05,-15],[0,5,-24],t),t=>lerp([0,.42,-24],[0,5,-24],t),[1,0,0],.82,deep)
    skin=spine()
    tube(path(30,t=>[1.5*sin(t*6.3),.58*sin(t*4.1),-21-39*t]),t=>1.12*(1-t)**2+.112,deep,9)
    skin=body
  }
  if(turtle){
    const moss=0x917045, jade=0x827556, edge=0xe6c783, umber=0x59422a
    part=2
    oval([0,-2.81,-4],21.63,7.8,30.83,0xe3c886,36,2)
    // The shield has five vertebral scutes, paired lateral scutes and a
    // ring of overlapping marginal plates, each baked into the same skin.
    const dome=(x,z,lift=0)=>[x,1.1+10.6*sqrt(max(0,1-(x/23.88)**2-(z/32.8)**2))+lift,z-4]
    grid(detail(22),detail(64),(v,u)=>vertex(dome(23.78*v*cos(u*tau),32.71*v*sin(u*tau)),umber),true,0,null,true)
    function plate(poly,k){
      const mid=poly.reduce((m,[x,z])=>[m[0]+x/poly.length,m[1]+z/poly.length],[0,0])
      const c=[0x856342,0x817450,0x906e48,0x827454,0x827348][k%5]
      const steps=detail(5,1.7)
      grid(detail(6,2.31),poly.length*steps,(v,u,i,j)=>{
        const index=Math.floor(j/steps),f=j%steps/steps
        const border=lerp(poly[index],poly[(index+1)%poly.length],f)
        const [x,z]=lerp(mid,border,close?.991*sin(v*1.48):[0,.27,.52,.75,.88,.95,.991][i])
        const rim=close?clip((v-.88)/.12):0
        vertex(dome(x,z,.31+.7*(1-v)-.24*rim),
          v===1?umber:v>.932?edge:close?blend(c,0x483835,.23+.18*cos(tau*(u*7+k*.47)+v*3)+.1*sin(38*v+u*61)):c,close?.951+.078*cos((u*5+k)*tau+v*4):.82+.24*cos(u*tau*4)+.183*sin(i*4))
      },true,2,null,close&&(poly.reduce((area,[x,z],i)=>{
        const b=poly[(i+1)%poly.length]
        return area+x*b[1]-z*b[0]
      },0)>0))
    }
    if(close){
      // Shared border vertices join five central scutes to the four
      // pairs on the sides, following the curve of the marginal ring.
      const edge=(s,i)=>{
        const a=(i/4-.5)*PI
        return [s*20.68*cos(a),28.23*sin(a)]
      }
      const join=(s,i)=>[s*[0,6.14,7.74,7.74,6.14,0][i],(i-2.5)*11.292]
      const axis=i=>[0,join(1,i)[1]+1.354*sin(i*PI/5)]
      for(let i=0;i<5;i++){
        const outline=[join(1,i),join(1,i+1)]
        if(i<4)outline.push(axis(i+1),join(-1,i+1))
        if(i>0)outline.push(join(-1,i),axis(i))
        plate(outline,i)
      }
      for(const s of sides)for(let i=0;i<4;i++){
        const border=t=>lerp(join(s,Math.floor(t)),join(s,Math.ceil(t)),t%1)
        const ring=[edge(s,i)]
        for(let j=1;j<5;j++)ring.push(edge(s,i+j/5))
        ring.push(edge(s,i+1))
        if(i<3)ring.push(border((i+1)*1.25))
        ring.push(join(s,i+1))
        if(i>0)ring.push(border(i*1.25))
        plate(ring,i+2)
      }
    }else for(let i=0;i<5;i++){
      const z=(i-2)*10.7,w=8.1-.867*abs(i-2)
      plate([[0,z-6.89],[w,z-4.04],[w,z+3.6],[0,z+6.56],[-w,z+3.6],[-w,z-4.04]],i)
    }
    if(!close)for(const s of sides){
      for(let i=0;i<4;i++){
        const z=(i-1.5)*10.68,w=abs(z)>10?14.9:20
        plate([[s*7.65,z-5.3],[s*(w-.51),z-5],[s*w,z+4.48],[s*7.65,z+5.63],[s*6.92,z]],i+2)
      }
    }
    for(let i=0;i<26;i++){
      const a=i*tau/26,b=(i+1)*tau/26
      const polar=(r,t)=>[23.72*r*cos(t),32.68*r*sin(t)]
      plate([polar(.864,a),polar(1,a),polar(1,b),polar(.864,b)],i)
    }
    part=0
    const neck=bone('neck',body,0,.05,23)
    const headSkin=([x,y,z])=>[body,neck,clip((z-21)/10)]
    skin=headSkin
    const head=shell([[19,0,0],[23,6.31,5],[31,6,5.8,.72],[37,7.16,7.07,2.13],[43,6.3,5.63,1.85],
      [47,4.37,3.42,1.28],[49.8,0,.05,.04]],(z,b,x)=>close?0xfff8e2:b<-.314?ivory:
      z>44?edge:cos(z*2.01+x)+cos(x*2.86+b*13)>1.071?edge:moss,44,60)
    for(const s of sides){
      skin=headSkin
      eye(head(s,42,.18),s,1.81,0x745532,{yaw:.26,pitch:.14})
      tube(path(16,t=>head(s,40+9.61*t,-.25+.135*sin(t*5.04),.061)),.164,umber)
      if(close){
        part=2
        const lip=t=>head(s,42+7.78*t,-.19+.13*cos(t*4.73),.091)
        tube(path(31,lip),v=>.064+.226*sin(v*PI),edge,9,0)
        const nostril=head(s,47.36,.58)
        oval(nostril,.52,.31,.34,umber,13,0)
        oval(add(nostril,.17*s,.147,.116),.352,.213,.247,ink,12,0)
        part=0
        for(let i=0;i<4;i++)tube(path(17,t=>head(s,24.8+i*1.67+.54*sin(t*4),-.74+1.24*t,.02)),
          t=>.148*sin(t*PI),jade,7,0)
      }else bead(head(s,47,.52),.406,ink)
      for(const aft of [false,true]){
        const z=aft?-19:11,arm=bone((aft?'hind':'arm')+s,body,s*13,-1,z)
        skin=([x])=>[body,arm,clip((abs(x)-12)/11)]
        const end=aft?[s*25,-4.3,-36]:[s*45.27,-8.7,-5.44]
        const lead=t=>arc([s*11,-1,z+9.46],[s*(aft?28:38),-.9,z+(aft?-1:13)],end,t)
        const trail=t=>arc([s*12,-3,z-7],[s*(aft?14:29),-5,z+(aft?-18:-3)],end,t)
        fin(lead,trail,[0,1,0],aft?2.14:2.81,(v,f,u)=>u>.5?ivory:
          f<.031||f>.964?edge:close?0xf8f6de:sin(f*37+2*cos(v*28))+cos(v*61)>1.13?edge:jade,36,28)
        if(close&&!aft){
          part=2
          const claw=lead(.582)
          tube(path(11,t=>add(claw,s*(1.61*t+.25),-.56*t,1.97*sin(t*1.81))),
            t=>.58*(1-t)+.066,edge,9,0)
          part=0
        }
      }
    }
    skin=body
    tube([[0,-2,-31],[0,-3,-36],[0,-4,-41]],t=>2.35*(1-t),jade)
  }
  if(id==='octopus'){
    const red=0xc29169, rust=0x835039, sand=0xf1d4ad
    const flesh=(t,u)=>{
      const chromatophores=sin(t*42+cos(31*u))+cos(u*78+sin(t*24))+sin(t*12+5*sin(7*u))
      return blend(0x976445,0xf8d6a4,.52+.21*chromatophores)
    }
    // The mantle leans away from the eyes. Each arm has a second joint
    // before the curl so the suckers follow both sweeps of the arm.
    grid(detail(31,2.9),detail(52,2.13),(v,u)=>{
      const a=tau*u, r=sin(PI*v)**.61*(14.63+4.21*v)*(close?1+.023*sin(5*a+7*v)+.009*sin(28*a+17*v):1)
      vertex([r*cos(a),-.61+22.86*v,-2.7-19.61*v+r*sin(a)],flesh(v,u),.69+.32*v)
    },true,0)
    oval([0,2,4.9],16.3,13.6,15.87,red,30,0)
    if(close){
      // Respiratory funnel on the ventral side of the mantle collar.
      tube(path(19,t=>[9.2+9.25*t,1.84+4.15*sin(t*PI),-5.44-6.1*t]),
        t=>4.86-2.72*t+.41*sin(3*t*PI),rust,16)
      oval([18.54,1.84,-11.53],1.27,1.14,1.45,0x522225,14)
    }
    for(const s of sides){
      const center=[s*11.4,10.2,12.1]
      oval(center,5.31,5.72,5.46,sand,18,0)
      if(close){
        // Broad horizontal pupils remain within the yellow iris.
        part=1
        grid(detail(16),detail(28),(v,u)=>{
          const a=u*tau,h=2.33*v*sin(a),w=3.33*v*cos(a),depth=4.62+.931*sqrt(1-v*v)
          const pupil=(abs(h)/.642)**3+(abs(w)/2.46)**3<1
          vertex(add(center,s*(depth-w)*.707,h,(depth+w)*.707),pupil?ink:v>.946?rust:0xc69554)
        },true,3,null,s>0)
        part=0
      }else{
        oval(add(center,s*1.72,.09,1.29),4.79,4.17,4.79,gold,20)
        oval(add(center,s*3.11,0,3.17),3.02,1.38,3.04,ink,14)
        bead(add(center,s*4.67,.73,4.76),.79,ivory)
      }
      for(const top of sides)tube(path(detail(12),t=>{
        const w=3.56*cos(PI*t),d=4.52+.42*sin(PI*t)
        return add(center,s*(d-w)*.707,top*2.41*sin(PI*t),(d+w)*.707)
      }),v=>.16+.54*sin(PI*v),top>0?red:sand,7)
      if(close)for(let i=0;i<12;i++){
        const a=tau*i/12,H=1.6+.65*sin(i*23)
        const start=add(center,s*(2.54+1.46*cos(a)),3.36,2.61*sin(a))
        tube([start,add(start,s*.56,H,.31),add(start,s*.63,H+1.07,.42)],v=>.91*(1-v),sand,6)
      }
      if(!close)for(let i=0;i<9;i++)bead([s*(9.51+i*.739),12.4+1.53*i,6.8-.88*i],.59+.27*cos(i*7),sand)
    }
    function tentacle(j,t){
        const a=tau*(j+.5)/8,s=j%2?-1:1
        const b=a+.13*sin(t*6+j*2.3)*t+s*(.15*sin(t*6)+(.21+.14*sin(j*3.62))*t*t)
        const r=8.1+(41.3+3.61*cos(j*4.13))*t+6.1*sin(PI*t)-(close?6*clip((t-.62)/.38)**2:5.6*max(0,t-.736)*3.79)
        return [r*cos(b),-2.89-14*t+3.41*sin(t*7.24+j*2.53)+3.6*t**5,5.42+r*sin(b)]
    }
    for(let j=0;j<8;j++){
      const a=tau*(j+.5)/8,point=t=>tentacle(j,t)
      const arm=bone('limb'+j,body,...point(.115)),elbow=bone('curl'+j,arm,...point(.504))
      skin=([x,y,z])=>{
        const reach=hypot(x,z-5.42)
        return reach<26?[body,arm,clip((reach-11)/15)]:[arm,elbow,clip((reach-26)/10)]
      }
      const r=t=>.33+6.72*(1-t)**1.32
      tube(path(detail(49,1.53),point),r,(v,u)=>u>.547&&u<.724?sand:flesh(v,u),14,0)
      // The web starts under the mantle and fades into the innermost
      // arm segments. The two border rows share their neighbours' skin.
      const next=j===7?arm-14:arm+2
      skin=([x,y,z])=>[arm,next,clip((Math.atan2(z-5.42,x)-a+tau)%tau*8/tau)]
      grid(detail(11),detail(13),(v,u)=>{
        const t=v*(.231-.084*sin(u*PI))-.024
        const p=lerp(point(t),tentacle((j+1)%8,t),u)
        vertex(add(p,0,4.12*(1-v)-1.26*sin(u*PI)*v,0),flesh(v,u))
      },false,0)
      skin=([x,y,z])=>{
        const reach=hypot(x,z-5.42)
        return reach<26?[body,arm,clip((reach-11)/15)]:[arm,elbow,clip((reach-26)/10)]
      }
      const cups=close?23:15
      part=3
      for(let i=0;i<cups;i++){
        const t=.135+.775*(close?1-(1-i/cups)**1.44:i/cups),w=r(t)
        for(const side of sides){
          const p=add(point(t),-side*w*.43*sin(a),-.78*w,side*w*.43*cos(a))
          if(close){
            // An infundibulum has a rolled rim over a recessed cavity.
            const profile=[[.18,-.21],[.31,.047],[.29,.188],[.232,.241],[.16,.198],[.139,.108],[0,.082]]
            grid(6,source?16:11,(v,u,k)=>{
              const [R,D]=profile[k]
              vertex(add(p,R*w*cos(tau*u),-D*w,R*w*sin(tau*u)),
                k<2?sand:k<4?0xffd4a7:k===4?0xe8946e:rust)
            })
          }else{
            oval(p,.28*w,.24*w,.29*w,0xffcc9a,6)
            bead(add(p,0,-.221*w,0),.132*w,rust,5)
          }
        }
      }
      part=0
    }
    skin=body
  }
  if(jelly){
    const rim=0xd4e0e7, pink=0xe6d5dc
    const bell=bone('bell',body,0,14,0)
    skin=bell
    opacity=close?.296:.391
    grid(detail(22,2.4),detail(72,2.85),(v,u)=>{
      const a=tau*u,r=34.1*sin(v*PI*.56)*(1+.047*cos(a*8)*v)
      const y=43.5-28.3*(1-cos(v*PI*.56))+v**8*1.48*cos(a*24)
      vertex([r*cos(a),y,r*sin(a)],v>.9?rim:!close&&cos(16*a)>.92?0xc8d4ef:v>.71?0xabbacf:0xdbd9e5)
    },true,0,null,true)
    if(close){
      part=3
      opacity=.29
      for(let i=0;i<16;i++){
        const axis=tau*i/16
        for(const s of (i%2?sides:[0])){
          // Bifurcations in alternate radial canals run to the ring canal.
          tube(path(detail(18),t=>{
            const v=.317+.628*t,a=axis+.128*s*clip((v-.53)/.38)
            const r=34.1*sin(v*PI*.56)*(1+.047*cos(a*8)*v)
            return [r*cos(a),43.5-28.3*(1-cos(v*PI*.56))+v**8*1.48*cos(a*24),r*sin(a)]
          }),t=>.194-.104*t,0xe1f8ff,4)
        }
      }
    }
    opacity=.57
    for(let i=0;i<4;i++){
      const a=tau*i/4
      tube(path(detail(24),t=>{
        const b=close?a+(t-.5)*4.7:t*tau
        return [9*cos(a)+6*cos(b),37+1.13*sin(b),9*sin(a)+6*sin(b)]
      }),close?t=>.31+1.066*sin(PI*t)**.43:1.28,pink,6)
    }
    part=0
    if(close)opacity=.382
    for(let i=0;i<24;i++){
      const a=tau*i/24
      const rimRadius=close?34.1*sin(PI*.56)*(1+.047*cos(a*8)):33.65
      const rimY=close?43.5-28.3*(1-cos(PI*.56))+1.48:10.5
      const start=[rimRadius*cos(a),rimY,rimRadius*sin(a)]
      bead(start,.411,0xd7e0e2)
      const arm=bone('frill'+i,bell,...start)
      skin=([x,y])=>[bell,arm,clip((10.5-y)/25)]
      tube(path(detail(20),t=>{
        const b=a+.078*sin(t*8+i)*(close?clip(t*8):1),r=(close?rimRadius:33.68)-1.9*t+.51*sin(t*9)
        return [r*cos(b),(close?rimY:10.7)-(4.43+3.26*cos(i*3.26))*t,r*sin(b)]
      }),v=>.25-.196*v,i%2?pink:rim,5)
      skin=bell
    }
    for(let i=0;i<4;i++){
      const a=i*PI/2
      const arm=bone('ribbon'+i,bell,0,10,0)
      skin=([x,y])=>[bell,arm,clip((15-y)/28)]
      grid(detail(52),detail(7),(v,u)=>{
        const b=a+1.48*v+.18*sin(v*16),r=(6+u*5.6+u*2.14*sin(v*57))*(1-.43*v)
        vertex([r*cos(b),34-82*v+u*2.53*sin(v*44),r*sin(b)],u>.832?pink:0xc5bfcf)
      },false)
    }
    opacity=1;skin=body
  }
  if(id==='seahorse'){
    const ochre=0x986634,sun=0xc7985b,sand=0xe2d6bf
    const tail=bone('coil',body,0,-18,-5)
    skin=([x,y])=>[body,tail,clip((-17-y)/12)]
    const curve=t=>{
      const a=8.74*t,r=18.8-16.31*t
      return [0,-27.5-r*sin(a),-20+r*cos(a)]
    }
    part=2
    const ridge=(v,u,n)=>1+.026*cos(tau*(n*v-.5))+.041*cos(tau*6*u)
    tube(path(detail(91,1.93),curve),(t,u)=>(5.66-5.12*t)*(close?ridge(t,u,31):1),
      (v,u,i)=>(close?cos(tau*(v*31-.5))>.93:i%5===1)?sand:ochre,close?28:13,0)
    const torso=t=>[0,28-56*t,-.27-6.92*sin(t*tau)+1.61*sin(t*PI)]
    oval([0,-27.42,-.741],5.4,5.42,5.57,ochre,11,0)
    const rad=t=>5.44+5.42*sin(t*PI)**2
    tube(path(detail(72,1.65),torso),(t,u)=>rad(t)*(close?ridge(t,u,11):1),
      (v,u,i)=>(close?cos(tau*(v*11-.5))>.87||cos(tau*u*6)>.95:i%5===0||sin(tau*u*7)>.911)?sand:blend(ochre,0xe8cd9a,.44+.33*sin(tau*(u*11+v*2.3))+.13*cos(v*61)),31,0)
    for(let i=0;i<14;i++){
      const t=(i+1)/15,r=rad(t)
      const back=add(torso(t),0,.42,-r*.73)
      tube([back,add(back,0,2.2,-3.37)],u=>1.28*(1-u),sun)
      for(const s of sides)bead(add(torso(t),s*r*.976,.23,0),.471,sand)
    }
    skin=body
    part=5
    fin(t=>arc([0,6.14,-9.6],[0,8,-15],[0,2.6,-18.29],t),t=>arc([0,-6.6,-5.4],[0,-9,-11],[0,-7.1,-15.81],t),[1,0,0],.245,
      (v,f)=>blend(0xc7b795,0xeddec8,.45+.42*cos(f*112)))
    part=0
    // A sloping nape narrows into a tubular, downturned snout. Facial
    // ridges radiate from the mobile eye into a scalloped operculum.
    const cheek=shell([[-9,0,0,29],[-6,4.6,6.54,30],[-.3,7.33,8.28,30.3],
      [5,7.64,8.21,29.4],[10.5,6.36,6.58,26.94],[14,4,4.38,24.6],
      [17,2.74,2.94,22.51],[23.68,2.31,2.26,17.35],[26,2.59,2.49,15.54],[27.34,.07,.12,15.4]],
      (z,b,x)=>{
        const stripe=sin(22*b-1.22*z+.74*sin(b*12))
        return blend(0x493529,0xcaa868,.47+.39*stripe+.17*cos(z*4.42+x*7))
      },36,56)
    oval([0,15.28,26.42],2.35,1.83,1.13,0x5b4133,14)
    tube(path(16,t=>[4.43*t-2.21,15.44-.38*sin(t*PI),26.86+.52*sin(t*PI)]),.194,0x281f16)
    for(let i=0;i<6;i++){
      const a=tau*i/6,p=[2.37*cos(a),36.21,.2+2.38*sin(a)]
      const end=add(p,2.77*cos(a),4.1+1.78*sin(a),-2.81+1.81*sin(a))
      tube(path(8,t=>arc(p,add(p,0,3.87,-.34),end,t)),v=>1.758-1.61*v,
        v=>blend(ochre,sand,v*v),6,0)
      if(close&&i%2)tube(path(14,t=>add(end,1.37*t*cos(a),3.6*t,-2.46*t+.34*sin(t*6))),
        t=>.24*(1-t)+.026,ochre,5)
    }
    for(const s of sides){
      skin=body
      const orbit=cheek(s,11.13,.195,.31)
      oval(orbit,1.32,3.02,3.17,0x483932,18,0)
      eye(add(orbit,s*.74,0,0),s,2.66,0xb75c32,{yaw:.27,pitch:.14})
      for(let i=0;i<5;i++){
        const b=.7-i*.302
        const line=t=>cheek(s,8.9-9.52*t,.152+(b-.18)*(.29+.71*t)+.041*sin(t*tau),.093)
        tube(path(16,line),t=>.195*sin(t*PI)+.064,i%2?0xd0b891:0x654739,6,0)
        if(close)for(let k=1;k<6;k++)bead(line(k*.168),.174+.082*sin(k+2*i),sand,5)
      }
      const start=cheek(s,11.5,.62)
      tube(path(17,t=>arc(start,add(start,1.31*s,4.81,-1.32),add(start,2.83*s,7.3,1.87),t)),
        t=>.61*(1-t)+.084,t=>blend(ochre,sun,t),6,0)
      skin=bone('arm'+s,body,s*4.45,19,-1)
      fin(t=>lerp([s*4,21,1],[s*10,18,-8],t),t=>lerp([s*4,16,-3],[s*9,12,-7],t),[0,1,0],.32,sand)
    }
    skin=body
  }
  if(reef){
    const clown=id==='clownfish',angel=id==='angelfish',tang=id==='blueTang'
    const lion=id==='lionfish',butterfly=id==='butterflyfish',parrot=id==='parrotfish'
    const yellow=0xffd325,navy=0x081941
    const rust=0x91472d,maroon=0x502322,turquoise=0x5ec5a9
    const {shape}=reef,paint=reefPaint(id)
    const tail=spine()
    skin=tail
    const at=shell(shape,(z,b,x,i,j)=>{
      if(close)return 0xffffff
      const [,h,c]=reefSection(shape,z)
      const [r,g,B]=paint(z,c+h*b,b,.56,.3,.36,.53)
      return sample.setRGB((r/255)**2.2,(g/255)**2.2,(B/255)**2.2)
    },42,78)
    const finColor=(v,f,upper=true)=>{
      const fringe=v+.012*sin(f*37)+.019*cos(13*f)
      if(clown)return fringe>.951?0xeee0c3:fringe>.798?0x201916:blend(0xc33610,0xf47722,.32+v*.68)
      if(angel)return fringe>.955?0x77c5ff:upper?blend(0x3b6099,0xe9bf42,.46+.51*sin(17*v+3.8*f)):0x122249
      if(tang)return fringe>.91?navy:blend(0x121c37,0x245dd5,v*1.42)
      if(lion)return blend(0xc79e89,maroon,(cos(v*39+sin(f*13))+cos(f*63+sin(29*v))-.8)*2)
      if(butterfly)return fringe>.974?0xf2e7d6:fringe>.924?0x5e4835:yellow
      return fringe>.818?turquoise:fringe>.648?0x844843:blend(0x288375,0xbb5d4f,.5+.49*sin(f*33+3*v))
    }
    function caudal(v,f){
      if(angel)return blend(0xd37716,0xffcf37,1-v*.8)
      if(tang)return f<.123||f>.877?navy:yellow
      if(butterfly)return v>.821?0xe6e6d8:v>.749?0x362f2c:yellow
      if(lion)return finColor(v,f)
      if(parrot)return v>.857?turquoise:v>.75?0xba6f43:v>.59?0x258e7e:0x407664
      return finColor(v,f)
    }
    const tall=lion?14.73:clown?10.97:butterfly?12.18:parrot?13.29:14.39
    const rays=finRays[id]
    part=5
    // Each caudal has its own distal curvature and bilobed tension.
    // Tips protrude slightly where rays terminate in the membrane.
    grid(detail(24),detail(52,2.36),(v,u)=>{
      const b=sin(tau*u),t=abs(b)
      const edge=clown||lion?-49.69+4.72*t*t+4.33*t**8:
        angel?-49.41+4.6*t**3:butterfly?-48.49+3.86*t**3:
        parrot?-42.32-7.34*t**3:-43.71-5.86*t**2.26
      const h=4.21+(tall-4.21)*v**.88
      const z=-24+(edge+24)*v-.57*sin(v*PI)*b*b
      const w=cos(tau*u)*(.076+.991*(1-v)**1.62)
      const rib=cos(PI*rays*(b+1))
      const curl=v*v*(.58*sin(3*b+.8)+.11*cos(12*b))
      vertex([w*(1+rib*.097)+curl,h*b,z-rib*.146*v],caudal(v,.5+.5*b),.968+.072*rib)
    },true,1,(v,u)=>[v,.5+.5*sin(tau*u)],true)
    // Dorsal and anal outlines run round the full tip to the peduncle.
    // Interpolate through each landmark, then fan each ray from its
    // insertion into the flank, with scalloped webbing between the rays.
    const dorsal=clown?[[26,15],[20,21],[12,22.1],[3,20.7],[-2,17.1],[-10,17.97],[-16,16.44],[-19,12],[-18.1,6.66]]:
      angel?[[29,19],[21,26.4],[9,29.1],[-5,28.81],[-18,26.86],[-26,23.44],[-31,18.31],[-28,12.32],[-22,6.8]]:
      tang?[[29,15],[23,20.4],[12,23.55],[-2,22.47],[-13,19.67],[-21,15.6],[-25,10.16],[-24,5.16]]:
      butterfly?[[28,19],[23,25.6],[15,28.07],[1,28.4],[-11,28.61],[-19,26.4],[-24,19.75],[-24,11.92],[-21,6.34]]:
      parrot?[[26,14],[22,18.68],[10,19.1],[-2,17.63],[-10,16.11],[-20,14.29],[-25,11.63],[-20,6.25]]:
      [[-6,10],[-13,20],[-21,18.16],[-27,13],[-23,5.6]]
    const anal=clown?[[4,13.42],[-1,16.88],[-10,15.83],[-15.2,13.36],[-16.43,10.69],[-14.63,7.61]]:
      angel?[[13,22.54],[3,25.19],[-11,24.76],[-22,22.34],[-28.87,17.41],[-31,13.2],[-22,7.1]]:
      tang?[[8,17.02],[.26,21.16],[-12,18.73],[-20,14.3],[-24,9.8],[-22,5.21]]:
      butterfly?[[13,23.11],[3,26.47],[-8,24.88],[-17.56,20.8],[-23,13.66],[-22,6.12]]:
      parrot?[[4,12.7],[-1,15.12],[-11.8,13.71],[-20,12.03],[-25,10.76],[-20,6.12]]:
      [[1,13],[-7,20.2],[-18,19.02],[-26,14.49],[-22,5.4]]
    function median(points,up){
      const rim=f=>{
        const i=min(points.length-2,Math.floor(f*(points.length-1))),t=f*(points.length-1)-i
        const a=points[max(i-1,0)],b=points[i],c=points[i+1],d=points[min(i+2,points.length-1)]
        const axis=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])))
        return [axis(0),axis(1)]
      }
      grid(detail(18,butterfly?3.4:1.96),detail(47,butterfly?4:2.84),(v,u)=>{
        const f=.5-.5*cos(u*tau),[z,y]=rim(f)
        const rib=cos(f*tau*rays),bend=sin(v*PI)
        const root=points[0][0]+f*(points.at(-1)[0]-points[0][0])
        const [,h,c]=reefSection(shape,root)
        const Y=(c+.86*up*h)*(1-v)+up*(y+.17*rib)*v
        const Z=root*(1-v)+z*v-1.73*bend*sin(f*PI)-.14*rib*f*v
        const X=(.91-.81*v)*sin(u*tau)*(1+.14*rib)+.21*v*v*sin(9*f)
        let color=finColor(v,f,up>0)
        if(butterfly&&up===1){
          const spot=hypot((Z+14.74)*.95,Y-21.48)
          if(spot<5)color=blend(0x121419,0xfedc5f,(spot-3.1)*1.12)
        }
        vertex([X,Y,Z],color,.912+.068*rib+.055*v)
      },true,1,(v,u)=>[v,.5-.5*cos(tau*u)],up<0)
    }
    median(dorsal,1)
    median(anal,-1)
    if(butterfly){
      tube(path(detail(22),t=>arc([0,26.76,-10.9],[.41,34.1,-23],[-.33,32.44,-39.07],t)),
        t=>1.17*(1-t)**2+.096,yellow,6,1)
    }
    if(lion){
      let last
      for(let i=0;i<13;i++){
        const f=i/12,z=29.9-39.5*f
        const start=at(1,z,1),tip=[.56*sin(i),27+14.33*sin((f+.28)*PI*.93)-7.9*f,z-3-16*f]
        const ray=t=>arc(start,add(lerp(start,tip,.54),0,1.72,1.8),tip,t)
        if(last)fin(t=>last(t*.52),t=>ray(t*.51),[1,0,0],.23,finColor,8,6)
        tube(path(detail(15),ray),v=>.696*(1-v)+.064,v=>cos(28*v+i*.43)>.12?ivory:rust,6,1)
        last=ray
      }
    }
    part=0
    for(const s of sides){
      skin=tail
      const [z,b,r,iris]=reef.eye
      const center=at(s,z,b,.025)
      const xAt=(Z,Y)=>{
        const [w,h,c]=reefSection(shape,Z)
        return w*sqrt(max(0,1-((Y-c)/h)**2))
      }
      const yaw=(xAt(z-.45,center[1])-xAt(z+.45,center[1]))/.9
      const pitch=(xAt(z,center[1]-.45)-xAt(z,center[1]+.45))/.9
      eye(center,s,r,iris,{yaw,pitch})
      const jawLength=lion?11.6:parrot?6.64:angel?4.83:clown?5.21:butterfly?3.81:4.4
      const mouth=(t,d=0)=>at(s,50-jawLength*(1-t)**1.26,
        (lion?.06:-.22)*(1-t)-.13*sin(PI*t)+d*.066,.055)
      const slit=parrot?0x144344:angel?0x5d7088:tang?0x1e356c:0x502822
      if(close){
        for(let i=0;i<2;i++){
          const Z=z+r+1.61+i*1.2
          const p=at(s,Z,.201-.09*i,.034)
          oval(p,.135,.115+.034*i,.203+.068*i,slit,8)
          tube(path(8,t=>add(p,s*.066,.15*sin(t*PI),.54*(t-.5))),v=>.049*sin(v*PI),reef.lip,5)
        }
        // Gill cover, branchiostegal fold and opercular spine. Wrap the
        // facial colour field around the fold, rather than drawing a line.
        const edge=(v,d=0)=>{
          const b=-.689+1.24*v
          return at(s,reef.gill-3.68*cos((b+.13)*3.06)+1.3*b+d,b,.044)
        }
        const lipColor=v=>{
          const [,y,z]=edge(v),b=-.689+1.24*v
          const [r,g,B]=paint(z+.4,y,b,.54,.2,.21,.5)
          return sample.setRGB((r/255)**2.2,(g/255)**2.2,(B/255)**2.2)
        }
        tube(path(38,t=>edge(t)),v=>.089*sin(v*PI),slit,6)
        tube(path(38,t=>edge(t,.229)),v=>.172*sin(v*PI),lipColor,7)
        if(angel||lion){
          const pin=edge(.23)
          tube(path(9,t=>add(pin,s*.72*t,-1.46*t,-3.47*t)),v=>.39*(1-v),angel?0x568fba:0xddd3be,6)
        }
        if(tang){
          const blade=t=>at(s,-25+5.22*t,-.09+.04*sin(PI*t),.036)
          tube(path(21,blade),v=>.268*sin(v*PI),0x87621b,7)
          tube(path(18,t=>add(blade(t),s*.18,.041,0)),v=>.144*sin(v*PI),0xdcd6ae,6)
        }
      }
      // The two sides of the mouth meet at the median symphysis.
      // The stoplight's paired dental plates peek between fleshy lips.
      part=3
      tube(path(detail(11),t=>mouth(t)),t=>.043+.089*sin(t*PI),slit,6)
      for(const side of sides){
        const lip=t=>add(mouth(t,side),s*.023*t,side*(.151+.23*t)*(parrot?1.41:1),.12*t)
        tube(path(detail(12),lip),v=>(.019+(.263+.08*sin(PI*v))*v)*(parrot?1.52:1),reef.lip,7)
      }
      if(parrot)oval(add(mouth(.88),.19*s,-.03,.17),.51,.337,.57,0xd2c8a5,12)
      part=0
      if(lion){
        if(close){
          tube(path(28,t=>add(center,s*(.71+3.41*t),3.6+11.42*t,.72*sin(12*t)-4.29*t)),
            t=>.964*(1-t)+.074,t=>cos(20*t)>.477?ivory:maroon,8)
        }else tube([center,add(center,s*2,9,0),add(center,s*4,17,-3)],v=>2.16*(1-v)+.14,maroon)
        for(let i=0;i<4;i++){
          const a=at(s,38.9-2.44*i,-.46-.093*cos(3*i))
          const curl=t=>add(a,s*(1.74*t+.44*sin(7*t+i)),(-5.41-2.76*sin(i*3.7))*t,
            t*(4.6-2.73*i)+.62*sin(8*t)*t)
          tube(path(detail(7),curl),v=>.54*(1-v)+.031,v=>cos(i+v*13)>.06?rust:0xcf936c,6)
        }
      }
      if(close){
        const hip=at(s,lion?14:17,-.796,-.11)
        const end=add(hip,5*s,lion?-12:angel?-11:-6,clown?-6:tang?-9:-12)
        fin(t=>arc(hip,add(hip,s*4,-7,-3),end,t),t=>arc(add(hip,-s,-1,-6),
          add(hip,2*s,-4,-11),end,t),[1,0,0],.44,finColor,13,9)
      }
      const base=at(s,reef.gill-3.61,-.109,-.38)
      const arm=bone('arm'+s,body,...base)
      skin=([x])=>[body,arm,clip((abs(x)-abs(base[0]))/6)]
      part=5
      if(lion){
        let prev
        for(let i=0;i<14;i++){
          const a=i/13*2.59-1.35
          const end=add(base,s*(16+19*cos(a)),32*sin(a)-3,-31+10*sin(a))
          const ray=t=>arc(base,add(lerp(base,end,.5),s*3.42,1.99*sin(a),2.97),end,t)
          if(prev)fin(t=>ray(t*(.57+.127*cos(i*2))),t=>prev(t*.61),[0,0,1],.178,
            (v,f)=>cos(v*27+i*.625+f)>-.16?maroon:0xd4aa87,12,6)
          tube(path(detail(14),ray),v=>.668-.591*v,(v,u,j)=>cos(v*44+i*.3)>.034?maroon:0xe2c79e)
          prev=ray
        }
      }else{
        // Rounded pectoral fans, with an articulated root and a swept
        // outside margin. Rays spread from the girdle instead of running
        // across the fin. The palette tang has a yellow distal flag.
        const reach=clown?14.8:tang?15:parrot?16.83:angel?15.43:14.2
        const lift=clown?.46:tang?2.62:butterfly?.48:parrot?3.4:2.3
        grid(detail(18),detail(38,2.57),(v,u)=>{
          const f=.5-.5*cos(tau*u),rib=cos(tau*rays*f)
          const spread=sin(PI*f)**.48
          const len=reach*(.625+.39*spread-.183*f)
          const y=(lift+2.11-(clown?14.51:12.64)*f)+1.83*sin(f*PI)
          const p=add(base,s*(v*(6.61+1.74*spread)+1.04*sin(PI*v)+sin(tau*u)*(.52-.472*v)),
            y*v+(1-v)*(1-4.51*f)+.54*sin(PI*v),-len*v-.12*v*rib)
          const col=tang?(v>.665?yellow:v>.32?0x26409c:0x121839):
            angel?blend(0x1e3564,0xa4c6d1,.64*v):
            parrot?blend(0x226553,0x78c1b0,.27+.62*v):
            butterfly?blend(0xe0cf7d,0xf9f2c2,v):finColor(v,f)
          vertex(p,col,.921+.083*rib)
        },true,1,(v,u)=>[v,.5-.5*cos(tau*u)],s>0)
      }
      part=0
    }
    skin=body
  }
  const geometry=new T.BufferGeometry()
  for(const [name,data,n,Type=Float32Array] of [['position',p,3],['color',rgb,jelly?4:3],
    ['skinWeight',weights,4],['skinIndex',joints,4,Uint16Array]]){
    geometry.setAttribute(name,new T.BufferAttribute(new Type(data),n))
  }
  geometry.setIndex(ix)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  if(close){
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2))
    geometry.setAttribute('tissue',new T.BufferAttribute(new Float32Array(tissues),1))
    const normal=geometry.attributes.normal,v=new T.Vector3(),w=new T.Vector3()
    for(let i=0;i<seams.length;i+=2){
      const a=seams[i],b=seams[i+1]
      v.fromBufferAttribute(normal,a).add(w.fromBufferAttribute(normal,b)).normalize()
      normal.setXYZ(a,v.x,v.y,v.z)
      normal.setXYZ(b,v.x,v.y,v.z)
    }
  }
  const surface=close?tissue(T,id,quality,geometry):{material:new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:jelly?.26:.51})}
  const {material}=surface
  material.transparent=jelly
  if(jelly&&close)material.forceSinglePass=true
  material.depthWrite=!jelly
  material.emissive.set(jelly?0x212333:0x020407)
  if(close)material.ior=jelly?1.335:1.398
  if(close&&!jelly)wetSurface(material,!!reef||id==='seahorse')
  if(mark>=0){
    const points=new Float32Array(p.length)
    points.set(coords)
    geometry.setAttribute('patternPoint',new T.BufferAttribute(points,3))
    markings(material,mark)
  }
  return {geometry,...surface,rig,users:0}
}

export function marine(T,id,quality=1){
  const species=marineList.find(x=>x.id===id)
  if(!species)throw new RangeError('Unknown marine species '+id)
  if(!cache.has(T))cache.set(T,new Map())
  const store=cache.get(T),key=id+quality
  if(!store.has(key))store.set(key,sculpt(T,id,species.length,quality))
  const shape=store.get(key)
  shape.users++
  const root=new T.Group(),mesh=new T.SkinnedMesh(shape.geometry,shape.material)
  root.name=species.name
  const links=[],parts={}
  for(const {name,parent,x,y,z} of shape.rig){
    const bone=new T.Bone(),base=shape.rig[parent]
    bone.name=name
    bone.position.set(x-(base?.x||0),y-(base?.y||0),z-(base?.z||0))
    ;(links[parent]||mesh).add(bone)
    links.push(bone)
    parts[name]=bone
  }
  mesh.bind(new T.Skeleton(links))
  mesh.castShadow=mesh.receiveShadow=quality>0&&id!=='moonJelly'
  mesh.boundingSphere=shape.geometry.boundingSphere.clone()
  mesh.boundingSphere.radius*=1.28
  root.add(mesh)
  const mammal=['humpback','orca','dolphin'].includes(id)
  const phase=shape.users*2.399
  let live=true,power=1
  function update(dt,time,mode='move'){
    if(!live)return
    power+=((mode==='rest'?.23:1)-power)*(1-exp(-max(0,dt)*4))
    const t=time+phase, swim=t*(species.length>3?2.11:species.length>1?3.85:6.34)
    const k=species.length/100
    mesh.position.y=k*(mode==='rest'?.61:1.09)*sin(t*1.54)
    if(parts.waist){
      const axis=mammal?'x':'y', amplitude=power*(mammal?.255:.352)
      parts.body.rotation[axis]=-amplitude*.188*sin(swim+.64)
      parts.waist.rotation[axis]=amplitude*.58*sin(swim)
      parts.tail.rotation[axis]=amplitude*.87*sin(swim-.81)
      parts.tip.rotation[axis]=amplitude*sin(swim-1.51)
    }
    for(const s of sides){
      const arm=parts['arm'+s]
      if(!arm)continue
      if(id==='manta'){
        arm.rotation.z=s*.41*power*sin(swim)
        parts['fan'+s].rotation.z=s*.46*power*sin(swim-.83)
      }else if(id==='greenTurtle'){
        const a=t*2.26
        arm.rotation.z=s*.59*power*sin(a)
        arm.rotation.y=s*.43*power*cos(a)
        parts['hind'+s].rotation.x=.18*sin(a+.9)*power
        parts.neck.rotation.y=.15*sin(t*.81)
      }else{
        const wave=mammal||species.length>1?.12:.33
        arm.rotation.z=s*wave*sin(swim+s*.22)*power
        arm.rotation.y=s*wave*.48*cos(swim)*power
      }
    }
    if(parts.bell){
      const a=sin(t*2.61), r=1-.144*a
      parts.bell.scale.set(r,1+.193*a,r)
      mesh.position.y+=k*2.7*cos(t*2.61)
      for(let i=0;i<24;i++){
        const b=parts['frill'+i]
        b.rotation.z=.124*sin(t*1.6+i)
        b.rotation.x=.167*cos(t*1.93+i*.53)
        if(i<4)parts['ribbon'+i].rotation.z=.124*sin(t*1.88+i*2.1)
      }
    }
    if(parts.limb0){
      for(let i=0;i<8;i++){
        const a=t*2.12+.82*i
        parts['limb'+i].rotation.y=.23*sin(a)*power
        parts['curl'+i].rotation.x=.36*sin(a-.61)*power
        parts['curl'+i].rotation.z=.36*cos(a)*power
      }
    }
    if(parts.coil){
      parts.coil.rotation.x=.182*sin(t*2.58)
      parts.body.rotation.x=.09*sin(t*1.74)
    }
  }
  function dispose(){
    if(!live)return
    live=false
    mesh.skeleton.dispose()
    root.removeFromParent()
    if(--shape.users===0){
      shape.geometry.dispose()
      if(shape.release)shape.release()
      else shape.material.dispose()
      store.delete(key)
    }
  }
  update(0,0)
  return {root,update,dispose,ready:shape.ready}
}
