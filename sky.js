import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const {sin, cos, abs, min, max, PI} = Math;
const tau = PI * 2, piQuarter = PI/4;
const vector = (x,y,z) => new T.Vector3(x,y,z);

function dome() {
  const mesh = new T.Mesh(new T.SphereGeometry(1140, 48, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      horizon: {value:new T.Color(0xe4f8ff)},
      sky: {value:new T.Color(0x26b5ff)},
      zenith: {value:new T.Color(0x1374ea)}
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 horizon, sky, zenith;
      varying vec3 direction;
      void main() {
        float up = max(0.0,normalize(direction).y);
        vec3 col = mix(horizon, sky, smoothstep(0.0,0.39,up));
        col = mix(col, zenith, smoothstep(0.24,0.95,up));
        gl_FragColor = vec4(col,1.0);
        #include <colorspace_fragment>
      }
    `
  }));
  mesh.renderOrder = -10;
  return mesh;
}

// Each band has a continuous skyline. The second row traces a broken snowline.
function mountains(random, layer) {
  const radius = [979,858,752][layer];
  const count = [224,176,144][layer];
  const rock = [0x6199d1,0x459fae,0x519f84][layer];
  const high = [0xa1c6ed,0x85d4d5,0xa0d394][layer];
  const haze = new T.Color(0xabe3f4);
  const sun = vector(-.7,.74,.5).normalize();
  const columns = [];
  const positions = [], colors = [];
  for(let i=0;i<count;i++) {
    const a = i*tau/count;
    const h = [
      .266-.105*abs(sin(8*a+1.31))+.030*cos(5*a+1)-.047*abs(sin(21*a-.13)),
      .156+.030*cos(8*a-1.6)+.019*sin(18*a)-.045*abs(sin(15*a-.2)),
      .071+.034*cos(6*a-2.1)+.018*sin(12*a+2)+.009*cos(24*a)
    ][layer]+(random()-.5)*[.035,.023,.009][layer];
    const snow = layer ? h : min(h, .166+.014*cos(13*a)+.034*random());
    const ridge = .013*sin(30*a)+.025*random();
    const points = [h, snow, snow*.69, snow*.39, -.015];
    columns.push(points.map((y,j)=>{
      const r = radius*(1+ridge-(h-y)*.57);
      const angle = a + (random()-.5)*.02 + y*.19;
      return vector(r*sin(angle), radius*y, -r*cos(angle));
    }));
    if(h===snow) columns[i][1] = columns[i][0];
  }
  function triangle(a,b,c,ice) {
    if(a===b||b===c||a===c) return;
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const light = T.MathUtils.clamp(.31+.62*normal.dot(sun),0,1);
    const color = ice ? new T.Color(0xc0dcf9).lerp(new T.Color(0xfffef3),light)
      : new T.Color(rock).lerp(new T.Color(high),light);
    for(const p of [a,b,c]) {
      positions.push(p.x,p.y,p.z);
      color.clone().lerp(haze,.6*(1-T.MathUtils.smoothstep(p.y/radius,.0,.14))).toArray(colors,colors.length);
    }
  }
  for(let i=0;i<count;i++) {
    const left=columns[i], right=columns[(i+1)%count];
    for(let j=0;j<4;j++) {
      triangle(left[j+1],right[j+1],left[j],j===0);
      triangle(right[j+1],right[j],left[j],j===0);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(geo,new T.MeshBasicMaterial({fog:false, side:T.DoubleSide, vertexColors:true}));
}

function cloudBank(random) {
  const puff = new T.IcosahedronGeometry(1,1);
  const geometry = [];
  const white = new T.Color(0xfffef5), grey = new T.Color(0xb6dafc);
  for(let i=0;i<20;i++) {
    const a = (i+.33+random()*.23)*tau/20;
    const altitude = i%2===0 ? .19+random()*.18 : .41+random()*.31;
    const distance = 1070/Math.hypot(1,altitude);
    const size = 24+random()*32;
    for(const [x,y,z,w,h,d] of [
      [0,.16,0,2.52,.46,1.12],[-1.42,.51,0,.98,.79,.96],
      [-.38,.83,.21,1.22,1.24,1.13],[.93,.64,-.4,1.17,.92,.99],
      [1.71,.28,.44,.99,.54,.75],[2.43,.04,.55,.72,.24,.63]
    ]) {
      const g = puff.clone();
      const colors = [];
      const scale = size*(.88+.23*random());
      g.scale(w*scale,h*scale,d*scale).translate(x*size,altitude*distance+y*size,z*size-distance).rotateY(-a);
      const position = g.attributes.position;
      for(let n=0;n<position.count;n++) {
        const height = (position.getY(n)-altitude*distance)/size;
        const tint = T.MathUtils.smoothstep(height,-.45,.64);
        grey.clone().lerp(white,tint).toArray(colors,colors.length);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.push(g);
    }
  }
  return new T.Mesh(mergeGeometries(geometry),new T.MeshBasicMaterial({vertexColors:true,fog:false}));
}

function balloon(stripe,trim) {
  const skins = [];
  function tint(geo,color) {
    if(geo.index) geo = geo.toNonIndexed();
    const rgb = new T.Color(color);
    const colors = new Float32Array(geo.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3) rgb.toArray(colors,i);
    geo.setAttribute('color',new T.BufferAttribute(colors,3));
    geo.deleteAttribute('uv');
    skins.push(geo);
  }
  const rings = [
    [-7.25,1.14],[-6.72,1.39],[-6.39,1.61],[-5.27,2.52],[-3.13,4.4],
    [-1.34,5.56],[.23,6],[1.84,5.95],[3.32,5.48],[4.67,4.61],
    [5.74,3.54],[6.39,2.12],[6.64,.98],[6.74,0]
  ];
  const points = [], colors = [], sectors=14;
  for(let s=0;s<sectors;s++) {
    function vertex(level,step) {
      const [y,r] = rings[level];
      const a = (s+step/4)*tau/sectors;
      const radius = r*(.96+.04*sin(step*piQuarter));
      points.push(radius*sin(a),y,radius*cos(a));
    }
    for(let j=0;j<rings.length-1;j++) {
      const color = j===0 || j===12 ? stripe : j===1 || j===11 ? trim :
        s%2===0 ? stripe : 0xfff0c5;
      const rgb = new T.Color(color);
      for(let k=0;k<4;k++) {
        vertex(j,k); vertex(j,k+1); vertex(j+1,k);
        vertex(j,k+1); vertex(j+1,k+1); vertex(j+1,k);
        for(let l=0;l<6;l++)rgb.toArray(colors,colors.length);
      }
    }
  }
  const skin = new T.BufferGeometry();
  skin.setAttribute('position',new T.Float32BufferAttribute(points,3));
  skin.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  skin.computeVertexNormals();
  skins.push(skin);
  tint(new T.CylinderGeometry(1.13,1.12,.13,14).translate(0,-7.21,0),0x6a3441);
  tint(new T.CylinderGeometry(.31,.28,.59,8).translate(0,-7.51,0),0xffbd3f);
  tint(new T.CylinderGeometry(1.08,.88,1.51,8).translate(0,-10.03,0),0xa55926);
  for(const y of [-9.3,-10.72])
    tint(new T.CylinderGeometry(y===-9.3?1.14:.94,y===-9.3?1.14:.94,.22,8).translate(0,y,0),0x542a24);
  for(let i=0;i<4;i++) {
    const a=piQuarter+i*PI/2;
    tint(new T.CylinderGeometry(.067,.067,2.14,5).translate(sin(a),-8.27,cos(a)),0x4c3730);
  }
  return new T.Mesh(mergeGeometries(skins),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}

export function createSky(scene) {
  let state=3354;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
  const sky = new T.Group();
  const clouds = cloudBank(random);
  sky.add(dome(),clouds,mountains(random,0),mountains(random,1),mountains(random,2));
  scene.add(sky);
  const balloons = [
    [-36,38,0,1.03,0xf32e19,0xffac20],
    [184,53,-155,.9,0x098baa,0xf59a1c],
    [-190,49,221,1.11,0xf77613,0xc8353c]
  ].map(([x,y,z,scale,color,trim])=>{
    const mesh=balloon(color,trim);
    mesh.scale.setScalar(scale);
    scene.add(mesh);
    return {mesh,x,y,z};
  });
  let time=0;
  function update(dt,x,z) {
    sky.position.set(x,0,z);
    time+=dt;
    clouds.rotation.y=time*.0017;
    balloons.forEach(({mesh,x,y,z},i)=>{
      const phase=time*.19+i*2.7;
      mesh.position.set(x+sin(phase*.4)*3,y+sin(phase)*.93,z);
      mesh.rotation.set(.019*sin(phase),.24+time*.012,.025*cos(phase));
    });
  }
  update(0,0,0);
  return update;
}
