import * as T from 'three';
import {elevation,seed} from './world.js';

// Heights at the same two-metre spacing as the terrain triangles. Preserve
// the signed depth near the beach so wave crests can wash up on the sand.
function depthField() {
  const size=465, pixels=new Uint8Array(size*size);
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const y=elevation(2*x-464,2*z-464);
    pixels[z*size+x]=Math.round(51*T.MathUtils.clamp(1-y,0,5));
  }
  const tex=new T.DataTexture(pixels,size,size,T.RedFormat);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// A tile of capillary waves. Store analytic slopes alongside height, and
// filter down the short wavelengths at distance to avoid sparkling aliases.
function ripples(){
  const size=128, random=seed(4568), data=new Uint8Array(4*size*size);
  const modes=[];
  for(let i=0;i<24;i++){
    const k=3+Math.floor(random()*13);
    const l=Math.round((random()-.6)*14);
    modes.push({x:k*2*Math.PI/size,z:l*2*Math.PI/size,phase:random()*6.283,
      weight:1/Math.hypot(k,l)});
  }
  const pack=x=>Math.round(T.MathUtils.clamp(.5+x,0,1)*255);
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    let sx=0,sz=0,h=0;
    for(const mode of modes){
      const angle=x*mode.x+z*mode.z+mode.phase;
      const slope=Math.cos(angle)*mode.weight;
      sx+=slope*mode.x;
      sz+=slope*mode.z;
      h+=Math.sin(angle)*mode.weight;
    }
    const i=4*(z*size+x);
    data[i]=pack(sx*1.25);data[i+1]=pack(sz*1.8);
    data[i+2]=pack(h*.37);data[i+3]=255;
  }
  const texture=new T.DataTexture(data,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

// The mesh is dense at the bike, then stretches out to the horizon.
function surfaceGrid() {
  const g=new T.PlaneGeometry(2,2,128,128).rotateX(-Math.PI/2);
  const p=g.attributes.position;
  const spread=u=>u*(24+804*Math.pow(u,4));
  for(let i=0;i<p.count;i++)p.setXYZ(i,spread(p.getX(i)),0,spread(p.getZ(i)));
  return g;
}

const vertexShader=`
  uniform float seconds, breeze;
  uniform vec2 flow;
  varying vec3 surface;
  varying vec2 gradient;
  varying float viewDepth, gust;

  // The dispersion relation makes longer swells move faster than short ones.
  void swell(inout vec3 field,vec2 p,vec2 wave,float amplitude) {
    float a=dot(p,wave)-sqrt(9.81*length(wave))*seconds;
    field+=amplitude*vec3(wave*cos(a),sin(a));
  }
  void main() {
    surface=(modelMatrix*vec4(position,1.)).xyz;
    vec2 p=surface.xz-flow*.21;
    vec3 field=vec3(0.);
    swell(field,p,vec2(.73,-.24),.040);
    swell(field,p,vec2(1.37,.68),.018);
    swell(field,p,vec2(.84,-1.62),.014);
    swell(field,p,vec2(2.84,-.35),.007);
    // Continue the moving pressure fronts in wind.js across the lake.
    vec3 fronts=sin(vec3(.34,.84,2.1)*seconds+vec3(0.,-1.43,.82)
                   -surface.x*vec3(.072,.186,.43)+surface.z*vec3(.022,.032,.19));
    gust=mix(breeze,smoothstep(-.78,.78,dot(fronts,vec3(.51,.31,.18))),.85);
    field*=.61+.62*gust;
    float farFade=smoothstep(18.,72.,length(surface.xz-cameraPosition.xz));
    surface.y=field.z*(1.-farFade);
    gradient=field.xy*(1.-.7*farFade);
    vec4 projected=viewMatrix*vec4(surface,1.);
    viewDepth=-projected.z;
    gl_Position=projectionMatrix*projected;
  }
`;

const fragmentShader=`
  uniform sampler2D bathymetry, waves, reflection;
  uniform mat4 mirrorMatrix;
  uniform float seconds, dusk, night, reflectivity;
  uniform vec2 flow, mist;
  uniform vec3 lightDir, mistColor;
  varying vec3 surface;
  varying vec2 gradient;
  varying float viewDepth, gust;

  vec3 weather(vec3 day,vec3 sunset,vec3 dark) {
    return mix(mix(day,sunset,dusk),dark,night);
  }

  vec3 lake() {
    if(viewDepth>=mist.y)return mistColor;
    vec2 p=surface.xz;
    float depth=texture2D(bathymetry,p/930.+.5).r*5.-1.+surface.y;
    vec3 eye=normalize(cameraPosition-surface);
    vec2 along=normalize(-eye.xz+vec2(.0001));
    vec2 across=vec2(-along.y,along.x);
    vec3 ripple=texture2D(waves,(p-flow)*.073).rgb-.5;
    vec3 ripple2=texture2D(waves,mat2(.8,.6,-.6,.8)*(p-flow*.61)*.175).rgb-.5;
    vec3 chop=texture2D(waves,(p-flow*1.19)*.027).rgb-.5;
    vec2 smallSlope=ripple.xy+.62*vec2(.8*ripple2.x+.6*ripple2.y,.8*ripple2.y-.6*ripple2.x);
    vec2 slope=gradient+(.14+.15*gust)*(smallSlope+chop.xy*.58);
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    float face=clamp(dot(N,eye),0.,1.);
    float grazing=pow(1.-face,2.4);
    vec3 ray=reflect(-eye,N);
    float crest=ripple.z+.49*ripple2.z+.53*chop.z;
    float glitter=smoothstep(.22,.47,crest+.38*dot(slope,along));
    float turning=smoothstep(-.105,.16,dot(slope,along));

    // Sand, shallow water, and deeper blue. The waves are opaque, so these
    // colours also stand in for scattering through the water column.
    vec3 sand=weather(vec3(.32,.90,.63),vec3(.50,.40,.32),vec3(.015,.23,.27));
    vec3 shallow=weather(vec3(.008,.66,.63),vec3(.19,.28,.37),vec3(.003,.084,.19));
    vec3 deep=weather(vec3(.003,.31,.51),vec3(.048,.104,.25),vec3(.002,.021,.103));
    vec3 body=mix(sand,shallow,smoothstep(-.15,.85,depth));
    body=mix(body,deep,smoothstep(.31,3.8,depth+.26*crest));
    body*=.88+.20*turning+.16*chop.z;
    float caustic=1.-smoothstep(.006,.045,abs(ripple.z+.72*ripple2.z-.07));
    body+=caustic*(1.-smoothstep(.12,1.3,depth))*vec3(.074,.10,.08)*(1.-.8*night);

    // Reproject the last mirror image, anchoring distant scenery to its
    // direction even as the rider moves between low-resolution captures.
    vec3 aim=vec3(-eye.x,eye.y,-eye.z);
    vec3 sampleAt=vec3(p.x,0.,p.y)+aim*max(0.,58.-viewDepth);
    vec4 clip=mirrorMatrix*vec4(sampleAt,1.);
    vec2 tex=.5+.5*clip.xy/max(.01,clip.w);
    vec2 wobble=vec2(dot(slope,across)*.081,dot(slope,along)*.18);
    tex+=wobble;
    vec2 edge=min(tex,1.-tex);
    float coverage=reflectivity*step(.01,clip.w)*smoothstep(.008,.065,min(edge.x,edge.y));
    vec3 image=texture2D(reflection,clamp(tex,.002,.998)).rgb;
    float toward=max(0.,dot(along,normalize(lightDir.xz+vec2(.0001))));
    float lane=pow(toward,12.);
    vec3 environment=weather(vec3(.30,.73,.85),vec3(.79,.26,.24),vec3(.019,.084,.22));
    environment+=lane*weather(vec3(.1,.12,.1),vec3(.5,.3,.04),vec3(.06,.13,.16));
    environment=mix(environment,image,coverage);
    float fresnel=(.235+.40*grazing+.12*dusk+.10*night)*smoothstep(-.25,.78,depth);
    vec3 result=mix(body,environment*vec3(.86,.97,1.),fresnel);

    // Streaks from the sun and the moon break up across narrow ripples.
    float specular=max(0.,dot(ray,lightDir));
    float flare=pow(specular,52.)*.26+pow(specular,660.)*1.6;
    float glint=glitter*(.11+.28*turning+.8*lane)+
                .1*lane*turning+pow(toward,90.)*turning*(.07+.24*glitter);
    vec3 light=weather(vec3(1.,.98,.83),vec3(1.,.54,.15),vec3(.46,.79,1.));
    result+=light*(flare+glint*(1.-.46*night));

    // A streak of reflected aurora persists under chop and on lower-spec
    // hardware where the reflection pass is skipped.
    if(night>.002) {
      float a=atan(along.x,-along.y)+.017*seconds;
      float aurora=.22+.059*sin(5.*a+.18*seconds)+.042*sin(12.*a-.14*seconds+1.6*sin(3.*a));
      float ribbon=exp(-9.*abs(aim.y-aurora+.94*dot(slope,along)));
      float bands=.59+.22*sin(28.*a-.74*seconds+2.*chop.z)+.18*sin(46.*a+4.*ripple.z);
      result+=night*ribbon*bands*mix(vec3(.01,.32,.18),vec3(.04,.09,.38),
                       smoothstep(.18,.37,aim.y))*(.72+glitter+.3*(1.-coverage));
    }

    // Lapping white edges, with a second discontinuous line washing in.
    float shore=depth+.12*crest;
    float wash=sin(shore*22.+seconds*2.35+chop.z*3.);
    float edgeFoam=1.-smoothstep(.025,.143,shore+.036*wash);
    float foam=edgeFoam+.61*smoothstep(.68,.995,wash)*(1.-smoothstep(.1,.66,depth))
                   *smoothstep(-.06,.22,crest);
    vec3 froth=weather(vec3(.84,1.,.97),vec3(1.,.77,.57),vec3(.116,.47,.59));
    result=mix(result,froth,.86*clamp(foam,0.,1.));
    return mix(result,mistColor,smoothstep(mist.x,mist.y,viewDepth));
  }

  void main() {
    gl_FragColor=vec4(lake(),1.);
    #include <colorspace_fragment>
  }
`;

// A handful of heightfield sight lines are enough to reject an extra scene
// pass when the lake and sea are hidden behind the nearby hills.
function waterInView(camera,direction) {
  const pos=camera.position;
  if(pos.y<.12)return false;
  const vertical=.5*T.MathUtils.degToRad(camera.fov);
  const horizontal=Math.atan(Math.tan(vertical)*camera.aspect);
  const heading=Math.atan2(direction.x,-direction.z);
  const down=-Math.asin(T.MathUtils.clamp(direction.y,-1,1));
  for(let i=-5;i<=5;i++){
    const a=heading+horizontal*i*.19;
    const dx=Math.sin(a),dz=-Math.cos(a);
    let horizon=Infinity;
    for(let d=1;d<165;d=d*1.12+.7){
      const h=elevation(pos.x+dx*d,pos.z+dz*d);
      const slope=(pos.y-h)/d;
      if(h<.02 && pos.y/d<horizon+.002 && Math.abs(Math.atan(pos.y/d)-down)<vertical+.06)
        return true;
      horizon=Math.min(horizon,slope);
      if(horizon<=0)break;
    }
  }
  return false;
}

function reflectionPass(scene,renderer,camera,mesh,u) {
  const small=renderer.capabilities?.maxTextures<=8;
  const target=new T.WebGLRenderTarget(small?288:448,small?176:280);
  target.texture.name='Valley reflection';
  u.reflection.value=target.texture;
  const mirror=new T.PerspectiveCamera();
  const plane=new T.Plane(),clip=new T.Vector4(),q=new T.Vector4();
  const axis=new T.Vector3(0,1,0),look=new T.Vector3(),forward=new T.Vector3();
  const frameMatrix=new T.Matrix4();
  let active=false,seen=false,scan=0,timer=0,frameTime=.017,available=!!renderer.isWebGLRenderer;

  function capture(){
    const pos=camera.position;
    mirror.position.set(pos.x,-pos.y,pos.z);
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(axis);
    look.copy(forward).reflect(axis).add(mirror.position);
    mirror.lookAt(look);
    mirror.fov=camera.fov;
    mirror.aspect=camera.aspect;
    mirror.near=camera.near;
    mirror.far=camera.far;
    mirror.zoom=.85;
    mirror.updateProjectionMatrix();
    mirror.updateMatrixWorld();

    // Replace the mirror camera's near plane with the water plane. Without
    // this oblique projection the submerged bank would occlude the trees.
    plane.set(axis,-.012).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const m=mirror.projectionMatrix.elements;
    q.set(Math.sign(clip.x)/m[0],Math.sign(clip.y)/m[5],-1,(1+m[10])/m[14]);
    const denominator=clip.dot(q);
    if(denominator<.0001)return;
    clip.multiplyScalar(2/denominator);
    m[2]=clip.x;m[6]=clip.y;m[10]=clip.z+1;m[14]=clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    frameMatrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    const shadows=renderer.shadowMap;
    const auto=shadows.autoUpdate,needsUpdate=shadows.needsUpdate;
    const visible=mesh.visible;
    try {
      mesh.visible=false;
      shadows.autoUpdate=shadows.needsUpdate=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
      u.mirrorMatrix.value.copy(frameMatrix);
      active=true;
    }finally{
      renderer.setRenderTarget(previous);
      shadows.autoUpdate=auto;
      shadows.needsUpdate=needsUpdate;
      mesh.visible=visible;
    }
  }
  return function update(dt, speed) {
    if(!available)return;
    frameTime+=.06*(Math.min(.08,dt)-frameTime);
    scan-=dt;timer-=dt;
    if(scan<=0){
      camera.getWorldDirection(forward);
      seen=frameTime<.049 && waterInView(camera,forward);
      scan=seen ? .24 : .13;
    }
    if(seen && timer<=0 && dt>0) {
      camera.getWorldDirection(forward);
      try {
        capture();
      }catch(error) {
        console.warn('Using procedural sky reflections.',error);
        available=false;
        active=false;
        u.reflectivity.value=0;
        u.reflection.value=null;
        target.dispose();
      }
      timer=Math.max(frameTime*4,speed>1?.092:.17);
    }
    u.reflectivity.value=T.MathUtils.damp(u.reflectivity.value,active&&seen?1:0,6,dt);
  };
}

export function createWater(scene,renderer,camera) {
  const u={
    bathymetry:{value:depthField()},waves:{value:ripples()},
    reflection:{value:null},mirrorMatrix:{value:new T.Matrix4()},reflectivity:{value:0},
    mistColor:{value:new T.Color()},mist:{value:new T.Vector2()},
    flow:{value:new T.Vector2()},breeze:{value:0},seconds:{value:0},
    dusk:{value:0},night:{value:0},lightDir:{value:new T.Vector3()}
  };
  const mesh=new T.Mesh(surfaceGrid(),new T.ShaderMaterial({
    uniforms:u,vertexShader,fragmentShader,side:T.DoubleSide
  }));
  mesh.name='Bluebell Lake';
  // Let opaque terrain populate the depth buffer before shading water.
  mesh.renderOrder=10;
  scene.add(mesh);
  const reflect=reflectionPass(scene,renderer,camera,mesh,u);
  return function update(dt,state){
    const {x,z,wind,elapsed,dusk,night,lightDir,fogColor,speed}=state;
    mesh.position.set(x,0,z);
    u.breeze.value=wind.strength;
    u.flow.value.x+=(.55+.118*wind.x)*dt;
    u.flow.value.y+=(-.22+.118*wind.z)*dt;
    u.seconds.value=elapsed;
    u.dusk.value=dusk;
    u.night.value=night;
    u.lightDir.value.copy(lightDir);
    u.mistColor.value.copy(fogColor);
    u.mist.value.set(scene.fog?.near??56,scene.fog?.far??340);
    reflect(dt,speed);
  };
}
