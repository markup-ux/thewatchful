// A shallow reef shelf in metres. Keep the animals' central feeding lane
// clear and put the larger sea fans on the ledges just beyond it.
export function reef(T){
  const root=new T.Group()
  root.name='Sunlit reef shelf'
  const {sin,cos,PI,hypot,min,max,sqrt}=Math,tau=PI*2
  let seed=2318441
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const pick=list=>list[Math.floor(rand()*list.length)]
  const palette=new Map(),clock={value:0}
  let vertices=[],colors=[],indices=[],bend=[]
  function put(x,y,z,color,tone=1,flow=0){
    if(!palette.has(color))palette.set(color,new T.Color(color))
    const c=palette.get(color)
    vertices.push(x,y,z)
    colors.push(c.r*tone,c.g*tone,c.b*tone)
    bend.push(flow)
    return vertices.length/3-1
  }
  function grid(rows,sides,point,closed=true){
    for(let i=0;i<rows;i++){
      const base=vertices.length/3
      for(let j=0;j<sides;j++){
        point(i,j,closed?tau*j/sides:j/(sides-1))
        if(!i||!closed&&j===sides-1)continue
        const a=base+j,b=base+(j+1)%sides
        indices.push(a-sides,b-sides,a,b-sides,b,a)
      }
    }
  }
  function finish(material){
    const g=new T.BufferGeometry()
    for(const [name,data,n] of [['position',vertices,3],['color',colors,3],['drift',bend,1]])
      g.setAttribute(name,new T.BufferAttribute(new Float32Array(data),n))
    g.setIndex(indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    root.add(mesh)
    vertices=[];colors=[];indices=[];bend=[]
  }
  function floor(x,z){
    const r=hypot(x,z)
    return -4.4+.076*sin(x*1.12+z*.75)+.084*cos(z*1.16)+.028*sin(x*4+1.73*sin(z*2))
      -.021*max(0,r-15)**2-1.58*max(0,r-21)**2
  }
  // Ridges wrap through pale sand and darken into the shelf edge.
  grid(98,128,(i,j,a)=>{
    const r=.231*i,x=r*cos(a),z=r*sin(a)
    const light=.84+.08*cos(7*x+2.2*sin(z*1.43))+.08*rand()+.09*sin(x+z)
    put(x,floor(x,z),z,r>19?0x397e89:r>14?0x6dac9c:r>9?0x9fc7b4:0xe8d6a7,light)
  })
  function rock(x,y,z,size,c){
    const w=size*(.84+.4*rand()),h=size*(.43+.25*rand()),phase=rand()*tau
    grid(7,11,(i,j,a)=>{
      const b=PI*(i/6-.5),d=cos(b)*(.98+.123*cos(4*a+phase)+.075*sin(a*3+b))
      put(x+d*w*cos(a),y+h*sin(b),z-d*size*sin(a),c,.66+.32*sin(b)+.16*rand())
    })
    return y+h
  }
  // A branch is a tapered tube with a coloured growth tip.
  function branch(A,B,w,d,c,tip=c){
    const X=B[0]-A[0],Y=B[1]-A[1],Z=B[2]-A[2],l=hypot(X,Y,Z)||1
    const h=hypot(X,Y),u=h?Y/h:1,v=h?-X/h:0
    grid(3,5,(i,j,a)=>{
      const t=i===2?1:i*.88,k=i===0?w:i===1?d:.001
      const f=k*cos(a),g=k*sin(a)
      put(A[0]+X*t+u*f-v*Z*g/l,A[1]+Y*t+v*f+u*Z*g/l,A[2]+Z*t-g*h/l,i?tip:c,i?1:.72)
    })
  }
  function fan(x,y,z,size,axis,c,tip){
    const X=cos(axis),Z=sin(axis)
    const p=(a,r,w)=>[x+size*(r*sin(a)*X-w*Z),y+size*r*cos(a),z+size*(r*sin(a)*Z+w*X)]
    function limb(start,angle,length,width,level){
      const a=angle+(rand()-.5)*.31
      const delta=p(a,length,(rand()-.5)*.148)
      const end=[start[0]+delta[0]-x,start[1]+delta[1]-y,start[2]+delta[2]-z]
      branch(start,end,width*size,width*size*.69,c,level?c:tip)
      if(level)for(const s of [-1,1]){
        const base=start.map((n,i)=>n*.16+end[i]*.84)
        limb(base,a+s*(.17+rand()*.24),length*(.68+rand()*.17),width*.69,level-1)
      }
    }
    for(let i=-2;i<=2;i++)limb([x,y,z],i*.48,.43,.053,3)
  }
  function sponges(x,y,z,s,c){
    for(let i=0;i<5;i++){
      const a=i*2.4,b=.16*sqrt(i),h=s*(.44+.55*rand()),w=s*(.078+.074*rand())
      const rows=[[0,.67,.45],[.27,.88,.78],[.72,.87,1],[.95,1.04,1.15],[1,.98,1.18],
        [.99,.77,1.09],[.88,.69,.56],[.67,.38,.13],[.59,.001,.04]]
      grid(rows.length,10,(k,j,q)=>{
        const [t,r,v]=rows[k],d=s*(1+t*.79)*b
        put(x+cos(a)*d+w*r*cos(q),y+h*t+.011*sin(q*3+i),z+sin(a)*d-w*r*sin(q),
          k===4||k===5?0xffc383:c,v*(j%2?.89:1))
      })
    }
  }
  function plates(x,y,z,s,c,edge){
    for(let i=0;i<6;i++){
      const a=i*2.4,h=s*(.18+i*.09),r=s*(.54-.034*i),phase=rand()*tau
      grid(6,21,(k,j,q)=>{
        const f=k/5,w=r*f*(1+.15*sin(5*q+phase)+.074*cos(3*q))
        put(x+s*.28*cos(a)+w*cos(q),y+h+f*f*s*(.12+.071*sin(4*q+phase)),z+s*.28*sin(a)+w*sin(q),
          k===5?edge:c,.66+.092*k+.083*cos(8*q+phase))
      })
    }
  }
  function garden(x,z,size,angle){
    const y=floor(x,z)
    const h=rock(x,y,z,size*.77,pick([0x42716e,0x386364,0x68867e]))-.08*size
    for(let j=0;j<5;j++){
      const a=j*2.4,X=x+size*.68*cos(a),Z=z+size*.63*sin(a)
      const b=rock(X,floor(X,Z),Z,size*(.26+rand()*.31),pick([0x226372,0x3c7e77,0x406168]))
      if(j===2)sponges(X,b-.05,Z,size*.51,0xef9529)
      if(j===4)plates(X,b-.1,Z,size*.69,0x178890,0x71dfc4)
    }
    const kind=rand()
    if(kind<.48)fan(x,h,z,size,angle+PI*.5,pick([0xbc2754,0xcf432a,0xb13888]),0xffb763)
    else if(kind<.73)sponges(x,h-.13,z,size,pick([0xa144b3,0xcc3a76,0xe77720]))
    else plates(x,h-.08,z,size,pick([0xb43f6d,0x8455c1,0xed6447]),0xffbc8d)
    for(let k=0;k<14;k++){
      const a=k*2.4,w=size*(.86+rand()*.16),X=x+cos(a)*w,Z=z+sin(a)*w
      const Y=floor(X,Z)
      branch([X,Y-.01,Z],[X+.11*cos(a),Y+size*(.17+.29*rand()),Z+.15*sin(a)],.072,.052,
        0x247d78,k%2?0x72cb86:0xe8cc51)
    }
  }
  for(const [count,r,size] of [[10,5.7,.54],[15,9.7,1.03],[17,15,.87],[16,20.2,1.17]]){
    for(let i=0;i<count;i++){
      const a=tau*(i+rand()*.61)/count,R=r+.62*(rand()-.5)
      garden(R*cos(a),R*sin(a),size*(.81+.28*rand()),a)
    }
  }
  // Bending ribbons carry a per-vertex current weight. Roots stay fixed.
  for(let i=0;i<128;i++){
    const a=i*2.4,r=3+rand()*17.3,x=r*cos(a),z=r*sin(a),s=.22+.54*rand()
    for(let j=0;j<9;j++){
      const q=j*2.4,X=x+cos(q)*.19,Z=z+sin(q)*.19,h=s*(.46+.66*rand()),Y=floor(X,Z)
      grid(6,3,(k,m)=>{
        const t=k/5,d=.34*t*t+h*.09*sin(t*5+j),w=(m-1)*.051*(1-t*t)
        put(X+cos(q)*d+sin(q)*w,Y+t*h-(m===1?0:.015),Z+sin(q)*d-cos(q)*w,
          k<2?0x0d6e56:k<5?0x34af78:0xb9d75b,m===1?1:.73,t*t*h)
      },false)
    }
  }
  for(let i=0;i<73;i++){
    const r=1+rand()*15,a=i*2.4,x=r*cos(a),z=r*sin(a),y=floor(x,z)
    if(i%4)rock(x,y,z,.06+.12*rand(),0xb9bd9a)
    else for(let j=0;j<5;j++){
      const w=a+tau*j/5
      branch([x,y+.043,z],[x+.23*cos(w),y+.041,z+.23*sin(w)],.063,.019,0xe05a28,0xf39034)
    }
  }
  const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
  surface.customProgramCacheKey=()=> 'watchful-reef-light-1'
  surface.onBeforeCompile=shader=>{
    shader.uniforms.tide=clock
    const common='uniform float tide; varying vec3 shallows;\n'
    shader.vertexShader=common+'attribute float drift;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x += drift*.23*sin(1.7*tide+position.x+position.z*.55);
      transformed.z += drift*.17*cos(1.1*tide+position.x*.7);
      shallows=transformed;
    `)
    shader.fragmentShader=common+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec2 p=shallows.xz*2.27+shallows.y*.37;
      p+=.54*sin(p.yx*1.23+tide*.7)+.27*cos(p*.67-tide*.48);
      float d=abs(sin(p.x*1.69+tide*.44)+cos(p.y*1.41-tide*.52)+.48*sin(p.x+p.y));
      float glint=1.-smoothstep(.0,.135+fwidth(d)*.4,d);
      totalEmissiveRadiance += vec3(.64,.96,1.)*diffuseColor.rgb*(.22+.55*glint);
    `)
  }
  finish(surface)
  // Suspended plankton follow a slow rising current in a second batch.
  for(let i=0;i<610;i++){
    const a=rand()*tau,r=20*sqrt(rand()),x=r*sin(a),z=r*cos(a),y=rand()*3.2
    const size=.005+.014*rand()
    grid(3,4,(j,k,t)=>{
      const d=j===1?size:0
      put(x+cos(t)*d,y+size*(j-1),z-sin(t)*d,0xaaf6f5,.72+rand()*.27,y)
    })
  }
  const motes=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.54,
    depthWrite:false,blending:T.AdditiveBlending})
  motes.customProgramCacheKey=()=> 'watchful-reef-drift-2'
  motes.onBeforeCompile=shader=>{
    shader.uniforms.tide=clock
    // Wrap the centre as a unit. Wrapping the top and bottom individually
    // tears a plankton speck into a vertical line at the water surface.
    shader.vertexShader='uniform float tide; attribute float drift;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.y=mod(drift+tide*.062,3.2)-3.64+(position.y-drift);
      transformed.x+=.29*sin(position.z+tide*.42);
    `)
  }
  finish(motes)
  root.children[1].geometry.boundingSphere.radius+=4
  return {root,update(dt,time){clock.value=time},dispose(){
    root.removeFromParent()
    for(const mesh of root.children){mesh.geometry.dispose();mesh.material.dispose()}
  }}
}
