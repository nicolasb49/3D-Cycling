import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const pi = Math.PI;
const cream = 0xfff3cf, wood = 0x75392e, shadow = 0x422c39, glass = 0x285069;
const stone = 0xba9580, gold = 0xffbf39, red = 0xde3c29;
const unitBox = new THREE.BoxGeometry().toNonIndexed();
const bud = new THREE.IcosahedronGeometry(1, 0);

// Bake all details in local coordinates so each building needs just one draw.
function masonry(material) {
  let frame = new THREE.Matrix4();
  const parts = [];
  function at(x, y, z, yaw, pitch, roll, draw) {
    const parent = frame;
    const local = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
    frame = parent.clone().multiply(local.setPosition(x, y, z));
    draw();
    frame = parent;
  }
  function paint(geometry, tint, x, y, z) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.translate(x, y, z).applyMatrix4(frame);
    const color = new THREE.Color(tint);
    const data = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) color.toArray(data, i);
    g.setAttribute('color', new THREE.BufferAttribute(data, 3));
    parts.push(g);
  }
  function box(color, x, y, z, w, h, d) {
    paint(unitBox.clone().scale(w, h, d), color, x, y, z);
  }
  function bloom(color, x, y, z, w, h, d) {
    paint(bud.clone().scale(w, h, d), color, x, y, z);
  }
  function cylinder(color, y, top, bottom, height, sides = 16) {
    paint(new THREE.CylinderGeometry(top, bottom, height, sides, 1, false, -pi / sides), color, 0, y, 0);
  }
  function beam(color, x1, y1, x2, y2, z, width, depth) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    at((x1+x2)/2, (y1+y2)/2, z, 0, 0, Math.atan2(y2-y1, x2-x1),
      () => box(color, 0, 0, 0, length, width, depth));
  }
  function roof(points, depth, wall, tile, trim, seam) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x,y)));
    paint(new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled:false}), wall, 0, 0, -depth/2);
    for (let i = 1; i < points.length; i++) {
      const [x,y] = points[i-1], [xx,yy] = points[i];
      const slope = Math.atan2(yy-y, xx-x), len = Math.hypot(xx-x, yy-y);
      at((x+xx)/2, (y+yy)/2, 0, 0, 0, slope, () => {
        box(tile, 0, .13, 0, len+.17, .27, depth+.94);
        for (const sign of [-1,1]) box(trim, 0,.01,sign*(depth/2+.48),len+.18,.22,.11);
        for (let j = -len/2+.17; j < len/2; j += .55)
          box(seam, j, .27, 0, .065, .04, depth+.93);
      });
    }
  }
  function finish() {
    const g = mergeGeometries(parts);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  return {at, box, bloom, beam, cylinder, roof, finish};
}

function makeCottage(material, variant) {
  const [plaster, tile, ridge, shutter, accent] = [
    [0xffe6b6, 0xdc4225, 0xfa6530, 0x008075, 0x00ac96],
    [0xfff7dc, 0xf36c3d, 0xfe9854, 0x205d92, 0x3086b6],
    [0xffcf77, 0x426486, 0x5883a5, 0xb43235, 0xdd4239],
    [0xffddbe, 0xc6332a, 0xf84a28, 0x386047, 0x609643]
  ][variant];
  const {at, box, bloom, roof, finish} = masonry(material);
  box(stone,0,-.55,0,7.14,1.9,6.14);
  box(plaster,0,1.97,0,7,3.2,6);
  roof([[-3.97,3.32],[0,6],[3.97,3.32]],6,plaster,tile,cream,ridge);
  box(ridge,0,6.23,0,.32,.23,7.05);
  for (const sign of [-1,1]) {
    box(wood,3.87*sign,3.29,0,.19,.16,6.97);
    for (const end of [-1,1]) box(cream,3.46*sign,1.91,end*2.96,.21,3.17,.21);
  }
  const flue = variant % 2 ? 1.99 : -1.99;
  box(0xc46045,flue,5.34,-1.47,.66,2.1,.7);
  box(cream,flue,6.24,-1.47,.75,.19,.8);
  box(wood,flue,6.39,-1.47,.87,.15,.9);
  function windowBox(x,y,flowers) {
    box(cream,x,y,.04,1.09,1.43,.14);
    box(glass,x,y,.12,.87,1.21,.06);
    box(0x5ba0b7,x,y+.31,.154,.83,.5,.015);
    box(cream,x,y,.17,.065,1.23,.04);
    box(cream,x,y+.01,.17,.89,.074,.04);
    box(cream,x,y-.7,.15,1.24,.12,.34);
    for (const side of [-1,1]) {
      const sx = x+side*.79;
      box(shutter,sx,y,.054,.4,1.39,.12);
      for (const band of [-.47,.47]) box(accent,sx,y+band,.123,.4,.12,.06);
    }
    if (!flowers) return;
    box(0xb75637,x,y-.72,.37,1.37,.28,.34);
    box(0xe9784d,x,y-.61,.37,1.43,.11,.4);
    for (let i = 0; i < 6; i++) {
      const sx = x-.56+i*.22;
      bloom(i%2 ? 0x57831e : 0x69af26,sx,y-.5,.36,.25,.23,.26);
      bloom([0xff3060,gold,0xfffcdd][i%3],sx,y-.38+.052*Math.sin(i*4),.48,.13,.14,.12);
    }
  }
  for (let i = 0; i < 4; i++) {
    at(0,0,0,i*pi/2,0,0,() => at(0,0,i%2 ? 3.5 : 3,0,0,0,() => {
      for (const s of [-1,1]) windowBox(s*(i%2 ? 1.49 : 2.1),1.93,i !== 2);
      if (i%2 === 0) windowBox(0,4.29,false);
    }));
  }
  at(0,0,3,0,0,0,() => {
    box(wood,0,1.47,.08,1.61,2.54,.18);
    box(shutter,0,1.43,.21,1.32,2.35,.13);
    box(accent,0,1.02,.29,1.06,1.1,.055);
    box(cream,0,2.06,.29,1.02,.74,.05);
    box(glass,0,2.06,.33,.84,.57,.04);
    box(cream,0,2.06,.36,.08,.6,.05);
    bloom(gold,.49,1.38,.38,.105,.105,.105);
    box(stone,0,-.41,.63,2.25,1.2,1.41);
    box(cream,0,.28,.38,1.93,.19,.85);
    at(0,2.94,.37,0,.25,0,() => box(tile,0,0,0,2.06,.2,1.1));
    for (const s of [-1,1]) box(wood,.79*s,2.72,.29,.12,.16,.63);
  });
  return finish();
}

