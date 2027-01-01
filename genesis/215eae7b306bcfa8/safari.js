// Wildlife atlas. One mesh per resident, in metres with +Z forward. The
// individual skeleton and gait are private. Bind poses and coats are shared.
import {tissue} from './tissue.js'
export const safariList=[
  ['elephant','African savanna elephant','Sub-Saharan Africa',6,1.1],
  ['rhino','White rhinoceros','Eastern and southern Africa',4.14,1.22],
  ['giraffe','Reticulated giraffe','East Africa',4.5,1.23],
  ['zebra','Plains zebra','Eastern and southern Africa',2.67,1.35],
  ['okapi','Okapi','Rainforests of the Democratic Republic of the Congo',2.42,1.1],
  ['camel','Dromedary','North Africa and the Arabian Peninsula',3.8,1.39],
  ['alpaca','Alpaca','Andes of South America',1.59,1.01],
  ['oryx','Gemsbok','Southern Africa',2.37,1.22],
  ['lion','African lion','Sub-Saharan Africa',2.85,1.34],
  ['tiger','Bengal tiger','South Asia',2.92,1.38],
  ['jaguar','Jaguar','Central and South America',2.21,1.22],
  ['snowleopard','Snow leopard','Mountains of Central and South Asia',2.13,1.08],
  ['cheetah','Cheetah','Africa and southwestern Asia',2.32,1.59],
  ['panda','Giant panda','Mountain forests of central China',1.63,.77],
  ['redpanda','Red panda','Eastern Himalayas and southwestern China',1.15,.73],
  ['lemur','Ring-tailed lemur','Southern Madagascar',.93,.82],
  ['kangaroo','Red kangaroo','Inland Australia',2.36,2.54],
  ['tapir','Malayan tapir','Southeast Asia',2.25,.98],
  ['gorilla','Western lowland gorilla','Central African rainforests',1.71,.94],
  ['anteater','Giant anteater','Central and South America',2.58,.83],
  ['hippo','Hippopotamus','Rivers and lakes of sub-Saharan Africa',3.75,.97],
  ['capybara','Capybara','Wetlands of South America',1.27,.78]
].map(([id,name,range,length,speed])=>({id,name,range,length,speed,type:'land'}))

// Normalise each sculpt to its own shoulder height. Columns describe scale,
// torso half-depth, girth, flank radius, head centre Y and Z, neck radius,
// skull half-width, height and depth, nose projection, paw radius and fur.
const shapes={
  elephant:[2.74,.673,.312,.346,.849,.721,.237,.247,.267,.247,.271,.092,0x99836c],
  rhino:[1.64,.823,.372,.353,.586,.914,.289,.237,.253,.348,.565,.114,0x998781],
  giraffe:[2.22,.49,.178,.223,1.914,.902,.119,.103,.115,.157,.279,.042,0x96502e],
  zebra:[1.327,.647,.237,.267,1.114,.768,.153,.114,.153,.192,.356,.051,0xe8e2ce],
  okapi:[1.459,.568,.206,.242,1.126,.723,.145,.112,.131,.158,.309,.043,0x533630],
  camel:[1.728,.589,.213,.247,1.285,.892,.117,.112,.118,.166,.299,.059,0xb68c61],
  alpaca:[.925,.59,.249,.276,1.43,.606,.168,.145,.158,.169,.273,.066,0xf3e7cc],
  oryx:[1.178,.563,.188,.232,1.138,.639,.129,.113,.132,.178,.287,.044,0xb69977],
  lion:[1.037,.798,.227,.245,1.008,.942,.228,.182,.197,.202,.303,.092,0xba894e],
  tiger:[1.02,.803,.237,.274,.937,.923,.23,.205,.211,.229,.342,.099,0xb97b41],
  jaguar:[.771,.741,.252,.284,.936,.881,.236,.216,.22,.216,.336,.105,0xc38c4b],
  snowleopard:[.65,.761,.249,.263,.946,.889,.229,.205,.197,.209,.304,.109,0xb5afa6],
  cheetah:[.82,.705,.155,.207,1.087,.829,.147,.149,.154,.154,.231,.064,0xd09e61],
  panda:[.776,.726,.321,.329,.871,.756,.286,.309,.291,.264,.345,.115,0xeee9d9],
  redpanda:[.359,.763,.267,.277,.946,.838,.221,.264,.231,.219,.294,.096,0xab4922],
  lemur:[.351,.578,.194,.243,1.06,.663,.173,.203,.208,.201,.336,.073,0x96908a],
  kangaroo:[1.017,.394,.205,.285,1.312,.541,.149,.124,.142,.163,.289,.082,0x986548],
  tapir:[.997,.814,.303,.33,.847,.914,.233,.193,.218,.261,.398,.085,0x25232a],
  gorilla:[1.12,.513,.354,.303,1.054,.563,.279,.207,.227,.196,.287,.092,0x383239],
  anteater:[.67,.702,.196,.261,.785,.843,.144,.124,.143,.205,.608,.075,0x867974],
  hippo:[1.419,.863,.424,.401,.72,.932,.338,.312,.257,.417,.665,.124,0x796364],
  capybara:[.564,.841,.298,.353,.932,.886,.252,.232,.24,.272,.418,.082,0x886144]
}
const {sin,cos,PI,hypot,min,max,abs,sqrt,acos,atan2,exp}=Math,tau=2*PI
const sides=[-1,1]
const ink=0x1c191c,slate=0x29242a,brown=0x543327,cream=0xffefd5,ivory=0xe9debf
const mix=(a,b,t)=>a+(b-a)*t
const arc=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const smooth=(x,a,b)=>max(0,min(1,(x-a)/(b-a)))
const cache=new WeakMap()

// The coat is sampled in bind space. Scale and pigment stay attached to
// the moving animal, including where a shoulder blends into the torso.
function material(T,atlas){
  const mat=atlas||new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.79})
  const tissueShader=mat.onBeforeCompile
  // The near and full sculpt use different vertex-accessibility attributes.
  const skinVariant=atlas?atlas.customProgramCacheKey():'coarse'
  mat.customProgramCacheKey=()=>'safari-pelts-v3-'+skinVariant
  mat.onBeforeCompile=shader=>{
    const shared='varying vec3 pelage; varying vec2 marking;\n'
    shader.vertexShader=shared+'attribute vec2 fur;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npelage=position; marking=fur;')
    shader.fragmentShader=shared+`
      float dust(vec2 p){
        vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float wool(vec2 p){
        vec2 q=floor(p),v=fract(p);
        v=v*v*(3.-2.*v);
        return mix(mix(dust(q),dust(q+vec2(1,0)),v.x),mix(dust(q+vec2(0,1)),dust(q+1.),v.x),v.y);
      }
      vec2 cells(vec2 p){
        vec2 q=floor(p),v=fract(p),best=vec2(5.);
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
          vec2 s=vec2(float(x),float(y)),k=q+s;
          vec2 d=s+.19+.62*vec2(dust(k),dust(k+29.))-v;
          float r=length(d);
          best=vec2(min(r,best.x),min(best.y,max(best.x,r)));
        }
        return best;
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float code=floor(marking.x+.5),s=marking.y;
      vec3 b=pelage;
      vec2 uv=vec2(b.z+.165*abs(b.x)+.036*b.x,b.y+.12*abs(b.x));
      if(s<-.5){
        float cap=smoothstep(.528,.729,abs(b.z));
        uv=mix(vec2(uv.x,.76+.244*atan(b.y-.74,abs(b.x)+.039)),
          vec2(sign(b.z)*(.827-.786*abs(b.x)),b.y),cap);
      }
      float soft=wool(uv*14.+b.x*4.);
      float fibre=(wool(uv*vec2(86.,381.)+vec2(b.x*219.,8.*soft))-.5)
                 *(1.-smoothstep(.002,.021,length(fwidth(b))));
      vec3 dark=vec3(.009,.007,.009),milk=vec3(.794,.741,.641);
      if(code>0.&&code<5.){
        float k=code==1.?8.68:code==2.?8.72:code==3.?9.48:14.2;
        float twist=wool(uv*23.+b.x*4.8);
        vec2 spot=cells(uv*k+vec2(.164*soft,.169*twist)+.112*fibre);
        float d=spot.x+.084*(twist-.5);
        if(code==1.){
          diffuseColor.rgb=mix(milk,diffuseColor.rgb*(.681+.431*soft),smoothstep(.055,.124,spot.y-d));
        }else{
          float centre=smoothstep(.123,.223,d);
          float edge=1.-smoothstep(.311,.412,d);
          float rosette=centre*edge*smoothstep(.034,.112,spot.y-d)*smoothstep(.079,.334,twist);
          if(code==2.)rosette+=1.-smoothstep(.043,.119,d);
          diffuseColor.rgb*=.786+.29*soft;
          float dots=1.-smoothstep(.19,.271,d);
          float rim=1.-smoothstep(.16,.245,d);
          float polar=smoothstep(.063,.211,length(vec2(b.x,b.y-.74)));
          float printMask=code==4.?dots:mix(rim,rosette,polar);
          diffuseColor.rgb=mix(diffuseColor.rgb,dark,printMask);
        }
      }else if(code==5.||code==6.||code==14.){
        float quarters=smoothstep(.14,.54,-b.z);
        float line=b.z*(code==5.?81.:55.)+abs(b.x)*5.+2.*sin(4.7*b.y+2.5*b.z)+
          4.*smoothstep(.15,.58,-b.z)*b.y*2.+soft*.63+fibre*.23+
          .53*sin(16.*b.z+13.*b.y)+.31*sin(b.z*32.-6.*b.y);
        // Over the haunch the bands fan toward the hock. The foreleg
        // shares its shoulder pattern before the stripes turn into cuffs.
        line+=quarters*(code==5.?39.:23.)*(b.y-.84);
        line+=.61*sin(12.*b.y+7.*b.z)+.33*sin(31.*b.y+15.*b.z)+.68*fibre;
        float cut=code==5.?.074:.579+.27*sin(11.*b.z+4.*b.y)+.434*(1.-smoothstep(.45,.89,b.y));
        float slash=sin(line)+.214*sin(2.74*line+.68*b.y)+.113*sin(b.z*31.-b.y*17.);
        float stripe=smoothstep(cut-.191,cut+.171,slash);
        if(code!=5.){
          float fork=sin(line*.931+2.2*sin(4.3*b.y+6.*b.z));
          stripe=max(stripe,smoothstep(.75,.968,fork)*smoothstep(.53,.84,b.y));
          float split=sin(2.13*line+2.48*sin(b.y*10.+b.z*4.));
          stripe=max(stripe,smoothstep(.86,1.,split)*smoothstep(.61,.97,b.y)*.72);
          if(code==14.){
            float cuff=sin(52.*b.y+13.*b.z+.6*sin(37.*b.z+12.*b.y)+soft);
            float ink=smoothstep(.26,.64,cuff)*smoothstep(.078,.213,b.y);
            stripe=mix(ink,stripe,smoothstep(.34,.58,b.y+.05*sin(23.*b.z)));
          }
        }
        diffuseColor.rgb=mix(diffuseColor.rgb,dark,stripe);
      }else if(code==7.||code==8.){
        float a=b.y*(code==7.?82.:62.)+4.*b.z+2.*b.x+.7*soft;
        a+=.586*sin(15.*b.y+27.*b.z);
        vec3 bands=mix(milk,dark,smoothstep(-.13,.17,sin(a)));
        if(code==8.)bands=mix(milk,mix(bands,diffuseColor.rgb,smoothstep(.561,.73,b.y)),smoothstep(.162,.284,b.y));
        diffuseColor.rgb=bands;
      }else if(code==9.){
        diffuseColor.rgb=mix(diffuseColor.rgb,dark,smoothstep(-.19,.18,sin(s+.671*soft+.616*sin(21.*b.y+13.*b.x))));
      }else if(code==10.){
        float crease=abs(sin(164.*b.y+32.*b.x+51.*b.z+soft*3.9));
        diffuseColor.rgb*=.79+.23*smoothstep(0.,.44,crease);
      }else if(code==11.){
        float neck=b.z-.7*(.86-b.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,dark,smoothstep(.147,.192,neck));
      }else if(code==12.){
        float belt=b.z+.23*(b.y-.54);
        diffuseColor.rgb=mix(milk,dark,smoothstep(.061,.107,belt)+1.-smoothstep(-.66,-.60,belt));
      }else if(code==13.){
        float stripe=abs(b.z-1.31*(.76-b.y)-.14);
        diffuseColor.rgb=mix(mix(dark,milk,smoothstep(.163,.174,stripe)),diffuseColor.rgb,smoothstep(.2,.242,stripe));
      }else if(code==15.) {
        float band=sin(67.*b.y+21.*b.z+134.*abs(b.x)+.59*soft);
        diffuseColor.rgb=mix(diffuseColor.rgb,dark,smoothstep(.06,.21,band));
      }else if(code==16.) {
        float band=.7*sin(58.*b.z+32.*b.y+6.*abs(b.x)+soft)+.21*sin(b.x*41.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.029,.014,.01),smoothstep(.49,.57,band));
      }
      if(code<19.)diffuseColor.rgb*=${atlas?'.849+.277*soft+.441*fibre':'.85+.31*soft+.72*fibre'};
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      if(code>19.)roughnessFactor=.18;
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 grain=vec2(dFdx(fibre),dFdy(fibre));
      if(code<19.)normal=normalize(normal-vec3(grain*.096,0.));
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float fringe=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
      ${atlas?'if(code<19.)totalEmissiveRadiance+=fringe*diffuseColor.rgb*.052;':
        'if(code<19.)totalEmissiveRadiance+=fringe*(.043+diffuseColor.rgb*.218);'}
    `)
    if(atlas)tissueShader.call(mat,shader)
  }
  return mat
}

