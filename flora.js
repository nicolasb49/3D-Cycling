import * as THREE from 'three';
import {plantMaterials} from './wind.js';

// Build each plant once. Its colored faces share one material, including
// the trunk, branches and leaves, so an entire grove draws as one batch.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const color = value => new THREE.Color(value);
const tau = 2 * Math.PI;

function plant(draw, random) {
  const positions = [], colors = [], pivots = [];
  function face(a, b, c, tint, pivot) {
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z);
      colors.push(tint.r, tint.g, tint.b);
      // Move flowers and leaf clusters about the ends of their own stems.
      const joint = pivot || p;
      pivots.push(joint.x, joint.y, joint.z);
    }
  }

  // A twisted, uneven series of rings gives each crown a distinct outline.
  function profile(rings, sides, palette, jitter = 0) {
    let previous;
    for (let j = 0; j < rings.length; j++) {
      const [x,y,z,r,twist = 0] = rings[j];
      const row = [];
      for (let i = 0; i < sides; i++) {
        const angle = tau * i / sides + twist;
        const radius = r * (1 + jitter * (random() - .5));
        row.push(V(x + radius * Math.cos(angle), y + r * jitter * (random() - .5), z + radius * Math.sin(angle)));
      }
      if (previous) {
        for (let i = 0; i < sides; i++) {
          const k = (i + 1) % sides;
          const tint = color(palette[j - 1]).multiplyScalar(.88 + .19 * random());
          if (rings[j - 1][3]) face(previous[i], row[i], previous[k], tint);
          if (r) face(previous[k], row[i], row[k], tint);
        }
      }
      previous = row;
    }
  }

  function branch(a, b, r, tip) {
    const axis = b.clone().sub(a).normalize();
    const u = V(-axis.z, 0, axis.x).normalize();
    const v = u.clone().cross(axis);
    let lo, hi;
    for (let i = 0; i <= 5; i++) {
      const d = u.clone().multiplyScalar(Math.cos(tau * i / 5)).addScaledVector(v, Math.sin(tau * i / 5));
      const p = a.clone().addScaledVector(d, r);
      const q = b.clone().addScaledVector(d, tip);
      if (i) {
        const bark = color(0x875238).multiplyScalar(.8 + .32 * random());
        face(lo, hi, p, bark);
        face(p, hi, q, bark);
      }
      lo = p;
      hi = q;
    }
  }

  // Irregular icosahedra with cooler undersides and sunlit upper facets.
  function clump(x, y, z, width, height, depth, shade, lighter) {
    const lower = color(shade), upper = color(lighter);
    const joint = V(x,y,z);
    const start = random() * tau;
    const ring = (dy, angle) => Array.from({length: 5}, (_,i) => {
      const t = start + angle + tau * i / 5;
      const radius = .84 + .2 * random();
      return V(x + radius * width * Math.cos(t), y + height * (dy + (random() - .5) * .28), z + radius * depth * Math.sin(t));
    });
    const low = ring(-.42, 0), high = ring(.42, Math.PI / 5);
    const blend = n => lower.clone().lerp(upper, n).multiplyScalar(.89 + .18 * random());
    const top = V(x + .09 * width, y + height, z);
    const bottom = V(x - .08 * width, y - height, z);
    for (let i = 0; i < 5; i++) {
      const k = (i + 1) % 5;
      face(bottom, low[i], low[k], blend(0), joint);
      face(low[i], high[i], low[k], blend(.18), joint);
      face(low[k], high[i], high[k], blend(.47), joint);
      face(high[i], top, high[k], blend(.94), joint);
    }
  }

  function blade(x, z, angle, height, reach, width, tint) {
    const dx = Math.cos(angle), dz = Math.sin(angle);
    face(V(x - dz * width,-.09,z + dx * width), V(x + dx * reach,height,z + dz * reach),
      V(x + dz * width,-.09,z - dx * width), color(tint));
  }

  draw({face, profile, branch, clump, blade, random});
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('windPivot', new THREE.Float32BufferAttribute(pivots, 3));
  geo.computeVertexNormals();
  return geo;
}

function broadleaf(palette) {
  return ({profile, branch, clump, random}) => {
    const [deep, base, mid, light] = palette;
    profile([[0,-.55,0,.57],[.04,.46,.02,.35],[-.1,2.25,.04,.26],[.18,4.9,-.08,.12]],
      7, [0x6a4230,0x965c37,0x78462f], .19);
    for (let i = 0; i < 4; i++) {
      const t = i * 2.4;
      const x = (1.4 + random() * .35) * Math.cos(t), z = 1.53 * Math.sin(t);
      const y = 3.97 + .41 * i;
      const elbow = V(x * .72, y - 1.24, z * .68);
      branch(V(-.06,1.79 + i * .48,0), elbow, .18, .115);
      branch(elbow,V(x,y,z), .128,.065);
      clump(x,y,z,1.54,1.19 + .52 * random(),1.42, i < 2 ? deep : base, i < 2 ? mid : light);
      if (i % 2 === 0) clump(x * 1.14,y + .02,z - .92,.88,.84,.83,base,mid);
    }
    clump(-.29,5.25,.03,2.1,1.68,1.95,base,mid);
    clump(.4,6.11,.02,1.54,1.4,1.56,mid,light);
  };
}

function cypress({profile}) {
  profile([[0,-.48,0,.2],[0,2.1,0,.12]],6,[0x805038]);
  profile([[0,.64,0,0],[0,1.24,0,.94],[.03,2.51,.02,1.06,.27],[-.08,4.55,.06,.83],
    [.09,6.26,.04,.48,.28],[.19,7.61,-.03,0]],8,
    [0x0b5749,0x0f7450,0x15945b,0x42ae56,0x79c541],.22);
}

