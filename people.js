import * as THREE from 'three';
import { part } from './rider.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const up=V(0,1), tau=Math.PI*2;
const cream=0xfff3d3, white=0xfffcf4, navy=0x253253, ink=0x301c32, teal=0x047a76,
      gold=0xffb918, red=0xe9383c, plum=0x69365e, lilac=0xbb7ce6, silver=0xd5d4eb,
      green=0x138c55, straw=0xffcf66, brown=0x663431;

// Height, build, complexion, hair, shirt, skirt or trousers, shoes.
const styles = {
  grandma: [.85,1.18,0xf5b387,silver,lilac,0x764996,plum],
  home:    [.64,.93,0xad5935,0x462334,0x00baba,0xed3e58,gold],
  mill:    [1.01,1.23,0xcb794d,white,0x2d7293,navy,brown],
  farm:    [.97,1,0x914328,0x351e2b,0xff8427,0x16739c,brown],
  orchard: [.95,1.04,0xffc595,0xba4923,0x4ab256,green,0x9a4126],
  hives:   [.96,.96,0xcb824b,0x652d23,cream,0xffdf96,0x965025],
  dairy:   [1.04,.94,0x874329,0x27192a,white,0x314369,teal],
  bakery:  [.93,1.25,0xf49c64,0x532234,white,0x373853,navy],
  berries: [.92,.97,0xe29b6b,0xf38f22,0xffd961,0xd71649,0x533459]
};

function flower({ball},x,y,z,c,r) {
  for (let i=0;i<5;i++) {
    const a=tau*i/5;
    ball(c,V(x+r*Math.sin(a),y+r*Math.cos(a),z),r*.78,r*.78,r*.47);
  }
  ball(gold,V(x,y,z+r*.35),r*.67);
}