// Portable GLB viewers do not run our Three.js coat shader. Sample the
// macro pigments on the close bind mesh, leaving the atlas to supply relief.
export function bakeSafariPigment(geometry){
  const {position,color,fur}=geometry.attributes
  const out=color.array.slice()
  const milk=[.794,.741,.641],dark=[.009,.007,.009]
  const fract=x=>x-Math.floor(x)
  function hash(x,y){
    let a=fract(x*.1031),b=fract(y*.103),c=fract(x*.0973)
    const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33)
    return fract((a+b+d*2)*(c+d))
  }
  function fade(a,b,x){
    const t=smooth(x,a,b)
    return t*t*(3-2*t)
  }
  function tuft(x,y){
    const i=Math.floor(x),j=Math.floor(y),t=fade(0,1,x-i)
    return mix(mix(hash(i,j),hash(i+1,j),t),mix(hash(i,j+1),hash(i+1,j+1),t),fade(0,1,y-j))
  }
  for(let i=0;i<position.count;i++){
    const code=fur.getX(i)
    if(!code||code>19)continue
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const polar=fur.getY(i)<-.5,cap=polar?fade(.528,.729,abs(z)):0
    const u=mix(z+.165*abs(x)+.036*x,Math.sign(z)*(.827-.786*abs(x)),cap)
    const v=polar?mix(.76+.244*atan2(y-.74,abs(x)+.039),y,cap):y+.12*abs(x)
    const soft=tuft(u*14+x*4,v*14+x*4)
    const dye=(c,t=1)=>{
      for(let j=0;j<3;j++)out[i*3+j]=mix(out[i*3+j],c[j],t)
    }
    const tone=k=>{for(let j=0;j<3;j++)out[i*3+j]=min(1,out[i*3+j]*k)}
    if(code<5){
      const k=[0,8.68,8.72,9.48,14.2][code],twist=tuft(u*23+x*4.8,v*23+x*4.8)
      const a=u*k+.164*soft,b=v*k+.169*twist
      let first=5,second=5
      for(let q=Math.floor(b)-1;q<=Math.floor(b)+1;q++)for(let p=Math.floor(a)-1;p<=Math.floor(a)+1;p++){
        const r=hypot(p-a+.19+.62*hash(p,q),q-b+.19+.62*hash(p+29,q+29))
        second=min(second,max(r,first));first=min(first,r)
      }
      first+=.084*(twist-.5)
      if(code===1){
        tone(.681+.431*soft)
        dye(milk,1-fade(.055,.124,second-first))
      }else{
        tone(.786+.29*soft)
        const rim=fade(.123,.223,first)*(1-fade(.311,.412,first))*fade(.034,.112,second-first)*fade(.079,.334,twist)
        const center=code===2?1-fade(.043,.119,first):0
        dye(dark,code===4?1-fade(.19,.271,first):mix(1-fade(.16,.245,first),rim+center,fade(.063,.211,hypot(x,y-.74))))
      }
    }else if(code===5||code===6||code===14){
      const line=z*(code===5?81:55)+abs(x)*5+2*sin(4.7*y+2.5*z)+8*fade(.15,.58,-z)*y+soft*.63+
        .53*sin(16*z+13*y)+.31*sin(z*32-6*y)+fade(.14,.54,-z)*(code===5?39:23)*(y-.84)+.61*sin(12*y+7*z)+.33*sin(31*y+15*z)
      const cut=code===5?.074:.579+.27*sin(11*z+4*y)+.434*(1-fade(.45,.89,y))
      const slash=sin(line)+.214*sin(2.74*line+.68*y)+.113*sin(z*31-y*17)
      const branch=sin(line*.931+2.2*sin(4.3*y+6*z))
      const split=sin(2.13*line+2.48*sin(y*10+z*4))
      const stripe=max(fade(cut-.191,cut+.171,slash),code===5?0:max(fade(.75,.968,branch)*fade(.53,.84,y),fade(.86,1,split)*fade(.61,.97,y)*.72))
      const cuff=sin(52*y+13*z+.6*sin(37*z+12*y)+soft)
      dye(dark,code===14?mix(fade(.26,.64,cuff)*fade(.078,.213,y),stripe,fade(.34,.58,y+.05*sin(23*z))):stripe)
    }else if(code===7||code===8){
      dye(milk)
      dye(dark,fade(-.13,.17,sin(y*(code===7?82:62)+4*z+2*x+.7*soft+.586*sin(15*y+27*z))))
      if(code===8){
        dye(color.array.subarray(3*i,3*i+3),fade(.561,.73,y))
        dye(milk,1-fade(.162,.284,y))
      }
    }else if(code===9)dye(dark,fade(-.19,.18,sin(fur.getY(i)+.671*soft+.616*sin(21*y+13*x))))
    else if(code===10)tone(.79+.23*fade(0,.44,abs(sin(164*y+32*x+51*z+soft*3.9))))
    else if(code===11)dye(dark,fade(.147,.192,z-.7*(.86-y)))
    else if(code===12){
      const belt=z+.23*(y-.54)
      dye(milk)
      dye(dark,fade(.061,.107,belt)+1-fade(-.66,-.60,belt))
    }else if(code===13){
      const stripe=abs(z-1.31*(.76-y)-.14)
      dye(milk,1-fade(.2,.242,stripe))
      dye(dark,1-fade(.163,.174,stripe))
    }else if(code===15)dye(dark,fade(.06,.21,sin(67*y+21*z+134*abs(x)+.59*soft)))
    else if(code===16)dye([.029,.014,.01],fade(.49,.57,.7*sin(58*z+32*y+6*abs(x)+soft)+.21*sin(x*41)))
  }
  return out
}

