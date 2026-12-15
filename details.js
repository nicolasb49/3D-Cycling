import * as T from 'three';
import {elevation,seed,rails,places,toRoad,woods} from './world.js';

const {sin,cos,min,max,hypot,PI,exp}=Math;
const random=seed(16816);
const circle=PI*2;
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const point=(x,y,z)=>new T.Vector3(x,y,z);
const color=hex=>new T.Color(hex);

// Soft point sprites for fireflies, dust, smoke and small pools of lamplight.
// An arbitrary number of glows share one dynamic buffer and draw call.
function motes(scene,count,kind){
  const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  const scale=new T.BufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',pos);
  geometry.setAttribute('tint',rgba);
  geometry.setAttribute('width',scale);
  const mat=new T.ShaderMaterial({
    transparent:true,blending:kind==='glow'?T.AdditiveBlending:T.NormalBlending,
    depthWrite:false,uniforms:{heightPx:{value:900}},
    vertexShader:`
      attribute vec4 tint;
      attribute float width;
      uniform float heightPx;
      varying vec4 vTint;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(heightPx*projectionMatrix[1][1]*.5*width/max(.3,-mv.z),1.,185.);
        vTint=tint;
      }`,
    fragmentShader:`
      varying vec4 vTint;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        float a=${kind==='glow'?'exp(-r*4.9)*.81+1.5*exp(-r*r*172.)':'(1.-smoothstep(.0,1.,r))'};
        gl_FragColor=vec4(vTint.rgb,vTint.a*a);
        #include <colorspace_fragment>
      }`
  });
  const points=new T.Points(geometry,mat);
  points.frustumCulled=false;points.renderOrder=6;
  const viewport=new T.Vector4();
  points.onBeforeRender=renderer=>{mat.uniforms.heightPx.value=renderer.getCurrentViewport(viewport).w};
  scene.add(points);
  let length=0;
  function add(x,y,z,width,tint,alpha){
    if(alpha<=.005||length>=count)return;
    pos.setXYZ(length,x,y,z);rgba.setXYZW(length,tint.r,tint.g,tint.b,alpha);
    scale.setX(length,width);length++;
  }
  function flush(){
    geometry.setDrawRange(0,length);
    pos.needsUpdate=scale.needsUpdate=rgba.needsUpdate=true;
    points.visible=length>0;length=0;
  }
  return {add,flush};
}

