import * as THREE from 'three';

// The scene's color and shadow passes share these uniforms. A second world
// can use its own clock without duplicating uniforms across every grove.
const worlds = new WeakMap();
function windUniforms(scene) {
  if (!worlds.has(scene)) {
    worlds.set(scene, {
      windTime: {value: 0},
      windPhase: {value: new THREE.Vector4(0,-1.43,.82,0)},
      wheelTrail: {value: new THREE.Vector4()}
    });
  }
  return worlds.get(scene);
}

// Three overlapping fronts travel across the valley at about 4–5 m/s.
// A longer crosswind changes their heading. Keep sample() below in sync.
const field = `
uniform float windTime;
uniform vec4 windPhase;
uniform vec4 wheelTrail;
#ifndef MEADOW
  attribute vec3 windPivot;
#endif
vec3 breezeAt(vec2 p) {
  vec4 waves = sin(windPhase - p.x * vec4(.072,.186,.43,.037)
                             - p.y * vec4(-.022,-.032,-.19,.024));
  float gust = smoothstep(-.78,.78,dot(waves.xyz,vec3(.51,.31,.18)));
  vec2 heading = normalize(vec2(1.,-.28 + .16*waves.w + .065*waves.y));
  return vec3(heading,gust);
}
`;

// Branch attachment points have a slower, height-dependent response.
// The extra rotation and flutter act on each crown around its own joint.
const wood = `
  vec3 joint = mat3(instanceMatrix) * windPivot;
  vec3 limb = mat3(instanceMatrix) * (position - windPivot);
  float treeScale = instanceMatrix[1].y;
  float treePhase = dot(root,vec2(.55,.32)) + instanceMatrix[0].x;
  float sway = sin(treePhase + windTime * (2.74 - .64 * treeScale));
  float branch = sin(treePhase - dot(joint, vec3(1.34,.38,-.55)) + 3.93 * windTime);
  float flutter = sin(dot(position,vec3(3.84,4.23,1.51)) - treePhase - 10.1 * windTime);
  float height = max(0.,joint.y);
  float pressure = .23 + .77 * gust;
  #ifdef SHRUB
    float flex = .064 + .074 * pressure;
    float turn = flex * (.60 + .54 * branch);
    float leaf = .014;
  #else
    float flex = smoothstep(.3,8.,windPivot.y);
    float turn = flex * (.07*pressure + .021*sway + .015*branch);
    float leaf = .009;
  #endif
  vec2 bend = dir * turn + crosswind * (.017 * sway + .012 * branch) * flex;
  bend *= .52 + .66 * pressure;
  vec3 offset;
  offset.xz = bend * height + limb.y * (bend + dir * (.044 * pressure * branch));
  offset.y = -dot(joint.xz,bend) - .5 * height * dot(bend,bend);
  offset.y -= dot(limb.xz,bend + dir * (.044 * pressure * branch));
  offset += limb * leaf * pressure * flutter;
`;

// Narrow fast ripples riding on the large fronts give the meadow a
// travelling sheen. Preserve stem length as the tips lean downwind.
const soft = `
  #ifdef MEADOW
    vec3 joint = mat3(instanceMatrix) * position;
    vec3 limb = vec3(0.);
  #else
    vec3 joint = mat3(instanceMatrix) * windPivot;
    vec3 limb = mat3(instanceMatrix) * (position - windPivot);
  #endif
  float height = max(0.,joint.y);
  float ripple = sin(windTime * 5.84 - dot(root + joint.xz,vec2(1.27,-.62)));
  float flutter = sin(windTime * 10.4 - dot(root + joint.xz,vec2(3.5,1.16)));
  float pressure = .18 + .82 * gust;
  vec2 bend = dir * (.38 + .18*ripple + .085*flutter) + crosswind * (.13 * flutter);
  bend *= pressure;
  // Distance to the fading segment between the wheels and their wake.
  vec2 track = wheelTrail.zw - wheelTrail.xy;
  vec2 away = root - wheelTrail.xy;
  float trail = clamp(dot(away,track) / max(.001,dot(track,track)),0.,1.);
  away -= trail * track;
  float pressed = (1. - smoothstep(.12,.62,length(away))) * (1. - .82 * trail);
  bend = mix(bend,away * inversesqrt(.015 + dot(away,away)) * .78,pressed);
  float drop = max(.56 * dot(bend,bend),.86 * pressed);
  vec3 offset = vec3(bend.x,-drop,bend.y) * height;
  offset.xz += limb.y * bend;
  offset.y -= dot(bend,limb.xz);

  #ifdef MEADOW
    // Close blades taper away first. Sparse clumps continue toward the
    // horizon. Changing tile density then happens entirely out of sight.
    float distanceFromBike = length(root - wheelTrail.xy);
    float fade = gl_InstanceID < SPARSE_COUNT
      ? smoothstep(25.,39.,distanceFromBike)
      : smoothstep(12.,19.,distanceFromBike);
    offset.y -= fade * (height * (1. - drop) + .13);
    offset.xz *= 1. - fade;
    #ifdef LAMBERT
      vColor.rgb *= 1.03 + pressure * (.14 + .22 * ripple + .04 * flutter);
    #endif
  #endif
`;

