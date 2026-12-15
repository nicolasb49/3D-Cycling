import * as T from 'three';
import {seed} from './world.js';

const {sin,cos,PI,exp}=Math;
const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
const c=value=>new T.Color(value);

// The sun drops behind the western ridge. The blue moon follows its own arc.
// The same linear-light palette lights the sky, valley, fog and reflections.
export function createClock(scene,sun,skyLight) {
  const fullDay=71, transition=29, fullNight=68;
  const period=fullDay+2*transition+fullNight;
  let clock=0,phase=0,target=null;
  const body=new T.Vector3(),moon=new T.Vector3(),lightDir=new T.Vector3();
  const palette=(day,set,night)=>[day,set,night].map(c);
  const colors={
    sky:palette(0xfffdf6,0xffac91,0x829aff),
    earth:palette(0xc0d7dc,0xc988a9,0x7d72c6),
    key:palette(0xfff1d2,0xff9348,0x8ddaff),
    mist:palette(0xabe3f4,0xffae78,0x274884),
    horizon:palette(0xe4f8ff,0xffd26f,0x326597),
    blue:palette(0x26b5ff,0xed6087,0x0c1349),
    zenith:palette(0x1374ea,0x5341ac,0x030921),
    cloud:palette(0xffffff,0xffbda0,0x313766),
    ridge:palette(0xffffff,0xa27da6,0x304787),
  };
  const env={phase:0,night:0,dusk:0,lightDir,body,moon,fogColor:scene.fog.color};
  for(const name in colors)env[name]=new T.Color();
  function change(){
    target=(target===null ? phase<.5 : target===0) ? 1:0;
    return target;
  }
  function update(dt,x,y,z,heading){
    clock=(clock+dt)%period;
    if(target===null){
      phase=1-Math.min(1,Math.max(0,(clock-fullDay-transition-fullNight)/transition));
      phase=Math.min(phase,Math.max(0,(clock-fullDay)/transition));
    }else{
      phase=T.MathUtils.clamp(phase+Math.sign(target-phase)*Math.min(dt/7,Math.abs(target-phase)),0,1);
    }
    const dusk=smooth(.04,.44,phase)*(1-smooth(.5,.91,phase));
    const night=smooth(.49,.94,phase);
    env.phase=phase;env.night=night;env.dusk=dusk;
    for(const name in colors){
      const [a,b,d]=colors[name];
      env[name].copy(a).lerp(b,dusk).lerp(d,night);
    }
    // Compress the residual daylight toward blue hour before stars appear.
    const fade=smooth(.49,.82,phase)*(1-night);
    for(const name of ['blue','zenith','horizon','mist','cloud','ridge']){
      env[name].multiplyScalar(1-.91*fade);
    }
    body.set(-.32-.28*phase,1.04-1.86*phase,-1).normalize();
    moon.set(-.48,.055+.315*night,-1).normalize();
    lightDir.set(-38,53,22).normalize().lerp(body,smooth(.05,.42,phase))
      .lerp(moon,smooth(.44,.67,phase));
    lightDir.y=Math.max(.24,lightDir.y);
    lightDir.normalize();
    sun.color.copy(env.key);
    sun.intensity=2.04-.18*dusk-1.15*night;
    skyLight.color.copy(env.sky);
    skyLight.groundColor.copy(env.earth);
    skyLight.intensity=1.68-.45*dusk-.44*night;
    scene.fog.color.copy(env.mist);
    scene.fog.near=56-31*night;
    scene.fog.far=340-90*night;
    sun.target.position.set(x+sin(heading)*9,y,z-cos(heading)*9);
    sun.position.copy(sun.target.position).addScaledVector(lightDir,74);
    return env;
  }
  return {change,update};
}

