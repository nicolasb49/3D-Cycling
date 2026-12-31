import * as THREE from 'three';

// All measurements are in metres. +Z points toward the rear wheel.
const V = (x=0, y=0, z=0) => new THREE.Vector3(x, y, z);
const up = V(0, 1, 0), tau = Math.PI * 2;
const navy = 0x17203d, blue = 0x293861, tire = 0x171b2b, white = 0xfff9df,
      coral = 0xff442a, red = 0xcb2431, amber = 0xffaa13, yellow = 0xffdb14,
      aqua = 0x09d9d4, teal = 0x007e89, silver = 0xa2b4c0, skin = 0xb9663b,
      hair = 0x3c2032;

// Batch the different colored details of each rigid moving part into one draw call.
export function part(parent, pos, build) {
  const positions = [], colors = [], normals = [];
  function mesh(geo, color, point, rotation) {
    if (rotation?.isQuaternion) geo.applyQuaternion(rotation);
    else if (rotation) geo.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)));
    geo.translate(point.x, point.y, point.z);
    const rgb = new THREE.Color(color);
    const p = geo.attributes.position, n = geo.attributes.normal;
    const count = geo.index ? geo.index.count : p.count;
    for (let i=0; i<count; i++) {
      const j = geo.index ? geo.index.getX(i) : i;
      positions.push(p.getX(j), p.getY(j), p.getZ(j));
      normals.push(n.getX(j), n.getY(j), n.getZ(j));
      colors.push(rgb.r, rgb.g, rgb.b);
    }
    geo.dispose();
  }
  function ball(c, point, x, y=x, z=x, r) {
    mesh(new THREE.SphereGeometry(1, 12, 8).scale(x,y,z), c, point, r);
  }
  function box(c, point, x,y,z, r) {
    mesh(new THREE.BoxGeometry(x,y,z), c, point, r);
  }
  function rod(c, a, b, r, r2=r, sides=10) {
    const d = b.clone().sub(a);
    mesh(new THREE.CylinderGeometry(r2, r, d.length(), sides), c, a.clone().lerp(b,.5),
      new THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
  }
  function ring(c, point, radius, width, sides=48) {
    mesh(new THREE.TorusGeometry(radius,width,8,sides),c,point,[0,Math.PI/2,0]);
  }
  // Loft through elliptical sections, each [height, half width, half depth, depth offset].
  // Partial arcs make open panels such as apron bibs, centred on +Z.
  function shape(c, sections, count=16, arc=tau) {
    const p = [], index = [];
    for (let j=0; j<sections.length; j++) {
      const [y,rx,rz,z=0] = sections[j];
      for (let i=0; i<count; i++) {
        const a = arc===tau ? i*tau/count : Math.PI/2 + arc*(i/(count-1)-.5);
        p.push(rx*Math.cos(a),y,z+rz*Math.sin(a));
        const l = j*count+i, r = j*count+(i+1)%count;
        if (j && (arc===tau || i<count-1)) index.push(l-count,l,r, l-count,r,r-count);
      }
    }
    const last = p.length/3-count;
    if (arc===tau) for (let i=1;i<count-1;i++) index.push(0,i,i+1,last,last+i+1,last+i);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    mesh(geo,c,V());
  }
  build({ball,box,rod,ring,shape,mesh});
  const geo = new THREE.BufferGeometry();
  for (const [k,v] of Object.entries({position:positions,normal:normals,color:colors})) {
    geo.setAttribute(k,new THREE.Float32BufferAttribute(v,3));
  }
  const obj = new THREE.Mesh(geo, material);
  obj.position.copy(pos);
  obj.castShadow = true;
  parent.add(obj);
  return obj;
}
const material = new THREE.MeshLambertMaterial({vertexColors:true});

