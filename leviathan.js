import * as T from 'three';
import {seed} from './world.js';

const {PI,sin,cos,pow,max,min}=Math;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);

// The whole animal is modelled in one coordinate system, snout at +X.
// A travelling wave bends its spine and both lobes of the fluke together.
function anatomy(){
  const pos=[],data=[],indices=[];
  function vertex(v,part,u,w){
    pos.push(v.x,v.y,v.z);
    data.push(part,u,w);
    return pos.length/3-1;
  }
  function patch(rows,cols,part,point){
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const n=vertex(point(i/rows,j/cols),part,i/rows,j/cols);
      if(i&&j)indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1);
    }
  }
  // Body stations describe centre height, depth and breadth. The caudal
  // peduncle is compressed laterally, the rostrum flattened horizontally.
  const stations=[
    [-.478,.012,.001,.005],[-.424,.005,.021,.015],[-.354,.001,.029,.021],
    [-.24,0,.052,.04],[-.12,.001,.083,.072],[.01,.003,.11,.097],
    [.15,.005,.126,.119],[.26,.004,.119,.118],[.356,.009,.096,.106],
    [.443,.014,.067,.078],[.494,.018,.036,.045],[.51,.02,.014,.022],[.514,.02,.001,.001]
  ];
  const section=new T.CatmullRomCurve3(stations.map(([x,y,r])=>V(x,y,r)),false,'catmullrom',.45);
  const width=new T.CatmullRomCurve3(stations.map(([x,y,r,b])=>V(x,y,b)),false,'catmullrom',.45);
  patch(64,36,0,(u,v)=>{
    const pt=section.getPoint(u),a=v*PI*2;
    return V(pt.x,pt.y+pt.z*cos(a),width.getPoint(u).z*sin(a));
  });
  for(const s of [-1,1]){
    // Tapered, notched tail with backswept tips.
    patch(19,12,1,(u,v)=>{
      const a=v*2*PI,w=(.055+.027*sin(u*PI))*pow(1-u,.62);
      const x=-.444-.052*u-.056*u*u;
      return V(x+w*cos(a),.007+.031*u*u+.013*(1-u)*sin(a),s*u*.193);
    });
    // Long humpback pectorals, with scalloped leading edges.
    patch(24,12,2,(u,v)=>{
      const a=v*PI*2,r=(.049+.008*sin(u*PI*2))*pow(1-u,.56);
      const x=.196-.28*u+.019*sin(u*PI)+cos(a)*r*(1+.045*cos(50*u));
      return V(x,-.041-.168*u+.014*sin(PI*u)+.014*(1-u)*sin(a),s*(.071+.214*u-.048*u*u));
    });
    // Eye and a pearlescent ring behind the subtle smile.
    for(const [part,r] of [[4,.011],[5,.007],[6,.0027]]){
      patch(8,10,part,(u,v)=>V(.299+r*sin(PI*u)*cos(v*2*PI)+(part===6?.002:0),
        -.014+r*cos(PI*u)+(part===6?.002:0),s*(.109+.0025*(part-4)+.003*sin(PI*u)*sin(v*2*PI))));
    }
    patch(24,1,5,(u,v)=>{
      const p=section.getPoint(.61+.385*u),b=width.getPoint(.61+.385*u).z;
      const theta=PI*.5+.22*cos(u*PI)+.042*v;
      return V(p.x,p.y+p.z*cos(theta),s*(b+.0014)*sin(theta));
    });
  }
  patch(12,10,3,(u,v)=>V(-.175-.057*u+.054*cos(v*PI*2)*(1-u)**1.5,
    .058+.055*u,.014*sin(v*PI*2)*(1-u)));
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('anatomy',new T.Float32BufferAttribute(data,3));
  geo.setIndex(indices);geo.computeBoundingSphere();geo.boundingSphere.radius+=.2;
  return geo;
}

const vertebrae=`
  vec3 swim(vec3 p,float part,float u,float t){
    float caudal=smoothstep(-.07,.54,-p.x);
    float phase=t+p.x*4.8;
    float tail=sin(phase);
    p.y+=caudal*.13*tail+.016*sin(phase);
    p.z+=caudal*.023*cos(phase*.5);
    if(part>1.5 && part<2.5){
      p.y+=u*(.043*sin(t*.51+sign(p.z)*.65)+.016*sin(t));
      p.x+=u*.021*sin(t*.51);
    }
    return p;
  }
`;

