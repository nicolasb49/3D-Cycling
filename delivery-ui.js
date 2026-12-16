import {Vector3} from 'three';
import {createDeliveries, distanceTo, inReach} from './deliveries.js';

const colors = {start:'#176b54', pickup:'#b25c0b', deliver:'#cb3f51'};

export function createDeliveryUI(places, audio) {
  const deliveries = createDeliveries(places);
  const panel = document.getElementById('delivery');
  const goal = panel.querySelector('#goal');
  const detail = panel.querySelector('#detail');
  const distance = panel.querySelector('#distance');
  const bag = panel.querySelector('#bag');
  const pin = panel.querySelector('#pin');
  const button = panel.querySelector('#interact');
  const action = button.querySelector('span');
  const paths = {};
  for (const kind in colors) {
    paths[kind] = new Path2D(document.getElementById(kind+'-icon').getAttribute('d'));
  }
  const point = new Vector3();
  let focus, nearby, markers, message, until=0;

  function interact(x,z,elapsed) {
    const route = deliveries.route;
    const stop = deliveries.interact(x,z);
    if (!stop) return;
    if (stop.kind === 'deliver') {
      message = route;
      until = elapsed + 5;
    }
    audio.delivery(stop.kind);
    focus = null;
  }

  function show(stop, close) {
    focus = stop;
    nearby = close;
    const {route, inventory, targets} = deliveries;
    const kind = message ? 'deliver' : stop.kind;
    panel.style.setProperty('--accent',colors[kind]);
    for (const icon of panel.querySelectorAll('use')) icon.setAttribute('href','#'+kind+'-icon');
    // Draw the current stop last when several bearings coincide at the rim.
    markers = targets.map(t => ({
      x:t.place.x, z:t.place.z, color:colors[t.kind], icon:paths[t.kind], primary:t===stop
    })).sort((a,b) => a.primary-b.primary);

    button.hidden = !close;
    bag.replaceChildren();
    if (message) {
      goal.textContent = 'Delivered to '+message.to.name;
      detail.textContent = message.thanks;
      return;
    }
    if (kind === 'start') {
      goal.textContent = close ? route.title : 'Deliveries at '+stop.name.toLowerCase();
      detail.textContent = close ? 'For '+route.to.name+' · '+route.items.map(i => i.name.toLowerCase()).join(', ') : '';
      action.textContent = 'Start delivery';
      return;
    }
    action.textContent = kind === 'pickup' ? 'Pick up '+stop.item.name.toLowerCase() : 'Deliver to '+stop.name;
    goal.textContent = kind === 'pickup' ? stop.name : action.textContent;
    detail.textContent = kind === 'pickup' ? action.textContent : route.title;
    bag.textContent = inventory.size+'/'+route.items.length;
    for (const item of route.items) {
      const entry = document.createElement('span');
      entry.textContent = item.name;
      if (inventory.has(item)) entry.className = 'packed';
      bag.append(entry);
    }
  }

  // Project only the nearby objective into the HUD. The pin never enters the
  // 3D scene, so it cannot change lighting, water reflections or collisions.
  function project(place, camera, meters) {
    if (nearby || message || meters > 105 || !place.object.visible) {
      pin.hidden = true;
      return;
    }
    const height = place.type === 'barn' ? 10.8 : 6.7;
    point.copy(place.object.position);
    point.y += Math.min(height, 3+meters*.1);
    camera.updateMatrixWorld();
    point.project(camera);
    pin.hidden = point.z>1 || point.z< -1 || Math.abs(point.x)>.95 || Math.abs(point.y)>.85;
    if (pin.hidden) return;
    pin.style.transform = 'translate(-50%,-100%) translate('+
      (1+point.x)*innerWidth/2+'px,'+(1-point.y)*innerHeight/2+'px)';
    pin.style.opacity = Math.min(1,(105-meters)/20);
  }

  function update(x,z,camera,elapsed) {
    const stop = deliveries.nearest(x,z);
    const close = inReach(stop,x,z);
    if (message && (elapsed>=until || close)) {
      message = null;
      focus = null;
    }
    if (stop!==focus || close!==nearby) show(stop,close);
    const meters = distanceTo(stop,x,z);
    const label = close || message ? '' : Math.round(meters)+' m';
    if (distance.textContent!==label) distance.textContent = label;
    project(stop.place,camera,meters);
    return markers;
  }

  return {button, interact, update};
}