// A wheel spins as one mesh, including its rotor. The caliper stays on the fork.
function buildWheel(parent,z,{wheels,tires,brakes,gears},rear) {
  return part(parent,V(0,.35,z),({ring,rod,box,mesh})=>{
    const width=.029+.006*tires;
    const radius=.35-width-(tires?.008:0);
    const rim=radius-width;
    ring(tire,V(),radius,width);
    for(const s of [-1,1]) {
      if(!tires) {
        ring(0xd38c4c,V(.024*s),.311,.005);
        ring(white,V(.013*s),.295,.002);
      } else {
        ring([0,white,coral,yellow][tires],V((width-.006)*s),radius-.009,.005+.002*tires);
        ring(navy,V(width*s),radius+.006,.003);
      }
    }
    if(tires) {
      // The outside corners of each tread block stay inside the 35 cm radius.
      const count=36+tires*4, tread=Math.sqrt(.35**2-.012**2)-.0085;
      for(let i=0;i<count;i++) {
        const a=i*tau/count;
        box(i%2?tire:0x303349,V(i%2?.006:-.006,tread*Math.cos(a),tread*Math.sin(a)),
          width*1.24,.017,.024,[a,0,0]);
      }
    }
    rod(navy,V(-.068),V(.068),.027);
    const depth=[.014,.042,.083,rim-.019][wheels];
    const inside=rim-depth;
    if(!wheels) {
      ring(blue,V(),rim-.001,.013);
      rod(silver,V(0,inside-.016),V(0,rim-.005),.004);
    } else {
      const c=[0,aqua,0x4050b9,navy][wheels];
      // A deep-section rim, closed all the way to the hub on the top tier.
      const section=[[inside,-.012],[rim+.014,-.021],[rim+.014,.021],[inside,.012],[inside,-.012]];
      mesh(new THREE.LatheGeometry(section.map(([x,y])=>new THREE.Vector2(x,y)),48),c,V(),[0,0,Math.PI/2]);
      ring(wheels===1?navy:aqua,V(),inside,.013);
      for(const s of [-1,1]) {
        ring(wheels===2?yellow:white,V(s*.021),rim-.004,.003);
        for(let i=0;i<3;i++) {
          const a=i*tau/3;
          if(wheels===3) {
            for(let j=0;j<2;j++) {
              const stripe=new THREE.RingGeometry(j?.163:.084,j?.203:.16,12,1,a+j*.41,j?.67:1.04);
              mesh(stripe,j?coral:teal,V(s*.021),[0,s*Math.PI/2,0]);
            }
          }
          for(let j=0;j<3;j++) {
            const t=a+j*.121,r=rim-(wheels===1?.018:.033);
            box(j?white:yellow,V(s*.021,r*Math.cos(t),r*Math.sin(t)),.006,wheels===1?.019:.042,.017,[t+.42,0,0]);
          }
        }
      }
    }
    const spokes=[20,14,7,0][wheels];
    for(let i=0;i<spokes;i++) {
      const a=i/spokes*tau,r=wheels===2?.013:.0018;
      const x=wheels?.031:.043;
      rod(wheels===2?blue:0x708094,V(i%2?x:-x),V(0,(inside+.005)*Math.sin(a),(inside+.005)*Math.cos(a)),r,r,wheels?5:4);
    }
    // A pair of front discs and a single rear disc opposite the cassette.
    if(brakes) for(const side of rear?[-1]:[-1,1]) {
      const radius=.064+.019*brakes;
      ring(white,V(.04*side),radius,.012,32);
      ring([0,blue,coral,amber][brakes],V(.04*side),radius-.018,.008,32);
      for(let i=0;i<8;i++) {
        const a=i*tau/8;
        rod(silver,V(.04*side),V(.04*side,radius*Math.sin(a),radius*Math.cos(a)),.009,.007,5);
        rod(navy,V(.055*side,radius*Math.sin(a),radius*Math.cos(a)),V(.048*side,radius*Math.sin(a),radius*Math.cos(a)),.005,.005,6);
      }
    }
    if(rear) {
      if(!gears) rod(blue,V(.033),V(.057),.06,.04,20);
      else {
        const r=.056+gears*.012;
        rod(amber,V(.028),V(.06),r,r-.017,24);
        ring(coral,V(.054),r-.012,.008,28);
        rod(navy,V(.058),V(.063),r-.03,r-.035,20);
      }
    }
  });
}

