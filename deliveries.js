// Addresses refer to existing landmarks. Each entry in a basket is one pickup.
const bakery = {id:'bakery', name:'Pine Bakery'};
const farm = {id:'farm', name:'Clover Farm'};
const mill = {id:'mill', name:'Clover Mill'};
const orchard = {id:'orchard', name:'Daisy Orchard'};
const hives = {id:'hives', name:'Lakeside Hives'};
const dairy = {id:'dairy', name:'Willow Dairy'};
const berries = {id:'berries', name:'Sunrise Farm'};

const visit = {from:{id:'home', name:'Home'}, to:{id:'grandma', name:'Grandma'}};
export const missions = [
  {
    ...visit, title:'Grandma’s pancakes',
    items:[{name:'Flour', at:mill}, {name:'Eggs', at:farm}],
    thanks:'“The first pancake is yours!”'
  },
  {
    ...visit, title:'Baked apples',
    items:[{name:'Apples', at:orchard}, {name:'Honey', at:hives}],
    thanks:'“Take one for the ride home!”'
  },
  {
    ...visit, title:'A lakeside picnic',
    items:[{name:'Bread', at:bakery}, {name:'Cheese', at:dairy}, {name:'Pears', at:orchard}],
    thanks:'“I saved us a spot by the lake.”'
  },
  {
    ...visit, title:'Berry shortcake',
    items:[{name:'Flour', at:mill}, {name:'Cream', at:dairy}, {name:'Berries', at:berries}],
    thanks:'“Come in for a slice, dear!”'
  }
];

export function distanceTo(stop, x, z) {
  return Math.hypot(stop.place.x-x, stop.place.z-z);
}

// Use the whole yard, including the approach from the trail outside the walls.
export function inReach(stop, x, z) {
  return distanceTo(stop,x,z) <= (stop.place.type === 'barn' ? 12.5 : 11);
}

export function createDeliveries(places, orders=missions) {
  function stop(kind, address, item) {
    const place = places.find(p => p.id === address.id);
    if (!place) throw new Error('Unknown delivery address ' + address.id);
    return {kind, place, name:address.name, item};
  }
  const routes = orders.map(order => ({
    ...order,
    start:stop('start', order.from),
    pickups:order.items.map(item => stop('pickup', item.at, item)),
    destination:stop('deliver', order.to)
  }));
  let index = 0;
  const inventory = new Set();
  let targets = [routes[index].start];

  function nearest(x,z) {
    return targets.reduce((a,b) => distanceTo(a,x,z) <= distanceTo(b,x,z) ? a : b);
  }

  // Only an explicit interaction changes the route or the contents of the bag.
  function interact(x,z) {
    const target = nearest(x,z);
    if (!inReach(target,x,z)) return;
    const route = routes[index];
    if (target.kind === 'start') {
      targets = route.pickups;
    } else if (target.kind === 'pickup') {
      inventory.add(target.item);
      targets = targets.filter(t => t !== target);
      if (!targets.length) targets = [route.destination];
    } else {
      inventory.clear();
      index = (index+1) % routes.length;
      targets = [routes[index].start];
    }
    return target;
  }

  return {
    nearest, interact, inventory,
    get route() { return routes[index] },
    get targets() { return targets }
  };
}