// Every plant is rotated and scaled independently. Compute motion in
// world axes, then project it back into the instance's local basis.
const deformation = `
  vec2 root = modelMatrix[3].xz + instanceMatrix[3].xz;
  vec3 wind = breezeAt(root);
  vec2 dir = wind.xy;
  vec2 crosswind = vec2(-dir.y,dir.x);
  float gust = wind.z;
  #ifdef WOODY
    ${wood}
  #else
    ${soft}
  #endif
  vec2 axisX = instanceMatrix[0].xz;
  vec2 axisZ = instanceMatrix[2].xz;
  transformed.x += dot(offset.xz,axisX)/dot(axisX,axisX);
  transformed.y += offset.y/instanceMatrix[1].y;
  transformed.z += dot(offset.xz,axisZ)/dot(axisZ,axisZ);
`;

const tileSize = 10;
const denseCount = 330, sparseCount = 80;
const tileRadius = 4;
const gridSize = tileRadius * 2 + 1;

export function plantMaterials(scene, kind) {
  const woody = kind === 'tree' || kind === 'shrub';
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true, flatShading: woody,
    side: woody ? THREE.FrontSide : THREE.DoubleSide
  });
  const depth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking});
  const uniforms = windUniforms(scene);
  for (const shaderMaterial of [material, depth]) {
    const flags = shaderMaterial.defines = {...shaderMaterial.defines};
    if (woody) flags.WOODY = 1;
    if (kind === 'shrub') flags.SHRUB = 1;
    if (kind === 'meadow') {
      flags.MEADOW = 1;
      flags.SPARSE_COUNT = sparseCount;
    }
    shaderMaterial.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = field + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n' + deformation
      );
    };
  }
  return {material, depth};
}

