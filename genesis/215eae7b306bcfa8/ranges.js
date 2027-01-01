import {sites} from './story.js'

// The first group at each stop is the field-guide destination. A species
// can also live at other stops, without creating duplicate guide entries.
const ranges=[
  ['Vanguard Court','elephant'],
  ['Orchard of Echoes','peacock'],
  ['South Harbor','flamingo'],
  ['Crown Spires','camel'],
  ['The Star Vault','lemur'],
  ['Moon Gate','kiwi'],
  ['Heartwood','panda'],
  ['High Observatory','hornbill'],
  ['Far Beacon','alpaca'],
  ['Lantern Café','toucan'],
  ['Jasmine Tea Room','redpanda'],
  ['Cherry Loft','morpho'],
  ['Tideway','ostrich'],
  ['Sunfall','kangaroo'],
  ['Saffron Boulevard','cheetah'],
  ['Glass Pyramid','frog'],
  ['Pyramid Exchange','oryx'],
  ['Ash Pyramid','lion'],
  ['Snow Spire','snowleopard'],
  ['Mirror Pyramid','rhino'],
  ['Glass House','okapi'],
  ['Moss Shrine','jaguar gorilla'],
  ['Orchard Stair','anteater cassowary'],
  ['Gold Door','zebra giraffe'],
  ['Star Cave','komodo'],
  ['Winter Court','penguin'],
  ['Sunbreak Beach','crocodile'],
  ['Canopy Court','macaw'],
  ['Orchid House','tapir'],
  ['Willow Bend','hippo capybara'],
  ['Lotus Market','shoebill'],
  ['Starlight Conservatory','chameleon'],
  ['Suncomb Apiary','hummingbird'],
  ['Wishing Pool','dragonfly'],
  ['Silkfin Spring','kingfisher'],
  ['Autumn Lake','tiger crane']
]
export const locations=new Map(ranges.flatMap(([place,list])=>
  list.split(' ').map(id=>[id,{home:place,place}])))

const neighbours=new Map([
  ['The Celestial Gate',''],['The Commons',''], // already home to the native families
  ['East Titan Dock','kingfisher'],['West Titan Dock','hornbill'],
  ['Garden Bridge','hummingbird'],['Canopy Library','morpho'],
  ['Observatory','toucan'],['Amber Loft','chameleon'],
  ['Bastok Terrace','hummingbird'],['Honey Garden Lookout','morpho'],
  ['Aster Hangar','kingfisher'],['Star Library','redpanda'],
  ['Hearth Hall','alpaca'],['Sunfall Pier','penguin'],['Tideway Pier','crane'],
  ['Solara Heights','peacock'],['Ember Amphitheater','kangaroo'],
  ['Palecrest Mountain','snowleopard'],['Switchyard Skatepark','macaw']
])
const catalog=new Map([...ranges,...neighbours])
const air=['macaw','kingfisher','hornbill','toucan','morpho','hummingbird']
const outlying=[
  // Autumn Lake. Follow the ridge, the aspen stand and the water's edge.
  ['Summit lookout',0,-965,'alpaca'],['Aspen grove',-43,-884,'redpanda'],
  ['East falls',126,-812,'kingfisher'],['South jetty',20,-753,'capybara dragonfly'],
  ['Lake trail',-44,-655,'kiwi'],['North bridge',21,-568,'crane'],
  ['Dragon Landing',-832,1335,'penguin'],
  ['Western spires',-183,-306,'alpaca'],['Eastern spires',183,-306,'hornbill']
]
const clues=Object.values(sites)
const {hypot,abs,sin,cos,PI}=Math
const c=cos(26*PI/180),s=sin(26*PI/180)

function exclusions({lake,bridge,life}){
  const pools=life.route?.pools??[]
  return (x,z,y,r)=>{
    if(y< -7.5)return true
    if(z< -535&&z> -1025&&abs(x)<245&&lake){
      const local=z+780
      return lake.isRoad(x,local,r+.7)||lake.bankDistance(x,local)<r+.55
    }
    if(z>900){
      // Rotate the world back into the local Sumir road frame.
      const u=x*c+z*s,v=z*c-x*s
      return u>547-r&&u<640+r&&abs(v-1078)<6+r||
        u>808-r&&u<919+r&&abs(v-1106-(u-811)/35)<6+r
    }
    if(abs(x)>540||abs(z)>550)return false
    if(abs(y-bridge?.(x,z))<.45)return true
    // Keep the surf shack, the approach ramp and the parasol deck clear.
    if(z>265&&z<317&&x> -36&&x<23&&y< -4&&
      (z<286||z>293||x< -15+r||x> -6-r))return true
    if(abs(x)<8+r&&z>12&&z<222&&y<1)return true
    if(abs(x)<233&&abs(z-30)<7+r&&y<1)return true
    if(abs(x)<120&&abs(z)<75&&pools.some(p=>abs(x-p.x)<p.width/2+r&&abs(z-p.z)<p.height/2+r&&y<1))return true
    return false
  }
}

