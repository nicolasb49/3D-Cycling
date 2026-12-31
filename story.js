import * as T from 'three';
import {createPerson} from './people.js';
import {createProp} from './props.js';
import {neighbors} from './quests.js';
import {doorstep, parking, yard} from './yards.js';
import {elevation, woods} from './world.js';

const {sin,cos,hypot,atan2,PI,max,min}=Math;
const smooth=t=>t*t*(3-2*t);
const fade=.24;

// Hearts and confetti share two instanced meshes, however busy the party gets.
function createSparkles(scene) {
  const heart=new T.Shape();
  heart.moveTo(0,-.5);
  heart.bezierCurveTo(-.9,.12,-.42,.78,0,.3);
  heart.bezierCurveTo(.42,.78,.9,.12,0,-.5);
  const dummy=new T.Object3D(), tint=new T.Color();
  function pool(geometry,count,step) {
    const material=new T.MeshBasicMaterial({side:T.DoubleSide});
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.frustumCulled=false;
    const bits=Array.from({length:count},()=>({life:0}));
    let next=0;
    dummy.scale.setScalar(0);dummy.updateMatrix();
    for(let i=0;i<count;i++){mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,tint)}
    mesh.visible=false;
    scene.add(mesh);
    return {
      add(bit,color) {
        bits[next]=bit;
        mesh.setColorAt(next,tint.set(color));
        mesh.instanceColor.needsUpdate=true;
        next=(next+1)%count;
      },
      update(dt,camera) {
        let alive=false;
        bits.forEach((bit,i)=>{
          if(bit.life<=0)return;
          alive=true;
          bit.life-=dt;
          step(bit,dt,camera);
          dummy.scale.setScalar(max(0,bit.size*min(1,bit.life*2.5)));
          dummy.updateMatrix();
          mesh.setMatrixAt(i,dummy.matrix);
        });
        mesh.visible=alive;
        if(alive)mesh.instanceMatrix.needsUpdate=true;
      }
    };
  }
  const hearts=pool(new T.ShapeGeometry(heart,5),36,(p,dt,camera)=>{
    p.y+=p.vy*dt;p.age+=dt;
    dummy.position.set(p.x+.13*sin(p.age*3+p.turn),p.y,p.z);
    dummy.quaternion.copy(camera.quaternion);
  });
  const paper=pool(new T.PlaneGeometry(1,.62),260,(p,dt)=>{
    p.vy=max(-1.15,p.vy-6*dt);
    const air=Math.exp(-1.5*dt);
    p.vx*=air;p.vz*=air;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.age+=dt;
    dummy.position.set(p.x+.1*sin(p.age*4+p.turn),p.y,p.z);
    dummy.rotation.set(p.age*4+p.turn,p.turn,p.age*2.6);
  });
  const spread=n=>(Math.random()-.5)*n;
  return {
    hearts({x,y,z},count=9) {
      for(let i=0;i<count;i++)hearts.add({
        x:x+spread(1.1),y:y+spread(.5),z:z+spread(.9),vy:.38+Math.random()*.5,
        turn:Math.random()*6,age:0,life:1.4+Math.random()*1.5,size:.13+Math.random()*.15
      },[0xff4568,0xff7d8c,0xffa9a0][i%3]);
    },
    confetti({x,y,z},count=70) {
      for(let i=0;i<count;i++)paper.add({
        x:x+spread(.6),y,z:z+spread(.6),vx:spread(7),vz:spread(7),vy:3+Math.random()*4,
        turn:Math.random()*6,age:0,life:2.6+Math.random()*2,size:.07+Math.random()*.07
      },[0xff4a35,0xffc71d,0x09c9c4,0x9a5bd4,0xfffbea,0x69c53b][i%6]);
    },
    update(dt,camera){hearts.update(dt,camera);paper.update(dt,camera)}
  };
}

const wood=new T.MeshLambertMaterial({color:0xfff3cf});
const bright=new T.MeshLambertMaterial({color:0xff442a,side:T.DoubleSide});
const pale=new T.MeshLambertMaterial({color:0xffd77a,side:T.DoubleSide});
const straw=new T.MeshLambertMaterial({color:0xf0bd4e});
const twine=new T.MeshLambertMaterial({color:0xb65f2e});
const pole=new T.CylinderGeometry(.07,.09,3.5,8).translate(0,1.75,0);
const pennant=new T.BufferGeometry();
{
  // A garland of triangular flags that sags a little in the middle.
  const points=[], n=9;
  for(let i=0;i<n;i++){
    const a=-3+i*6/n, b=a+6/n, dip=x=>3.4-.5*cos(x/3*PI/2);
    points.push(a+.05,dip(a),0,(a+b)/2,dip((a+b)/2)-.68,0,b-.05,dip(b),0);
  }
  pennant.setAttribute('position',new T.Float32BufferAttribute(points,3));
  pennant.computeVertexNormals();
}
const bale=new T.BoxGeometry(1.15,.62,.8).translate(0,.31,0);
const band=new T.BoxGeometry(.07,.65,.83).translate(0,.31,0);