function face(p,id,skin,hair) {
  const {ball,rod,shape,mesh}=p;
  const gran=id==='grandma', child=id==='home', mill=id==='mill';
  const blush=[0x914328,0x874329,0xad5935].includes(skin)?0xcb5639:0xf37c6e;
  // A soft chin, plump cheeks and a swept fringe.
  ball(hair,V(0,.024,-.042),.242,.228,.212);
  ball(skin,V(),.233,.228,.219);
  for(const s of [-1,1]) {
    ball(skin,V(s*.219,-.033),.044,.056,.034);
    ball(blush,V(s*.233,-.034,.024),.02,.029,.012);
    if(gran||id==='orchard') ball(gold,V(s*.233,-.084,.019),.017);
    ball(hair,V(s*.197,.09,.061),.051,.125,.075,[.32,0,s*.24]);
    if (mill||id==='bakery'||id==='hives')
      ball(hair,V(s*.147,.133,.086),.079,.051,.081,[.1,0,-s*.46]);
    else ball(hair,V(s*.102,.173,.1),.141,.088,.111,[.1,0,-s*.45]);
    ball(blush,V(s*.13,-.071,.168),.047,gran?.027:.019,.012,[0,s*.63,0]);
    if(child||id==='berries'||id==='orchard') for(let i=0;i<3;i++)
      ball(cream,V(s*(.111+i*.016),-.07+.009*(i%2),.189-.011*i),.004);
    ball(gran?0x8c7188:hair,V(.091*s,.076,.187),.04,.012,.014,[0,s*.46,-s*.15]);
    // Smile follows the curvature of the face.
    rod(0x812d36,V(0,-.116,.189),V(s*.033,-.111,.189),.007);
    rod(0x812d36,V(s*.032,-.111,.189),V(s*.055,-.095,.191),.007,.006);
    ball(0x812d36,V(s*.055,-.095,.191),.006);
    if (mill||id==='bakery') ball(hair,V(s*.052,-.084,.2),.069,.029,.026,[0,s*.18,-s*.23]);
  }
  ball(gran?0xf6997a:skin,V(0,-.046,.214),mill?.052:.033,mill?.035:.024,.032);
  if(gran) {
    // Plum wire frames and pearl highlights in her silver bun.
    for(const s of [-1,1]) {
      mesh(new THREE.TorusGeometry(.074,.0075,7,32),plum,V(s*.094,-.012,.219),[0,s*.24,0]);
      rod(plum,V(.168*s,-.007,.201),V(.239*s,.012,.018),.006);
      ball(gold,V(s*.166,-.007,.204),.012);
      ball(white,V(s*.151,.156,.118),.045,.074,.053,[.2,0,s*.68]);
    }
    rod(plum,V(-.025,-.005,.236),V(.025,-.005,.236),.008);
    ball(plum,V(0,.196,-.163),.125,.065,.114,[.48,0,0]);
    ball(silver,V(0,.263,-.207),.149,.132,.137);
    flower(p,-.091,.277,-.115,white,.031);
  } else if (child) {
    for(const s of [-1,1]) {
      ball(red,V(s*.228,.106,-.043),.055);
      ball(hair,V(s*.291,.059,-.06),.093,.138,.101,[.2,0,s*.42]);
      ball(hair,V(s*.062,.144,.171),.087,.069,.056,[0,0,s*.18]);
      flower(p,s*.231,.127,.013,cream,.028);
    }
  } else if (mill) {
    ball(navy,V(0,.161,.112),.249,.03,.201,[.13,0,0]);
    ball(0x286684,V(0,.213,-.023),.284,.116,.273,[.16,0,.085]);
    ball(gold,V(-.013,.32,-.054),.022);
  } else if (id==='bakery') {
    shape(cream,[[.147,.253,.241],[.31,.235,.22]]);
    shape(white,[[.174,.257,.244],[.202,.254,.243]]);
    for(let i=0;i<7;i++) ball(white,V(.16*Math.sin(i*tau/7),.339,.143*Math.cos(i*tau/7)),.131,.135,.121);
    ball(white,V(0,.382),.162,.125,.148);
  } else if (id==='orchard') {
    ball(red,V(0,.11,-.084),.266,.215,.223);
    ball(red,V(-.146,.21,.038),.142,.069,.183,[0,0,.61]);
    ball(red,V(.146,.21,.038),.142,.069,.183,[0,0,-.61]);
    for(const s of [-1,1]) {
      ball(red,V(s*.064,.029,-.299),.048,.108,.054,[.45,0,-s*.78]);
      for(let j=0;j<3;j++) ball(cream,V(s*(.096+.064*j),.262-j*.045,.19-j*.013),.014);
    }
  } else if(id==='dairy') {
    for(let i=-2;i<=2;i++) ball(hair,V(i*.082,.198-i*i*.015,.119),.091,.09,.092);
    for(const s of [-1,1]) ball(hair,V(s*.213,.098,-.056),.067,.084,.085);
  } else {
    const bee=id==='hives', sunny=id==='berries';
    const radius=bee?.353:sunny?.424:.331;
    const c=bee?white:sunny?gold:straw;
    const band=bee?navy:sunny?red:0xbd501d;
    shape(c,[[.143,radius,.98*radius],[.165,radius,.98*radius],[.185,.248,.24],[.278,.236,.214],[.322,.18,.172],[.338,.12,.12]],24);
    shape(band,[[.185,.252,.244],[.234,.248,.235]],24);
    if(bee) {
      for(let i=0;i<3;i++) shape(i===1?0xabb7bb:cream,[[.099+i*.02,.283,.266],[.116+i*.02,.286,.269]],24);
      ball(gold,V(.105,.209,.218),.031);
    } else {
      flower(p,.128,.213,.217,sunny?white:red,.034);
      for(const s of [-1,1]) {
        for(let i=0;i<3;i++) ball(hair,V(s*(.19+.016*(i%2)),-.04-.074*i,-.102),.069,.073,.082);
        ball(band,V(s*.193,-.243,-.103),.047,.031,.049);
      }
    }
  }
}