function sculpt(T,id,quality) {
  const [size,L,W,H,hy,hz,neck,skull,yr,zr,snoutLength,paw,coat]=shapes[id]
  const is=(...ids)=>ids.includes(id)
  const elephant=is('elephant'),rhino=is('rhino'),hippo=is('hippo'),pachy=elephant||rhino||hippo
  const cat=is('lion','tiger','snowleopard','jaguar','cheetah'),bear=is('panda','redpanda')
  // Separate the breadth of the zygomatic arches from the nasal length.
  // A cheetah has a lighter jaw than a jaguar even at equal shoulder heights.
  const feline=cat&&quality>0
  const xr=skull*(feline?is('jaguar')?1.091:is('tiger','snowleopard')?1.028:.987:1)
  const nose=snoutLength*(feline?is('cheetah','snowleopard')?.919:is('jaguar')?.918:.954:1)
  const ape=is('gorilla'),roo=is('kangaroo'),lemur=is('lemur'),ant=is('anteater')
  const hoof=is('giraffe','okapi','zebra','oryx','camel','alpaca')
  const marked={giraffe:1,jaguar:2,snowleopard:3,cheetah:4,zebra:5,tiger:6,rhino:10,
    elephant:10,panda:11,tapir:12,anteater:13}[id]||0
  const spots=marked<=6?marked:0
  const coatHead=spots===1?0:spots===5?15:spots===6?16:spots
  const belly=cat||hoof||lemur||roo?0xf2e7cd:coat
  const fur=[],verts=[],rgb=[],ix=[],rig=[],legs=[],skin=[],weight=[],palette=new Map(),jointIndex=new Map()
  // Split the closing ring at the UV seam and weld only its normals. Every
  // primitive keeps the same quadrant through deformations and blending.
  const uv=[],tissues=[],seams=[]
  let joint,style=0,seed=907,chart=0,u=.5,v=.5
  const fine=quality===2,detail=quality>0
  const level=(a,b,c)=>fine?c:detail?b:a
  const local=(region,fn)=>{
    const previous=chart
    chart=region
    fn()
    chart=previous
  }
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function bind(name,parent=null,x=0,y=0,z=0){
    joint=rig.length
    jointIndex.set(name,joint)
    rig.push({name,parent,x,y,z})
  }
  function vertex(x,y,z,c,tone=1,t=0,blend=0){
    if(!palette.has(c))palette.set(c,new T.Color(c))
    const col=palette.get(c)
    rgb.push(col.r*tone,col.g*tone,col.b*tone)
    verts.push(x,y,z)
    if(detail){
      const tissueId=style===20?1:chart===3?2:chart===4?3:0
      const tile=min(3,chart)
      const t=chart===3?.48*v:chart===4?.52+.48*v:v
      if(tissueId===1)uv.push(.997,.997)
      else uv.push(.5*(tile&1)+.007+.485*u,.5*(tile>>1)+.007+.485*t)
      tissues.push(tissueId)
    }
    // Use the angular coordinate around a cat's barrel for spots and
    // rosettes. A side projection alone streaks them across the back.
    fur.push(style,joint===0&&style>=2&&style<=4?-1:t)
    skin.push(joint,0,0,0)
    weight.push(1-blend,blend,0,0)
  }
  function tint(color,amount){
    if(!palette.has(color))palette.set(color,new T.Color(color))
    const col=palette.get(color),idx=rgb.length-3
    rgb[idx]=mix(rgb[idx],col.r,amount)
    rgb[idx+1]=mix(rgb[idx+1],col.g,amount)
    rgb[idx+2]=mix(rgb[idx+2],col.b,amount)
  }
  function rows(n,m,fn,invert=false){
    const columns=detail?n+1:n
    for(let i=0;i<=m;i++){
      const row=verts.length/3
      if(detail)seams.push(row,row+n)
      for(let j=0;j<columns;j++){
        u=i/m;v=j/n
        fn(i,j===n?0:tau*v,u)
        if(j===n)continue
        if(i){
          const a=row+j,b=row+(j+1)%columns
          if(detail&&invert)ix.push(a-columns,b,a,b,a-columns,b-columns)
          else ix.push(a-columns,a,b,b,b-columns,a-columns)
        }
      }
    }
  }
  function oval(x,y,z,w,h,d,c,yaw=0,roll=0,n=12){
    if(detail&&n>7)n=Math.round(n*(fine?2.73:1.82))
    rows(n,Math.ceil(n*.63),(i,a,t)=>{
      const b=PI*(t-.5),dy=h*sin(b),dx=w*cos(b)*cos(a),dz=d*cos(b)*sin(a)
      const u=dx*cos(roll)-dy*sin(roll)
      vertex(x+u*cos(yaw)+dz*sin(yaw),y+dy*cos(roll)+dx*sin(roll),z+dz*cos(yaw)-u*sin(yaw),c,.81+.19*t)
    })
  }
  function ball(at,r,c,n=8){oval(...at,r,r,r,c,0,0,n)}
  // Catmull-Rom between anatomical stations. Keep discrete pigments and
  // protect nubs and the end caps at the nose and along the tail.
  function section(q,t,keys){
    const pos=t*(q.length-1),j=min(q.length-2,Math.floor(pos)),a=pos-j
    const A=q[max(0,j-1)],B=q[j],C=q[j+1],D=q[min(q.length-1,j+2)]
    const out=(a<.5?B:C).slice()
    for(const k of keys){
      const c=(C[k]-A[k])*.5,d=(D[k]-B[k])*.5
      out[k]=B[k]+a*(c+a*(3*(C[k]-B[k])-2*c-d+a*(2*(B[k]-C[k])+c+d)))
    }
    return out
  }
  // A section is [x,y,z,radius,colour,optional 2nd radius,band position].
  function tube(q,n=10,chain=null){
    if(detail&&n>=8){
      n=Math.ceil(n*(fine?2.6:1.74))
      const stations=q.map(([x,y,z,r,c,d=r,t=0])=>[x,y,z,r,c,d,t])
      q=arc((q.length-1)*(fine?4:2),t=>{
        const a=section(stations,t,[0,1,2,3,5,6])
        a[3]=max(0,a[3]);a[5]=max(0,a[5])
        return a
      })
    }
    rows(n,q.length-1,(i,a,t)=>{
      const [x,y,z,r,c,d=r,u=0]=q[i],A=q[max(0,i-1)],B=q[min(q.length-1,i+1)]
      const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],h=hypot(dy,dz),l=hypot(dx,h)||1
      const v=h?dz/h:0,w=h?-dy/h:1,u0=r*cos(a),u1=d*sin(a)
      vertex(x+u0*h/l,y+u0*w*dx/l-u1*v,z-u0*v*dx/l-u1*w,c,.88+.12*t,u)
      if(chain){
        const m=chain.length-1, k=Math.floor(t*m), f=t*m-k
        skin[skin.length-4]=chain[k]
        skin[skin.length-3]=chain[min(k+1,m)]
        weight[weight.length-4]=1-f
        weight[weight.length-3]=f
      }
    })
  }
  const twig=(a,b,w,c,r=.0005,n=6)=>tube([[...a,w,c],[...b,r,c]],n)
  function tuft([x,y,z],[dx,dy,dz],w,c,tip=c){
    const start=verts.length/3
    const X=w*cos(atan2(x,z)),Z=-w*sin(atan2(x,z))
    const home=(start%997)/1060
    u=.07;v=home
    vertex(x-X,y,z-Z,c,.71)
    v+=.017
    vertex(x+X,y,z+Z,c,.84)
    u=.114;v-=.01
    vertex(x+dx*.63,y+dy*.29,z+dz*.59,c)
    u=.157;v+=.003
    vertex(x+dx,y+dy,z+dz,tip)
    ix.push(start,start+1,start+2,start,start+2,start+3,start+2,start+1,start+3)
  }
  // Closed cross sections from rump to breast, and from jaw to nose.
  function trunkContour(a,t){
      const s=-sin(a)
      let k=1
      if(detail){
        const muscle=(f,p)=>exp(-(((t-f)/p)**2))
        // Flank hollow behind the ribs. The pelvis and scapulae are two
        // separate volumes on each side of the spine.
        const shoulder=muscle(.747+.092*s,.116),haunch=muscle(.238+.06*s,.101)
        const hollow=muscle(.409-.058*s,.075)
        k+=(.82-.44*s*s)*((cat||hoof?.119:.064)*(shoulder+haunch)-(cat?.121:.05)*hollow)
        if(pachy){
          const fold=muscle(.7+.08*s,.119)+muscle(.273-.038*s,.116)
          k+=.011*fold*sin(233*t+5.2*s+1.78*sin(4*a))
          if(rhino)k+=.075*muscle(.725,.096)*max(0,s)
        }
        if(is('gorilla'))k+=.087*shoulder
        if(is('alpaca'))k+=.079+.057*sin(t*74+1.46*sin(a*10))*sin(a*18+3.7*sin(t*26))
      }
      return k
  }
  function profile(list,n=22){
    const body=chart===0
    rows(level(n,body?100:62,body?162:94),(list.length-1)*level(1,body?10:8,body?16:12),(i,a,t)=>{
      const [z,y,w,h,c,b=c]=detail?section(list,t,[0,1,2,3]):list[i],s=-sin(a)
      const k=body?trunkContour(a,t):1
      const x=w*cos(a)*k,top=y+h*s*(1+.53*(k-1)),ch=s<-.66?b:c
      vertex(x,top,z,ch,.87+.13*s)
      if(body&&detail){
        if(is('redpanda'))tint(ink,smooth(s,.114,-.495))
        if(is('gorilla'))tint(0x777572,smooth(t,.671,.26)*smooth(s,-.666,.411))
        if(is('oryx')){
          tint(ink,max(smooth(s,.85,.998),smooth(s,-.367,-.702)*smooth(s,-.966,-.748)))
        }
        if(cat){
          const flank=smooth(s,-.161,-.763)
          tint(belly,flank*(is('lion')?.511:.973))
        }
        if(is('okapi')&&z<-.281&&s<-.006){
          const band=sin(93*top+14*x+8.74*sin(6*z+2*top))
          tint(cream,.94*smooth(band,.64,.97)*smooth(z,-.281,-.433))
        }
      }
    })
  }
  bind('body')
  const backLift=ape?-.24:roo?-.275:is('giraffe')?-.096:is('tapir')?.09:is('okapi')?-.072:0
  const mid=1-H, rear=mid+backLift
  style=marked
  const torso=[[-L,rear,.001,.003,coat],[-L*.966,rear,.48*W,.54*H,coat],
    [-L*.82,rear,.82*W,.86*H,coat],[-L*.61,rear,.96*W,H,coat,belly],
    [-L*.38,rear+(cat?.018:-.027),.96*W,(cat?.874:.98)*H,coat,belly],
    [0,mix(rear,mid,.68)-(cat?.007:.029),W,(cat?.953:1.032)*H,coat,belly],
    [.36*L,mid-.023,W,H,coat,belly],[.61*L,mid,W*.96,H*1.02,coat,belly],
    [.84*L,mid,W*.81,H*.89,coat,belly],[.978*L,mid,W*.36,H*.6,coat,belly],
    [L,mid,.002,.006,coat]]
  profile(torso,28)
  style=0
  if(is('camel')){
    if(detail)profile([[-.455,.914,.021,.017,coat],[-.337,.922,.115,.053,coat],
      [-.195,.975,.159,.123,coat],[-.092,1.009,.176,.176,coat],[.034,1.026,.18,.163,coat],
      [.178,.947,.165,.122,coat],[.267,.903,.088,.06,coat],[.349,.906,.009,.005,coat]])
    else oval(0,.963,-.04,.179,.253,.272,coat)
    for(let i=0;i<120;i++){
      const a=random()*tau,r=random()
      tuft([.119*r*sin(a),.967+.216*sqrt(1-r*r),-.04+.179*r*cos(a)],[.03*sin(a),.027,-.066],.007,0x955121)
    }
  }
  if(ape)oval(0,.824,.095,.393,.282,.382,0x464142,0,-.11)
  if(roo){
    oval(0,.731,.181,.204,.242,.178,coat)
    oval(0,.558,.231,.171,.179,.141,0xe1b181)
    tube(arc(14,t=>[.133*cos(PI*t),.584-.05*sin(PI*t),.324+.044*sin(PI*t),.013,brown]))
  }
  if(is('alpaca')&&!detail)for(let i=0;i<190;i++){
    const a=tau*random(),z=L*(1.63*random()-.86),f=1-.57*(z/L)**4
    const r=.089
    oval(W*.91*f*cos(a),mid+f*H*sin(a),z,r,r*.94,r*.955,coat,0,0,7)
  }
  // Layered guard hairs break up the silhouette of the winter and forest
  // coats. Seed the locks in bind space so they stay still while breathing.
  if(!pachy&&(detail||!is('tapir','alpaca','zebra','giraffe','okapi'))){
    const longCoat=ape||bear||is('snowleopard')
    style=marked
    const count=longCoat||is('alpaca','anteater','capybara','camel')?4800:hoof?1150:2540
    const hairLength={camel:.039,alpaca:.047,capybara:.038,tapir:.012,anteater:.059,gorilla:.058,
      snowleopard:.052,panda:.044,redpanda:.054,kangaroo:.023,cheetah:.026,lemur:.036}
    for(let i=0;i<level(longCoat?560:302,count,count*2);i++){
      const a=random()*tau,u=detail?1.19+random()*7.68:2.95+random()*4.1,b=Math.floor(u)
      const [z,cy,w,h]=detail?section(torso,u/10,[0,1,2,3]):torso[b].slice(0,4).map((v,j)=>mix(v,torso[b+1][j],u-b))
      const contour=trunkContour(-a,u/10),dr=detail?.968+.023*random():.956+.026*random()
      const x=w*dr*cos(a)*contour,y=cy+h*dr*sin(a)*(1+.53*(contour-1))
      const k=(detail?hairLength[id]||(hoof?.015:.025):longCoat?.046:.028)*(.5+random()*.5)
      const tip=sin(a)<-.712?belly:coat
      const hue=is('redpanda')&&sin(a)<-.24?ink:tip
      tuft([x,y,z],[k*.447*cos(a),k*(.593*sin(a)-.29),-1.05*k],k*(detail?.043:.162),hue)
    }
    style=0
  }
  if(rhino&&!detail)for(const z of [-L*.5,L*.4]){
    const q=arc(22,t=>[W*cos(t*PI),mid+H*sin(t*PI),z,.021,coat])
    tube(q,6)
  }
  const ny=mid+.034,nz=.59*L
  bind('neck','body',0,ny,nz)
  style=marked===11||marked===12?0:marked
  const neckCol=is('panda','tapir','redpanda')?slate:coat
  const spine=arc(10,t=>{
    const r=neck*mix(ape?.85:detail&&hoof?1.4:1.13,detail&&hoof?.63:.79,t)*(.72+.28*sin(PI*t)**.4)
    const arch=is('zebra','okapi')?.071:is('camel')?-.139:is('giraffe')?.026:ant?.091:.022
    return [0,mix(ny,hy,t)+arch*sin(t*PI),mix(nz,hz,t),r,neckCol,r*(hoof&&!is('camel','alpaca')?1.263:1.05)]
  })
  // The cervical envelope follows the head and the shoulder, avoiding a
  // shearing line between rigid neck and chest during grazing.
  const neckStart=verts.length/3
  tube(spine,detail?28:20)
  if(detail)for(let i=neckStart;i<verts.length/3;i++){
    const t=(uv[i*2]-.007)/.485
    const lower=smooth(t,0,.294),upper=smooth(t,.716,1)
    skin[i*4]=0;skin[i*4+1]=joint;skin[i*4+2]=joint+1
    weight[i*4]=1-lower;weight[i*4+1]=lower-upper;weight[i*4+2]=upper
  }
  style=0
  if(is('zebra','giraffe','oryx','okapi','camel')){
    for(let i=0;i<level(110,530,1150);i++){
      const t=random()*.94,a=t*10,j=Math.floor(a),u=a-j
      const y=mix(spine[j][1],spine[j+1][1],u),z=mix(spine[j][2],spine[j+1][2],u)
      const radius=mix(spine[j][3],spine[j+1][3],u)
      const q=atan2(hz-nz,hy-ny),dy=sin(q)*radius,dz=-cos(q)*radius
      const maneColor=detail&&is('zebra')&&sin(t*37.2+1.4)>0?0xcab99e:is('zebra','oryx')?ink:brown
      tuft([(random()-.5)*.051,y+dy*.873,z+dz*.873],[0,dy*(.719+random()*.34),dz*(.71+random()*.273)],
        detail?.006:.023,maneColor)
    }
  }
  if(is('lion')){
    oval(0,hy-.074,hz-.125,.293,.355,detail?.243:.297,0x6f381d)
    for(let i=0;i<level(470,4810,9020);i++){
      const a=tau*random(),r=random()*.8+.1
      const c=cos(a)>.49?i%3?0xb57639:0x864827:cos(a)<-.37?i%2?0x3c271a:0x2a201c:i%4===0?0x875429:i%3?0x644025:0x976036
      const depth=detail?-.31+.404*r:-.305+.334*r
      const k=detail?sqrt(1-((depth+.125)/.243)**2):1
      const length=.044+.06*random(),lay=.167*sin(17*a+depth*6)
      tuft([.289*sin(a)*k,hy-.083+.343*cos(a)*k,hz+depth],
        [length*sin(a+lay),length*cos(a+lay)-.046,-.089*random()+.029],detail?.0058:.031,c,i%3?c:0x3d291b)
    }
  }
  bind('head','neck',0,hy,hz)
  chart=1
  const face=is('panda')?0xe8e4d6:is('okapi')?0x846355:is('tapir')?slate:coat
  const long=hoof||ant||roo||rhino||hippo||is('capybara','tapir')
  const muzzle=cat||bear||lemur?0xf6ebd6:is('zebra')?0x474041:is('oryx','okapi','giraffe','alpaca')?0xb69a81:ape?0x282128:face
  const muzzleWidth=xr*(hippo?1.133:rhino?.921:ant?.21:is('tapir')?.49:feline?.535:cat?.59:hoof?.688:ape?.705:lemur?.446:bear?.457:is('capybara')?.808:.618)
  const slope=hippo?.389:ape?.42:is('zebra','okapi')?1.28:rhino?.935:ant?1.41:is('capybara')?.41:hoof?.766:long?.632:feline?.423:bear?.494:.405
  const snout=hy-yr*slope
  const depth=yr*(hippo?.747:rhino?.614:ant?.207:cat?.396:ape?.566:is('capybara')?.63:.473)
  // A single continuous cranial surface from the atlas joint to the
  // muzzle. Each station gives z, width and the dorsal and ventral limits.
  // The middle stations locate the orbit and the narrowing nasal bridge.
  const browZ=min(zr*.798,nose*.637)
  const eyeY=hippo?.731:ape?.18:hoof?.131:feline?.155:.092
  const eyeWidth=cat?.413:bear?.407:lemur?.456:ape?.424:hippo?.71:ant?.91:hoof?.821:.85
  const eyes={z:0,x:0}
  const eyeAngle=ape?.31:feline?.372:bear?.436:lemur?.516:hippo?.96:ant?1.238:hoof?1.059:1.077
  const nearWidth=cat?.533:bear?.5:lemur?.51:ape?.571:hippo?.864:hoof?.786:.822
  const forehead=ape?1.214:elephant?1.147:hoof?.947:cat?.862:.996
  const cheek=cat?.979:bear?1.012:.997
  const chin=cat||ape?.873:hoof?.952:.946
  const jaw=[
    [-zr,.005,0,-.012],[-zr*.863,.53,.474*forehead,-.538],
    [-zr*.54,.896,.891*forehead,-.799*chin],[-zr*.208,.99,forehead,-.921*chin],
    [zr*.14,cheek,forehead*.964,-chin],[browZ*.723,.898,.798*forehead,-.996*chin],
    [browZ,nearWidth,hippo?.82:cat?.472:ape?.461:.551,-.956*chin],
    [mix(browZ,nose,.292),cat?.497:ape?.61:max(.426,.941*muzzleWidth/xr),
      hippo?.55:ape?.272:cat?.198:.17-.413*slope,-.533-.553*(slope+depth/yr)],
    [mix(browZ,nose,.655),muzzleWidth/xr,-slope+depth/yr,-slope-depth/yr],
    [mix(browZ,nose,.857),.913*muzzleWidth/xr,depth/yr*.943-slope,-slope-.933*depth/yr],
    [mix(browZ,nose,.963),.589*muzzleWidth/xr,depth/yr*.613-slope,-slope-.618*depth/yr],
    [nose,.0001,-slope,-slope]
  ]
  const portrait=(stations,a)=>{
    const [z,w,roof,floor]=stations,sn=-sin(a),cs=cos(a)
    const turn=smooth(z,browZ*.84,nose*.94)
    const y=mix(floor,roof,.5+.5*sn)
    const bulge=exp(-(((y+.183)/.321)**2)-((z/zr-.44)/.36)**2)
    const cheekArch=(cat?.044:bear?.065:hoof?.049:.071)*bulge
    // The superelliptic chin broadens across the cat's canine roots. A
    // taper above it keeps the tear duct clear of the bridge.
    const width=cs*(1+cheekArch+turn*(hippo||rhino?.334:.231)*sn*sn)
    const bridge=cat?.299:bear?.118:hoof?.092:ape?.036:.116
    const arch=smooth(z,browZ*.61,browZ)*smooth(z,nose*.945,browZ)
    const u=w*width*(1-bridge*arch*smooth(sn,.19,.86))
    const socket=exp(-(((y-eyeY)/.192)**2)-((abs(u)-eyeWidth)/.173)**2)
    const brow=exp(-(((y-eyeY-.164)/.115)**2)-((abs(u)-eyeWidth)/.246)**2)
    const recess=smooth(z,.347*zr,.668*zr)*smooth(z,nose,browZ)
    const d=recess*((ape?.128:cat?.057:.051)*brow-.031*socket)
    return [u*xr*(1+.34*d),y*yr,z+d*zr]
  }
  function faceDye(x,y,z,s){
    const u=abs(x/xr),v=y/yr,f=z/zr
    const front=smooth(f,.204,.739),bridge=smooth(z,browZ*.946,nose*.89)
    const jitter=.018*sin(36*f+9*v)+.011*sin(73*v+17*u)
    const distance=hypot((u-eyeWidth)/.246,(v-eyeY-.187*(u-eyeWidth))/.181)
    const bar=(p,w)=>smooth(abs(p+jitter),w,w*.247)
    const chin=smooth(v,-.293,-.83)*smooth(f,-.411,.54)
    if(cat){
      tint(muzzle,max(.961*chin,.92*bridge*smooth(s,.578,.042)))
      tint(muzzle,.794*front*bar(distance-.927,.457))
      tint(ink,.894*front*bar(distance-.471,.296))
      const a=atan2(f,u)
      if(is('tiger')){
        const side=smooth(a,-1.171,-.328)*smooth(a,1.143,.724)
        const chinSweep=bar(v+.434-.257*a+.035*sin(a*7),.094)
        const temple=bar(v+.038-.211*(a-.48)+.056*sin(a*4),.107)
        const crown=bar(sin(16*a+3*v+.513*sin(14*v)),.612)*smooth(v,.328,.657)
        const cheeks=side*max(temple,chinSweep,crown)
        const crest=bar(v-.683+.169*u+.071*sin(u*12),.064)
        const lid=bar(v-.348-.102*u-.08*sin(7*u),.066)*smooth(u,.943,.36)
        const mid=bar(u-.162-.034*sin(v*17),.06)*smooth(v,.33,.71)
        const tear=bar(v+.051+.384*(u-.525),.081)*smooth(u,.168,.424)
        const browBar=bar(v-.493-.188*u+.038*sin(13*u),.061)*smooth(u,.88,.36)
        const mask=bar(v+.384-.23*u+.053*sin(7*u),.076)*smooth(u,.261,.591)
        tint(ink,.997*max(cheeks,front*max(crest,lid,mid,tear,browBar,mask)))
      }else if(!is('lion')){
        const p=a*21.86+1.49*sin(17*v)+x*3.2,q=v*26.52+1.48*sin(15*a+.79)
        const spots=cos(p)+sin(q)+.21*sin(3*p+1.67*q)
        const mask=smooth(distance,.801,1.21)*smooth(v,-.65,-.31)*smooth(z,nose*.85,browZ)
        tint(ink,.954*smooth(spots,.866,1.68)*mask)
        if(is('cheetah')){
          const track=.349+.121*sin(PI*bridge)
          tint(ink,.983*bar(u-track,.098)*front*smooth(v,.222,.073)*smooth(v,-.597,-.39)*smooth(bridge,.769,.461))
        }
      }
    }else if(bear||lemur){
      const panda=is('panda')
      const mask=hypot((u-eyeWidth+.311*(v-eyeY))/.225,(v-eyeY+.228*(u-eyeWidth))/.324)
      if(!panda){
        tint(muzzle,max(chin,.91*bridge))
        tint(cream,.954*front*bar(u-.526+.142*v,.212))
      }
      if(lemur||panda)tint(ink,smooth(mask+jitter,1.141,.811)*smooth(f,.13,.688)*smooth(bridge,.916,.613))
      if(is('redpanda')){
        tint(cream,.947*front*bar(v-.319-.14*u,.159)*smooth(u,.167,.448))
        tint(0x5b2921,.771*bar(v+.051+.191*u,.134)*front)
      }
    }else if(hoof||roo){
      const nosePigment=is('zebra')?0x393330:is('okapi','giraffe')?0x775449:0x89614b
      const spot=hypot((u-.436)/.36,(v+.58)/.46)
      if(is('zebra')){
        const arc=19.53*f+3.427*sin(3.072*v+1.214*f)+2.37*u+.373*sin(17*v+2*f)
        const stripes=sin(arc+.73*sin(12*f+v*7))
        const bridgeBand=sin(23*u+.82*sin(13*v+5*f)+3.46*v)
        tint(ink,smooth(mix(stripes,bridgeBand,front),-.21,.197)*smooth(bridge,.88,.456))
        tint(ink,.929*bar(distance-.71,.687)*front)
      }
      if(is('giraffe')){
        const freckle=sin(f*9.38-v*3.47)+cos(v*11.33+u*3.51)+.34*sin(18*v+f*13.2)
        tint(0xcdae82,.82*smooth(f,-.26,.738))
        tint(0x69351c,.84*smooth(freckle,.296,1.14)*smooth(f,1.44,.43))
      }
      if(is('okapi'))tint(0xd2c4b4,smooth(f,-.591,.29)*smooth(bridge,.568,.051)*smooth(v,.721,.233))
      if(is('oryx','kangaroo')){
        tint(cream,front*(roo?.24:.889))
        tint(ink,(roo?.536:.976)*bar(u-.651+.311*v,.179)*front)
        tint(ink,(roo?.26:.966)*bar(u,roo?.124:.296)*front)
      }
      if(is('camel','alpaca'))tint(muzzle,.55*smooth(spot,1.1,.74)*front)
      tint(ink,.834*front*bar(distance-.516,.387))
      tint(is('oryx')?ink:nosePigment,smooth(bridge,.648,.97))
    }else if(ape||is('capybara'))tint(ape?0x211e20:0x583c2b,smooth(f,ape?.271:.84,ape?.832:1.36))
    else if(hippo)tint(0x986553,.72*smooth(f,.73,1.39))
  }
  if(detail&&!elephant){
    style=0
    let nearest=Infinity
    rows(level(24,114,174),level(16,121,176),(i,a,t)=>{
      const [x,y,z]=portrait(section(jaw,t,[0,1,2,3]),a)
      const socket=hypot(abs(x/xr)-eyeWidth,y/yr-eyeY)
      if(z>.312*zr&&socket<nearest){nearest=socket;eyes.x=abs(x);eyes.z=z}
      vertex(x,hy+y,hz+z,face,.844+.146*smooth(y/yr,-.863,.732))
      faceDye(x,y,z,-sin(a))
    })
  }else{
    style=coatHead
    oval(0,hy,hz,xr,yr,zr,face,0,0,detail?27:17)
  }
  style=0
  if(!elephant){
    if(!detail)profile([[hz,hy-.17*yr,.84*xr,yr*.74,muzzle],
      [hz+.42*zr,hy-yr*.21,.84*xr,.74*yr,face,muzzle],
      [hz+min(.89*zr,.73*nose),mix(hy,snout,.72),max(.62*xr,.73*muzzleWidth),max(depth,.57*yr),muzzle],
      [hz+nose*.83,snout,muzzleWidth,depth,muzzle],[hz+nose*.962,snout,muzzleWidth*.85,depth*.87,muzzle],
      [hz+nose,snout,.01,.01,muzzle]],18)
    if(!rhino&&!hippo&&!ant){
      const color=is('alpaca','camel','giraffe')?brown:ink
      if(feline){
        // Taper the nose leather into a philtrum between the whisker pads.
        const tint=is('tiger','lion')?0x9b5749:0x3b292b
        local(4,()=>{
          rows(42,22,(i,a,t)=>{
            const w=.047+.415*Math.sin(t*PI)**.58*(.43+.87*t)
            vertex(muzzleWidth*cos(a)*w,snout+depth*(.05+.63*t),
              hz+nose+depth*(.145+.196*sin(a)*sin(t*PI)-.253*t*t),
              t<.12||t>.94?ink:tint,.7+.28*t)
          })
          tube(arc(6,t=>[0,snout+depth*(.14-.53*t),hz+nose+depth*(.171-.129*t),
            depth*(.045-.018*t),ink]),6)
        })
      }else local(4,()=>{
        if(!hoof&&!(detail&&(ape||roo||is('tapir','capybara'))))oval(0,snout+depth*.33,hz+nose*.97,muzzleWidth*.48,depth*.36,depth*.41,color,0,0,14)
        if(cat)oval(0,snout+depth*.39,hz+nose*.98,muzzleWidth*.38,depth*.26,depth*.395,is('tiger','lion')?0x98594a:0x3a2827)
      })
    }
    for(const s of sides){
      const end=hz+nose
      if(cat||bear||lemur)oval(s*muzzleWidth*.402,snout-.005,end-depth*.437,
        .553*muzzleWidth,.61*depth,.59*depth,muzzle,0,0,16)
      if(!detail&&(long||ape))local(4,()=>oval(s*muzzleWidth*.51,snout+depth*.47,end-.054*nose,.17*muzzleWidth,
        .143*depth,.148*depth,ink,s*.32))
      if(detail&&!ant)local(4,()=>{
        const narrow=cat||bear||lemur
        const [X,Y,Z]=portrait(section(jaw,.884,[0,1,2,3]),-.718)
        const x=s*(narrow?muzzleWidth*.231:ape?.263*muzzleWidth:X),y=hy+(narrow?snout-hy+depth*.384:ape?Y+.082*depth:Y)
        const z=hz+(narrow?nose+.275*depth:ape?nose-.064*depth:Z)
        const w=muzzleWidth*(narrow?.137:ape?.239:.184)
        const h=depth*(hippo?.223:narrow?.102:.142)
        const c=narrow?ink:hippo?0x875c54:ape?0x372b2b:0x745042
        tube(arc(22,t=>[x+s*w*cos(t*tau),y+h*sin(t*tau)+w*.231*cos(t*tau),
          z+depth*(narrow?.019:.048)-.21*w*cos(t*tau),w*(.179+.087*sin(t*tau)),c]),6)
        oval(x,y,z+depth*(narrow?.034:.051),w*.906,h*.923,w*.123,0x150f10,s*.212,s*.238,10)
      })
      if(detail){
        // Follow the actual jaw surface. A fixed arc leaves the corners
        // detached on broad-nosed species such as the hippo.
        const lip=t=>{
          const f=.391+.127*sin(t*PI)-.051*t
          const [x,y,z]=portrait(section(jaw,.944-.204*t*t,[0,1,2,3]),f)
          if(cat||bear||lemur){
            const span=muzzleWidth*(1.331*t-.437*t*t)
            const faceDepth=depth*(.046-.183*t*t-.538*t**3)
            return [s*span,snout-depth*(.377+.168*sin(PI*t)+.093*t),end+faceDepth]
          }
          return [s*x*smooth(t,0,.208),hy+y,hz+z+depth*(.006+.073*smooth(t,.28,0))]
        }
        local(4,()=>tube(arc(19,t=>[...lip(t),depth*(.021+.014*sin(PI*t)),0x28181b]),6))
      }else tube([[0,snout-.35*depth,end,.004,ink],[s*muzzleWidth*.66,snout-.36*depth,end-.033*nose,.005,ink],
        [s*muzzleWidth*.94,snout-.28*depth,end-.19*nose,.003,ink]],5)
      if(detail&&(cat||bear||lemur||is('capybara'))){
        for(let j=0;j<3;j++)for(let k=0;k<6;k++){
          const dx=.23+k*.115+.034*j,dy=.142-j*.163-.099*k/5
          const x=s*muzzleWidth*dx,y=snout+depth*dy
          const z=is('capybara')?end-.084*nose*dx:end+depth*(.588*sqrt(max(.048,1-((dx-.402)/.553)**2-(dy/.61)**2))-.432)
          const length=xr*(.51+.56*k/5)*(.72+.36*random())*(cat?1:lemur?.56:.32)
          ball([x,y,z],xr*.012,0x735748,5)
          const curl=.134*random()-.092
          tube(arc(7,t=>[x+s*t*length,y+t*length*(.174-.181*j+curl)+.128*length*sin(t*PI)-.138*t*t*length,
            z+length*(.206*sin(t*PI)-(.106+.243*k/5)*t*t),xr*(.0039-.0037*t),j===2?0xb89e7b:ivory]),4)
        }
      }else if(cat||bear||lemur)for(let j=0;j<4;j++){
        const y=snout+depth*(.14-j*.154),x=s*muzzleWidth*(.63-.066*j)
        const at=[x,y,end+depth*.097]
        ball(at,.0047,brown)
        twig(at,[x+s*.17,y+.051-.029*j,end-.041],.00185,ivory)
      }
    }
  }
  if(ant)oval(0,snout+.008,hz+nose-.015,.036,.025,.029,ink)
  if(rhino){
    for(const [z,y,r,h] of [[.409,-.073,.087,.386],[.223,.042,.071,.23]])
      local(3,()=>tube(arc(12,t=>[0,hy+y+t*h,hz+z+.047*t-.119*t*t,r*(1-t)**.84,t<.45?0x6a594b:0xd2b486]),14))
  }
  if(elephant){
    for(const s of sides){
      local(3,()=>tube(arc(14,t=>[s*(.106+.214*t-.142*t*t),hy-.114-.202*t+.177*t**3,hz+.124+.386*t,
        .047*(1-t)**.77,ivory]),12))
    }
    bind('trunk','head',0,hy,hz+.167)
    style=10
    tube(arc(22,(t,i)=>[0,hy+.111-.527*t,hz+.091+.205*t+.056*sin(t*PI),
      (.142-.084*t)*(i%2?.954:1)*(.46+.54*min(1,6*t)),coat]),18)
    bind('tip','trunk',0,hy-.416,hz+.296)
    ball([0,hy-.416,hz+.296],.058,coat,14)
    tube(arc(20,(t,i)=>[0,hy-.416-.317*t+.118*t**4,hz+.296+.133*t*t,
      (.058-.02*t)*(i%2?.946:1),coat]),15)
    style=0
    oval(0,hy-.615,hz+.429,.042,.037,.021,coat)
    for(const s of sides)ball([s*.018,hy-.606,hz+.445],.01,ink)
  }
  if(is('tapir')){
    bind('trunk','head',0,snout,hz+nose-.06)
    tube([[0,snout+.03,hz+nose-.09,.092,slate],[0,snout,hz+nose,.081,slate],
      [0,snout-.082,hz+nose+.043,.047,slate],[0,snout-.106,hz+nose+.033,.042,ink]],14)
  }
  joint=jointIndex.get('head')
  if(ape){
    if(!detail)oval(0,hy+.136,hz-.02,.168,.142,.139,slate)
    if(detail)for(const s of sides)oval(s*.073,hy+.084,hz+.119,.093,.037,.059,0x272427,s*.244,s*.108,14)
    else oval(0,hy+.047,hz+.133,.188,.087,.093,ink)
    oval(0,hy-.041,hz+.234,.092,.054,.052,ink)
  }
  if(detail&&!pachy&&!ant&&!is('tapir')){
    const full=cat||bear||lemur||is('alpaca','capybara')
    const tuftCount=full?fine?1650:826:212
    const sweep=cat&&!is('cheetah')||is('redpanda')
    for(const s of sides)for(let i=0;i<tuftCount;i++){
      const t=.226+.387*random(),a=(random()-.375)*1.97
      const [x,y,z]=portrait(section(jaw,t,[0,1,2,3]),a)
      const r=xr*(sweep?.159:full?.093:.051)*(.42+.58*random())
      const chin=sin(a)>.364
      const col=sweep&&chin||is('panda')?muzzle:face
      const delta=.06*random()
      tuft([s*x*.985,hy+y*.985,hz+z],
        [s*(.012*xr+r*cos(a)*.61),-r*(.319+.512*sin(a)+delta),-r*(1.13-.339*t)],
        xr*(sweep?.0059:.0033),col,sweep&&chin?ivory:col)
    }
  }
  for(const s of sides){
    joint=jointIndex.get('head')
    if(is('giraffe','okapi','oryx')){
      const tall=is('oryx'),x=s*xr*.45,y=hy+yr*.73
      local(tall?3:1,()=>tube(arc(24,(t,i)=>[x*(1+.78*t),y+t*(tall?.609:.124),hz-.03-t*t*(tall?.516:.04),
        tall?.028*(1-t)**.52*(i%2?.85:1):.022,tall?ink:t>.78?brown:coat]),9))
      if(!tall)ball([1.78*x,y+.124,hz-.07],.026,brown)
    }
    if(!detail&&is('redpanda','oryx','lemur','cheetah')){
      const stripe=is('cheetah','oryx')?ink:cream
      tube([[s*.19*xr,hy+.78*yr,hz+.52*zr,.14*xr,stripe],[s*.43*xr,hy+.53*yr,hz+.76*zr,.17*xr,stripe],
        [s*.66*xr,hy+.2*yr,hz+.739*zr,.126*xr,stripe],
        [s*.69*xr,hy-.18*yr,hz+.81*zr,.11*xr,stripe],
        [s*.47*xr,snout,hz+.88*nose,.071*xr,stripe]],7)
    }
    if(cat&&!detail){
      // Pale eyelid and short dark stripes along the bridge of the nose.
      const pattern=is('tiger')
      for(let j=0;j<(pattern?3:1);j++){
        const paths=arc(9,t=>{
          const x=xr*(.16+t*(.594-.15*j))
          const y=yr*(.303+.217*j+.095*sin(PI*t))
          const z=zr*sqrt(max(.01,1-(x/xr)**2-(y/yr)**2))
          return [x*s,hy+y,hz+z,xr*(.006+(j?.033:.044)*sin(PI*t)),j===0?cream:ink]
        })
        tube(paths,6)
      }
    }
    const a=detail?eyeAngle:ape?.42:lemur||bear||cat?.575:hippo?.96:ant?1.23:hoof?.925:1.095
    const r=xr*(lemur?.219:cat?.147:bear?.131:hippo?.133:pachy?.097:ant?.114:hoof?.186:.149)*(detail?!pachy?.91:1.05:1)
    const ey=hy+yr*(hippo?.731:ape?.182:feline?.173:.131)
    const aligned=detail&&!elephant&&!hippo
    const ex=s*(aligned?eyes.x-.274*r*sin(a):(xr-.312*r)*sin(a)*(hippo?.86:1))
    const ez=hz+(ape?.187:aligned?eyes.z-.284*r*cos(a):(zr-.38*r)*cos(a)*(hippo?.91:1))
    const orbit=(w,h,c,d)=>oval(ex+d*sin(a)*s,ey,ez+d*cos(a),r*w,r*h,r*.593,c,s*a,s*.196,13)
    if(hippo){
      if(detail)oval(ex*.854,ey-.82*r,ez-.66*r,1.94*r,2.23*r,1.334*r,coat,s*a,0,16)
      orbit(1.6,1.7,coat,-.01)
    }
    if(!detail&&is('panda','lemur'))orbit(2.35,2.83,ink,.002)
    else if(!detail&&(cat||bear||hoof))orbit(1.62,1.39,cream,-.002)
    orbit(detail?1.162:1.35,detail?.846:1.13,ink,r*.027)
    if(!detail&&(cat||hoof||bear||roo||ape)){
      const brow=arc(9,t=>{
        const u=(t-.5)*2.9*r,v=r*(.66+.334*sin(PI*t)+.19*t)
        return [ex+s*(u*cos(a)+r*.28*sin(a)),ey+v,ez-u*sin(a)+r*.28*cos(a),
          r*(.092+.227*sin(PI*t)),ape?slate:detail?cat?0x83502d:face:cat?ink:brown]
      })
      tube(brow,6)
      if(hoof||cat&&!detail)for(const j of [6,7,8]){
        const [x,y,z]=brow[j]
        twig([x,y,z],[x+s*r*.76,y+r*.64,z-.26*r],r*.073,ink)
      }
    }
    bind('eye'+s,'head',ex,ey,ez)
    const iris=is('snowleopard')?0x83a19a:lemur?0xe39c32:is('tiger')?0xbb8e52:cat?0xaa8b4f:0x794729
    style=20
    if(detail){
      // The visible cornea is an almond-shaped segment seated inside the
      // orbital rim. The upper lid casts a soft occlusion gradient.
      const h=hoof?.598:cat?.588:lemur?.778:bear?.626:.612
      const eyePoint=(x,y,z)=>[ex+s*r*(x*cos(a)+z*sin(a)),ey+r*(y+.145*x),ez+r*(z*cos(a)-x*sin(a))]
      rows(level(16,62,112),level(4,18,29),(j,b,t)=>{
        const x=1.042*t*cos(b),y=h*t*sin(b)*(1-.207*abs(cos(b)))
        const radial=hypot(x,y),pupil=hoof?hypot(x/.498,y/.214):radial/(cat?.346:lemur?.419:.396)
        const c=pupil<=1?0x090809:radial<(hoof?.616:.653)?iris:0x211b18
        const stria=.858+.184*sin(b*23+radial*3.1)+.128*sin(b*17-radial*7)
        const shade=(1-.51*max(0,y/h))*(1-.37*t**4)
        vertex(...eyePoint(x,y,.936-.393*t*t),c,min(1,shade*stria))
        const limbus=smooth(radial,.524,.656)
        tint(ink,limbus*.656)
      },s<0)
      style=0
      for(const top of sides){
        const lid=(t,bias)=>{
          const x=-1.032*cos(PI*t)
          const y=h*top*sin(PI*t)*(1-.21*abs(x))+bias*top
          return eyePoint(x,y,.538-.67*bias)
        }
        const rim=is('panda','lemur','gorilla','tapir')?ink:cat?0xd9c6a1:face
        tube(arc(19,t=>[...lid(t,.146),r*(.073+.166*sin(t*PI)),top>0?rim:is('panda','lemur')?ink:brown]),7)
        local(4,()=>tube(arc(23,t=>[...lid(t,.009),r*(.044+.043*sin(t*PI)),ink]),6))
        if(top>0&&(hoof||elephant||cat))for(let j=0;j<14;j++){
          const t=.37+j*.039
          const [x,y,z]=lid(t,.089)
          const q=r*(cat?.19:.48)*(.57+.391*sin(PI*t))
          twig([x,y,z],[x+s*.61*q,y+.74*q,z+.416*q],.026*r,ink,.005*r,4)
        }
      }
      local(4,()=>ball(eyePoint(-.94,-.017,.606),r*.103,0x83453a))
    }else{
      orbit(1.12,.91,ink,.28*r)
      orbit(.846,.82,iris,.45*r)
      orbit(.61,.68,0x0c0b13,.614*r)
      ball([ex+s*1.02*r*sin(a)-.21*r,ey+.374*r,ez+1.08*r*cos(a)+.18*r],r*.23,0xfffbec)
    }
    style=0
    bind('ear'+s,'head',s*xr*.65,hy+yr*.5,hz-.054)
    if(elephant){
      const fan=[[.12,.101],[.287,.214],[.464,.228],[.553,.164],[.566,.043],[.512,-.09],
        [.422,-.217],[.376,-.303],[.31,-.336],[.241,-.309],[.157,-.181],[.127,.009]]
      const loop=[...fan,fan[0],fan[1]]
      rows(fan.length*level(1,5,8),level(8,25,47),(j,a,t)=>{
        const [u,v]=detail?section(loop,(a/tau*fan.length)/(loop.length-1),[0,1]):fan[Math.round(a/tau*fan.length)]
        vertex(s*mix(.162,u,t),hy+mix(-.06,v,t),hz-.084+.037*cos(a*2)-.092*t*t+.014*sin(t*16+a),
          j===0?0x755549:t>.91?0x776a64:0xa88179)
      })
    }else{
      const round=cat||bear||lemur||ape||is('capybara','hippo','anteater')
      const height=yr*(ape?.48:roo?1.56:rhino?.838:is('giraffe')?.893:is('camel')?.827:hoof?1.089:feline?.594:round?.781:1.17)
      const w=xr*(ape?.245:hoof?.438:cat?.338:.384),dx=ape?.47:round?.18:roo?.43:is('giraffe','okapi')?1.043:.471
      const baseY=hy+yr*(ape?-.24:cat?.441:is('panda')?.572:.49)
      const col=bear||cat||lemur||is('zebra','tapir')?ink:coat
      const inner=is('tapir')?cream:is('panda','lemur')?slate:cat?0x59443b:0x8a6655
      rows(level(20,36,54),level(12,27,44),(i,b,t)=>{
        const U=w*(.048+sin(t*PI)**(is('panda')?.405:is('redpanda')?.794:round?.58:.88))*(is('redpanda')?1.383-.894*t:1)
        const v=sin(b),shade=v>.48&&t>.11&&t<.88
        const spot=cat&&v<-.3&&hypot((t-.61)/.19,cos(b)/.56)<1
        const ear=spot?ivory:shade?inner:is('redpanda')?ivory:t>.79||v<-.08&&cat||is('panda')?col:face
        vertex(s*(xr*.653+dx*xr*t)+U*cos(b),baseY+height*t,
          hz-.027-.081*t*height+U*(v>0?v*(.62-(detail?.564:.39)*v*v):.45*v),ear,.641+.359*t)
      })
      if(detail&&!pachy&&!ape)for(let i=0;i<(is('redpanda','alpaca','lemur')?273:102);i++){
        const t=.19+.67*random(),U=w*(.048+sin(t*PI)**(is('panda')?.405:is('redpanda')?.794:round?.58:.88))*(is('redpanda')?1.383-.894*t:1)
        const side=i%2?1:-1
        const x=s*(xr*.653+dx*xr*t),y=baseY+height*t,z=hz-.027-.081*t*height
        const k=.17+.3*random()
        tuft([x+U*.83*side,y,z+U*.224],[-side*U*k,height*k*.33,w*k*.41],
          w*.029,is('panda')?slate:bear||lemur||cat?ivory:face)
      }
    }
  }
  // A segmented tail with continuous rings and a tip that lags the base.
  chart=2
  const hasTail=!is('gorilla','capybara','tapir','hippo')
  if(hasTail){
    const plume=is('redpanda','snowleopard','lemur','anteater')
    const banded=plume&&!ant||cat&&!is('lion')
    const y0=rear+H*.279,z0=-L*.853
    const tail=t=>{
      const wave=sin(PI*t)
      if(lemur)return [0,y0+1.083*t+.286*wave,z0-.854*sin(t*2.75)]
      if(roo)return [0,y0-.41*t-.083*wave,z0-1.216*t]
      if(ant)return [0,y0-.526*t+.041*wave,z0-1.464*t]
      if(is('panda','alpaca'))return [0,y0-.129*t,z0-.293*t]
      if(plume)return [0,y0-.469*t-.119*wave,z0-(is('redpanda')?1.32:1.449)*t]
      if(cat)return [0,y0-.496*t-.213*wave,z0-.976*t]
      return [0,y0-(y0-.216)*t,z0-.254*t-.104*wave]
    }
    style=banded?9:0
    const radius=t=>roo?.16*(1-t)**.78:lemur?.076:is('panda','alpaca')?.117:
      ant?.081+.208*sin(PI*t)**.84:plume?.066+.04*sin(PI*t):cat?.041:.021
    const tailBones=[]
    for(let j=0;j<4;j++){
      bind('tail'+j,j?'tail'+(j-1):'body',...tail(j/4))
      tailBones.push(joint)
      if(ant)for(let i=0;i<112;i++){
        const t=(random()+j)/4,[x,y,z]=tail(t),a=tau*random(),r=radius(t)
        tuft([x+.67*r*cos(a),y+r*sin(a),z],[.027*cos(a),-.132+.08*sin(a),-.283],.036,slate,0x665b52)
      }
    }
    const base=lemur?cream:is('redpanda')?0xd98346:ant?slate:coat
    tube(arc(52,t=>[...tail(t),radius(t)*min(1,(is('panda','alpaca')?3:12)*(1-t))**.54,
      base,undefined,t*PI*(lemur?25:15)]),14,tailBones)
    style=0
    if(is('lion','giraffe','oryx','zebra','okapi','camel','elephant','rhino')){
      const [x,y,z]=tail(.786),[u,v,w]=tail(1)
      const thick=is('lion','zebra')?.058:.043
      tube([[x,y,z,.028,brown],[u,v+.042,w,thick,ink],[u,v-.111,w-.024,.002,ink]])
      for(let i=0;i<58;i++){
        const a=i*2.4,b=random()
        tuft([u+thick*cos(a),v+.044,w+thick*sin(a)],[.011*cos(a),-.086-.094*b,-.043*b],.012,ink)
      }
    }
  }

  // Legs are sculpted around a straight bind chain. Two-joint inverse
  // kinematics below keep the foot level while each knee bends independently.
  for(const s of sides)for(const hind of [false,true]){
    const name=(hind?'hind':'fore')+s
    const y=(hind?rear:mid)+(ape&&!hind?.153:roo&&hind?.047:.021)
    const x=s*(ape&&!hind?.35:roo&&hind?.145:W*(detail&&hoof?.524:cat||lemur?.611:.585))
    const z=(hind?-.627:.646)*L
    const r=roo&&!hind?.041:cat?paw*.86:paw
    const footY=r*.66
    const reach=y-footY, length=reach*(roo?(hind?1.26:.693):hoof||pachy?hind?1.042:1.018:hind?1.074:1.036)
    const upper=length*(hind?.51:.545),lower=length-upper
    const hip=roo?(hind?.185:.068):ape&&!hind?.171:pachy?.149:hoof?min(W*.55,hind?.119:.102):bear?.155:cat?W*(hind?.549:.473):hind?.129:.113
    const knee=r*(pachy?detail?.971:1.13:hoof?.96:cat?.798:.912)
    const shoe=hoof&&!is('alpaca','camel')
    const tone=is('panda','redpanda','tapir')?slate:coat
    const limb=is('zebra')?7:is('okapi')?8:spots===1?1:spots>=2&&spots<=4?4:is('tiger')?14:0
    style=limb
    bind(name,'body',x,y,z)
    // Continuous silhouette from scapula to pastern. The four neighbouring
    // joints share a skin in the carpal and stifle region so the silhouette
    // moves through those bends without separate sphere-like kneecaps.
    const proximal=joint
    bind(name+'Shin',name,x,y-upper,z)
    const distal=joint
    bind(name+'Paw',name+'Shin',x,y-length,z)
    const sock=is('oryx','lemur','alpaca')?0xe7dfc6:ant&&!hind?0xd5c6b4:ape?0x353236:tone
    const taper=hoof?.632:ape?.871:pachy?.942:cat?.838:.821
    const rearTendon=hind?(hoof?.068:cat?.084:roo?.095:.034):0
    const toeSet=hind?-.024:.008
    const round=hip*(hind?1.09:.97)
    const foot=shoe?r*.726:r*.86
    // Distance from hip along bind chain, radius, section aspect, hock offset.
    const sections=[
      [-min(H*.79,.184),.001,1,0],[-.284*upper,hip*.603,1.14,0],
      [-.084*upper,round*.912,1.236,0],[.214*upper,round,1.34,hind?.025:-.022],
      [.472*upper,mix(hip,knee,taper*.349),1.333,hind?.038:-.016],
      [.697*upper,mix(hip,knee,hoof?.879:.668),1.27,hind?.021:-.026],
      [.891*upper,knee*1.09,1.143,hind?.016:-.022],
      [upper,knee*1.023,1.146,hind?.011:-.016],
      [upper+.13*lower,knee*1.031,1.171,-rearTendon*.404],
      [upper+.311*lower,knee*.946,1.184,-rearTendon*.841],
      [upper+.478*lower,knee*(hind?.92:.821),1.213,-rearTendon],
      [upper+.612*lower,knee*taper,1.169,-.891*rearTendon],
      [upper+.794*lower,knee*taper,1.131,-.581*rearTendon],
      [upper+.897*lower,knee*(hoof?.851:.865),1.079,0],
      [length-.04*r,foot,1.071,toeSet*.16],[length+.197*r,foot*.81,1.088,toeSet*.34],
      [length+.349*r,.001,1,0]
    ]
    rows(level(13,39,61),level(16,71,114),(i,a,t)=>{
      const [u,v,aspect,dz]=detail?section(sections,t,[0,1,2,3]):sections[i]
      const surface=1+.039*sin(3*a+2*t)+.017*sin(7*a-.526*t)
      const cords=detail&&!pachy?.078*max(0,cos(2*a+.37))**7*sin(PI*smooth(u,upper,length)):0
      const wrinkles=pachy?.026*cos(96*t+.81*sin(a*3))*t:0
      const transition=smooth(u,-.048,upper*.467)
      const X=x*(.813+.187*transition)+v*(surface+cords+wrinkles)*cos(a)
      const Y=y-u,Z=z+dz+v*(aspect+wrinkles)*sin(a)
      let shade=.82+.18*smooth(t,.23,.7)-.074*cos(a-s)
      vertex(X,Y,Z,tone,shade)
      tint(sock,smooth(u,upper+.245*lower,upper+.672*lower))
      if(is('oryx'))tint(ink,smooth(u,.217*upper,.434*upper)*smooth(u,upper+.194*lower,upper))
      if(is('gorilla')&&hind)tint(0x807c75,smooth(u,upper+.086*lower,0))
      if(ant&&!hind)tint(0xe0cdaf,smooth(u,0,.31*upper))
      const first=smooth(u,-.154*upper,.501*upper)
      const second=smooth(u,.652*upper,upper+.329*lower)
      const third=smooth(u,length-r*.886,length+.114*r)
      const k=skin.length-4
      skin[k]=0;skin[k+1]=proximal;skin[k+2]=distal;skin[k+3]=joint
      weight[k]=1-first;weight[k+1]=first-second;weight[k+2]=second-third;weight[k+3]=third
    },true)
    style=0
    const py=y-length
    if(shoe){
      const pair=!is('zebra')
      for(const toe of pair?sides:[0]){
        const w=pair?r*.55:r*1.014
        const rings=[[-footY,w],[-.11*r,w],[.28*r,w*.86],[.59*r,w*.73],[.636*r,.005]]
        local(3,()=>rows(level(11,26,43),(rings.length-1)*level(1,3,6),(i,a,t)=>{
          const [v,u]=detail?section(rings,t,[0,1]):rings[i]
          const toeSlope=detail?.16*r*(1-t)**2:0
          vertex(x+.48*toe*r+u*cos(a),py+v,z+.212*r+1.23*r*(u/w)*sin(a)+toeSlope,t<.75?slate:coat)
        }))
      }
    }else{
      const pad=roo&&hind?2.397:pachy?1.028:cat?1.089:1.222
      oval(x,py-.049*r,z+(pad-.846)*r,r,r*.609,pad*r,sock,0,0,14)
      const toes=elephant?(detail?hind?3:4:5):rhino?3:ape?5:detail&&is('camel','alpaca')?2:
        detail&&hind&&is('tapir','capybara')?3:4
      for(let j=0;j<toes;j++){
        const side=2*(j/(toes-1)-.5)
        if(roo&&hind&&abs(side)>.75)continue
        const toe=pachy?detail?0x807061:0xb2a393:cat?is('snowleopard')?0xc0bcb3:is('tiger','jaguar')?0xc49363:coat:ape?ink:sock
        const tz=z+r*(pad*2-(cat?1.184:1.031)-.336*abs(side))
        const tx=x+r*(detail&&toes===2?.48:cat?.619:.708)*side
        local(pachy?3:2,()=>oval(tx,py-r*(cat?.239:.31),tz,r*(detail&&toes===2?.47:.283),r*(cat?.409:.345),r*(pachy?.249:.51),toe,.187*side,0,8))
        if(ape||ant||bear||detail&&(is('capybara','tapir','camel','alpaca')||roo)){
          local(3,()=>{
            if(!detail)twig([tx,py-r*.281,tz+r*.29],[x+r*.809*side,py-r*.52,tz+r*.72],r*.11,ant?ivory:ink)
            else tube(arc(7,t=>[tx+r*.061*side*t,py-r*(.247+.318*t*t),tz+r*(.339+(ant&&!hind?.658:.342)*t),
              r*.144*(1-t*.972),ant?ivory:ink]),6)
          })
        }
      }
    }
    legs.push({name,y,hind,s,upper,lower,reach})
  }
  const geometry=new T.BufferGeometry()
  for(const [name,data,n,Type=Float32Array] of [['position',verts,3],['color',rgb,3],['fur',fur,2],
    ['skinIndex',skin,4,Uint16Array],['skinWeight',weight,4]]){
    geometry.setAttribute(name,new T.BufferAttribute(new Type(data),n))
  }
  if(detail){
    geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(uv),2))
    geometry.setAttribute('tissue',new T.BufferAttribute(new Float32Array(tissues),1))
  }
  geometry.setIndex(ix)
  geometry.computeVertexNormals()
  if(detail){
    const n=geometry.attributes.normal,a=new T.Vector3(),b=new T.Vector3()
    for(let j=0;j<seams.length;j+=2){
      const first=seams[j],last=seams[j+1]
      a.fromBufferAttribute(n,first).add(b.fromBufferAttribute(n,last)).normalize()
      n.setXYZ(first,a.x,a.y,a.z)
      n.setXYZ(last,a.x,a.y,a.z)
    }
  }
  geometry.computeBoundingSphere()
  return {rig,geometry,legs,size,refs:0}
}

