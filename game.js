import {createDetails} from './details.js';
import {createWind} from './wind.js';
import {createWater} from './water.js';
import {createWildlife} from './wildlife.js';
import {createClock,movingShade} from './atmosphere.js';
import {createVisitors} from './leviathan.js';
import * as T from 'three';
import {makeWorld,elevation,toRoad,obstacles,trailBend,rails,places} from './world.js';
import {createRider} from './rider.js';
import {createSky} from './sky.js';
import {createMap} from './minimap.js';
import {createSound} from './sound.js';
import {createDeliveryUI} from './delivery-ui.js';

const $=id=>document.getElementById(id);
const {sin,cos,hypot,min,max,abs,atan2,exp}=Math;
const damp=(a,b,k,dt)=>T.MathUtils.lerp(a,b,1-exp(-k*dt));
const scene=new T.Scene();
scene.background=new T.Color(0x80dfff);
scene.fog=new T.Fog(0xabe3f4,60,340);
const canvas=$('view');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const camera=new T.PerspectiveCamera(54,1,.1,1200);
function resize(){
  camera.aspect=innerWidth/innerHeight;
  camera.fov=camera.aspect<.87?66:54;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(min(devicePixelRatio,1.65,Math.sqrt(2950000/innerWidth/innerHeight)));
  renderer.setSize(innerWidth,innerHeight,false);
}
resize(); addEventListener('resize',resize);
const skyLight=new T.HemisphereLight(0xfffdf6,0xc0d7dc,1.65);scene.add(skyLight);
const sun=new T.DirectionalLight(0xfff1d2,2);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-25,right:25,bottom:-25,top:25,near:1,far:142});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias=.021;sun.shadow.bias=-.00015;
scene.add(sun,sun.target);

