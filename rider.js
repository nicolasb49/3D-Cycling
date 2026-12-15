import * as THREE from 'three';

// All measurements are in metres. +Z points toward the rear wheel.
const V = (x=0, y=0, z=0) => new THREE.Vector3(x, y, z);
const up = V(0, 1, 0), tau = Math.PI * 2;
const navy = 0x17203d, blue = 0x293861, tire = 0x171b2b, white = 0xfff9df,
      coral = 0xff442a, red = 0xcb2431, amber = 0xffaa13, yellow = 0xffdb14,
      aqua = 0x09d9d4, teal = 0x007e89, silver = 0xa2b4c0, skin = 0xb9663b,
      hair = 0x3c2032;

// Batch the different colored details of each rigid moving part into one draw call.
function part(parent, pos, build) {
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
  function shape(c, sections, count=16) {
    const p = [], index = [];
    for (let j=0; j<sections.length; j++) {
      const [y,rx,rz,z=0] = sections[j];
      for (let i=0; i<count; i++) {
        const a = i*tau/count;
        p.push(rx*Math.cos(a),y,z+rz*Math.sin(a));
        const l = j*count+i, r = j*count+(i+1)%count;
        if (j) index.push(l-count,l,r, l-count,r,r-count);
      }
    }
    const last = p.length/3-count;
    for (let i=1;i<count-1;i++) index.push(0,i,i+1,last,last+i+1,last+i);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    mesh(geo,c,V());
  }
  build({ball,box,rod,ring,shape});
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

function buildWheel(parent, z) {
  return part(parent, V(0,.35,z), ({ring,rod}) => {
    ring(tire,V(),.321,.029);
    ring(blue,V(),.291,.013);
    for (const s of [-1,1]) {
      ring(0xd38c4c,V(.024*s),.311,.005);
      ring(white,V(.013*s),.295,.002);
    }
    rod(navy,V(-.068),V(.068),.027);
    for (let i=0;i<20;i++) {
      const a=i/20*tau;
      rod(0x708094,V(i%2?.043:-.043,0,0),V(0,.285*Math.sin(a),.285*Math.cos(a)),.0018,.0018,4);
    }
    rod(silver,V(0,.262),V(0,.287),.004);
  });
}

export function createRider() {
  const group = new THREE.Group();
  const bike = new THREE.Group();
  group.add(bike);
  const pivot = new THREE.Group();
  pivot.position.set(0,0,-.535);
  bike.add(pivot);
  const rear = buildWheel(bike,.535);
  const front = buildWheel(pivot,0);
  const bb = V(0,.296,.057), seat = V(0,.804,.19), stem = V(0,.82,-.37);
  part(bike,V(),({rod,ball,ring,box}) => {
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
      rod(teal,hub,V(.017*s,.78,.185),.014,.016);
      rod(aqua,hub,V(.028*s,.296,.057),.015,.02);
      rod(silver,hub,V(.077*s,.35,.535),.015);
    }
    // Crankset, chain, rear sprocket and bottle.
    rod(navy,V(-.088,.296,.057),V(.088,.296,.057),.038);
    ring(navy,V(.067,.296,.057),.093,.011,28);
    ring(silver,V(.067,.296,.057),.102,.003,28);
    rod(blue,V(.033,.35,.535),V(.057,.35,.535),.06,.04,20);
    rod(tire,V(.068,.396,.057),V(.054,.397,.535),.006);
    rod(tire,V(.068,.195,.057),V(.054,.306,.535),.006);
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
      rod(aqua,V(.058*s,.35,0),V(.047*s,.726,.132),.016,.031);
      rod(aqua,V(.047*s,.726,.132),V(0,.744,.135),.03);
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
  const crank = part(bike,bb,({rod}) => {
    for(let i=0; i<5; i++) {
      const a=i*tau/5;
      rod(navy,V(.068),V(.068,.09*Math.cos(a),.09*Math.sin(a)),.012,.009);
    }
    for (const s of [-1,1]) {
      rod(tire,V(.084*s),V(.084*s,.17*s),.019,.015);
      rod(silver,V(.084*s,.17*s),V(.132*s,.17*s),.01);
    }
  });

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
  let phase=1.13, time=0;
  function update(dt,speed,steer=0,lean=0) {
    time+=dt;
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
      const elbow=joint(shoulder,hand,.31,.286,V(s*.68,-1,.86));
      link(sleeve,shoulder,elbow,.31);
      link(forearm,elbow,hand,.286);
    }
  }
  update(0,0,0,0);
  return {group,update};
}