export function safari(T,id,quality=1){
  const species=safariList.find(s=>s.id===id)
  if(!species)throw new RangeError('Unknown land animal '+id)
  if(!cache.has(T))cache.set(T,{models:new Map(),coat:material(T)})
  const {models,coat}=cache.get(T)
  const key=id+'-'+quality
  if(!models.has(key)){
    const data=sculpt(T,id,quality)
    if(quality){
      Object.assign(data,tissue(T,id,quality,data.geometry))
      material(T,data.material)
    }
    models.set(key,data)
  }
  const data=models.get(key)
  data.refs++
  const root=new T.Group(),mesh=new T.SkinnedMesh(data.geometry,data.material||coat),bones={},bind={}
  root.name=species.name
  const chain=data.rig.map(link=>{
    const {name,parent,x,y,z}=link,base=bind[parent],b=new T.Bone()
    b.name=name
    b.position.set(x-(base?.x||0),y-(base?.y||0),z-(base?.z||0))
    ;(bones[parent]||mesh).add(b)
    bind[name]=link
    bones[name]=b
    return b
  })
  mesh.bind(new T.Skeleton(chain))
  mesh.scale.setScalar(data.size)
  mesh.boundingSphere=data.geometry.boundingSphere.clone()
  mesh.boundingSphere.radius+=.41
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  const roo=id==='kangaroo',ape=id==='gorilla',elephant=id==='elephant',ant=id==='anteater'
  const phase=safariList.indexOf(species)*1.376+data.refs*2.613
  const speed=species.speed/data.size
  const stride=roo?1.594:min(1.19,.62+.264*speed)
  let gait=phase,move=0,life=true
  function update(dt,time,mode='rest'){
    if(!life)return
    dt=min(.125,max(0,dt))
    move+=((mode==='move'?1:0)-move)*(1-exp(-8*dt))
    const t=time+phase,quiet=1-move
    gait=(gait+dt*speed/stride*move)%1
    const air=roo?max(0,sin(tau*gait))**1.27*move:0
    const bob=roo?.233*air:.017*cos(tau*gait*2)*move
    const breath=.005*sin(2.13*t)
    bones.body.position.y=bob+breath
    for(const {name,hind,s,upper:a,lower:b,reach} of data.legs){
      const sidePhase=roo?0:s>0?.5:0
      const f=roo?0:hind?id==='giraffe'||id==='camel'?.052:.41:0
      const u=(gait+sidePhase+f)%1,cycle=min(1,u/.41),up=sin(PI*cycle)**1.48
      const foot=roo?-.045-.173*air:(u<.41?-.295+.59*cycle:.295-(u-.41))*stride*move
      const z=foot+(hind?-.053:.021)
      const y=reach+bob+breath-(roo?.278*air:.116*up*move)
      const span=min(a+b-.0001,max(abs(a-b)+.0001,hypot(y,z)))
      const bend=hind?-1:1
      const knee=-bend*acos(max(-1,min(1,(span*span-a*a-b*b)/(2*a*b))))
      const thigh=atan2(-z,y)+bend*acos(max(-1,min(1,(a*a+span*span-b*b)/(2*a*span))))
      const arm=roo&&!hind
      bones[name].rotation.x=arm?.41+.114*sin(t*4):thigh
      bones[name+'Shin'].rotation.x=arm?-1.437:knee
      bones[name+'Paw'].rotation.x=arm?1.867:-thigh-knee+.207*up*move
    }
    const browse=quiet*max(0,sin(.71*t))**4
    bones.neck.rotation.x=(id==='giraffe'?.134:ant?.39:.276)*browse+.037*move*cos(tau*gait)+.023*sin(1.87*t)
    bones.head.rotation.set(.096*browse+.046*sin(1.59*t),quiet*.247*sin(.832*t)+move*.051*sin(tau*gait),.039*cos(1.87*t))
    for(const s of sides){
      bones['eye'+s].scale.y=max(.034,1-86*max(0,cos(t*1.454)-.988))
      const flick=max(0,sin(3.5*t+s*1.612))**18
      bones['ear'+s].rotation.set(-.18*flick,s*(elephant?.295*sin(1.714*t)+.11:.061*sin(2.07*t)+.139*flick),-s*.104*flick)
    }
    if(bones.trunk){
      bones.trunk.rotation.x=.109*sin(t*1.36)-.098*browse
      bones.trunk.rotation.z=.18*sin(t*1.91)
      if(bones.tip)bones.tip.rotation.x=-.38-.44*cos(t*1.36-.83)
    }
    if(!ape)for(let j=0;j<4;j++){
      const part=bones['tail'+j]
      if(!part)break
      part.rotation.y=(roo||ant?.059:.164)*sin(t*2.21-j*.38)
      part.rotation.z=(roo||ant?.023:.117)*cos(t*2.414-j*.32)
      part.rotation.x=(roo?.18*air:.063*sin(t*2.74-j*.4))
    }
  }
  function dispose(){
    if(!life)return
    life=false
    root.removeFromParent()
    mesh.skeleton.dispose()
    if(--data.refs===0){
      data.geometry.dispose()
      data.release?.()
      models.delete(key)
      if(!models.size){
        coat.dispose()
        cache.delete(T)
      }
    }
  }
  update(0,0)
  return {root,update,dispose,ready:data.ready}
}
