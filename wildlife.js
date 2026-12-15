import * as T from 'three';
import {seed,elevation,rails,roads,toRoad} from './world.js';

const {sin,cos,hypot,PI,min,max,abs,atan2}=Math;
const tau=2*PI;
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const ink=0x172038, ivory=0xfffdf1, pearl=0xdce9f3;

// Shapes are authored facing -Z. Wings extend along X, with a second
// hinge at the wrist so the primaries can trail the power stroke.
function model(wrist,build) {
  const vertices=[];
  function face(color,a,b,c,wing=false){
    const tint=new T.Color(color);
    for(const [x,y,z] of [a,b,c])vertices.push({x,y,z,tint,wing});
  }
  function shell(rows,color,sides=7) {
    let last;
    for(const [z,y,w,h,tint=color] of rows){
      const ring=Array.from({length:sides},(_,i)=>[w*cos(i*tau/sides),y+h*sin(i*tau/sides),z]);
      if(last)for(let i=0;i<sides;i++){
        const j=(i+1)%sides;
        face(tint,last[i],last[j],ring[i]);
        face(tint,last[j],ring[j],ring[i]);
      }
      last=ring;
    }
  }
  function feather(color,a,b,c,d){
    for(const s of [-1,1]){
      const mirror=([x,y,z])=>[s*x,y,z];
      face(color,mirror(a),mirror(b),mirror(c),true);
      if(d)face(color,mirror(a),mirror(c),mirror(d),true);
    }
  }
  build(face,shell,feather);
  return {vertices,wrist};
}

function snowGoose(){
  return model(.52,(face,shell,feather)=>{
    shell([
      [-.74,.083,.002,.003],[-.65,.098,.047,.029,0xe5641b],
      [-.605,.102,.069,.061],[-.536,.099,.063,.056],
      [-.46,.079,.041,.045],[-.27,.045,.054,.056],
      [-.177,.001,.114,.118],[-.014,-.006,.15,.13],
      [.19,.008,.111,.088],[.335,.018,.062,.032],[.44,.034,.014,.003,pearl]
    ],ivory,8);
    for(const s of [-1,1]){
      face(ink,[s*.069,.123,-.615],[s*.07,.106,-.63],[s*.07,.103,-.588]);
      face(pearl,[0,0,.2],[s*.129,.038,.449],[0,.04,.48]);
      face(0xd96821,[s*.032,-.082,.131],[s*.076,-.023,.39],[s*.04,-.027,.387]);
    }
    const a=[.062,.036,-.119],b=[.52,.053,-.214],c=[.52,.088,-.03],
      d=[.52,.006,.173],e=[.065,.024,.263],f=[.063,.068,.015];
    feather(ivory,a,b,c,f);
    feather(0xfaf7e7,f,c,d,e);
    feather(pearl,[.073,.03,.19],[.52,.031,.12],d,e);
    const root=t=>[.75-.08*t,.04-.044*t,-.175+.336*t];
    const p=root(0),q=root(.5),r=root(1);
    feather(ivory,b,p,q,c);
    feather(pearl,c,q,r,d);
    // Splayed dark primary feathers, longer toward the leading edge.
    const tip=[[1.048,-.008,-.121],[1.091,-.021,-.023],[1.084,-.038,.052],
      [1.035,-.054,.129],[.953,-.047,.189],[.852,-.038,.215],[.759,-.025,.218]];
    for(let i=0;i<tip.length-1;i++){
      const left=tip[i],right=tip[i+1];
      const notch=[right[0]-.083,right[1]+.01,right[2]-.031];
      feather(i%2?0x303b55:ink,root(i/6),left,notch,root((i+1)/6));
      feather(0x334363,notch,right,root((i+1)/6));
    }
  });
}

function swallow(){
  return model(.119,(face,shell,feather)=>{
    shell([[-.153,.038,0,0],[-.119,.043,.033,.021,0xdf8233],
      [-.096,.049,.044,.043],[-.062,.044,.044,.045],[-.015,.008,.052,.059],
      [.058,.005,.044,.041],[.123,.013,.012,.007]],0x133352,6);
    shell([[-.115,.019,.019,.009],[-.064,-.013,.044,.032,0xf55527],
      [-.014,-.022,.051,.041],[.092,-.002,.015,.013]],0xffedd0,6);
    for(const s of [-1,1]){
      face(ink,[0,.005,.083],[s*.055,.006,.068],[s*.079,.021,.235]);
      face(ink,[s*.042,.038,-.055],[s*.057,.001,.016],[s*.039,.016,.149]);
    }
    feather(0x174566,[.022,.014,-.054],[.119,.03,-.092],[.119,0,.032],[.032,.006,.098]);
    feather(ink,[.119,.03,-.092],[.319,-.019,.063],[.223,-.01,.036],[.119,0,.032]);
    feather(0x32669c,[.119,.031,-.092],[.319,-.019,.063],[.129,.026,-.058]);
  });
}

