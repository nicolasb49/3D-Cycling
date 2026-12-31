import * as T from 'three';
import {createLandmarks} from './landmarks.js';
import {createFlora} from './flora.js';
import {doorstep,yard} from './yards.js';

const {sin,cos,hypot,PI,max,min,abs,exp}=Math, tau=2*PI;
export function seed(s) {
  return () => {s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
}
const random=seed(6387);
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const hill=(x,z,w,d)=>exp(-x*x/(w*w)-z*z/(d*d));
export function elevation(x,z) {
  const edge=hypot(x,z)+13*sin(x*.034)+9*cos(z*.062);
  const shore=hypot((x+99)/91,(z-10)/142)+0.029*sin(z*.078)+.018*cos(x*.11);
  const h=7.6+3.9*sin(x*.036+.6)*cos(z*.026)+3.3*sin(z*.041+x*.013)
    +1.1*cos(x*.056+z*.065)+.55*sin(x*.11)*cos(z*.11)
    +19*hill(x-170,z+140,87,85)+14*hill(x+238,z-155,77,74)+10*hill(x+57,z+260,100,66);
  const near=4.2+.034*(z-95)+.75*sin((z-98)*.079+x*.07)+5.7*hill(x-28,z-60,22,32);
  const meadow=T.MathUtils.lerp(h,near,1-smooth(24,93,hypot(x,(z-89)*.7)));
  const lake=min(0,(shore-.998)*13)+meadow*smooth(.90,1.28,shore);
  return min(lake, (434-edge)*.34);
}
const paths=[
  [[0,115],[.1,106],[2,96],[7,84],[8,75],[3,60],[-.5,42],[4,21],[14,-3],[26,-40],[19,-84],[-9,-133],[-57,-168],[-127,-181],[-199,-136],[-228,-75],[-236,-13],[-218,33],[-230,87],[-202,134],[-160,163],[-88,191],[-52,180],[-17,154],[0,132]],
  [[4,21],[47,14],[86,-16],[114,-68],[124,-133],[149,-175],[188,-187],[243,-158],[273,-99],[262,-51],[210,-6],[179,70],[147,91],[126,147],[93,177],[59,171],[23,154],[-17,154]],
  [[-88,191],[-60,237],[1,290],[94,303],[173,264],[213,227],[212,192],[178,155],[126,147]],
  [[-199,-136],[-190,-196],[-141,-251],[-53,-298],[24,-298],[93,-274],[149,-175]],
  [[26,-40],[65,-79],[114,-68]],
  [[-230,87],[-287,66],[-330,11],[-309,-71],[-273,-97],[-228,-75]],
  [[47,14],[70,55],[117,65],[147,91]],
  [[-160,163],[-161,224],[-197,275],[-243,254],[-285,201],[-282,151],[-230,87]],
  [[273,-99],[322,-87],[353,-10],[317,70],[252,118],[212,192]],
  [[-57,-168],[-60,-224],[-53,-298]],
];
export const roads=paths.map((path,i)=>{
  const c=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)),i===0);
  c.arcLengthDivisions=1200;
  return c.getSpacedPoints(Math.ceil(c.getLength()/.86)).map((p,j,list)=>{
    const a=list[max(0,j-1)], b=list[min(list.length-1,j+1)];
    const l=hypot(a.x-b.x,a.z-b.z);
    return {x:p.x,z:p.z,nx:(a.z-b.z)/l,nz:(b.x-a.x)/l};
  });
});
// Use the same tangent on either side of the loop seam.
roads[0][roads[0].length-1]=roads[0][0];
const grid=new Map();
const key=(x,z)=>Math.floor(x/12)+Math.floor(z/12)*1000;
for(const road of roads)for(const p of road)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const k=key(p.x+i*12,p.z+j*12);
  if(!grid.has(k)) grid.set(k,[]);
  grid.get(k).push(p);
}
export function toRoad(x,z){
  const pts=grid.get(key(x,z));
  let d=1e5;
  if(pts)for(const p of pts)d=min(d,(x-p.x)**2+(z-p.z)**2);
  return Math.sqrt(d);
}
// Aim at a point on the trail a few metres ahead. Approaching across a
// path at a steep angle should never pull the bicycle onto it.
export function trailBend(x,z,heading,speed) {
  const dx=sin(heading),dz=-cos(heading);
  const reach=4.4+.12*speed;
  const ax=x+reach*dx, az=z+reach*dz;
  let best=8, bend=0;
  for(const p of grid.get(key(ax,az))||[]){
    const lateral=dx*p.nx+dz*p.nz;
    if(abs(lateral)>.55)continue;
    const ex=p.x-ax,ez=p.z-az;
    const error=ex*ex+ez*ez+4*lateral*lateral;
    if(error<best){
      best=error;
      bend=2*speed*(dx*ez-dz*ex)/(reach*reach);
    }
  }
  return T.MathUtils.clamp(bend,-.85,.85);
}
export const rails=[];
export const obstacles=[];
export const places=[];
export const woods=[];
const block=(x,z,r)=>obstacles.push({x,z,r});