function makeBarn(material) {
  const {at,box,beam,roof,cylinder,finish} = masonry(material);
  const siding = 0xc93628, boards = 0xe84d32, slate = 0x2a455b;
  box(stone,0,-.65,0,10.15,1.85,9.15);
  box(siding,0,2,0,10,3.8,9);
  roof([[-5.28,3.36],[-3.54,6.5],[0,7.8],[3.54,6.5],[5.28,3.36]],
    9,siding,slate,cream,0x405e71);
  for (let i = 0; i < 4; i++) {
    at(0,0,0,i*pi/2,0,0,() => at(0,0,i%2 ? 5 : 4.5,0,0,0,() => {
      const size = i%2 ? 4.5 : 5;
      for (let x = .22; x < size; x += .44) {
        const h = i%2 ? 3.44 : Math.min(7.5-x*.38, 3.3+(5.28-x)*1.8);
        for (const sign of [-1,1]) box(boards,x*sign,.25+h/2,.016,.06,h,.06);
      }
      for (const sign of [-1,1]) box(cream,sign*(size-.09),2,.05,.22,3.64,.13);
      if (i%2) {
        for (const x of [-2.84,0,2.84]) {
          box(cream,x,2.3,.07,1.78,1.58,.15);
          box(glass,x,2.3,.17,1.52,1.3,.08);
          box(cream,x,2.3,.24,.1,1.37,.09);
          box(cream,x,2.3,.24,1.55,.09,.09);
        }
        return;
      }
      box(cream,0,4,.09,9.85,.21,.17);
      box(cream,0,5.43,.12,2.18,1.95,.18);
      box(glass,0,5.43,.23,1.89,1.69,.13);
      box(cream,0,5.43,.33,.11,1.85,.12);
      box(cream,0,5.43,.33,1.99,.11,.12);
      box(shadow,0,1.98,.14,5.03,4.07,.23);
      box(cream,0,3.83,.24,5.48,.21,.24);
      for (const side of [-1,1]) {
        box(cream,side*2.53,1.84,.22,.22,3.89,.25);
        box(siding,side*1.22,1.83,.26,2.31,3.69,.15);
        for (const end of [-1,1])
          beam(cream,side*.14,1.97+end*1.69,side*2.41,1.97-end*1.69,.38,.16,.1);
      }
      box(cream,0,1.79,.4,.18,3.85,.11);
    }));
  }
  box(cream,0,8.48,0,1.65,1.89,1.65);
  for (let i=0;i<4;i++) at(0,8.61,0,i*pi/2,0,0,() => {
    box(slate,0,0,.83,1.24,.84,.05);
    for (let y=-.26;y<.33;y+=.26) box(0x6a8291,0,y,.87,1.25,.087,.07);
  });
  cylinder(slate,9.83,.01,1.67,1.18,4);
  cylinder(gold,10.54,.06,.12,.54,8);
  return finish();
}