function butterfly(){
  return model(.15,(face,shell,feather)=>{
    shell([[-.042,0,.003,.004],[-.017,0,.009,.009],[.057,0,.003,.002]],ink,4);
    feather(ink,[.002,0,-.021],[.079,.004,-.067],[.108,.011,-.038],[.059,0,.008]);
    feather(ink,[.003,0,-.022],[.059,0,.006],[.083,.004,.046],[.042,.002,.064]);
    feather(ink,[.003,0,-.022],[.042,.002,.064],[.003,0,.033]);
    feather(0xff9827,[.009,.001,-.017],[.075,.005,-.056],[.088,.01,-.032],[.054,.001,.004]);
    feather(0xffbc2c,[.009,.001,-.012],[.056,.001,.01],[.074,.005,.038],[.035,.004,.05]);
    feather(ivory,[.082,.008,-.054],[.091,.011,-.048],[.083,.011,-.041]);
  });
}

// Deform a small shared vertex buffer for each species. Each buffer is a
// single draw, including all moving joints and differently colored faces.
function batch(scene,{vertices,wrist},capacity,name) {
  const geometry=new T.BufferGeometry();
  const length=vertices.length*capacity*3;
  const position=new T.BufferAttribute(new Float32Array(length),3).setUsage(T.DynamicDrawUsage);
  const color=new T.BufferAttribute(new Float32Array(length),3);
  geometry.setAttribute('position',position);
  geometry.setAttribute('color',color);
  for(let i=0;i<capacity;i++){
    for(let j=0;j<vertices.length;j++){
      vertices[j].tint.toArray(color.array,(i*vertices.length+j)*3);
    }
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;
  scene.add(mesh);
  const local=new T.Matrix4(),rotation=new T.Euler(0,0,0,'YXZ');
  let slot=0;
  function draw(x,y,z,heading,pitch,roll,scale,arm,tip,fold=0){
    if(slot>=length)return;
    const m=local.makeRotationFromEuler(rotation.set(pitch,-heading,roll)).elements;
    const c=cos(arm),s=sin(arm),ct=cos(tip),st=sin(tip);
    const data=position.array;
    for(const v of vertices){
      let a=v.x,b=v.y,d=v.z;
      if(v.wing){
        const span=abs(a),inner=min(wrist,span),outer=span-inner;
        const u=inner*c+outer*ct-b*s;
        b=inner*s+outer*st+b*c;
        if(fold){
          d+=(span*.53-d*.4)*fold;
          b+=(.017-b)*fold;
        }
        a=Math.sign(a)*(u*(1-fold)+(.038+.068*span)*fold);
      }
      data[slot++]=x+scale*(a*m[0]+b*m[4]+d*m[8]);
      data[slot++]=y+scale*(a*m[1]+b*m[5]+d*m[9]);
      data[slot++]=z+scale*(a*m[2]+b*m[6]+d*m[10]);
    }
  }
  function flush(daylight){
    mesh.visible=slot>0&&daylight>.01;
    mesh.castShadow=daylight>.52;
    if(mesh.visible){
      geometry.setDrawRange(0,slot/3);
      position.needsUpdate=true;
      geometry.computeVertexNormals();
      if(material.transparent!==(daylight<1)){
        material.transparent=daylight<1;
        material.forceSinglePass=true;
        material.needsUpdate=true;
      }
      material.opacity=daylight;
    }
    slot=0;
  }
  return {draw,flush};
}

// Sample a closed route by arc length. Followers fly the same bends a
// little later, so the outside of a V stretches naturally as it banks.
function flightPath(points){
  const route=new T.CatmullRomCurve3(points.map(([x,y,z])=>vec(x,y,z)),true);
  route.arcLengthDivisions=1024;
  const length=route.getLength();
  const samples=route.getSpacedPoints(Math.ceil(length));
  return (distance,out)=>{
    const k=(((distance/length)%1+1)%1)*(samples.length-1),i=Math.floor(k);
    return out.lerpVectors(samples[i],samples[i+1],k-i);
  };
}

function flock(draw,points,count,speed,wait,rng){
  const point=flightPath(points);
  const geese=Array.from({length:count},(_,i)=>{
    const rank=Math.ceil(i/2),side=i%2?1:-1;
    return {lag:rank*2.35+rng()*.49,offset:side*rank*2.09,phase:tau*rng(),
      rise:.49*rng()+rank*.19,rate:2.4+.22*rng(),size:1.04+.12*rng()};
  });
  const a=vec(),p=vec(),b=vec();
  let distance=0;
  return (dt,state)=>{
    if(wait&&state.speed<.35)return;
    wait=false;
    distance+=dt*speed;
    point(distance,p);
    if((p.x-state.x)**2+(p.z-state.z)**2>295**2)return;
    const time=state.elapsed;
    for(const bird of geese){
      const {lag,phase,offset,rise,size,rate}=bird;
      const d=distance-lag+.16*sin(.77*time+phase);
      point(d,p); point(d-4,a); point(d+4,b);
      const heading=atan2(b.x-a.x,a.z-b.z);
      const pitch=atan2(b.y-a.y,hypot(b.x-a.x,b.z-a.z));
      const bend=atan2(b.x-p.x,p.z-b.z)-atan2(p.x-a.x,a.z-p.z);
      const bank=-.65*Math.tanh(5*sin(bend));
      const across=offset+.14*sin(time+phase);
      const beat=tau*rate*time+phase;
      const effort=smooth(-.41,.2,cos(time*1.14-lag*.095+phase*.18)+2.4*pitch);
      const lift=.12+.59*effort*sin(beat);
      const tip=-.056+effort*(.93*sin(beat-.74)-.075);
      const x=p.x+cos(heading)*across, z=p.z+sin(heading)*across;
      const y=p.y+rise+.135*sin(time*1.73+phase)-.037*sin(beat)*effort+offset*bank*.19;
      draw(x,y,z,heading,pitch,bank+.048*sin(time+phase),size,lift,tip);
    }
  };
}

function fenceBirds(draw,rng){
  const birds=[];
  for(let i=0;i<rails.length;i++){
    const {x,z,dx,dz}=rails[i];
    if(i<11 ? i!==1&&i!==2 : rng()>.19)continue;
    const nx=-dz/hypot(dx,dz),nz=dx/hypot(dx,dz);
    const side=toRoad(x+nx,z+nz)<toRoad(x-nx,z-nz)?1:-1;
    const dir=atan2(side*nx,-side*nz);
    birds.push({x,y:elevation(x,z)+1.198,z,dir,phase:tau*rng(),
      size:.97+.19*rng(),start:-100,duration:6.4+2.2*rng(),radius:6.2+2*rng()});
  }
  return (state,bell)=>{
    const t=state.elapsed;
    for(const bird of birds){
      const {x,y,z,dir,phase,size,duration,radius}=bird;
      const dist=(x-state.x)**2+(z-state.z)**2;
      if(dist>54**2)continue;
      if(t>bird.start+duration+3&&(bell&&dist<22**2||
        state.speed>.6&&dist<(4.3+.44*state.speed+.21*phase)**2)){
        bird.start=t+.03+phase*.032;
        bird.launch=dir+.32*sin(phase);
        // Turn along the trail after the first few metres across it.
        bird.turn=sin(state.heading-bird.launch)>0?1:-1;
      }
      const u=(t-bird.start)/duration;
      const tilt=.49+.057*sin(t*3+phase);
      const look=dir+.35*Math.tanh(3*sin(t*1.52+phase));
      if(u<=0||u>=1){
        draw(x,y,z,look,tilt,0,size,0,0,1);
        continue;
      }
      const angle=bird.launch,turn=bird.turn;
      const a=tau*u,arc=sin(PI*u);
      const forward=radius*sin(a),across=.88*radius*(1-cos(a))*turn;
      const gust=arc*.36*state.wind.strength;
      const px=x+forward*sin(angle)+across*cos(angle)+gust*state.wind.x;
      const pz=z-forward*cos(angle)+across*sin(angle)+gust*state.wind.z;
      const py=y+arc*(7.5+.43*sin(a*3+phase));
      const flight=smooth(0,.15,arc);
      const beat=(t-bird.start)*tau*6.37+phase;
      const power=1-smooth(.22,.82,sin(a*3.1+phase))*smooth(0,.4,arc);
      const heading=angle+atan2(.88*turn*sin(a),cos(a));
      const pitch=(1-flight)*tilt+flight*.41*cos(PI*u);
      const bank=-turn*flight*(.51+.16*sin(a*2));
      draw(px,py,pz,heading,pitch,bank,size,.11+power*.78*sin(beat),
        -.09+power*1.07*sin(beat-.64),1-flight);
    }
  };
}

function meadowButterflies(draw,rng){
  const patches=[];
  function cluster(x,z,count){
    if(elevation(x,z)<.5||toRoad(x,z)<2.78)return;
    for(let i=0;i<count;i++){
      const a=i*2.4;
      patches.push({x:x+.58*i*cos(a),z:z+.58*i*sin(a),phase:tau*rng(),
        size:.66+.32*rng(),rate:1.04+.75*rng(),start:-100});
    }
  }
  cluster(-3.64,110,3);
  cluster(4.65,103,2);
  cluster(-2.87,98,2);
  for(const trail of roads){
    for(let i=21;i<trail.length;i+=Math.floor(10+rng()*19)){
      const {x,z,nx,nz}=trail[i];
      const side=(rng()<.5?-1:1)*(3.1+1.75*rng());
      cluster(x+side*nx,z+side*nz,1+Math.floor(2.4*rng()));
    }
  }
  for(let i=0;i<360;i++)cluster(rng()*780-390,rng()*780-390,1+Math.floor(2*rng()));
  return (state,bell)=>{
    const t=state.elapsed;
    for(const insect of patches){
      const {x,z,phase,size,rate}=insect;
      const distance=(x-state.x)**2+(z-state.z)**2;
      if(distance>24**2)continue;
      if(t-insect.start>4&&(bell&&distance<14**2||state.speed>1&&distance<4.2**2)){
        insect.start=t+phase*.043;
        insect.dir=atan2(x-state.x,state.z-z)+.62*sin(phase);
      }
      const age=t-insect.start;
      const rise=age>=0&&age<3.6?smooth(0,.69,age)*(1-smooth(.74,3.6,age)):0;
      const w=t*rate+phase;
      const drift=.12*sin(w*.43);
      const px=x+.58*sin(w)+.28*sin(w*1.68)+rise*1.63*sin(insect.dir||0)+drift*state.wind.x;
      const pz=z+.52*cos(w)+.34*sin(w*.77)+rise*1.63*-cos(insect.dir||0)+drift*state.wind.z;
      const beat=sin(t*(36+rate*5)+phase);
      const y=elevation(px,pz)+.81+.21*sin(w*2.43)+.19*sin(w*.71)+.03*beat+rise*1.4;
      const heading=atan2(.58*cos(w)+.47*cos(1.68*w),.52*sin(w)-.26*cos(.77*w));
      const scale=size*(1-smooth(17,24,Math.sqrt(distance)));
      draw(px,y,pz,heading,.27*sin(w*2.43),.43*cos(w*2),scale,.58+.84*beat,0);
    }
  };
}

export function createWildlife(scene){
  const rng=seed(876);
  const geese=batch(scene,snowGoose(),12,'Snow geese');
  const swallows=batch(scene,swallow(),24,'Barn swallows');
  const butterflies=batch(scene,butterfly(),28,'Meadow butterflies');
  const near=flock(geese.draw,[
    [-49,10.4,76],[-27,9.6,73],[-15,9.1,76],[-6,8.35,82],[3,8.8,86],
    [12,13,87],[26,20,81],[58,26,51],[146,36,32],[245,38,-42],
    [230,42,-195],[90,46,-256],[-101,36,-213],[-175,24,-95],
    [-158,14,24],[-109,11,53],[-73,10.5,71]
  ],7,16.3,true,rng);
  const far=flock(geese.draw,[
    [-7,20.2,54],[-51,22,47],[-107,19,6],[-160,17,-22],
    [-231,31,-12],[-289,39,86],[-207,38,207],[-87,28,246],
    [88,38,251],[173,44,124],[129,43,-17],[71,33,-4],[29,24,40]
  ],5,12.5,false,rng);
  const perches=fenceBirds(swallows.draw,rng);
  const meadow=meadowButterflies(butterflies.draw,rng);
  let bell=false;
  function update(dt,state){
    const daylight=1-smooth(.1,.75,state.night);
    if(daylight>.01){
      near(dt,state);
      far(dt,state);
      perches(state,bell);
      meadow(state,bell);
    }
    geese.flush(daylight);
    swallows.flush(daylight);
    butterflies.flush(daylight);
    bell=false;
  }
  return {update,scatter(){bell=true}};
}