function colored(scene,positions,colors,indices,flat=false) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:flat,side:T.DoubleSide}));
  mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
function terrain(scene) {
  const pos=[],color=[],idx=[], n=464, step=2;
  const c=new T.Color(),light=new T.Color(0xb0e549),dark=new T.Color(0x42c246),sand=new T.Color(0xf1d697);
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    const x=(j-n/2)*step,z=(i-n/2)*step,y=elevation(x,z);
    pos.push(x,y,z);
    const v=.48+.22*sin(.137*x+.25*cos(z))*.8*cos(.12*z)+.25*sin(.039*x+z*.04)+.09*sin(z*.72+x*.36)+.11*random();
    c.lerpColors(dark,light,v).lerp(sand,1-smooth(.2,.82,y)).toArray(color,color.length);
    const k=i*(n+1)+j;
    if(i<n&&j<n)idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2);
  }
  colored(scene,pos,color,idx,true);
  const points=[],tints=[],tris=[];
  const ribbon=[-2.85,-2.62,-2.44,-1.7,-.92,-.55,0,.55,.92,1.7,2.44,2.62,2.85];
  const tones=[0xbcac63,0xe2b578,0xefbd81,0xf2c98c,0xf7d396,0xf4cb8b,0xefc486,0xf4cb8b,0xf7d396,0xf2c98c,0xefbd81,0xe2b578,0xbcac63].map(t=>new T.Color(t));
  roads.forEach((road,i)=>{
    const w=i===0?1:.84;
    road.forEach(({x,z,nx,nz},j)=>{
      const m=ribbon.length;
      for(let k=0;k<m;k++){
        const s=(ribbon[k]+(random()-.5)*(k===0||k===m-1?.34:.105))*w;
        const seam=i===0&&j===road.length-1;
        const a=seam?points[3*k]:x+nx*s,b=seam?points[3*k+2]:z+nz*s;
        points.push(a,elevation(a,b)+.059+.001*i,b);
        const joint=i>0?1-smooth(0,5,min(j,road.length-1-j)):0;
        c.copy(tones[k]).lerp(tones[5],joint*.92).multiplyScalar(.978+random()*.044).toArray(tints,tints.length);
        const t=points.length/3-1;
        if(j&&k)tris.push(t-m-1,t-1,t,t-m-1,t,t-m);
      }
    });
  });
  const trails=colored(scene,points,tints,tris); trails.material.polygonOffset=true;
  trails.material.polygonOffsetFactor=-1; trails.material.polygonOffsetUnits=-1;
}
function details(scene,flora){
  const pieces=[],pebbles=[];
  const dummy=new T.Object3D();
  function cube(x,y,z,w,h,d,color,angle=0,tilt=0,arr=pieces){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(tilt,angle,0,'YXZ');
    dummy.updateMatrix();arr.push([dummy.matrix.clone(),new T.Color(color)]);
  }
  function fence(road,first,last,side){
    let prev;
    for(let i=first;i<=min(last,road.length-1);i+=4){
      const p=road[i],x=p.x+p.nx*side*3.48,z=p.z+p.nz*side*3.48,y=elevation(x,z);
      if(y<.4||toRoad(x,z)<3||toRoad(x+side*p.nx*1.35,z+side*p.nz*1.35)<3.8){prev=null;continue}
      cube(x,y+.51,z,.17,1.14,.17,0xa1663f,-Math.atan2(p.nz,p.nx));
      cube(x,y+1.092,z,.171,.035,.171,0xf1c789,-Math.atan2(p.nz,p.nx));
      if(prev){
        const dx=x-prev.x,dz=z-prev.z,dy=y-prev.y, length=hypot(dx,dz,dy);
        rails.push({x,z,dx,dz,span:dx*dx+dz*dz});
        for(const h of [.4,.85])cube(x-dx/2,y-dy/2+h,z-dz/2,.095,.135,length+.04,0xcb8d51,Math.atan2(dx,dz),-Math.asin(dy/length));
      }
      prev={x,y,z};
    }
  }
  fence(roads[0],0,46,1);fence(roads[0],21,93,-1);fence(roads[0],128,205,1);
  roads.forEach((road,k)=>{
    for(let start=k?50:278;start<road.length;start+=161)fence(road,start,start+56,random()<.5?1:-1);
    road.forEach(({x,z,nx,nz},i)=>{
      for(let j=0;j<(k===0?3:1);j++){
        let s=(random()-.5)*4.95*(k===0?1:.84),l=random()-.5;
        let a=x+nx*s+nz*l,b=z+nz*s-nx*l;
        const r=.027+.102*random()**3;
        cube(a,elevation(a,b)+.061,b,r,.009,r*.68,random()<.56?0xe5b67c:0xffe2a8,random()*3,0,pebbles);
      }
      for(const side of [-1,1]){
        const spread=(k===0?2.99:2.55)+random()**2*4.5;
        const a=x+nx*side*spread,b=z+nz*side*spread,y=elevation(a,b);
        if(y<.5||toRoad(a,b)<(k===0?2.97:2.57))continue;
        if(random()<.66)flora.grass(a,y,b,.6+random());
        if(random()<(k===0?.37:.16))flora.flowers(a,y,b,.52+random()*.68);
        if(random()<.06)flora.rock(a,y,b,.22+random()*.49);
      }
    });
  });
  for (const [arr,shape] of [[pieces,new T.BoxGeometry()],[pebbles,new T.IcosahedronGeometry(1,0)]]){
    const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),arr.length);
    arr.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,col)});
    mesh.castShadow=arr===pieces;mesh.receiveShadow=true;scene.add(mesh);
  }
}
export function makeWorld(scene){
  terrain(scene);
  const flora=createFlora(scene,random);
  const buildings=createLandmarks();
  function house(x,z,rotation,type=0,id,scale=1){
    const m=type==='mill'? buildings.windmill():type==='barn'?buildings.barn():buildings.cottage(type);
    m.rotation.y=rotation;m.position.set(x,elevation(x,z)-.1,z);m.scale.setScalar(scale);scene.add(m);
    const place={x,z,type,object:m,id};
    places.push(place);block(x,z,(type==='barn'?6:type==='mill'?4:4.5)*scale);
    if(id){const p=doorstep(place);block(p.x,p.z,.3)}
  }
  house(25,57,-.44,'mill','mill',.98);house(18,34,-.6,0,'home');house(33,40,-.44,1);
  house(38,28,2.94,'barn','farm');house(66,-9,-.35,2);house(51,-2,.42,1);
  house(-126,162,2.93,2);house(-140,151,2.64,1);house(-150,183,2.06,0,'hives');
  house(-243,45,1.7,'mill');house(-261,64,2.09,2);house(-240,57,1.9,'barn','dairy');
  house(-98,-161,3.2,0);house(-113,-169,3.25,2);house(-81,-186,.37,1,'bakery');
  house(184,134,-1,'mill');house(164,140,-.36,2,'grandma');house(166,127,-.87,1);
  house(266,-24,-1,'barn','berries');house(242,-133,-.22,0);house(224,-159,-.53,2);
  house(62,-265,-.78,'mill');house(-146,-227,-.76,1);house(22,281,2.79,1,'orchard');
  function tree(x,z,s,t){
    const h=elevation(x,z);
    flora.tree(x,h,z,s,t);block(x,z,.4*s);woods.push([x,z,s]);
  }
  for(const a of [[-9.4,103,1.12,0],[-14,95,.88,0],[11,106,1.15,0],[15,101,.8,0],[18,87,1.19,1],[21,84,.82,1],[31,73,1.24,0],[36,61,1.12,1],[38,58,1.4,1],[-5,66,.77,0],[11,44,1.05,3],[40,31,1,0],[13,26,.88,1],[14,13,1.2,1],[-15,127,1.12,3]])tree(...a);
  details(scene,flora);
  const clear=(x,z)=>hypot(x-4,z-85)<49||places.some(p=>hypot(p.x-x,p.z-z)<9);
  // Leave the yards open so that nobody stands inside a bush.
  const yards=places.filter(p=>p.id).map(p=>yard(p,-.2,1.8));
  const trodden=(x,z)=>yards.some(p=>hypot(p.x-x,p.z-z)<5.4);
  for(let i=0;i<335;i++){
    const cx=random()*824-412,cz=random()*824-412;
    const type=random()>.64?2:random()<.115?3:0;
    for(let j=0;j<8;j++){
      const x=cx+random()*41-20,z=cz+random()*41-20,y=elevation(x,z);
      if(y<.72||clear(x,z)||toRoad(x,z)<5)continue;
      tree(x,z,.68+random()*.99,type===0&&random()<.22?1:type);
    }
  }
  for(let i=0;i<8600;i++){
    const x=random()*834-417,z=random()*834-417,h=elevation(x,z);
    if(h<-.5||toRoad(x,z)<3.9||trodden(x,z))continue;
    if(h<.9||random()<.17)flora.rock(x,h,z,.48+random()*1.25);
    else if(random()<.45) flora.bush(x,h,z,.56+random()*1.28);
    else if(random()<.53)flora.flowers(x,h,z,.64+random());
    else flora.grass(x,h,z,1.22);
  }
  for(let i=0;i<530;i++){
    const x=random()*49-21,z=random()*74+52,y=elevation(x,z);
    if(toRoad(x,z)<3.3||y<.68||trodden(x,z))continue;
    if(i%8===0)flora.bush(x,y,z,.6+random());
    else if(i%3===0)flora.flowers(x,y,z,.6+random());
    else flora.grass(x,y,z,.65+random());
  }
  flora.finish();
  return buildings;
}