function skin(){
  return new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{phase:{value:0},opacity:{value:0}},
    vertexShader:`
      attribute vec3 anatomy;
      uniform float phase;
      varying vec3 localPos,viewPos,region;
      ${vertebrae}
      void main(){
        localPos=position;region=anatomy;
        vec3 p=swim(position,anatomy.x,anatomy.y,phase);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        viewPos=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      uniform float opacity,phase;
      varying vec3 localPos,viewPos,region;
      float hash(vec2 p){return fract(sin(dot(mod(p,125.),vec2(12.979,78.233)))*43758.54);}
      void main(){
        vec3 n=normalize(cross(dFdx(viewPos),dFdy(viewPos)));
        vec3 p=localPos;
        float diffuse=.5+.5*dot(n,normalize(vec3(-.2,.9,.42)));
        float rim=pow(1.-abs(dot(n,normalize(viewPos))),2.);
        float part=region.x;
        float stripe=sin(32.*p.x+47.*p.y+sin(54.*p.z));
        vec3 color=mix(vec3(.006,.009,.09),vec3(.06,.17,.58),diffuse*diffuse);
        color+=vec3(.01,.021,.08)*stripe;
        vec3 cyan=vec3(.08,.95,1.);
        float glow=0.;
        if(part<.5){
          float side=p.y-.008-.013*sin(9.*p.x);
          float seam=mix(-.11,-.019,smoothstep(-.09,.24,p.x));
          float belly=(1.-smoothstep(seam-.004,seam+.001,side))*smoothstep(-.12,.08,p.x);
          float groove=pow(abs(cos(128.*p.z/(1.1-.58*p.x)+2.*p.x)),11.);
          vec3 throat=mix(vec3(.29,.76,.98),vec3(.038,.23,.55),groove);
          color=mix(color,throat*(.47+.63*diffuse),belly);
          glow=.64*exp(-300.*abs(side-seam))*smoothstep(-.12,.07,p.x);
          vec2 uv=vec2(p.x*52.,region.z*34.);
          float spot=hash(floor(uv));
          float stars=(1.-smoothstep(.055,.16,length(fract(uv)-.5)))*step(.7,spot);
          glow+=stars*(1.-belly)*(.76+.24*cos(phase+spot*40.));
          float filaments=abs(sin(68.*(p.y+.031*sin(9.*p.x)+.018*sin(p.x*18.))));
          glow+=.13*pow(filaments,16.)*(1.-belly);
        } else if(part<3.5) {
          glow=pow(region.y,2.)*.66+.5*pow(abs(cos(region.z*6.283)),12.);
          color+=vec3(.038,.12,.19)*region.y;
        }
        color+=cyan*(glow+rim*.63);
        if(part>3.5)color=part<4.5?vec3(.25,1.,1.):part<5.5?vec3(.002,.003,.016):vec3(1.);
        gl_FragColor=vec4(max(vec3(.002),color),opacity);
        #include <colorspace_fragment>
      }
    `
  });
}

function wake(uniforms){
  const random=seed(615),samples=[];
  for(let i=0;i<720;i++)samples.push(random(),random()*2*PI,random());
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(samples,3));
  const points=new T.Points(geometry,new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float phase,opacity;
      varying float brightness;
      varying vec3 color;
      ${vertebrae}
      void main(){
        float u=fract(position.x+phase*.154);
        float a=position.y;
        float side=sign(sin(a));
        vec3 p=position.z<.58 ? swim(vec3(-.544,.039,side*.186),1.,1.,phase-u*4.)
                             : swim(vec3(-.084,-.208,side*.236),2.,1.,phase-u*4.);
        p.x-=u*.75;
        p.y+=u*(.12*sin(a*7.)+.083*sin(phase-u*8.));
        p.z+=u*.13*cos(a*3.);
        color=mix(vec3(.36,.34,1.),vec3(.4,1.,.98),position.z);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        brightness=opacity*(1.-u)*(.55+.4*sin(phase*3.+position.x*125.));
        gl_PointSize=1.+brightness*position.z*7.;
      }`,
    fragmentShader:`
      varying float brightness;
      varying vec3 color;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(color,brightness*(1.-smoothstep(0.,.48,r)));
      }`
  }));
  points.frustumCulled=false;
  return points;
}

export function createVisitors(scene){
  const geometry=anatomy();
  const pod=new T.Group();
  scene.add(pod);
  const pair=[1,.47].map(size=>{
    const mesh=new T.Mesh(geometry,skin());
    mesh.renderOrder=3;
    const dust=wake(mesh.material.uniforms);
    dust.renderOrder=4;
    mesh.add(dust);mesh.scale.setScalar(size*124);pod.add(mesh);
    return mesh;
  });
  let age=Infinity,seen=false,direction=0,calling=false,nextPass=0;
  let ox=0,oz=0,oy=0;
  function call(){calling=true}
  function update(dt,state){
    const {x,y,z,heading,night,elapsed}=state;
    age+=dt;
    if(night<.05){seen=false;calling=false;pod.visible=false;age=Infinity;return 0}
    if((night>.22&&!seen)||(calling&&age>8)||elapsed>=nextPass&&seen&&night>.9){
      direction=heading;age=0;seen=true;nextPass=elapsed+48;calling=false;
      ox=x;oz=z;oy=y;
      pod.rotation.y=-direction;
    }
    if(age<8)calling=false;
    const visibility=smooth(.15,.83,night)*smooth(0,1.9,age)*(1-smooth(24,30,age));
    pod.visible=visibility>.001;
    if(!pod.visible)return 0;
    pod.position.set(ox,oy,oz);
    for(let i=0;i<pair.length;i++){
      const mesh=pair[i],phase=age*(1.12+i*.32)+i*2.7;
      const distance=275+5*age+18*sin(age*.25);
      mesh.position.set(-32+age*16-i*90,84+6*sin(age*.47)+i*30,-distance-i*22);
      mesh.rotation.set(.17*sin(phase*.38)+.12,.25+.25*cos(age*.25),.095*cos(age*.47)+.035*sin(phase));
      mesh.material.uniforms.phase.value=phase;
      mesh.material.uniforms.opacity.value=visibility;
    }
    return visibility;
  }
  return {update,call};
}