function lamps(scene,glow){
  const warm=color(0xff9b36),red=color(0xff2008);
  const fixtures=[],poles=[];
  for(let i=1;i<rails.length;i+=6){
    const r=rails[i];
    const x=r.x,z=r.z,y=elevation(x,z);
    if(toRoad(x,z)<2.9||poles.some(p=>(p.x-x)**2+(p.z-z)**2<105))continue;
    poles.push({x,y,z});
  }
  const lampMat=new T.MeshLambertMaterial({color:0xffe6a3});
  const housingMat=new T.MeshLambertMaterial({color:0x714029});
  const stemMat=new T.MeshLambertMaterial({color:0x50342e});
  for(const [geo,offset,mat] of [
    [new T.CylinderGeometry(.13,.096,.26,6),1.275,lampMat],
    [new T.CylinderGeometry(.045,.177,.126,6),1.47,stemMat],
    [new T.CylinderGeometry(.116,.123,.068,6),1.125,housingMat],
    [new T.CylinderGeometry(.025,.034,.067,6),1.555,stemMat]
  ]){
    const mesh=new T.InstancedMesh(geo,mat,poles.length);
    poles.forEach(({x,y,z},i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y+offset,z)));
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  // Diffuse spill decals follow the terrain. Adding light to the existing
  // surface avoids an extra full-scene lighting pass for each lantern.
  const alpha=[],positions=[],index=[];
  for(const {x,y,z} of poles){
    const n=10;
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
      const dx=(i/n-.5)*8,dz=(j/n-.5)*8;
      const a=x+dx,b=z+dz;
      const k=alpha.length;
      alpha.push(exp(-.29*(dx*dx+dz*dz)));
      positions.push(a,elevation(a,b)+.099,b);
      if(i&&j)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
    }
    fixtures.push({x,y:y+1.273,z});
  }
  const spillGeo=new T.BufferGeometry();
  spillGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  spillGeo.setAttribute('weight',new T.Float32BufferAttribute(alpha,1));
  spillGeo.setIndex(index);
  const spill=new T.Mesh(spillGeo,new T.ShaderMaterial({
    uniforms:{power:{value:0}},transparent:true,side:T.DoubleSide,forceSinglePass:true,
    depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float weight;
      varying float v;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        v=weight*(1.-smoothstep(54.,116.,-mv.z));
      }`,
    fragmentShader:`
      varying float v;
      uniform float power;
      void main(){gl_FragColor=vec4(1.,.51,.1,v*power*.48);}
    `
  }));
  scene.add(spill);
  const headlight=new T.SpotLight(0xffefbc,0,20,.43,.65,1.26);
  scene.add(headlight,headlight.target);
  const tail=point(0,0,0);
  const rim=new T.PointLight(0xff9167,0,3.8,1.7);
  scene.add(rim);
  return (state,rider)=>{
    const {x,y,z,heading:h,brake,night,dusk,elapsed:t}=state;
    const power=min(1,night+.51*dusk);
    lampMat.emissive.copy(warm).multiplyScalar(power*2.7);
    spill.visible=power>.003;
    spill.material.uniforms.power.value=power;
    if(power>.01){
      for(const p of fixtures){
        const d=hypot(x-p.x,z-p.z);
        if(d>116)continue;
        const bright=power*(1-smooth(68,116,d))*(.92+.08*sin(4*t+p.z));
        glow.add(p.x,p.y,p.z,1.86+.028*d,warm,bright*.91);
      }
    }
    headlight.intensity=power*26;
    headlight.position.set(x+.57*sin(h),y+.99,z-.57*cos(h));
    const hx=x+sin(h)*6,hz=z-cos(h)*6;
    headlight.target.position.set(hx,elevation(hx,hz)+.08,hz);
    rim.position.set(x-sin(h)*1.45,y+1.6,z+cos(h)*1.45);
    rim.intensity=power*1.72;
    tail.set(0,.91,.393);
    rider.group.children[0].localToWorld(tail);
    glow.add(tail.x,tail.y,tail.z,brake?.76:.44,red,brake?1:.86*power);
  };
}

function sparks(scene,glow){
  const lights=Array.from({length:470},()=>({
    x:random()*56-28,z:random()*56-28,h:.14+1.7*random()**2,
    t:random()*circle,f:.7+random()*.93,c:color(random()<.18?0x66ffc2:0xffde55)
  }));
  return state=>{
    const power=min(1,state.night+state.dusk*.34);
    if(power<.005)return;
    const {x,z,elapsed:t}=state;
    // Wrap the local swarm only beyond the visible fade radius.
    for(const light of lights){
      const a=light.t,b=t*light.f;
      const px=light.x+56*Math.round((x-light.x)/56)+.47*sin(a+b)+.23*sin(1.7*b);
      const pz=light.z+56*Math.round((z-light.z)/56)+.49*cos(2*a+.76*b);
      const d=hypot(px-x,pz-z);
      if(d>27||toRoad(px,pz)<2.7)continue;
      const py=max(0,elevation(px,pz))+light.h+.21*sin(a+1.33*b);
      const pulse=smooth(-.3,1,sin(a*4+b*2.17))*(1-smooth(16,27,d))*smooth(1,4,d);
      glow.add(px,py,pz,.19+.016*d,light.c,power*pulse*.95);
    }
  };
}

function airborne(scene,wind,fog){
  const leaves=[],chips=[];
  const shapes=new T.BufferGeometry();
  shapes.setAttribute('position',new T.Float32BufferAttribute([
    -.56,0,0,-.12,.06,.33,.11,.142,.03, .11,.142,.03,-.12,.06,.33,.64,0,0,
    -.56,0,0,.11,.142,.03,-.12,.06,-.33, -.12,.06,-.33,.11,.142,.03,.64,0,0
  ],3));shapes.computeVertexNormals();
  const leafMesh=new T.InstancedMesh(shapes,new T.MeshLambertMaterial({side:T.DoubleSide}),160);
  leafMesh.frustumCulled=false;leafMesh.receiveShadow=true;
  const dummy=new T.Object3D();
  scene.add(leafMesh);
  const palette=[0xffde53,0xabdc29,0x68b52c,0xff9564,0xffedd5,0xffb3bc].map(color);
  const earth=color(0xe4bb83),mist=color(0xa6c9e8),smoke=color(0xffefe0);
  const stacks=places.filter(p=>typeof p.type==='number').map(p=>{
    const origin=point(p.type%2?1.99:-1.99,6.45,-1.47);
    return p.object.localToWorld(origin);
  });
  let countdown=0,trip=0;
  const createLeaf=(a,b,h,age,petal=false)=>{
    if(leaves.length>=160)return;
    leaves.push({a,b,h,age,t:circle*random(),spin:random()*5+2,life:5+random()*5,
      size:.067+.084*random(),c:petal?palette[4+(random()>.5?1:0)]:palette[Math.floor(random()*4)]});
  };
  return (dt,state)=>{
    const {x,y,z,heading,elapsed:t,speed,offroad,night}=state;
    countdown-=dt;
    if(countdown<=0){
      countdown=.17;
      for(const [a,b,size] of woods){
        if(Math.abs(x-a)>28||Math.abs(z-b)>32)continue;
        const gust=wind.sample(a,b);
        if(random()>.14+.28*gust.strength)continue;
        const blossom=(a===11&&b===44)||(a===-15&&b===127);
        createLeaf(a+(random()-.5)*size*4,b+(random()-.5)*size*4,
          elevation(a,b)+size*(3.25+2.6*random()),0,blossom);
      }
      if(!t){
        for(let i=0;i<34;i++){
          const a=x+random()*26-14,b=z-random()*26;
          createLeaf(a,b,elevation(a,b)+.5+random()*4,1.4);
        }
      }
    }
    let count=0;
    for(let i=leaves.length-1;i>=0;i--){
      const l=leaves[i],flow=wind.sample(l.a,l.b);
      const k=l.t+t*l.spin;
      l.age+=dt;
      l.a+=dt*(.6*flow.x+.61*sin(k));
      l.b+=dt*(.6*flow.z+.81*cos(k*.78));
      l.h+=dt*(-.68+.46*sin(k*1.1)+.19*flow.strength);
      const floor=max(.04,elevation(l.a,l.b)+.1);
      const d=hypot(l.a-x,l.b-z);
      if(l.age>l.life||d>48||l.h<floor){leaves.splice(i,1);continue}
      const r=l.size*smooth(0,.4,l.age)*smooth(0,.48,l.life-l.age)*smooth(0,.36,l.h-floor)*(1-smooth(26,45,d));
      dummy.position.set(l.a,l.h,l.b);
      dummy.rotation.set(.71*sin(k*.6),.5*k,k);
      dummy.scale.setScalar(r);
      dummy.updateMatrix();
      leafMesh.setMatrixAt(count,dummy.matrix);
      leafMesh.setColorAt(count,l.c);count++;
    }
    leafMesh.count=count;
    if(count){leafMesh.instanceMatrix.needsUpdate=true;leafMesh.instanceColor.needsUpdate=true}
    // Travel-dependent emission keeps the dust trail steady across frame rates.
    trip+=dt*speed;
    while(trip>.3){
      trip-=.3;
      chips.push({x:x-.61*sin(heading),y:y+.074,z:z+.61*cos(heading),age:0,
        vx:random()-.5,vz:random()-.5,life:.46+.34*random(),size:.16+random()*.22});
    }
    for(let i=chips.length-1;i>=0;i--){
      const p=chips[i],u=p.age/p.life;
      if(u>1){chips.splice(i,1);continue}
      p.age+=dt;
      p.x+=dt*(p.vx+.17*state.wind.x);p.z+=dt*(p.vz+.17*state.wind.z);
      p.y+=dt*(.5-u*.42);
      fog.add(p.x,p.y,p.z,p.size*(.4+u*1.8),night>.55?mist:earth,
        (1-u)*min(1,speed*.2)*(offroad?.17:.31));
    }
    for(const stack of stacks){
      const d=hypot(x-stack.x,z-stack.z);
      if(d>155)continue;
      const breeze=wind.sample(stack.x,stack.z);
      for(let j=0;j<13;j++){
        const a=((t+stack.x*5+5000+j*.49)%6.37),q=a/6.37;
        const shift=a*(1-exp(-a*.4))*.65;
        fog.add(stack.x+shift*breeze.x+.23*sin(a*2),stack.y+1.02*a+.19*sin(a*2+t),
          stack.z+shift*breeze.z+.22*sin(t+a),1.1+q*3.1,night>.5?mist:smoke,
          .29*(1-q)**1.35*(1-.65*night)*(1-smooth(102,155,d)));
      }
    }
  };
}

export function createDetails(scene,wind,rider) {
  const glow=motes(scene,870,'glow'),fog=motes(scene,310,'fog');
  const lampsAtDusk=lamps(scene,glow);
  const fireflies=sparks(scene,glow);
  const particles=airborne(scene,wind,fog);
  return (dt,state)=>{
    lampsAtDusk(state,rider);
    fireflies(state);
    particles(dt,state);
    glow.flush();fog.flush();
  };
}