function blades() {
  const vertices = [], colors = [];
  const root = new THREE.Color(0x54a335);
  const tips = [0xbdea46,0x9fe953,0xd3f16e,0x92df48,0xb4e856,0x98df39];
  for (let i=0; i<tips.length; i++) {
    const a = i * 2.4;
    const x = Math.cos(a), z = Math.sin(a);
    const spread = .043 + .012*i;
    const width = .035 + .004*(i%3);
    const reach = spread + .05 + i*.019;
    vertices.push(
      x*spread - z*width, -.077, z*spread + x*width,
      x*reach, .355 - .027*i, z*reach,
      x*spread + z*width, -.077, z*spread - x*width
    );
    colors.push(...root.toArray(),...new THREE.Color(tips[i]).toArray(),...root.toArray());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

// A moving grid recycles whole tiles as the rider crosses their boundaries.
// Seeding by tile coordinates makes the same tufts grow on every return.
function meadow(scene, elevation, toRoad) {
  const geometry = blades();
  const {material} = plantMaterials(scene, 'meadow');
  const tiles = [];
  for (let i=0; i<gridSize*gridSize; i++) {
    const tile = new THREE.InstancedMesh(geometry,material,denseCount);
    tile.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    tile.receiveShadow = true;
    tile.name = 'Meadow grass';
    tile.visible = false;
    tiles.push(tile);
    scene.add(tile);
  }
  const dummy = new THREE.Object3D();
  const shade = new THREE.Color();
  function grow(tile,ix,iz) {
    tile.position.set(ix*tileSize,0,iz*tileSize);
    let seed = Math.imul(ix,73856093) ^ Math.imul(iz,19349663) ^ 0x325ee91;
    const next = () => {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let count = 0;
    for (let i=0; i<denseCount; i++) {
      const px = next()*tileSize, pz = next()*tileSize;
      const x = px + tile.position.x, z = pz + tile.position.z;
      const y = elevation(x,z);
      if (y < .67 || toRoad(x,z) < 3.08) continue;
      const lush = .50 + .28*Math.sin(.82*x+.35*z) + .22*Math.cos(.57*z-.36*x);
      const size = .47 + .53*next() + .43*lush;
      dummy.position.set(px,y,pz);
      dummy.rotation.y = Math.PI*2*next();
      dummy.scale.set(size,size * (.72 + .4*next()),size);
      dummy.updateMatrix();
      tile.setMatrixAt(count,dummy.matrix);
      shade.setRGB(.88 + .35*next(),.91 + .14*next(),.77 + .46*next());
      tile.setColorAt(count++,shade);
    }
    tile.visible = count > 0;
    tile.count = tile.userData.total = count;
    if (count) {
      tile.instanceMatrix.needsUpdate = tile.instanceColor.needsUpdate = true;
      tile.computeBoundingSphere();
      tile.boundingSphere.radius += .4;
    }
  }

  let centerX, centerZ;
  return (x,z) => {
    const cx = Math.floor(x/tileSize), cz = Math.floor(z/tileSize);
    if (cx === centerX && cz === centerZ) return;
    centerX = cx;
    centerZ = cz;
    for (let i=-tileRadius; i<=tileRadius; i++) {
      for (let j=-tileRadius; j<=tileRadius; j++) {
        const ix = cx+i, iz = cz+j;
        const row = THREE.MathUtils.euclideanModulo(ix,gridSize);
        const col = THREE.MathUtils.euclideanModulo(iz,gridSize);
        const tile = tiles[row*gridSize+col];
        if (tile.userData.total === undefined ||
            tile.position.x !== ix*tileSize || tile.position.z !== iz*tileSize) {
          grow(tile,ix,iz);
        }
        const dense = Math.abs(i)<=2 && Math.abs(j)<=2;
        tile.count = Math.min(dense ? denseCount : sparseCount,tile.userData.total);
      }
    }
  };
}

export function createWind(scene,elevation,toRoad) {
  const {windTime,windPhase,wheelTrail} = windUniforms(scene);
  const updateMeadow = meadow(scene,elevation,toRoad);
  const phase = windPhase.value;
  const trail = wheelTrail.value;
  function update(dt,x,z) {
    windTime.value += dt;
    const t = windTime.value;
    phase.set(.34*t, .84*t - 1.43, 2.1*t + .82, .132*t);
    if (Math.hypot(trail.x-x,trail.y-z)>3) trail.set(x,z,x,z);
    const lag = 1 - Math.exp(-dt*3.1);
    trail.set(x,z,trail.z + lag*(x-trail.z),trail.w + lag*(z-trail.w));
    updateMeadow(x,z);
  }
  function sample(x,z) {
    const broad = Math.sin(phase.x - .072*x + .022*z);
    const mid = Math.sin(phase.y - .186*x + .032*z);
    const fine = Math.sin(phase.z - .43*x + .19*z);
    const veer = Math.sin(phase.w - .037*x - .024*z);
    const strength = THREE.MathUtils.smoothstep(.51*broad+.31*mid+.18*fine,-.78,.78);
    const slope = -.28 + .16*veer + .065*mid;
    const speedX = (1.5 + 4.5*strength)/Math.sqrt(1+slope*slope);
    return {x:speedX,z:slope*speedX,strength};
  }
  return {update,sample};
}
