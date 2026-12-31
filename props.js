import * as THREE from 'three';
import { part } from './rider.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const tau = Math.PI*2, cream = 0xfff5cf, white = 0xfffef2, red = 0xec3043,
      gold = 0xffb512, leaf = 0x78b62b, stem = 0x397d38, brown = 0x793d26,
      crust = 0xc9742f, wheat = 0xffc15b, ink = 0x312438, teal = 0x009d9b;

function pet(group, lamb) {
  const wool=0xfff4db, fur=lamb?0x493544:0xff8c21, stripe=0xc44917;
  part(group,V(),({ball,rod}) => {
    if (lamb) {
      ball(wool,V(0,.27,-.036),.18,.167,.233);
      for (const s of [-1,1]) {
        for (const z of [-.16,.114]) {
          rod(fur,V(s*.096,.03,z),V(s*.096,.22,z),.032,.048);
          rod(ink,V(s*.096,0,z),V(s*.096,.049,z),.043,.037);
        }
        for (let i=0;i<4;i++) {
          const z=-.188+.1*i;
          ball(wool,V(s*.115,.235,z),.083,.097,.086);
          ball(wool,V(s*.087,.336,z),.092);
        }
      }
      ball(wool,V(0,.25,-.2),.135,.121,.092);
      rod(teal,V(0,.319,.117),V(0,.355,.117),.142);
      ball(gold,V(0,.302,.252),.035);
    } else {
      ball(fur,V(0,.114,-.022),.098,.114,.101);
      ball(cream,V(0,.122,.043),.067,.091,.053);
      for (const s of [-1,1]) {
        ball(fur,V(.065*s,.064,-.037),.055,.061,.072);
        rod(fur,V(.044*s,.022,.074),V(.059*s,.151,.034),.026,.035);
        ball(cream,V(.044*s,.023,.086),.034,.023,.042);
        ball(cream,V(.091*s,.021,.01),.027,.021,.039);
      }
      rod(red,V(0,.137),V(0,.159),.102);
      ball(gold,V(0,.133,.107),.019);
    }
  });
  const tail=part(group,lamb?V(0,.3,-.24):V(.06,.069,-.08),({ball,rod}) => {
    if (lamb) {
      ball(wool,V(0,.018,-.054),.059,.064,.078);
    } else {
      const curve=[V(),V(.09,-.022,-.042),V(.129,0,-.045),V(.141,.049,-.04),V(.131,.091,-.04),V(.107,.112,-.035)];
      for (let i=1;i<curve.length;i++) {
        const c=i===5?cream:i%2?fur:stripe;
        rod(c,curve[i-1],curve[i],.023);
        ball(c,curve[i],.023);
      }
    }
  });
  tail.name='tail';
  const head=part(group,lamb?V(0,.421,.178):V(0,.247,.032),({ball,rod}) => {
    ball(fur,V(),.136,.108,.11);
    for (const s of [-1,1]) {
      if (lamb) {
        ball(fur,V(.156*s,.022),.043,.089,.036,[0,0,.98*s]);
        ball(0xd88685,V(.16*s,.017,.024),.024,.059,.02,[0,0,.98*s]);
        for(let i=0;i<3;i++) ball(wool,V(s*(.021+.042*i),.103-.009*i,.031),.055);
      } else {
        rod(fur,V(s*.078,.045),V(s*.111,.145,-.008),.064,.008,5);
        rod(0xff9a87,V(s*.082,.075,.042),V(s*.109,.131,.011),.029,.004,4);
        for(let i=0;i<2;i++) ball(stripe,V(s*.109,-.017+i*.029,.055),.029,.008,.015,[0,s*.77,s*.26]);
      }
      ball(ink,V(s*.056,.002,.095),.032,.038,.019);
      ball(lamb?0xb47250:0x79c6a9,V(s*.056,-.004,.101),.027,.031,.017);
      ball(0x211428,V(s*.056,.003,.107),.024,.03,.015);
      ball(white,V(s*.056-.009,.017,.12),.009);
      ball(white,V(s*.056+.01,-.01,.119),.004);
      ball(0xff8779,V(.087*s,-.035,.071),.021,.009,.009,[0,.64*s,0]);
      ball(lamb?0xb68272:cream,V(.02*s,-.043,.099),.031,.024,.016);
      rod(ink,V(0,-.041,.116),V(.011*s,-.05,.116),.003);
      rod(ink,V(.011*s,-.05,.116),V(.023*s,-.046,.116),.003);
    }
    if (!lamb) for (let i=-1;i<=1;i++) ball(stripe,V(i*.033,.077,.07),.01,.033,.011,[-.8,0,-i*.18]);
    ball(ink,V(0,-.031,.115),.015,.011,.009);
    ball(0xfa8484,V(0,-.029,.12),.012,.008,.006);
  });
  head.name='head';
}