function survey({floor,blocked,life},origin,info,exclude,index){
  const radius=Math.min(1.4,Math.max(.18,info.length*.25))
  const step=Math.max(.38,info.length*.31)
  const arrival=Math.max(3.15,info.length*.95)
  const clear=(x,z,y,r)=>{
    const h=floor(x,z,y)
    return Number.isFinite(h)&&abs(h-y)<.35&&!blocked(x,z,h+.031,r)&&!exclude(x,z,h,r)
  }
  for(let i=0;i<132;i++){
    const angle=(i+index)*2.39996323
    const d=origin.r?origin.r*(.58+.32*(i%17)/16):i<88?5+(i%22)*.63:2.75+(i%11)*.58
    const x=origin.x+sin(angle)*d,z=origin.z+cos(angle)*d
    const y=floor(x,z,origin.y)
    if(!Number.isFinite(y)||abs(y-origin.y)>(origin.slope?6:1.25)||exclude(x,z,y,radius)||
       blocked(x,z,y+.033,radius))continue
    if(life.habitat.all.some(a=>abs(a.y-y)<2&&hypot(x-a.x,z-a.z)<radius+a.radius+1.7)||
       clues.some(v=>abs(v.y-y)<2&&hypot(x-v.x,z-v.z)<radius+2))continue
    // Four supporting points keep feet off parapets and ledges. Verify a
    // real landing at the same distance and angles the field guide uses.
    // Winter Court treats radii below .16 as projectiles resting in contact
    // with the floor. Use the smallest walking capsule for these probes.
    if(!clear(x-step,z,y,.18)||!clear(x+step,z,y,.18)||
       !clear(x,z-step,y,.18)||!clear(x,z+step,y,.18))continue
    for(let j=0;j<24;j++){
      const t=j*2.39996
      if(clear(x-arrival*sin(t),z+arrival*cos(t),y,.54))return {x,y,z,radius}
    }
  }
}

// Use the same world-space destinations as the map, including stacked
// floors. Unnamed future populations depend on location, never visit order.
export function* colonies(api,newcomers){
  const {destinations=[],ring=[],life,floor}=api
  const exclude=exclusions(api)
  const all=new Map(newcomers.map(info=>[info.id,info]))
  const stops=destinations.map(p=>{
    let hash=0
    for(const letter of p.name)hash=(hash*31+letter.charCodeAt(0))>>>0
    if(p.name==='Sunbreak Beach')return {...p,x:-9,z:289,list:catalog.get(p.name)}
    return {...p,list:catalog.get(p.name)??air[hash%air.length],slope:p.name==='Autumn Lake'}
  })
  for(const [i,{x,z,y,r}] of ring.entries()){
    if(stops.some(p=>hypot(x-p.x,z-p.z)<r))continue
    stops.push({name:'Outer Circuit '+(i+1),x,z,y,r,list:air[i%air.length]})
  }
  for(const [name,x,z,list] of outlying){
    const y=floor(x,z,0)
    if(Number.isFinite(y)&&y> -7.5)stops.push({name,x,z,y,list,slope:true})
  }
  for(const p of stops){
    if(!p.list)continue
    const home={label:p.name,x:p.x,z:p.z,y:p.y,range:12,group:[],patches:[],exclude}
    for(const [i,id] of p.list.split(' ').entries()){
      const info=all.get(id)
      const pos=survey(api,p,info,exclude,i*17+Math.round(p.x+p.z))
      if(!pos)continue
      if(!home.group.length){
        home.x=pos.x;home.y=pos.y;home.z=pos.z
        home.patches=life.habitat.sites.filter(a=>abs(pos.y-a.y)<.4&&hypot(pos.x-a.x,pos.z-a.z)<10)
      }else home.range=Math.max(home.range,3+hypot(pos.x-home.x,pos.z-home.z))
      yield {info,home,pos}
    }
  }
}