function createGate() {
  const gate=new T.Group();
  for(const side of [-3,3]){
    const post=new T.Mesh(pole,wood);
    post.position.x=side;post.castShadow=true;gate.add(post);
  }
  const flags=new T.Mesh(pennant,pale);
  flags.name='flags';flags.castShadow=true;
  gate.add(flags);
  return gate;
}

export function createStory(scene, places, rider, audio) {
  const sparkles=createSparkles(scene);
  const cast=new Map();
  for(const {id} of neighbors){
    const place=places.find(p=>p.id===id);
    const person=createPerson(id);
    scene.add(person.group);
    cast.set(id,{id,place,person,close:false,yaw:0});
  }
  function goHome(actor) {
    const {x,z}=doorstep(actor.place);
    actor.person.group.position.set(x,elevation(x,z),z);
    actor.yaw=actor.place.object.rotation.y;
    actor.person.group.rotation.y=actor.yaw;
  }
  for(const actor of cast.values())goHome(actor);

  const world=new Map(), flights=[], waiting=[];
  const from=new T.Vector3(), to=new T.Vector3(), spot=new T.Vector3();
  const gaze={lookX:0,lookZ:0,near:false};
  let time=0, veil=0, change=null, act=null, nextCall=0;
  const curtain=document.getElementById('curtain');

  // Dip to white before moving the bicycle or the camera to another spot.
  function transition(action) {
    if(change)return;
    change=action;veil=fade;
    curtain.classList.add('on');
  }

  function later(delay,action){waiting.push({at:time+delay,action})}
  function fly(name,start,end,landed,scale=1) {
    const prop=createProp(name);
    prop.scale.setScalar(scale);
    scene.add(prop);
    flights.push({prop,start,end,age:0,scale,landed});
  }
  function pack(names) {
    rider.setCargo(names.slice(0,4).map(createProp));
  }
  const basket=target=>rider.cargoPoint(target);

  // A point just above somebody's head.
  function head(id,target) {
    target.copy(cast.get(id).person.group.position);
    target.y+=id==='home'?1.5:2.1;
    return target;
  }

  // Keep the flags, lost animals and flying letters in step with the errand.
  function arrange(targets, quest) {
    const wanted=new Set(targets.filter(t=>t.kind==='gather'||t.kind==='search'));
    for(const [target,group] of world)if(!wanted.has(target)){
      scene.remove(group);
      world.delete(target);
    }
    let order=0;
    for(const target of wanted){
      let group=world.get(target);
      const ordered=quest?.gather?.ordered;
      if(!group){
        if(ordered)group=createGate();
        else if(target.kind==='gather'){
          group=new T.Group();
          const prop=createProp(target.item.name);
          prop.name='prop';
          prop.scale.setScalar(target.item.name==='Letter'?3:2.4);
          group.add(prop);
        }else{
          group=new T.Group();
          group.add(new T.Mesh(bale,straw));
          for(const x of [-.32,.32]){const m=new T.Mesh(band,twine);m.position.x=x;group.add(m)}
          for(const m of group.children)m.castShadow=true;
          const pet=createProp(target.item.name);
          pet.name='pet';pet.position.y=.62;pet.scale.setScalar(1.35);
          group.add(pet);
        }
        group.position.set(target.x,elevation(target.x,target.z),target.z);
        group.rotation.y=target.angle||0;
        scene.add(group);
        world.set(target,group);
      }
      if(ordered){
        group.visible=order<2;
        group.getObjectByName('flags').material=order?pale:bright;
      }
      order++;
    }
  }

  // Shots look along the house wall at both the neighbor and the bicycle. Try
  // several angles, since every yard has its own trees.
  function shot(place, party) {
    const target=yard(place,-.15,.55);
    const reach=party?8.6:4.5;
    const options=[.12,-.3,.5,-.62,.85].map(angle=>{
      const p=yard(place,-.15+reach*sin(angle),.55+reach*cos(angle));
      const blocked=woods.reduce((sum,[x,z,s])=>{
        const dx=p.x-target.x,dz=p.z-target.z;
        const t=T.MathUtils.clamp(((x-target.x)*dx+(z-target.z)*dz)/(reach*reach),0,1);
        return sum+max(0,2.1*s-hypot(x-target.x-t*dx,z-target.z-t*dz));
      },0);
      return {p,blocked};
    });
    const best=options.reduce((a,b)=>b.blocked<a.blocked-.05?b:a).p;
    return {
      camera:new T.Vector3(best.x,max(elevation(best.x,best.z)+.7,elevation(target.x,target.z)+(party?2.5:1.75)),best.z),
      target:new T.Vector3(target.x,elevation(target.x,target.z)+.8,target.z)
    };
  }

  function open(kind, stop, details={}) {
    const actor=cast.get(stop.place.id);
    const {camera,target}=shot(stop.place,details.party);
    act={kind,actor,camera,target,age:0,ready:kind==='ask',party:details.party};
    // Turn most of the way from the bicycle to the audience.
    const p=actor.person.group.position;
    const toBike=atan2(rider.group.position.x-p.x,rider.group.position.z-p.z);
    const toLens=atan2(camera.x-p.x,camera.z-p.z);
    actor.yaw=toBike+.72*atan2(sin(toLens-toBike),cos(toLens-toBike));
    actor.person.group.rotation.y=actor.yaw;
    actor.close=true;
    actor.person.play('wave');
    rider.setMood('wave');
    later(1.3,()=>rider.setMood('ride'));
    if(details.party){
      let i=0;
      for(const guest of cast.values()){
        if(guest===actor)continue;
        const side=[-4.7,-3.8,-2.9,.2,2.2,3.1,4,4.9][i++];
        const {x,z}=yard(stop.place,side,-.75+.13*Math.abs(side));
        guest.person.group.position.set(x,elevation(x,z),z);
        guest.yaw=guest.person.group.rotation.y=atan2(camera.x-x,camera.z-z);
        guest.close=true;
        later(.3+.17*i,()=>guest.person.play('cheer'));
      }
    }
    if(kind==='ask')later(1.6,()=>act?.actor===actor&&actor.person.play('talk'));
  }

  // Empty the basket one item at a time into the neighbor's hands.
  function handOver(names, {happy=true, party=false}={}) {
    const {person}=act.actor, current=act;
    // The birthday cake deserves the last and longest look.
    const cargo=names.slice(0,4).sort((a,b)=>(a==='Cake')-(b==='Cake'));
    let delay=.75;
    cargo.forEach((name,i)=>{
      later(delay,()=>{
        if(act!==current)return;
        pack(cargo.slice(i+1));
        person.play('receive');
        fly(name,basket(new T.Vector3()),target=>person.hands(target),()=>{
          if(act!==current)return;
          person.hold(createProp(name));
          audio.quest('pickup');
          sparkles.hearts(person.hands(spot),3);
        });
      });
      delay+=.95;
    });
    if(cargo.length)delay+=.35;
    later(delay,()=>{
      if(act!==current)return;
      current.ready=true;
      person.play(happy?'cheer':'talk');
      const crown=head(current.actor.id,spot);
      sparkles.hearts(crown,happy?9:4);
      if(happy)sparkles.confetti(crown,party?130:45);
      audio.quest('deliver');
      if(party)for(const wait of [.7,1.5,2.4])later(wait,()=>{
        if(act!==current)return;
        spot.copy(person.group.position);spot.y+=2;
        spot.x+=3*(Math.random()-.5);spot.z+=3*(Math.random()-.5);
        sparkles.confetti(spot,45);
      });
    });
  }

  function close() {
    if(act){
      act.actor.person.play(null);
      act.actor.person.hold(null);
      if(act.party)for(const actor of cast.values()){actor.person.play(null);goHome(actor)}
    }
    act=null;
  }

  // A neighbor tosses something over. It follows the basket if the rider leaves.
  function give(stop,names,landed) {
    const {person}=cast.get(stop.place.id);
    person.play('give');
    names.forEach((name,i)=>later(.3+.25*i,()=>
      fly(name,person.hands(new T.Vector3()),basket,i===names.length-1?landed:undefined)));
  }
  function collect(target,name,landed) {
    const y=elevation(target.x,target.z)+(target.kind==='search'?.7:.9);
    fly(name,new T.Vector3(target.x,y,target.z),basket,landed,target.kind==='search'?1.3:2);
  }
  function cheer(count=26) {
    spot.copy(rider.group.position);spot.y+=1.3;
    sparkles.confetti(spot,count);
  }
  function love(){sparkles.hearts(basket(spot),7)}

  function animate(target,group) {
    const prop=group.getObjectByName('prop'), pet=group.getObjectByName('pet');
    if(prop){
      const letter=target.item.name==='Letter';
      prop.position.y=(letter?.75:.12)+.13*sin(time*2.4+target.x);
      // Letters sway but keep showing their seal to an approaching rider.
      prop.rotation.y=letter?.55*sin(time*1.6+target.z):time*.8+target.z;
    }
    if(pet){
      const head=pet.getObjectByName('head'), tail=pet.getObjectByName('tail');
      if(head)head.rotation.z=.16*sin(time*1.7);
      if(tail)tail.rotation.z=.35*sin(time*4.2);
      const p=rider.group.position;
      group.rotation.y=atan2(p.x-target.x,p.z-target.z);
      const distance=hypot(p.x-target.x,p.z-target.z);
      if(distance<80&&time>nextCall&&!act){
        nextCall=time+2.4+2.6*Math.random();
        const heading=-rider.group.rotation.y;
        const side=((target.x-p.x)*cos(heading)+(target.z-p.z)*sin(heading))/max(1,distance);
        audio.animal(target.item.sound,1-distance/84,side);
      }
    }
  }

  function update(dt,camera) {
    time+=dt;
    if(change&&(veil-=dt)<=0){
      const action=change;
      change=null;
      action();
      curtain.classList.remove('on');
    }
    for(let i=waiting.length-1;i>=0;i--)if(waiting[i].at<=time)waiting.splice(i,1)[0].action();
    if(act)act.age+=dt;
    const p=rider.group.position;
    for(const actor of cast.values()){
      const {group}=actor.person;
      const dx=p.x-group.position.x,dz=p.z-group.position.z,distance=hypot(dx,dz);
      group.visible=distance<210;
      if(distance>75)continue;
      const guest=act?.party&&actor!==act.actor;
      gaze.near=distance<15;
      gaze.lookX=guest?act.actor.person.group.position.x:p.x;
      gaze.lookZ=guest?act.actor.person.group.position.z:p.z;
      if(act?.actor===actor){
        // Glance from the rider to the camera while speaking.
        const glance=.72;
        gaze.lookX+=glance*(camera.position.x-gaze.lookX);
        gaze.lookZ+=glance*(camera.position.z-gaze.lookZ);
      }else if(!act){
        if(distance<18&&!actor.close){actor.close=true;actor.person.play('wave')}
        if(distance>30)actor.close=false;
        const wanted=distance<13?atan2(dx,dz):actor.place.object.rotation.y;
        const turn=atan2(sin(wanted-actor.yaw),cos(wanted-actor.yaw));
        actor.yaw+=turn*(1-Math.exp(-3*dt));
        group.rotation.y=actor.yaw;
      }
      actor.person.update(dt,gaze);
    }
    for(const [target,group] of world)if(hypot(target.x-p.x,target.z-p.z)<130)animate(target,group);
    for(let i=flights.length-1;i>=0;i--){
      const f=flights[i];
      f.age+=dt;
      const t=min(1,f.age/.72);
      from.copy(f.start);f.end(to);
      f.prop.position.lerpVectors(from,to,smooth(t));
      f.prop.position.y+=1.1*sin(PI*t);
      f.prop.rotation.y+=dt*5;
      f.prop.scale.setScalar(T.MathUtils.lerp(f.scale,1,t));
      if(t===1){
        flights.splice(i,1);
        scene.remove(f.prop);
        f.landed?.();
      }
    }
    sparkles.update(dt,camera);
  }

  // Replace the riding camera while somebody is talking.
  function frame(camera) {
    if(!act)return;
    const room=camera.aspect*(innerHeight<=510?.52:1);
    const narrow=max(1,min(1.75,(act.party?1.4:1.05)/room));
    const drift=.35*sin(min(1,act.age/9)*PI/2);
    camera.position.copy(act.target).lerp(act.camera,narrow*(1-.13*drift));
    camera.position.y+=.05*sin(act.age*.7);
    camera.position.y=max(camera.position.y,elevation(camera.position.x,camera.position.z)+.55);
    camera.lookAt(act.target);
  }

  return {
    transition, arrange, open, close, handOver, give, collect, pack, cheer, love, update, frame, parking,
    ground:({x,z})=>elevation(x,z),
    head,
    get act(){return act},
    get changing(){return !!change},
    get ready(){return !!act?.ready}
  };
}