function groceries(name,{ball,rod,box,shape,mesh}) {
  const hoop=(c,y,r,w)=>mesh(new THREE.TorusGeometry(r,w,6,24),c,V(0,y),[Math.PI/2,0,0]);
  const column=(c,y,h,r,top=r)=>rod(c,V(0,y),V(0,y+h),r,top,24);
  if (name==='Apples'||name==='Pears'||name==='Berries') {
    const berries=name==='Berries', pears=name==='Pears';
    box(berries?teal:brown,V(0,.012),.364,.024,.246);
    for (const s of [-1,1]) {
      for (let i=0;i<2;i++) {
        const y=.038+i*.065, c=berries?(i?0x35ccbf:teal):(i?0xefaa58:0xd98645);
        box(c,V(0,y,.121*s),.364,.055,.013);
        box(c,V(.175*s,y),.014,.055,.24);
      }
      for (const t of [-1,1]) {
        box(berries?cream:wheat,V(.151*s,.075,.105*t),.032,.15,.027);
        if (!berries) ball(brown,V(.15*s,.104,.129*t),.006);
      }
    }
    if (berries) {
      for(let j=0;j<3;j++) for(let i=0;i<5;i++) {
        const x=(i-2)*.064,z=(j-1)*.067,y=.147+.016*Math.sin(i*3+j*5);
        ball((i+j)%3?0xcb1946:0x54428e,V(x,y,z),.037,.044,.036);
        ball(leaf,V(x,y+.04,z),.024,.008,.013,[0,i,.3]);
      }
      for(const s of [-1,1]) {
        ball(red,V(s*.075,.188),.039,.044,.036);
        ball(leaf,V(s*.075,.229),.024,.008,.013);
      }
    } else {
      for(let j=0;j<2;j++) for(let i=0;i<3;i++) {
        const x=(i-1)*.109,z=.054-j*.108,y=.14+.009*Math.sin(i*7+j);
        const c=pears?((i+j)%2?0xbad634:0xf4de42):((i+j)%2?red:0xff5726);
        ball(c,V(x,y,z),.059,.06,.058);
        if(pears) ball(c,V(x+.009,y+.041,z),.039,.061,.039);
        const h=y+(pears?.097:.054);
        rod(brown,V(x,h-.012,z),V(x+.016,h+.031,z),.005);
        ball(leaf,V(x-.012,h+.023,z),.029,.009,.014,[0,j,-.39]);
      }
    }
  } else if (name==='Eggs'||name==='Bread') {
    const bread=name==='Bread';
    shape(crust,[[0,.127,.09],[.12,.183,.131]]);
    for (let i=0;i<5;i++) {
      const y=.02+i*.025,w=.143+i*.011;
      shape(i%2?0xe29235:wheat,[[y-.01,w-.005,w*.74-.004],[y+.008,w+.004,w*.74+.003]]);
    }
    if (bread) {
      for (let i=-1;i<=1;i++) {
        const x=i*.101,z=i===0?.049:-.023;
        ball(i===0?0xee9938:0xe28329,V(x,.187,z),.065,i===0?.153:.191,.061,[0,-.1,-.28*i]);
        for(let j=0;j<3;j++) ball(0xffda86,V(x+i*.016*j,.19+j*.046,z+.056-j*.004),.044,.01,.009,[0,0,.37]);
      }
    } else {
      for(let j=-1;j<=1;j++) for(const s of [-1,1])
        ball((j+s)%2?white:0xffdcad,V(.096*j,.137,s*.049),.048,.071,.047,[0,0,-j*.21]);
      mesh(new THREE.TorusGeometry(.164,.012,6,16,Math.PI),wheat,V(0,.096));
    }
  } else if (name==='Flour') {
    shape(cream,[[0,.109,.081],[.027,.14,.094],[.129,.134,.09],[.228,.114,.079],[.278,.05,.048],[.342,.112,.073],[.354,.081,.05]],10);
    column(red,.266,.03,.068);
    ball(red,V(.055,.269,.038),.05,.015,.014,[0,0,-.78]);
    ball(0x27758c,V(0,.143,.083),.078,.084,.013);
    rod(wheat,V(0,.082,.098),V(0,.184,.098),.004);
    for (const s of [-1,1]) for (let i=0;i<3;i++)
      ball(wheat,V(.016*s,.121+i*.023,.098),.011,.023,.007,[0,0,-s*.82]);
    ball(wheat,V(0,.189,.098),.009,.02,.006);
  } else if (name==='Honey') {
    shape(0xf18608,[[0,.095,.095],[.024,.118,.118],[.165,.123,.123],[.202,.09,.09],[.24,.088,.088]]);
    column(gold,.219,.035,.109);
    hoop(wheat,.25,.102,.008);
    column(cream,.044,.104,.125);
    for (const s of [-1,1]) ball(white,V(s*.021,.13,.127),.016,.025,.008,[0,0,-s*.55]);
    ball(ink,V(0,.093,.125),.05,.031,.018);
    for(const s of [-1,1]) ball(gold,V(s*.017,.093,.137),.01,.029,.008);
  } else if (name==='Cream') {
    shape(0xc0d9eb,[[0,.116,.116],[.224,.116,.116],[.272,.077,.077],[.32,.077,.077]]);
    for(const y of [.022,.214]) hoop(0x5384a8,y,.114,.01);
    column(teal,.307,.022,.092);
    column(0x37658b,.329,.024,.03);
    for(const s of [-1,1]) mesh(new THREE.TorusGeometry(.049,.009,6,16),0x5280a1,V(s*.111,.182));
    ball(white,V(0,.116,.108),.053,.066,.015);
    ball(teal,V(0,.11,.123),.026,.028,.007);
    rod(teal,V(0,.116,.122),V(0,.156,.122),.025,.001);
  } else if (name==='Cheese') {
    const wedge = new THREE.Shape();
    wedge.moveTo(0,0);
    wedge.lineTo(.18*Math.cos(.79),.18*Math.sin(.79));
    wedge.absarc(0,0,.18,.79,tau-.23,false);
    wedge.closePath();
    mesh(new THREE.ExtrudeGeometry(wedge,{depth:.221,bevelEnabled:false,curveSegments:20}),0xffcf39,V(0,0,0),[-Math.PI/2,-Math.PI/2,0,'YXZ']);
    for(let i=0;i<7;i++) {
      const a=i*.82+.91;
      ball(0xe98a18,V(.116*Math.sin(a),.22,.116*Math.cos(a)),.021,.003,.022);
    }
    for(let i=0;i<7;i++) {
      const a=i*.79+.96;
      ball(0xf19418,V(.179*Math.sin(a),i%2?.072:.126,.179*Math.cos(a)),.026,.022,.007,[0,a,0]);
    }
  } else if (name==='Flowers') {
    shape(0xffd790,[[0,.045,.045],[.104,.032,.032],[.247,.137,.137]],9);
    hoop(red,.099,.037,.014);
    for (let i=0;i<7;i++) {
      const a=i*tau/6,x=i===6?0:.096*Math.sin(a),z=i===6?0:.096*Math.cos(a),y=i===6?.35:.283+.015*(i%2);
      rod(stem,V(0,.12),V(x,y,z),.008);
      ball(leaf,V(x*1.19,.247,z*1.19),.025,.067,.024,[0,a,-.73,'YXZ']);
      const c=[red,white,gold,0xff6694,0xab79ed,white,red][i];
      for(let j=0;j<6;j++) {
        const t=tau*j/6,u=.032*Math.cos(t),v=.032*Math.sin(t);
        ball(c,V(x+u*Math.cos(a)+v*.6*Math.sin(a),y-v*.8,z-u*Math.sin(a)+v*.6*Math.cos(a)),.023);
      }
      ball(gold,V(x,y,z),.027);
    }
  } else if (name==='Pie'||name==='Cake') {
    column(0x369599,0,.026,.186,.205);
    hoop(white,.025,.199,.007);
    if(name==='Cake') {
      column(0xff95ae,.025,.162,.167);
      column(cream,.082,.03,.169);
      column(white,.162,.038,.174);
      for(let i=0;i<14;i++) {
        const x=.148*Math.sin(i*tau/14),z=.148*Math.cos(i*tau/14);
        ball(white,V(x,.163,z),.03,.024+.018*(i%2),.03);
        ball(i%2?red:cream,V(x,.205,z),.024,.031,.024);
      }
      for(let i=-1;i<2;i++) {
        rod(i?teal:red,V(i*.069,.2),V(i*.069,.301),.013);
        ball(gold,V(i*.069,.324),.014,.028,.014);
      }
    } else {
      column(crust,.025,.088,.132,.178);
      ball(0xa0263a,V(0,.106),.166,.021,.166);
      for(let i=-2;i<=2;i++) {
        const w=Math.sqrt(.166**2-(i*.053)**2);
        box(wheat,V(i*.053,.125),.024,.014,2*w);
        box(0xfba841,V(0,.135,i*.053),2*w,.015,.027);
      }
      for(let i=0;i<26;i++) ball(wheat,V(.174*Math.sin(i*tau/26),.125,.174*Math.cos(i*tau/26)),.026);
      for (const s of [-1,1]) for(let i=0;i<7;i++) {
        const p=j=>V(.048*s+.013*Math.sin(j),.154+j*.02,0);
        rod(white,p(i),p(i+1),.01-i*.001,.009-i*.001);
      }
    }
  } else if (name==='Letter') {
    box(0xffbf43,V(0,.144),.436,.288,.034);
    box(white,V(0,.144),.416,.27,.04);
    for (const s of [-1,1]) {
      for (const t of [-1,1]) {
        rod(0xe6a24d,V(0,.121,.021*t),V(s*.207,.274,.021*t),.009);
        rod(0xffd177,V(0,.155,.019*t),V(s*.206,.013,.019*t),.006);
      }
      ball(0xb3223c,V(0,.125,s*.023),.068,.064,.015);
      ball(red,V(0,.125,s*.034),.055,.051,.011);
      for (const t of [-1,1]) ball(cream,V(t*.012,.127,s*.045),.014,.029,.005,[0,0,-t*.65]);
    }
  } else {
    box(0xf5ae58,V(0,.127),.325,.254,.258);
    box(wheat,V(0,.218),.338,.065,.269);
    box(red,V(0,.13),.047,.258,.274);
    box(red,V(0,.13),.342,.258,.044);
    for (const s of [-1,1]) mesh(new THREE.TorusGeometry(.044,.014,6,14).scale(1.33,.68,1),red,V(s*.055,.291),[0,0,s*.4]);
    ball(red,V(0,.278),.029);
  }
}

// Only the transforms are unique. Props in the scene, hands and basket share geometry.
const models = new Map();
export function createProp(name) {
  if (!models.has(name)) {
    const group = new THREE.Group();
    if (name==='Lamb'||name==='Kitten') pet(group,name==='Lamb');
    else part(group,V(),p=>groceries(name,p));
    group.name=typeof name==='string'?name:'Parcel';
    models.set(name,group);
  }
  return models.get(name).clone();
}