const buildings=makeWorld(scene);
const updateSky=createSky(scene);
const rider=createRider(); scene.add(rider.group);
const drawMap=createMap($('map'));
const audio=createSound();
const delivery=createDeliveryUI(places,audio);
const clock=createClock(scene,sun,skyLight);
const wind=createWind(scene,elevation,toRoad);
const wildlife=createWildlife(scene);
const visitors=createVisitors(scene);
const updateWater=createWater(scene,renderer,camera);
const updateDetails=createDetails(scene,wind,rider);
const updateShade=movingShade(scene);
let afterDark=false;
function setTimeIcon(dark){
  afterDark=dark;
  const el=$('time');
  const label=dark?'Return to daylight':'Ride at night';
  el.title=label+' (T)';
  el.setAttribute('aria-label',label);
  el.classList.toggle('night',dark);
  $('hud').classList.toggle('after-dark',dark);
}
$('time').onclick=()=>clock.change();
const keys=new Set(),menu=$('menu');
let x=0,z=115,heading=0,speed=0,dist=0,steer=0,lean=0,camAngle=0,camSlope=0,view=0;
let dragging=false,look=0,pitch=0,prevX=0,prevY=0,recenter=0,elapsed=0,camDistance=5.65;
let mapTime=0,manualTime=0;
const clearKeys=()=>{keys.clear();document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'));dragging=false;};
function reset(){
  x=0;z=115;heading=camAngle=camSlope=steer=lean=look=pitch=speed=0;
  camDistance=5.65;view=0;mapTime=manualTime=0;
  clearKeys();$('hint').classList.remove('hidden');
}
function pause(){
  clearKeys();$('hud').hidden=false;
  if(menu.open){menu.close();canvas.focus()}else menu.showModal();
  audio.update(speed,false,menu.open);
}
function sound(){
  const enabled=audio.toggle();
  $('audio').classList.toggle('on',enabled);
  $('audio').setAttribute('aria-label',enabled?'Mute sound':'Turn sound on');
}
$('pause').onclick=pause;$('resume').onclick=pause;
$('reset').onclick=()=>{reset();pause()};
$('audio').onclick=sound;
function interact(){
  if(menu.open)return;
  delivery.interact(x,z,elapsed);
  mapTime=0;
}
delivery.button.onclick=interact;
menu.oncancel=e=>{e.preventDefault();pause()};
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return}
  if(menu.open)return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='KeyE')interact();
  if(e.code==='KeyR')reset();
  if(e.code==='KeyM')sound();
  if(e.code==='KeyT')clock.change();
  if(e.code==='KeyB'){if(!$('audio').classList.contains('on'))sound();audio.bell();wildlife.scatter();visitors.call()}
  if(e.code==='KeyH')$('hud').hidden=!$('hud').hidden;
  if(e.code==='KeyC')view=(view+1)%3;
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!menu.open)pause()});
for(const button of document.querySelectorAll('[data-key]')){
  button.onpointerdown=e=>{
    e.preventDefault();button.setPointerCapture(e.pointerId);
    keys.add(button.dataset.key);button.classList.add('down');
  };
  button.onlostpointercapture=()=>{keys.delete(button.dataset.key);button.classList.remove('down')};
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);dragging=true;
  prevX=e.clientX;prevY=e.clientY;
};
canvas.onpointermove=e=>{
  if(!dragging)return;
  look-=(e.clientX-prevX)*.007;
  pitch=T.MathUtils.clamp(pitch+(e.clientY-prevY)*.005,-.19,.7);
  prevX=e.clientX;prevY=e.clientY;
};
canvas.onlostpointercapture=()=>{dragging=false;recenter=1.1};
const height=(a,b)=>elevation(a,b)+.059*(1-T.MathUtils.smoothstep(toRoad(a,b),2.34,2.93));
function update(dt){
  elapsed+=dt;
  const pedal=keys.has('KeyW')||keys.has('ArrowUp');
  const brake=keys.has('KeyS')||keys.has('ArrowDown')||keys.has('Space');
  const input=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  if(speed>.7)$('hint').classList.add('hidden');
  steer=damp(steer,input,input?8:12,dt);
  const roadDist=toRoad(x,z),offroad=roadDist>2.65;
  const slopeAt=(a,b,d)=>atan2(height(a+sin(heading)*d,b-cos(heading)*d)-height(a-sin(heading)*d,b+cos(heading)*d),2*d);
  const incline=slopeAt(x,z,1.6);
  const drag=offroad ? .054 : .029;
  const force=(pedal?4.7:0)-(brake?8.7:0)-(offroad?1.27:.52)-drag*speed*speed-6*sin(incline);
  speed=T.MathUtils.clamp(speed+dt*force,0,15);
  if(!pedal&&speed<.04)speed=0;
  manualTime=input ? .33 : manualTime-dt;
  const bend=manualTime<=0&&roadDist<2.1?trailBend(x,z,heading,speed):0;
  heading+=dt*(steer*(1.72-min(1,speed/12)*.78)+bend);
  lean=damp(lean,(steer+bend*.84)*min(.34,speed*.038),7,dt);
  let a=x+sin(heading)*speed*dt,b=z-cos(heading)*speed*dt;
  for(const p of obstacles){
    const dx=a-p.x,dz=b-p.z,r=p.r+.26;
    if(abs(dx)>r||abs(dz)>r)continue;
    const d=hypot(dx,dz);
    if(d<r&&d>.0001){
      a=p.x+dx/d*r;b=p.z+dz/d*r;
      speed*=exp(-dt*5);
    }
  }
  // Slide along the fence, preserving travel along the rail.
  for(const f of rails){
    if(abs(a-f.x)>7||abs(b-f.z)>7)continue;
    const t=T.MathUtils.clamp(((f.x-a)*f.dx+(f.z-b)*f.dz)/f.span,0,1);
    const dx=f.x-t*f.dx,dz=f.z-t*f.dz;
    const gap=hypot(a-dx,b-dz);
    if(gap<.46){
      let nx=a-dx,nz=b-dz;
      if(nx*(x-dx)+nz*(z-dz)<0){nx=-nx;nz=-nz}
      const l=max(.0001,hypot(nx,nz));
      a=dx+nx*.46/l;b=dz+nz*.46/l;
      speed*=exp(-dt*(.45+5*abs(sin(heading)*nx-cos(heading)*nz)/l));
    }
  }
  if(elevation(a,b)<.17){
    const gx=elevation(a+.45,b)-elevation(a-.45,b);
    const gz=elevation(a,b+.45)-elevation(a,b-.45);
    const len=max(.001,hypot(gx,gz)),pen=(.18-elevation(a,b))*.92/len;
    a+=gx*pen/len;b+=gz*pen/len;
    speed*=exp(-dt*6);
  }
  dist+=hypot(x-a,z-b);x=a;z=b;
  const up=slopeAt(x,z,.51);
  const y=(height(x+.51*sin(heading),z-.51*cos(heading))+height(x-.51*sin(heading),z+.51*cos(heading)))*.5;
  rider.group.position.set(x,y+.005,z);rider.group.rotation.set(up,-heading,0,'YXZ');
  rider.update(dt,speed,steer+bend*.72,lean);
  wind.update(dt,x,z);
  const state=clock.update(dt,x,y,z,heading);
  Object.assign(state,{x,y,z,heading,speed,elapsed,wind:wind.sample(x,z),brake,offroad});
  if((state.phase>.5)!==afterDark)setTimeIcon(!afterDark);
  buildings.update(dt,state,wind);
  updateSky(dt,state);
  updateShade(dt,state);
  wildlife.update(dt,state);
  state.visitors=visitors.update(dt,state);
  updateDetails(dt,state);
  audio.update(speed,offroad,false,state);
  if(!dragging&&(recenter-=dt)<0){
    look=damp(look,0,5,dt);pitch=damp(pitch,0,5,dt);
  }
  camAngle=damp(camAngle,heading,8,dt);camSlope=damp(camSlope,T.MathUtils.clamp(slopeAt(x,z,3.8)*.74,-.18,.18),4.2,dt);
  const angle=camAngle+look;
  const desired=[5.65,8.6,4.35][view]+speed*.043;
  camDistance=damp(camDistance,desired,5,dt);
  const rise=([.2,.31,.16][view]-camSlope+pitch-.024*state.night);
  const back=camDistance*cos(rise);
  const cx=x-back*sin(angle),cz=z+back*cos(angle);
  const cy=max(y+1.12+camDistance*sin(rise),elevation(cx,cz)+.58);
  camera.position.set(cx,cy,cz);
  camera.lookAt(x,y+1.54+camDistance*(.035+.055*state.night+.022*state.dusk),z);
  for(const p of places){
    const t=T.MathUtils.clamp((p.x-x)*-sin(angle)+(p.z-z)*cos(angle),0,back);
    p.object.visible=t<.1||hypot(p.x-x+t*sin(angle),p.z-z-t*cos(angle))>(p.type==='barn'?6:4.7);
  }
  updateWater(dt,state);
  const markers=delivery.update(x,z,camera,elapsed);
  if((mapTime-=dt)<=0){
    drawMap(x,z,heading,markers);mapTime=.062;
    $('speed').textContent=Math.round(speed*3.6);
    $('trip').textContent=(dist/1000).toFixed(2)+' km';
    $('region').textContent=z< -185?'Pine Ridge':x< -182?'Willow Woods':x>155?'Sunrise Hills':z>215?'Daisy Downs':x< -35?'Bluebell Lake':'Clover Valley';
  }
}
let previous=performance.now();
function frame(now){
  const dt=min(.075,max(0,(now-previous)/1000));previous=now;
  if(!menu.open){
    update(dt);
    renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);
}
frame(previous);$('loading').classList.add('ready');