function caliper({box,ball},level,side,rear) {
  const r=.068+.019*level, angle=rear?-.68:.339;
  const y=.35+r*Math.cos(angle),z=(rear?.535:0)+r*Math.sin(angle);
  const c=[0,coral,amber,0xff2866][level];
  box(navy,V(side*.052,y,z),.053,.052,.082+level*.009,[angle,0,0]);
  box(c,V(side*.071,y,z),.038,.047+level*.006,.064+level*.009,[angle,0,0]);
  ball(white,V(side*.09,y,z),.006,.012,.012);
}

function transmission(parent,bb,level) {
  const radius=.1+.017*level;
  return part(parent,bb,({ring,rod,box})=>{
    if(!level) {
      ring(navy,V(.067),.093,.011,28);
      ring(silver,V(.067),.102,.003,28);
    } else {
      ring(amber,V(.063),radius-.009,.014,32);
      ring(yellow,V(.072),radius-.004,.006,32);
      ring(coral,V(.065),radius-.027,.011,32);
      for(let i=0;i<24;i++) {
        const a=i*tau/24;
        box(amber,V(.062,radius*Math.cos(a),radius*Math.sin(a)),.018,.024,.013,[a,0,0]);
      }
    }
    for(let i=0;i<5;i++) {
      const a=i*tau/5;
      rod(level?coral:navy,V(.068),V(.068,(radius-.01)*Math.cos(a),(radius-.01)*Math.sin(a)),.012,.009);
    }
    for(const s of [-1,1]) {
      rod(tire,V(.084*s),V(.084*s,.17*s),.019,.015);
      rod(silver,V(.084*s,.17*s),V(.132*s,.17*s),.01);
    }
  });
}

function basket(pivot) {
  const center=V(0,.795,-.264);
  const wood=0xb76127, cane=0xeea849;
  part(pivot,center,({box,ball,rod})=>{
    box(wood,V(),.392,.021,.285);
    for(const s of [-1,1]) {
      // Two hooks loop over the bars and run down the back of the basket.
      rod(navy,V(s*.126,.208,.33),V(s*.126,.2,.161),.013);
      rod(navy,V(s*.126,.2,.161),V(s*.126,0,.135),.013);
      for(let i=0;i<6;i++) {
        const y=.019+.03*i,x=.195+i*.005,z=.145+i*.004;
        const c=i%2?cane:0xd98633;
        box(c,V(0,y,z*s),2*x,.03,.017);
        box(c,V(x*s,y),.017,.03,2*z);
      }
      for(let i=-2;i<=2;i++) {
        rod(wood,V(i*.085,0,s*.153),V(i*.095,.169,s*.174),.009);
        rod(wood,V(s*.201,0,i*.058),V(s*.228,.169,i*.07),.009);
      }
      box(white,V(0,.186,s*.169),.467,.032,.027);
      box(white,V(s*.221,.186),.027,.032,.335);
      box(wood,V(0,.206,s*.17),.472,.016,.029);
      box(wood,V(s*.222,.206),.029,.016,.345);
    }
    ball(teal,V(0,.106,-.179),.069,.068,.017);
    for(let i=0;i<3;i++) {
      const a=tau*i/3;
      ball(white,V(.023*Math.sin(a),.114+.023*Math.cos(a),-.195),.02,.02,.006);
    }
    rod(white,V(0,.11,-.195),V(.016,.062,-.195),.005);
  });
  const cargo=new THREE.Group();
  pivot.add(cargo);
  cargo.position.copy(center);
  // A folded blanket lifts smaller deliveries above the wicker rim.
  const pad=part(pivot,center,({box})=>box(0xe56844,V(0,.5),.394,1,.277));
  pad.visible=false;
  function setCargo(props) {
    cargo.clear();
    const count=Math.min(props.length,4);
    pad.visible=count>0;
    if(!count) return;
    const extent=V();
    for(let i=0;i<count;i++) {
      const prop=props[i];
      prop.removeFromParent();
      prop.position.set(0,0,0);
      prop.rotation.set(0,Math.PI,0);
      prop.scale.setScalar(1);
      new THREE.Box3().setFromObject(prop).getSize(extent);
      const width=count===1?.406:.19;
      // The lamb's head and tail can overhang the rim once its hooves are raised.
      const lamb=count===1&&prop.name==='Lamb';
      const depth=lamb?.383:count<=2?.299:.14;
      const scale=Math.min(1,width/extent.x,depth/extent.z);
      if(count===1) pad.scale.y=lamb?.118:Math.max(.074,.248-extent.y*scale*.64);
      else pad.scale.y=.173;
      prop.scale.setScalar(scale);
      const x=count===1||count===3&&i===2?0:i%2?.103:-.103;
      const z=count<=2?0:i<2?-.076:.076;
      prop.position.set(x,pad.scale.y,z);
      cargo.add(prop);
    }
  }
  function cargoPoint(target) {
    return cargo.localToWorld(target.set(0,.248,0));
  }
  return {setCargo,cargoPoint};
}