function outfit(p,id,w,skin,shirt,pants) {
  const {shape,rod,ball,box}=p;
  const gran=id==='grandma', dress=gran||id==='orchard'||id==='home';
  const bib=id==='mill'||id==='bakery'||gran||id==='orchard';
  const braces=id==='farm'||id==='berries'||id==='dairy';
  const round=id==='bakery'||gran;
  const belly=round?.238:.184;
  const hem= id==='home'?-.691:-.987;
  const hips=[[-.54,.236*w,.186],[-.414,.245*w,belly,.013],[-.288,.237*w,belly,.021]];
  if (dress) {
    hips.unshift([hem,.283*w,.257],[hem+.05,.285*w,.255]);
    shape(gran?lilac:cream,[[hem+.038,.287*w,.259],[hem+.071,.287*w,.257]]);
  }
  shape(pants,hips);
  const top=[hips[hips.length-1],[-.126,.223*w,.17,.029],[.005,.217*w,.142,.024],[.067,.151*w,.114,.02],[.091,.084,.085,.025]];
  if (id==='dairy') {
    // Stripe the shirt itself so the suspenders sit on top.
    for(let i=0;i<2;i++) {
      const row=t=>top[i].map((v,j)=>v+(top[i+1][j]-v)*t);
      for(let j=0;j<4;j++) shape(j%2?0x2483b3:white,[row(j/4),row((j+1)/4)]);
    }
    shape(shirt,top.slice(2));
  } else shape(shirt,top);
  rod(skin,V(0,.039,.03),V(0,.225,gran?.103:.036),.092);
  if (bib) {
    // The apron curves around the belly and flares over the skirt.
    const bottom=dress?[-.859,.286*w,.25]:[-.655,.227*w,.175,.038];
    const apron=[bottom,[-.54,.248*w,.202,.009],[-.414,.252*w,belly+.012,.013],[-.288,.246*w,belly+.012,.021]];
    shape(cream,apron,14,1.81);
    shape(cream,[apron[3],[-.126,.235*w,.183,.029],[-.088,.233*w,.174,.029]],12,1.05);
    shape(white,[[-.32,.251*w,belly+.017,.021],[-.274,.25*w,belly+.018,.021]]);
    const color=gran?lilac:id==='orchard'?red:0x50789c;
    shape(color,[[bottom[0]+.021,bottom[1]+.006,bottom[2]+.006,bottom[3]],[bottom[0]+.04,bottom[1]+.006,bottom[2]+.006,bottom[3]]],14,1.8);
    for(const s of [-1,1]) {
      rod(cream,V(s*.101*w,-.111,.182),V(s*.126*w,.05,.1),.019);
      ball(cream,V(s*.067,-.292,-belly+.003),.086,.034,.036,[0,0,s*.43]);
    }
    if (gran) {
      const z=belly+.021;
      for(let i=0;i<3;i++) {
        const a=tau*i/3;
        ball(green,V(.026*Math.sin(a),-.413+.025*Math.cos(a),z),.023,.023,.009);
      }
      rod(green,V(0,-.416,z),V(.019,-.474,z),.006);
      for(const s of [-1,1]) {
        ball(0xd79ef5,V(s*.101,.005,.14),.106,.054,.041,[.63,s*.44,s*.35]);
        ball(gold,V(s*.098,-.084,.186),.015);
      }
      ball(plum,V(0,-.044,.182),.032);
      ball(gold,V(0,-.044,.198),.023);
    }
    if(id==='mill') {
      for(let i=0;i<13;i++) ball(white,V(.126*Math.sin(i*3.48),-.398+.055*Math.cos(i),.211-.024*Math.abs(Math.sin(i*3.48))),.012+.006*(i%3),.016,.008);
      box(0x50789c,V(0,-.196,.231),.126,.011,.01,[-.49,0,0]);
    }
  }
  if(braces) {
    const c=id==='dairy'?red:pants;
    if(id!=='dairy') shape(pants,[[-.32,.247*w,belly+.013,.018],[-.123,.236*w,.18,.029]],12,1.36);
    for(const s of [-1,1]) {
      const x=.126*s*w;
      rod(c,V(x,-.291,.184),V(x,-.125,.178),.025);
      rod(c,V(x,-.13,.178),V(x,.055,.079),.025);
      rod(c,V(x,.055,.079),V(x,.055,-.065),.025);
      rod(c,V(x,.055,-.065),V(x,-.291,-.139),.025);
      ball(gold,V(x,-.144,.202),.014);
    }
    if (id==='berries') flower(p,0,-.209,.233,white,.027);
  }
  if(id==='bakery') {
    shape(red,[[.01,.196,.165,.025],[.084,.126,.118,.027]]);
    for(const s of [-1,1]) {
      ball(red,V(s*.044,-.049,.202),.038,.086,.022,[.28,0,s*.47]);
      for(let i=0;i<3;i++) box(white,V(s*(.032+i*.016),-.025-i*.026,.221-i*.007),.021,.02,.008,[.23,0,s*.47]);
    }
    ball(0xca2324,V(0,.004,.2),.043);
  }
  if (id==='home'||id==='hives') {
    const c=id==='home'?gold:navy;
    shape(c,[[.028,.187,.153,.024],[.076,.152,.135,.021]]);
    for(let i=0;i<3;i++) ball(c,V(0,-.056-.088*i,.193+i*.011),.019);
    if(id==='hives') shape(0xd18d35,[[-.335,.248*w,.2,.018],[-.29,.242*w,.197,.021]]);
  }
}