export function skyDome(){
  const uniforms={
    horizon:{value:c(0xe4f8ff)},blue:{value:c(0x26b5ff)},zenith:{value:c(0x1374ea)},
    night:{value:0},dusk:{value:0},time:{value:0},
    body:{value:new T.Vector3()},moon:{value:new T.Vector3()}
  };
  const sky=new T.Mesh(new T.SphereGeometry(1140,48,36),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      uniform vec3 horizon,blue,zenith,body,moon;
      uniform float night,dusk,time;
      varying vec3 ray;
      float hash(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      // An undulating, folded curtain. The vertical filaments travel along
      // the ribbon independently of its slower large-scale movement.
      vec3 curtain(float a,float h,float t,float layer){
        float p=a+t*.017+layer*2.7;
        float edge=.224+.10*layer+.059*sin(5.*p+t*.18)
              +.042*sin(12.*p-t*.14+1.6*sin(3.*p))
              +.016*sin(27.*p+t*.28+sin(8.*p));
        float alt=h-edge;
        float s=a+.16*alt+.014*sin(31.*p-.4*t)+.06*sin(8.*p+.37*t);
        float stream=noise(vec2(150.*s-2.*t,3.8*alt+.1*t));
        float fine=noise(vec2(470.*s+2.*t,5.*alt-.1*t));
        float veil=(.2+.65*stream+.38*fine)*(.64+.36*sin(7.*p+1.+sin(t*.19)));
        float curtain=smoothstep(-.012,.013,alt)*exp(-9.5*max(0.,alt));
        float glow=exp(-19.*abs(alt));
        vec3 low=mix(vec3(.016,1.,.51),vec3(.01,.65,1.),layer);
        vec3 high=vec3(.58,.095,1.);
        vec3 tint=mix(low,high,smoothstep(.011,.13,alt));
        return tint*(.17*glow+curtain*veil)*(.64-.26*layer);
      }
      void main(){
        vec3 d=normalize(ray);
        float h=max(0.,d.y);
        vec3 col=mix(horizon,blue,smoothstep(.0,.39,h));
        col=mix(col,zenith,smoothstep(.24,.94,h));
        float ds=length(d-body);
        col+=(1.-night)*(vec3(1.,.64,.26)*(.24*exp(-5.*ds)+1.4*exp(-21.*ds))+
              vec3(1.7,1.45,.83)*(1.-smoothstep(.043,.046,ds)));
        col+=dusk*vec3(.64,.13,.06)*exp(-8.*abs(h-.21))*(1.-night);
        if(night>.001){
          float angle=atan(d.x,-d.z);
          float amt=night*smoothstep(.075,.21,h)*(1.-smoothstep(.58,.82,h));
          col+=amt*(curtain(angle,h,time,0.)+curtain(angle,h,time,1.));
          float r=distance(d,moon);
          col+=night*vec3(.5,.79,1.)*(.29*exp(-12.*r)+.52*exp(-38.*r));
          if(r<.055){
            float fleck=noise(92.*d.xy)+.4*noise(211.*d.xy);
            vec3 disk=vec3(.99,1.,.94)-vec3(.25,.135,.06)*smoothstep(.6,.95,fleck);
            col=mix(col,disk,night*(1.-smoothstep(.049,.051,r)));
          }
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }
    `
  }));
  sky.renderOrder=-10;
  sky.userData.applyWeather=(env,time)=>{
    for(const key in uniforms) uniforms[key].value=key==='time'?time:env[key];
  };
  return sky;
}

export function nightSky(parent){
  const random=seed(91),vertices=[],sparkles=[];
  const uniforms={time:{value:0},amount:{value:0}};
  for(let i=0;i<3200;i++){
    const a=2*PI*random(),h=random(),r=Math.sqrt(1-h*h);
    vertices.push(1060*sin(a)*r,1060*h,1060*cos(a)*r);
    sparkles.push(random()**4,random()*2*PI);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('sparkle',new T.Float32BufferAttribute(sparkles,2));
  const points=new T.Points(geo,new T.ShaderMaterial({
    uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute vec2 sparkle;
      uniform float time,amount;
      varying float intensity;
      void main(){
        intensity=amount*(.5+.25*sin(sparkle.y+time*(1.4+sparkle.x))+.38*sparkle.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=1.4+sparkle.x*3.1;
      }
    `,
    fragmentShader:`
      varying float intensity;
      void main(){
        float q=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.77,.94,1.,intensity*(1.-smoothstep(.04,.5,q)));
      }
    `
  }));
  parent.add(points);
  // A comet-like streak runs out to a point as it burns up.
  const trail=new T.BufferGeometry(),pos=[],tints=[];
  for(let i=0;i<36;i++){
    const k=i/35;
    pos.push(-180*k,70*k,0);
    tints.push((1-k)**2*.7,1-k,1-k);
  }
  trail.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  trail.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  const meteor=new T.Line(trail,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
  const track=new T.Group();
  track.add(meteor);parent.add(track);
  let age=0;
  return (time,night,dt)=>{
    uniforms.time.value=time;uniforms.amount.value=night;
    points.visible=night>.02;
    points.rotation.y=.0015*time;
    if(night<.66){age=-1;track.rotation.y=.16}
    age+=dt;
    if(age>1.3){age=-4-random()*9;track.rotation.y=random()*PI*2}
    meteor.visible=age>0&&night>.66;
    if(meteor.visible){
      meteor.position.set(-350+470*age,351-182*age,-820);
      meteor.material.opacity=Math.max(0,sin(age*PI/1.3))*night;
    }
  };
}

// A single world-space cloud field shades slopes, roads and vegetation
// coherently as the clouds drift eastward.
export function movingShade(scene) {
  const offset={value:new T.Vector2()},amount={value:0},seen=new Set();
  scene.traverse(obj=>{
    const mat=obj.material;
    if(!mat?.isMeshLambertMaterial||seen.has(mat)||!mat.fog)return;
    seen.add(mat);
    const original=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>priorKey+'-cloud';
    mat.onBeforeCompile=(shader,renderer)=>{
      original.call(mat,shader,renderer);
      shader.uniforms.cloudDrift=offset;shader.uniforms.cloudAmount=amount;
      shader.vertexShader='uniform vec2 cloudDrift; varying float cloudCover;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',`
          #include <project_vertex>
          vec2 uvCloud=(vec4(mvPosition.xyz,1.)*viewMatrix).xz+cameraPosition.xz-cloudDrift;
          float cloudBand=sin(.049*uvCloud.x+.038*uvCloud.y)+.68*sin(.083*uvCloud.x-.027*uvCloud.y)
                  +.31*sin(.14*uvCloud.y+.07*uvCloud.x);
          cloudCover=smoothstep(.55,1.79,cloudBand);
        `);
      shader.fragmentShader='uniform float cloudAmount; varying float cloudCover;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          outgoingLight*=vec3(1.)-cloudCover*cloudAmount*vec3(.38,.31,.16);
          #include <opaque_fragment>
        `);
    };
  });
  return (dt,state)=>{
    offset.value.x+=dt*(2.45+.27*state.wind.x);
    offset.value.y+=dt*(-.47+.26*state.wind.z);
    amount.value=1-state.night;
  };
}