function fir({profile}) {
  profile([[0,-.56,0,.29],[0,4.06,0,.11]],6,[0x765040]);
  const palette = [0x107957,0x108859,0x219b61,0x3bac58];
  for (let i = 0; i < 4; i++) {
    const y = 1.17 + i * 1.22;
    const r = 2.05 - i * .31;
    profile([[0,y,0,0],[0,y + .29,0,r,i * .43],[.06,y + 2.95,0,0]],10,[0x0c644e,palette[i]],.24);
  }
}

function shrub({clump}) {
  clump(0,.52,0,.99,.85,.85,0x167344,0x62be35);
  clump(.71,.34,.23,.7,.62,.65,0x25843a,0x96d736);
  clump(-.57,.34,.41,.76,.55,.69,0x167b41,0x62be35);
}

function grassTuft({blade, random}) {
  const lime = [0x61b526,0x459e32,0xc0e843,0x359339];
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    blade(.33 * random() * Math.cos(angle),.33 * random() * Math.sin(angle),angle,
      .13 + random() * .26, .08 + random() * .24, .047, lime[i % lime.length]);
  }
}

function wildflowers(palette) {
  return ({face, blade, random}) => {
    for (let i = 0; i < 6; i++) {
      const angle = 2.4 * i;
      const radius = Math.sqrt(i) * .27;
      const x = radius * Math.cos(angle), z = radius * Math.sin(angle);
      const bloom = V(x + .06, .34 + random() * .22, z);
      blade(x,z,angle,.24,.14,.059,0x349436);
      // Cross the two narrow stem faces to keep each bloom attached
      // even when riding past it side-on.
      face(V(x - .016,-.1,z - .014),bloom,V(x + .016,-.1,z + .014),color(0x277931));
      face(V(x + .014,-.1,z - .016),bloom,V(x - .014,-.1,z + .016),color(0x338e39));
      const petals = color(palette[i % palette.length]);
      const heart = color(0xffad00);
      const tilt = .32 + random() * .63;
      const point = (t, r, h) => V(Math.cos(t) * r,h,Math.sin(t) * r)
        .applyAxisAngle(V(1,0,0),tilt).applyAxisAngle(V(0,1,0),angle).add(bloom);
      for (let j = 0; j < 5; j++) {
        const a = j * tau / 5, b = (j + 1) * tau / 5;
        const p = point(a,.069,0), q = point(b,.069,0), tip = point((a+b)/2,.14,.042);
        face(p, q, tip, petals, bloom);
        face(bloom, q, p, heart, bloom);
      }
    }
  };
}

export function createFlora(scene, random) {
  const trees = plantMaterials(scene,'tree');
  const shrubs = plantMaterials(scene,'shrub');
  const herbs = plantMaterials(scene,'herb');
  const rocks = {material:new THREE.MeshLambertMaterial({vertexColors:true})};
  const materials = [trees, trees, trees, trees, shrubs, rocks, herbs, herbs, herbs];
  const models = [
    broadleaf([0x0b754a,0x118649,0x39ac42,0x80ce36]), cypress, fir,
    broadleaf([0xca3d69,0xf66587,0xff9f9e,0xffd0c0]),
    shrub, ({clump}) => clump(0,.24,0,1,.71,.83,0x67696e,0xc8c6b5),
    grassTuft, wildflowers([0xfffaf3,0xffda23,0xffffff]),
    wildflowers([0xff4a3c,0xff6d21,0xff4b76])
  ].map(draw => plant(draw, random));
  const groups = new Map();
  const temp = new THREE.Object3D();
  function place(id, x, y, z, scale) {
    const near = id >= 6;
    const cell = near ? 64 : 200;
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    const key = [near,cx,cz].join('/');
    if (!groups.has(key)) {
      groups.set(key,{near, x:(cx+.5)*cell, z:(cz+.5)*cell, batches:new Map()});
    }
    const group = groups.get(key);
    if (!group.batches.has(id)) group.batches.set(id,[]);
    temp.position.set(x - group.x, y, z - group.z);
    temp.rotation.y = random() * tau;
    temp.scale.set(scale, scale * (.86 + random() * .27), scale * (.87 + random() * .26));
    temp.updateMatrix();
    const tint = new THREE.Color(.76 + random() * .47, .83 + random() * .24, .78 + random() * .38);
    group.batches.get(id).push({matrix:temp.matrix.clone(),tint});
  }
  function finish() {
    for (const {near,x,z,batches} of groups.values()) {
      const patch = new THREE.Group();
      for (const [id,items] of batches) {
        const {material, depth} = materials[id];
        const mesh = new THREE.InstancedMesh(models[id],material,items.length);
        mesh.castShadow = id !== 6;
        mesh.customDepthMaterial = depth;
        mesh.receiveShadow = true;
        items.forEach(({matrix,tint},index) => {
          mesh.setMatrixAt(index,matrix);
          mesh.setColorAt(index,tint);
        });
        patch.add(mesh);
      }
      const lod = new THREE.LOD();
      lod.position.set(x,0,z);
      lod.addLevel(patch,0);
      lod.addLevel(new THREE.Group(),near ? 138 : 500);
      scene.add(lod);
    }
    groups.clear();
  }
  return {
    tree: (x,y,z,scale = 1,type = 0) => place(type,x,y,z,scale),
    bush: (x,y,z,scale = 1) => place(4,x,y,z,scale),
    rock: (x,y,z,scale = 1) => place(5,x,y,z,scale),
    grass: (x,y,z,scale = 1) => place(6,x,y,z,scale),
    flowers: (x,y,z,scale = 1) => place(random() < .66 ? 7 : 8,x,y,z,scale),
    finish
  };
}