function legs({ball,rod},id,w,pants,shoe) {
  const boots=['home','farm','hives','dairy','berries'].includes(id);
  for (const s of [-1,1]) {
    const x=s*.127*w;
    rod(id==='home'?navy:pants,V(x,.078),V(x,.746),.079,.104*w);
    if(boots) {
      rod(shoe,V(x,.07),V(x,.352),.082,.103);
      rod(id==='home'?0xf8881b:navy,V(x,.328),V(x,.37),.109);
    }
    const a=V(x,.023,.045);
    ball(navy,a,.096,.023,.161,[0,s*.111,0]);
    ball(shoe,V(x,.068,.045),.1,.068,.158,[0,s*.111,0]);
    if(id==='grandma') ball(lilac,V(x,.128,.097),.037,.032,.037);
  }
}

export function createPerson(id) {
  const [size,w,skin,hair,shirt,pants,shoe]=styles[id]??styles.home;
  const gran=id==='grandma', child=id==='home';
  const group=new THREE.Group(), rig=new THREE.Group(), body=new THREE.Group();
  group.add(rig);
  rig.scale.setScalar(size);
  rig.add(body);
  part(rig,V(),p=>legs(p,id,w,pants,shoe));
  part(body,V(),p=>outfit(p,id,w,skin,shirt,pants));
  const head=part(body,V(0,child?.31:.265,gran?.116:.038),p=>face(p,id,skin,hair));
  head.scale.setScalar(child?1.2:gran?1.06:1);
  const eyes=part(head,V(0,-.006),({ball})=>{
    for(const s of [-1,1]) {
      ball(ink,V(s*.089,0,.199),.024,.034,.014,[0,s*.35,0]);
      ball(white,V(s*.089-.006,.012,.212),.008);
      ball(white,V(s*.089+.008,-.012,.211),.0035);
    }
  });
  const arms=[];
  for(const s of [-1,1]) {
    const long=gran||id==='hives'||id==='home';
    const cuff=gran?0xd69bf4:id==='hives'?gold:id==='dairy'?0x2186bc:cream;
    const upper=part(body,V(),({ball,rod})=>{
      ball(shirt,V(),.094,.097,.097);
      rod(shirt,V(),V(0,.225),.093,.075);
      rod(cuff,V(0,.19),V(0,.224),.08,.079);
      rod(long?shirt:skin,V(0,.216),V(0,.28),long?.074:.06);
      ball(long?shirt:skin,V(0,.28),long?.074:.06);
    });
    const lower=part(body,V(),({ball,rod})=>{
      rod(long?shirt:skin,V(),V(0,.227),long?.075:.061,long?.063:.043);
      if(long) rod(cuff,V(0,.191),V(0,.23),.069);
      ball(skin,V(0,.272),.066,.084,.061);
      ball(skin,V(-s*.048,.261,.011),.029,.045,.032);
    });
    arms.push({s,upper,lower,shoulder:V(s*.219*w,0,.025),hand:V(),goal:V()});
  }

  const grip=new THREE.Group(),rest=V();
  body.add(grip);
  let held=null,spread=.126,reach=.38;
  function hold(prop) {
    if (held===prop) return;
    if (held) grip.remove(held);
    held=prop;
    if (!prop) return;
    prop.removeFromParent();
    prop.position.set(0,0,0);
    prop.rotation.set(0,0,0);
    prop.scale.setScalar(1);
    const extent=new THREE.Box3().setFromObject(prop).getSize(V());
    const scale=Math.min(1,.38/extent.x,.396/extent.z,.443/extent.y);
    // Cradle animals under the belly and grip a bouquet by its stems.
    spread=prop.name==='Flowers'?.078:prop.name==='Lamb'?.088:prop.name==='Kitten'?.105:extent.x*scale*.41;
    reach=.277+extent.z*scale*.46;
    prop.scale.setScalar(scale);
    prop.position.y=prop.name==='Lamb'?-.053:prop.name==='Flowers'?-.052:.018;
    grip.add(prop);
  }
  function hands(target) {
    target.lerpVectors(arms[0].hand,arms[1].hand,.5);
    return body.localToWorld(target);
  }

  // Solve the elbow in the plane between the reach and the outward bend.
  const axis=V(),elbow=V(),dir=V(),look=V(),origin=V(),orientation=new THREE.Quaternion();
  function link(mesh,a,b,length) {
    mesh.position.copy(a);
    dir.subVectors(b,a);
    mesh.scale.y=dir.length()/length;
    mesh.quaternion.setFromUnitVectors(up,dir.normalize());
  }
  function pose({s,upper,lower,shoulder,hand}) {
    axis.subVectors(hand,shoulder);
    const d=Math.max(.001,axis.length());
    axis.divideScalar(d);
    const along=.5*(d+(.28**2-.272**2)/d);
    elbow.set(s*.77,-1,-.38);
    elbow.addScaledVector(axis,-elbow.dot(axis)).normalize();
    elbow.multiplyScalar(Math.sqrt(Math.max(0,.28**2-along**2))).add(shoulder).addScaledVector(axis,along);
    link(upper,shoulder,elbow,.28);
    link(lower,elbow,hand,.272);
  }

  const duration={wave:1.8,give:1.2,receive:1.4,cheer:2,talk:Infinity};
  const smooth=THREE.MathUtils.smoothstep;
  let time=0,elapsed=0,action=null,yaw=0,oneHand=0,initialized=false;
  const offset=(id.charCodeAt(0)*.71+id.length*1.72)%3.8;
  function play(next) {
    action=next;
    elapsed=0;
  }
  function update(dt,state) {
    time+=dt;
    elapsed+=dt;
    if(elapsed>=duration[action]) action=null;
    const t=time+offset;
    const blend=initialized?1-Math.exp(-dt*17):1;
    const weight=action?smooth(elapsed,0,.22)*(1-smooth(elapsed,duration[action]-.32,duration[action])):0;
    const wave=action==='wave'?weight:0,talk=action==='talk'?weight:0;
    const cheer=action==='cheer'?weight:0;
    const hop=Math.max(0,Math.sin(elapsed*8.6))*cheer;
    rig.position.y+=(.118*hop-rig.position.y)*blend;
    body.position.set(.017*Math.sin(t*1.91),1.16+.006*Math.sin(t*2.7),0);
    body.rotation.x=gran?.084:.012;
    body.rotation.z=-.017*Math.sin(t*1.91);
    let angle=.093*Math.sin(t*1.34);
    if(state?.near&&Number.isFinite(state.lookX)&&Number.isFinite(state.lookZ)) {
      group.getWorldPosition(origin);
      group.getWorldQuaternion(orientation);
      look.set(state.lookX-origin.x,0,state.lookZ-origin.z).applyQuaternion(orientation.invert());
      angle=THREE.MathUtils.clamp(Math.atan2(look.x,look.z),-1.13,1.13);
    }
    yaw+=(angle-yaw)*(1-Math.exp(-dt*6.8));
    head.rotation.y=yaw;
    head.rotation.x+=(-.045+.026*Math.sin(t*2.7)+talk*.092*Math.sin(elapsed*8)-cheer*.16-head.rotation.x)*blend;
    head.rotation.z+=(.034*Math.sin(t*1.46)+.096*wave-head.rotation.z)*blend;
    eyes.scale.y=1-.96*Math.max(0,1-Math.abs((t%4.17)-2.5)/.089);

    oneHand+=((held?wave+talk:0)-oneHand)*blend;
    for(const arm of arms) {
      const {s,hand,goal}=arm;
      if(held) rest.set(s*spread,-.245,reach);
      else rest.set(s*(.246*w+.038),-.526,.107+.026*Math.sin(t*2.24+s));
      goal.copy(rest);
      if(action==='give'||action==='receive') {
        const stretch=action==='give'?smooth(elapsed,0,.47):1-smooth(elapsed,.58,1.11);
        const x=held?spread:.139;
        goal.set(s*x,-.228+.135*stretch,(held?reach:.36)+stretch*(held?.56-reach:.202));
      } else if(cheer) {
        if(held) goal.set(s*spread,-.124+.041*hop,.555);
        else goal.set(s*(.485+.05*hop),.423+.06*hop,.133);
      } else if(held&&(wave||talk)&&s===-1) {
        goal.set(-.102,-.229,reach);
      } else if(wave&&s===1) {
        goal.set(.485+.136*Math.sin(13*elapsed),.373+.034*Math.cos(26*elapsed),.177);
      } else if(talk&&s===1) {
        goal.set(.365+.079*Math.cos(elapsed*5),-.11+.111*Math.sin(elapsed*6),.341);
      }
      // Ease into gestures and return to the current rest pose, including cargo.
      goal.lerp(rest,1-weight);
      hand.lerp(goal,blend);
      pose(arm);
    }
    grip.position.lerpVectors(arms[0].hand,arms[1].hand,.5*(1-oneHand));
    initialized=true;
  }
  update(0);
  return {group,update,play,hold,hands};
}
