import { elevation, roads, woods, places } from './world.js';

const extent = 512;
const radius = 100;
const diameter = 148;
const center = diameter / 2;

function disc(c,x,y,r,fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fill();
}

// Draw the terrain at the same two-meter spacing as the 3D surface.
function relief() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = extent;
  const c = tile.getContext('2d');
  const data = c.createImageData(extent,extent);
  let i = 0;
  for (let z=1-extent; z<extent; z+=2) {
    for (let x=1-extent; x<extent; x+=2) {
      const h = elevation(x,z);
      const shade =
        h < -1.2 ? 0x40bee7 :
        h < -.42 ? 0x57d4ee :
        h < 0 ? 0x8be4e9 :
        h < .52 ? 0xffe6a8 :
        h < 4 ? 0x97d969 :
        h < 8 ? 0xa2df6c :
        h < 13 ? 0xabe472 :
        h < 17 ? 0xb4e975 : 0xbfee82;
      data.data[i++] = shade >> 16;
      data.data[i++] = (shade >> 8) & 255;
      data.data[i++] = shade & 255;
      data.data[i++] = 255;
    }
  }
  c.putImageData(data,0,0);
  return tile;
}

function atlas() {
  const map = document.createElement('canvas');
  map.width = map.height = 4*extent;
  const c = map.getContext('2d');
  c.drawImage(relief(),0,0,map.width,map.height);
  c.scale(2,2);
  c.translate(extent,extent);
  c.lineCap = c.lineJoin = 'round';

  for (const [x,z,s] of woods) disc(c,x+.6,z+1.1,4.4*s,'#58b759');
  for (const [x,z,s] of woods) {
    disc(c,x,z,4.2*s,s > 1.14 ? '#36ac61' : '#46ba62');
    disc(c,x-.7,z-1,3.2*s,s > 1.14 ? '#52c564' : '#64ca62');
  }

  const paths = new Path2D();
  for (const road of roads) {
    paths.moveTo(road[0].x,road[0].z);
    for (const {x,z} of road) paths.lineTo(x,z);
  }
  c.lineWidth = 8.3;
  c.strokeStyle = '#d1bc77';
  c.stroke(paths);
  c.lineWidth = 5.9;
  c.strokeStyle = '#fff9df';
  c.stroke(paths);

  for (const {x,z,type} of places) {
    c.save();
    c.translate(x,z);
    c.rotate(-.43);
    if (type === 'mill') {
      disc(c,0,0,7,'#fff9e8');
      disc(c,0,0,5,'#ea6240');
      c.beginPath();
      c.moveTo(-7,0); c.lineTo(7,0);
      c.moveTo(0,-7); c.lineTo(0,7);
      c.strokeStyle = '#fff9e8';
      c.lineWidth = 2.4;
      c.stroke();
    } else {
      const w = type === 'barn' ? 13 : 10;
      c.fillStyle = '#fff9e8';
      c.fillRect(-w/2-1,-5,w+2,10);
      c.fillStyle = '#dd593b';
      c.fillRect(-w/2,-4,w,8);
      c.fillStyle = '#ff8b57';
      c.fillRect(-w/2,-4,w,4);
    }
    c.restore();
  }
  return map;
}

export function createMap(canvas) {
  const map = atlas();
  const c = canvas.getContext('2d');
  const scale = 3;
  canvas.width = canvas.height = diameter * scale;
  c.scale(scale,scale);
  c.translate(center,center);
  c.beginPath();
  c.arc(0,0,center,0,Math.PI*2);
  c.clip();
  c.lineJoin = 'round';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const noMarkers = [];
  let previousX, previousZ, previousHeading, previousMarkers;

  return function draw(x,z,heading,markers=noMarkers) {
    if (x===previousX && z===previousZ && heading===previousHeading && markers===previousMarkers) return;
    previousX=x;
    previousZ=z;
    previousHeading=heading;
    previousMarkers=markers;
    c.save();
    c.fillStyle = '#40bee7';
    c.fillRect(-center,-center,diameter,diameter);
    c.rotate(-heading);
    c.scale(center/radius,center/radius);
    c.drawImage(map,-extent-x,-extent-z,2*extent,2*extent);
    c.restore();

    // Keep symbols upright as the trail rotates. Distant stops hug the rim,
    // while the nearest stop stays clear of the rider and the north label.
    // Things to collect are plain dots at their exact position.
    const sin=Math.sin(heading), cos=Math.cos(heading);
    let north=62;
    for (const m of markers) {
      const dx=m.x-x, dz=m.z-z;
      const d=Math.hypot(dx,dz);
      if (!d) continue;
      const px=(dx*cos+dz*sin)*center/radius, py=(dz*cos-dx*sin)*center/radius;
      if (m.area) {
        const size=m.area*center/radius;
        disc(c,px,py,size,'#fffef566');
        c.lineWidth=2.5;
        c.strokeStyle=m.color;
        c.setLineDash([5,4]);
        c.stroke();
        c.setLineDash([]);
        // Inside the circle a marker in the middle would only mislead.
        if (d < m.area) continue;
      }
      if (m.dot) {
        if (d*center/radius < center-6) {
          disc(c,px,py,4.4,'#fffef5');
          disc(c,px,py,3,m.color);
        }
        continue;
      }
      const r=Math.max(26,Math.min(59,d*center/radius));
      const mx=(dx*cos+dz*sin)*r/d, my=(dz*cos-dx*sin)*r/d;
      const size=m.primary ? 11 : 7.5;
      if (Math.hypot(mx+62*sin,my+62*cos)<size+10) north=r-size-10;
      disc(c,mx,my+1,size+1.5,'#16443655');
      disc(c,mx,my,size+1.5,'#fffef5');
      disc(c,mx,my,size,m.color);
      c.save();
      c.translate(mx,my);
      c.scale(size/16,size/16);
      c.translate(-12,-12);
      c.fillStyle='#fffef5';
      c.fill(m.icon,'evenodd');
      c.restore();
    }
    const nx = -north * sin;
    const ny = -north * cos;
    disc(c,nx,ny+.9,8.5,'#22605844');
    disc(c,nx,ny,8.5,'#fffff8');
    c.fillStyle = '#24524a';
    c.font = '900 11px Nunito, sans-serif';
    c.fillText('N',nx,ny+.7);

    c.beginPath();
    c.moveTo(0,-11);
    c.lineTo(8.5,8);
    c.lineTo(0,5);
    c.lineTo(-8.5,8);
    c.closePath();
    c.save();
    c.shadowColor = '#16443680';
    c.shadowOffsetY = 3;
    c.shadowBlur = 7;
    c.lineWidth = 4.5;
    c.strokeStyle = '#fff';
    c.stroke();
    c.restore();
    c.fillStyle = '#ff5737';
    c.fill();
  };
}