function makeWindmill(material) {
  const tower = masonry(material);
  const {at,box,cylinder,finish} = tower;
  const plaster = 0xfff6dd;
  cylinder(stone,-.27,4.04,4.34,2.73);
  cylinder(plaster,7.07,2.16,4,12.55);
  cylinder(wood,13.21,2.64,2.61,.39);
  cylinder(0xbe3325,13.88,2.05,2.88,1.06);
  cylinder(0xf04a27,14.95,.71,2.05,1.08);
  cylinder(0xfd7e36,15.61,.18,.72,.26);
  cylinder(gold,15.96,.07,.17,.52,8);
  cylinder(wood,4.46,4.87,4.85,.3);
  cylinder(cream,4.59,4.88,4.87,.11);
  for (let i=0; i<16; i++) {
    at(0,0,0,i*pi/8,0,0,() => {
      at(0,3.8,4.05,0,.72,0,() => box(wood,0,0,0,.19,1.69,.19));
      box(wood,0,5.11,4.68,.105,1.09,.105);
      box(wood,.88,5.11,4.68,.105,1.09,.105);
      for (const y of [5.06,5.64]) box(wood,0,y,4.68,1.91,.115,.12);
      if (i%2 === 1) return;
      for (const y of [2.41,6.82,10.44]) {
        if (i === 0 && y > 10) continue;
        const door = i%8 === 0 && y<3;
        const h = door ? 3.04 : 1.69;
        const w = door ? 1.48 : 1;
        const cy = door ? 1.56 : y;
        const r = (4-(cy-.795)*1.84/12.55)*Math.cos(pi/16);
        at(0,cy,r,0,-.145,0,() => {
          box(wood,0,0,0,w,h,.28);
          box(door ? 0x05857a : glass,0,0,.17,w-.2,h-.23,.11);
          if (!door) {
            box(cream,0,0,.24,.075,h-.14,.07);
            box(cream,0,.14,.24,w-.12,.086,.07);
          }
          box(red,0,h/2,.13,w+.22,.15,.46);
          box(wood,0,-h/2,.12,w+.14,.12,.41);
        });
      }
    });
  }
  // The shaft tips up so the bottom of each sail clears the gallery.
  const tilt = .16;
  at(0,11.9,2.98,0,pi/2-tilt,0,() => cylinder(shadow,0,.48,.51,2.22));
  const mill = new THREE.Group();
  mill.add(finish());
  const rotor = masonry(material);
  for (let i=0;i<4;i++) rotor.at(0,0,0,0,0,i*pi/2,() => {
    // A linen panel on one side and open lattice on the trailing edge.
    rotor.box(0xfff2d2,.47,5.06,0,.94,5.99,.085);
    rotor.box(red,.47,7.69,.06,.94,.71,.075);
    rotor.box(red,.47,2.32,.06,.94,.51,.075);
    rotor.box(wood,0,4.08,.14,.24,8.28,.26);
    rotor.box(wood,.95,5.04,.11,.086,6.2,.12);
    rotor.box(wood,-.78,5.04,.11,.1,6.2,.12);
    for (let j=0;j<=10;j++)
      rotor.box(wood,-.39,2+j*.608,.11,.79,.087,.12);
    rotor.box(wood,.08,8.08,.13,1.88,.12,.17);
  });
  rotor.at(0,0,0,0,pi/2,0,() => {
    rotor.cylinder(shadow,.21,.69,.69,.57,12);
    rotor.cylinder(red,.53,.58,.61,.19,12);
    rotor.cylinder(gold,.65,.26,.34,.23,12);
  });
  const sails = rotor.finish();
  sails.position.set(0,12.06,3.98);
  sails.rotation.x = -tilt;
  sails.name = 'sails';
  mill.add(sails);
  return mill;
}

export function createLandmarks() {
  const material = new THREE.MeshLambertMaterial({vertexColors:true});
  const glow={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.windowLight=glow;
    shader.fragmentShader='uniform float windowLight;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float glassMask=step(min(distance(diffuseColor.rgb,vec3(.02122,.08022,.14126)),
                          distance(diffuseColor.rgb,vec3(.10462,.35153,.47353))),.004);
        totalEmissiveRadiance+=vec3(1.6,.68,.125)*windowLight*glassMask;
      `);
  };
  const cottages = [], rotors = [];
  let barn, mill;
  function house(mesh) {
    const result = new THREE.Group();
    result.add(mesh.clone());
    return result;
  }
  return {
    cottage(variant = 0) {
      const style = Math.abs(Math.floor(variant)) % 4;
      cottages[style] ??= makeCottage(material,style);
      return house(cottages[style]);
    },
    barn() {
      barn ??= makeBarn(material);
      return house(barn);
    },
    windmill() {
      mill ??= makeWindmill(material);
      const result = mill.clone();
      const sails = result.getObjectByName('sails');
      sails.rotation.z = .64 + rotors.length*.83;
      rotors.push(sails);
      return result;
    },
    update(dt,weather,wind) {
      glow.value=weather.night+.42*weather.dusk;
      for (const rotor of rotors) {
        const {x,z}=rotor.parent.position;
        const gust=wind.sample(x,z).strength;
        const velocity=rotor.userData.speed??.38;
        rotor.userData.speed=THREE.MathUtils.damp(velocity,.16+gust*.56,.78,dt);
        rotor.rotation.z-=dt*rotor.userData.speed;
      }
    }
  };
}