export function createRider() {
  const group = new THREE.Group();
  const bike = new THREE.Group();
  group.add(bike);
  const pivot = new THREE.Group();
  pivot.position.set(0,0,-.535);
  bike.add(pivot);
  const {setCargo,cargoPoint}=basket(pivot);
  const bb = V(0,.296,.057), seat = V(0,.804,.19), stem = V(0,.82,-.37);
  part(bike,V(),({rod,ball,box}) => {
    // Diamond frame and sloping top tube.
    rod(aqua,bb,seat,.033,.027);
    rod(aqua,seat,stem,.024);
    rod(aqua,bb,V(0,.715,-.406),.042,.035);
    rod(aqua,V(0,.716,-.406),V(0,.855,-.355),.039);
    rod(navy,seat,V(0,.975,.234),.021);
    rod(teal,V(0,.804,.19),V(0,.829,.197),.031);
    ball(tire,V(0,.977,.229),.088,.036,.127);
    ball(navy,V(0,.975,.11),.042,.026,.097);
    // Tail lamp and saddle bag.
    box(navy,V(0,.915,.289),.104,.075,.106);
    box(red,V(0,.91,.347),.071,.032,.018);
    box(0xff8065,V(0,.915,.358),.054,.01,.004);
    for (const s of [-1,1]) {
      const hub=V(.062*s,.35,.535);
      rod(silver,hub,V(.077*s,.35,.535),.015);
    }
    // Bottom bracket and bottle.
    rod(navy,V(-.088,.296,.057),V(.088,.296,.057),.038);
    rod(white,V(0,.44,.009),V(0,.615,.055),.039);
    rod(amber,V(0,.543,.036),V(0,.572,.044),.04);
    rod(navy,V(0,.615,.055),V(0,.641,.062),.033,.016);
  });
  const grips = [];
  part(pivot,V(),({rod,ball}) => {
    rod(navy,V(0,.85,.18),V(0,.989,.22),.022);
    rod(navy,V(0,.986,.22),V(0,1.005,.064),.021);
    rod(tire,V(-.255,1.005,.064),V(.255,1.005,.064),.017);
    for (const s of [-1,1]) {
      const x=.26*s;
      rod(navy,V(x,1.005,.064),V(x,1.015,-.051),.021);
      rod(navy,V(x,1.015,-.051),V(x,.924,-.078),.019);
      rod(navy,V(x,.924,-.078),V(x,.866,-.006),.019);
      rod(navy,V(x,.866,-.006),V(x,.866,.089),.019);
      rod(silver,V(x,1.01,-.066),V(x,.908,-.102),.009);
      ball(navy,V(x,1.025,-.054),.027,.049,.033);
      grips.push(V(x,1.03,-.015));
    }
  });
  let rear,front,crank,chain,fork,levels;
  function setUpgrades({gears=0,wheels=0,tires=0,brakes=0}) {
    if(levels&&levels.gears===gears&&levels.wheels===wheels&&levels.tires===tires&&levels.brakes===brakes) return;
    const spin=rear?.rotation.x??0,angle=crank?.rotation.x??0;
    if(levels) for(const piece of [rear,front,crank,chain,fork]) {
      piece.removeFromParent();
      piece.geometry.dispose();
    }
    levels={gears,wheels,tires,brakes};
    rear=buildWheel(bike,.535,levels,true);
    front=buildWheel(pivot,0,levels,false);
    front.rotation.x=rear.rotation.x=spin;
    crank=transmission(bike,bb,gears);
    crank.rotation.x=angle;
    // Give the wider tread clearance between the fork blades and rear stays.
    const extra=tires?.016+tires*.006:0;
    fork=part(pivot,V(),p=>{
      for(const s of [-1,1]) {
        const crown=V((.047+extra)*s,.726,.132);
        p.rod(aqua,V(.058*s,.35,0),crown,.016,.031);
        p.rod(aqua,crown,V(0,.744,.135),.03);
        if(brakes) caliper(p,brakes,s,false);
      }
    });
    chain=part(bike,V(),p=>{
      const {rod}=p;
      for(const s of [-1,1]) {
        const hub=V(.062*s,.35,.535),seatEnd=V(.017*s,.78,.185),crankEnd=V(.028*s,.296,.057);
        if(tires) {
          const upper=V((.04+extra)*s,.64,.299);
          const lower=V((.037+extra)*s,.222,.236),bend=V(.036*s,.219,.193);
          rod(teal,hub,upper,.014,.016);
          rod(teal,upper,seatEnd,.016);
          rod(aqua,hub,lower,.015,.013);
          rod(aqua,lower,bend,.013,.012);
          rod(aqua,bend,crankEnd,.012,.02);
        } else {
          rod(teal,hub,seatEnd,.014,.016);
          rod(aqua,hub,crankEnd,.015,.02);
        }
      }
      if(brakes) caliper(p,brakes,-1,true);
      const c=gears?amber:tire;
      rod(c,V(.068,.396+gears*.017,.057),V(.054,.397+gears*.012,.535),.006);
      rod(c,V(.068,.195-gears*.017,.057),V(.054,.306-gears*.012,.535),.006);
    });
  }
  setUpgrades({});

  // Rider in a close-fitting jersey with a small two-tone hydration pack.
  const torso = part(bike,V(0,1.083,.198),({ball,box,shape,rod}) => {
    ball(navy,V(0,0,.005),.168,.116,.14);
    shape(coral,[[.048,.16,.135],[.17,.145,.12],[.36,.18,.139],[.477,.199,.127],[.542,.169,.102],[.58,.086,.079]]);
    shape(red,[[.054,.167,.139],[.093,.165,.135]]);
    shape(amber,[[.093,.165,.135],[.108,.163,.133]]);
    rod(skin,V(0,.545),V(0,.657,.036),.075,.079);
    rod(red,V(0,.55),V(0,.597),.101,.086);
    for (const s of [-1,1]) {
      rod(navy,V(s*.111,.23,.09),V(s*.114,.531,.076),.021);
      rod(navy,V(s*.114,.531,.076),V(s*.132,.538,-.065),.022);
      rod(navy,V(s*.132,.538,-.065),V(s*.124,.422,-.102),.018);
      rod(navy,V(s*.124,.422,-.102),V(s*.117,.25,-.089),.018);
      rod(navy,V(s*.117,.25,-.089),V(s*.15,.23,0),.018);
      rod(navy,V(s*.15,.23,0),V(s*.111,.23,.09),.018);
      ball(coral,V(s*.182,.475),.079,.083,.087);
    }
    ball(navy,V(0,.351,.129),.128,.201,.068);
    ball(0x135b70,V(0,.356,.149),.116,.185,.066);
    ball(0x00a89e,V(0,.307,.183),.104,.119,.039);
    box(navy,V(0,.349,.22),.154,.012,.007);
    box(amber,V(.055,.335,.228),.009,.03,.008);
    box(white,V(0,.273,.222),.075,.013,.008);
    box(yellow,V(0,.46,.206),.036,.036,.01,[0,0,.78]);
  });
  const head = part(bike,V(),({ball,box,rod,shape}) => {
    ball(skin,V(0,0,-.015),.128,.151,.137);
    ball(hair,V(0,.017,.041),.144,.148,.135);
    ball(skin,V(0,-.042,-.148),.024,.023,.027);
    for (const s of [-1,1]) {
      ball(skin,V(.132*s,-.026,-.019),.025,.044,.033);
      rod(navy,V(.134*s,.022,.083),V(.116*s,-.103,-.057),.01);
      rod(navy,V(.135*s,.026,-.076),V(.116*s,-.103,-.057),.009);
      rod(navy,V(.135*s,.002,.006),V(.126*s,.01,-.137),.013);
    }
    ball(navy,V(0,.006,-.119),.142,.054,.06);
    for (const s of [-1,1]) {
      ball(0x134471,V(.065*s,.006,-.167),.054,.031,.011,[0,-s*.28,0]);
      ball(0x55ccdd,V(.059*s,.016,-.178),.03,.005,.004,[0,-s*.28,0]);
      rod(hair,V(0,-.083,-.13),V(s*.028,-.074,-.13),.005);
      ball(0xe46c43,V(.077*s,-.049,-.114),.023,.01,.006,[0,-s*.6,0]);
    }
    // A flared rear edge and inset air vents on the helmet.
    shape(navy,[[.008,.157,.182,.02],[.052,.17,.196,.016]]);
    shape(yellow,[[.026,.166,.201,.023],[.064,.178,.211,.027],[.12,.166,.199,.017],[.167,.133,.16,.012],[.197,.084,.109,.008],[.21,.025,.048,.005]]);
    for (const s of [-1,1]) {
      ball(navy,V(s*.051,.194,.024),.017,.014,.078,[.035,0,-s*.2]);
      ball(navy,V(s*.107,.17,.013),.015,.014,.067,[0,0,-s*.65]);
      ball(navy,V(s*.172,.089,-.005),.007,.015,.063,[0,-s*.095,-s*.16]);
      ball(navy,V(s*.06,.102,-.177),.017,.028,.009,[.47,-s*.31,0]);
      ball(navy,V(s*.047,.104,.218),.025,.033,.009,[-.39,s*.33,0]);
      ball(navy,V(s*.117,.094,.17),.019,.033,.01,[-.37,s*.93,0]);
    }
    box(white,V(0,.04,.235),.061,.017,.009);
  });

  const legs=[], arms=[];
  for(const s of [-1,1]) {
    const thigh = part(bike,V(),({shape,ball}) => {
      shape(navy,[[0,.087,.092],[.21,.084,.086],[.34,.067,.067]]);
      shape(blue,[[.31,.074,.074],[.36,.069,.069]]);
      shape(aqua,[[.331,.073,.073],[.345,.072,.072]]);
      shape(skin,[[.35,.061,.061],[.457,.052,.052]]);
      ball(skin,V(0,.457),.054);
    });
    const calf = part(bike,V(),({shape}) => {
      shape(skin,[[0,.049,.049],[.135,.059,.059],[.302,.038,.038]]);
      shape(white,[[.259,.049,.049],[.408,.036,.036],[.466,.039,.039]]);
      shape(amber,[[.277,.05,.05],[.298,.048,.048]]);
      shape(navy,[[.308,.047,.047],[.318,.046,.046]]);
    });
    const shoe = part(bike,V(),({ball,box}) => {
      box(navy,V(),.105,.019,.071);
      ball(navy,V(0,.025,.026),.059,.024,.14);
      ball(white,V(0,.046,.025),.058,.038,.137);
      ball(white,V(0,.069,.079),.054,.044,.077);
      box(teal,V(0,.077,.001),.108,.018,.024);
      box(coral,V(0,.055,.149),.073,.022,.011);
    });
    legs.push({s,thigh,calf,shoe});
    const sleeve = part(bike,V(),({shape,ball}) => {
      shape(coral,[[0,.079,.079],[.137,.073,.073],[.205,.063,.063]]);
      shape(amber,[[.136,.074,.074],[.175,.069,.069]]);
      shape(white,[[.176,.068,.068],[.189,.068,.068]]);
      shape(skin,[[.2,.054,.054],[.312,.044,.044]]);
      ball(skin,V(0,.31),.045);
    });
    const forearm = part(bike,V(),({shape,ball}) => {
      shape(skin,[[0,.043,.043],[.076,.046,.046],[.264,.031,.031]]);
      shape(blue,[[.226,.036,.036],[.262,.036,.036]]);
      ball(navy,V(0,.286),.047,.063,.046);
    });
    arms.push({s,sleeve,forearm});
  }

  function link(obj,a,b,length) {
    const d=b.clone().sub(a);
    obj.position.copy(a);
    obj.scale.y=d.length()/length;
    obj.quaternion.setFromUnitVectors(up,d.normalize());
  }
  function joint(a,b,l1,l2,bend) {
    const axis=b.clone().sub(a);
    const d=axis.length();
    axis.normalize();
    const along=(l1*l1-l2*l2+d*d)/(2*d);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    return a.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
  }
  let phase=1.13, time=0, waving=false, lift=0;
  function setMood(mood) {
    waving=mood==='wave';
  }
  function update(dt,speed,steer=0,lean=0) {
    time+=dt;
    lift+=((waving?1:0)-lift)*(1-Math.exp(-dt*8));
    const effort=Math.min(1,Math.abs(speed)*.45);
    phase=(phase+Math.sign(speed)*Math.min(11,Math.abs(speed)*1.5)*dt)%tau;
    rear.rotation.x=(rear.rotation.x-speed*dt/.35)%tau;
    front.rotation.x=rear.rotation.x;
    crank.rotation.x=-phase;
    pivot.rotation.y=-steer*.24;
    bike.rotation.z=-lean+.012*Math.sin(phase)*effort;
    torso.position.x=.013*Math.sin(phase)*effort;
    torso.position.y=1.083+.006*Math.cos(phase*2)*effort+.002*Math.sin(time*2.7);
    torso.rotation.set(-.745-.033*effort,.044*Math.cos(phase)*effort,-.028*Math.sin(phase)*effort);
    const bodyPoint=(x,y,z)=>V(x,y,z).applyQuaternion(torso.quaternion).add(torso.position);
    head.position.copy(bodyPoint(0,.736,.043));
    head.rotation.set(-.13+.012*Math.sin(time*2.5),-.32*steer,lean*.41);
    for(const {s,thigh,calf,shoe} of legs) {
      const hip=torso.position.clone().add(V(.099*s));
      shoe.position.copy(bb).add(V(s*.131,s*.17*Math.cos(phase),-s*.17*Math.sin(phase)));
      shoe.rotation.x=-.048+s*.167*Math.sin(phase-.6);
      const ankle=V(0,.099,.085).applyQuaternion(shoe.quaternion).add(shoe.position);
      const knee=joint(hip,ankle,.46,.462,V(.1*s,0,-1));
      link(thigh,hip,knee,.457);
      link(calf,knee,ankle,.462);
    }
    for(const {s,sleeve,forearm} of arms) {
      const shoulder=bodyPoint(s*.182,.475,0);
      const hand=grips[s>0?1:0].clone().applyQuaternion(pivot.quaternion).add(pivot.position);
      if(s>0&&lift>.001) hand.lerp(V(.495+.099*Math.sin(time*12),1.772,-.27),lift);
      const elbow=joint(shoulder,hand,.31,.286,V(s*.68,-1,.86));
      link(sleeve,shoulder,elbow,.31);
      link(forearm,elbow,hand,.286);
    }
  }
  update(0,0,0,0);
  return {group,update,setCargo,cargoPoint,setUpgrades,setMood};
}
