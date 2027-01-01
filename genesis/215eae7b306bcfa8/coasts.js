// Coordinates are in Mirrorwater's ocean, not the raised inland pools.
// The last column lists visitors that also have a primary guide stop elsewhere.
// A shelf depth of zero leaves the open-water channel clear for cetaceans.
export const coastalSites=[
  ['South Harbor','Lantern Reef',9,355,4.4,'clownfish blueTang','greenTurtle'],
  ['Sunbreak Beach','Spinner Grounds',135,463,0,'dolphin','moonJelly'],
  ['Saffron Boulevard','Sunset Shoal',-371,188,4.8,'seahorse parrotfish'],
  ['Glass Pyramid','Palm Bank',310,189,4.6,'greenTurtle angelfish','butterflyfish'],
  ['Vanguard Court','Eastern Reef',270,-69,5.8,'reefShark','blueTang'],
  ['Orchard of Echoes','Western Shelf',-290,-110,4.9,'octopus','moonJelly'],
  ['Crown Spires','Crown Passage',146,-238,6.2,'manta','angelfish'],
  ['Aster Hangar','Aster Sound',560,382,0,'whaleShark','dolphin'],
  ['East Titan Dock','Dawn Strait',688,-787,0,'humpback'],
  ['West Titan Dock','Dusk Strait',-688,-787,0,'orca'],
  ['Winter Court','Frostwater',-835,1165,0,'moonJelly','humpback'],
  ['Sumir','Rose Reef',246,1050,4.5,'lionfish butterflyfish','clownfish']
].map(([place,home,x,z,depth,primary,visitors=''],index)=>({
  place,home,x,z,depth,index,primary:primary.split(' '),
  visitors:visitors?visitors.split(' '):[]
}))

export function watersFor(id){
  const site=coastalSites.find(s=>s.primary.includes(id))
  return {site,place:site.place,home:site.home}
}

// Short underwater visibility keeps far-away building foundations out of
// the dive. The gradient follows the sea surface and fades to deep blue.
export function waterColumn(T){
  const vertices=[],colors=[],indices=[]
  const rings=[[-46,0,0x021b35],[-34,42,0x042844],[-7,42,0x0b536a],
    [-1.4,42,0x237381],[2,42,0x6aa8b6],[13,0,0xaad5d3]]
  const sides=32
  for(const [i,[y,r,color]] of rings.entries()){
    const c=new T.Color(color)
    for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides
      vertices.push(Math.cos(a)*r,y,Math.sin(a)*r)
      colors.push(c.r,c.g,c.b)
      if(i){
        const p=i*sides+j,q=i*sides+(j+1)%sides
        indices.push(p-sides,p,q,q,q-sides,p-sides)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices),3))
  geo.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3))
  geo.setIndex(indices)
  const column=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}))
  column.name='Offshore visibility'
  return column
}
