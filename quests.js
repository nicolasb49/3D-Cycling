// Addresses refer to existing landmarks. Each entry in a basket is one pickup.
const home = {id:'home', name:'Home', who:'Poppy'};
const grandma = {id:'grandma', name:'Grandma’s cottage', who:'Grandma'};
const bakery = {id:'bakery', name:'Pine Bakery', who:'Pino'};
const farm = {id:'farm', name:'Clover Farm', who:'Rosa'};
const mill = {id:'mill', name:'Clover Mill', who:'Otto'};
const orchard = {id:'orchard', name:'Daisy Orchard', who:'Daisy'};
const hives = {id:'hives', name:'Lakeside Hives', who:'Bea'};
const dairy = {id:'dairy', name:'Willow Dairy', who:'Will'};
const berries = {id:'berries', name:'Sunrise Farm', who:'Sunny'};
export const neighbors = [home,grandma,bakery,farm,mill,orchard,hives,dairy,berries];

// An errand can combine pickups in any order, things to ride through and
// something hidden inside a search area. A limit in seconds only earns a bonus.
export const quests = [
  {
    id:'pancakes', title:'Grandma’s pancakes', from:home, to:grandma, reward:60,
    ask:['Grandma wants to make pancakes, but her cupboard is empty!', 'Can you bring her flour and eggs?'],
    items:[{name:'Flour', at:mill, say:'Freshly ground this morning!'}, {name:'Eggs', at:farm, say:'Mind the bumps with those!'}],
    thanks:['There you are, dear! Flour and eggs, and not one of them cracked.', 'The first pancake is yours.']
  },
  {
    id:'letters', title:'Letters in the wind', from:mill, to:grandma, reward:60,
    ask:['Whoosh! One gust and the letters flew all along the trail to Sunrise Hills.', 'They are all for your Grandma. Ride through them to catch them!'],
    gather:{name:'Letter', label:'letters', road:1, from:.05, to:.52, count:8},
    thanks:['Oh, letters! You caught every single one?', 'Sit down, I’ll read you the funny ones.']
  },
  {
    id:'kitten', title:'Where is Biscuit?', from:grandma, to:grandma, reward:70,
    ask:['Biscuit didn’t come home for breakfast. He is such a curious kitten.', 'Would you look around for him? Listen for his meow!'],
    search:{name:'Kitten', label:'Biscuit', sound:'meow', hides:[[182,76],[140,73],[84,169],[226,221]]},
    thanks:['Biscuit! There you are, you little rascal.', 'He looks very proud of that basket ride. Thank you, dear.']
  },
  {
    id:'pies', title:'Hot pie express', from:bakery, to:grandma, reward:60, limit:75, bonus:30,
    ask:['One cherry pie for your Grandma, straight from the oven.', 'Get there while it is hot and I’ll add a bonus!'],
    gives:['Pie'],
    thanks:['It’s still steaming! You must have flown here.'],
    late:['Lukewarm pie is still pie, dear. Come in for a slice!']
  },
  {
    id:'lamb', title:'The runaway lamb', from:farm, to:farm, reward:70,
    ask:['My smallest lamb squeezed through the fence again!', 'It can’t be far. Follow the bleating and carry it home for me?'],
    search:{name:'Lamb', label:'the lamb', sound:'baa', hides:[[91,-12],[44,-46],[15,-39],[121,-58]]},
    thanks:['Back with your mother, little one!', 'I’ll fix that fence today. Probably.']
  },
  {
    id:'apples', title:'Baked apples', from:orchard, to:grandma, reward:70,
    ask:['The first apples of the year always go to your Grandma.', 'Baked apples need honey. Could you fetch a jar from Bea on the way?'],
    gives:['Apples'],
    items:[{name:'Honey', at:hives, say:'The bees send their regards!'}],
    thanks:['Apples and honey! The whole house will smell wonderful.', 'Take one for the ride home.']
  },
  {
    id:'lap', title:'Lap of the lake', from:dairy, to:dairy, reward:60, limit:115, bonus:40,
    ask:['Nobody has ever beaten my time around the lake.', 'Follow the flags all the way around. Ready when you are!'],
    gather:{name:'Flag', label:'flags', road:0, from:.7, to:1.63, count:10, ordered:true},
    thanks:['You beat my record! I need a new bike. Or new legs.'],
    late:['A fine lap! My record stands, though. Come back with a faster bike.']
  },
  {
    id:'picnic', title:'A lakeside picnic', from:home, to:grandma, reward:80,
    ask:['Grandma wants a picnic by the lake today!', 'We need bread, cheese and pears. Can I have the biggest pear?'],
    items:[{name:'Bread', at:bakery, say:'Still warm. No nibbling!'}, {name:'Cheese', at:dairy, say:'My best wheel. It rolls, too!'}, {name:'Pears', at:orchard, say:'Sweet as sunshine!'}],
    thanks:['What a feast! I saved us a spot by the lake.']
  },
  {
    id:'flowers', title:'Flowers for the bees', from:hives, to:hives, reward:80,
    ask:['My bees are looking for a new favorite flower.', 'Pick five bunches in Daisy Downs? They grow off the trail, so watch your wheels.'],
    gather:{name:'Flowers', label:'bunches', points:[[-35,235],[-77,228],[-22,293],[11,278],[-72,264]]},
    thanks:['Listen to them hum! They love every one.', 'There will be extra honey this summer.']
  },
  {
    id:'shortcake', title:'Berry shortcake', from:berries, to:grandma, reward:80,
    ask:['Look at these berries! They are begging to be a shortcake.', 'Your Grandma has the recipe. She only needs flour and cream.'],
    gives:['Berries'],
    items:[{name:'Flour', at:mill, say:'Extra fine, for extra fine cake!'}, {name:'Cream', at:dairy, say:'Careful, it splashes!'}],
    thanks:['Berries, flour and cream. You know what that means!', 'Come in for a slice, dear.']
  },
  {
    id:'birthday', title:'Grandma’s birthday', from:home, to:grandma, reward:150, party:true,
    ask:['Shh! It’s Grandma’s birthday and the whole valley is coming.', 'We still need the cake, flowers and honey. Don’t tell her!'],
    items:[{name:'Cake', at:bakery, say:'Three layers! Steady hands!'}, {name:'Flowers', at:orchard, say:'I picked the prettiest ones.'}, {name:'Honey', at:hives, say:'Golden, just like her heart.'}],
    thanks:['All of you came? For me?', 'This is the best birthday I have ever had. And you made it happen, dear.']
  }
];

const pickupReach = 5;

export function distanceTo(stop, x, z) {
  return Math.hypot(stop.x-x, stop.z-z);
}

// Use the whole yard, including the approach from the trail outside the walls.
export function inReach(stop, x, z) {
  return distanceTo(stop,x,z) <= stop.reach;
}

export function createQuests(places, roads, {book=quests, done=[], random=Math.random}={}) {
  function stop(kind, address, item) {
    const place = places.find(p => p.id === address.id);
    if (!place) throw new Error('Unknown address ' + address.id);
    return {kind, place, name:address.name, who:address.who, item,
      x:place.x, z:place.z, reach:place.type === 'barn' ? 12.5 : 11};
  }
  function gather(spec) {
    let points = spec.points;
    if (!points) {
      const road = roads[spec.road];
      points = Array.from({length:spec.count},(_,i) => {
        const along = spec.from+(spec.to-spec.from)*i/(spec.count-1);
        const p = road[Math.round(along*(road.length-1))%(road.length-1)];
        const side = spec.ordered ? 0 : 1.3*Math.sin(i*2.1);
        return [p.x+p.nx*side, p.z+p.nz*side, Math.atan2(-p.nz,p.nx)];
      });
    }
    return points.map(([x,z,angle=0]) => ({kind:'gather', x, z, angle, reach:spec.ordered ? 4.6 : 2.5, item:spec}));
  }
  function hide(spec) {
    const [x,z] = spec.hides[Math.floor(random()*spec.hides.length)];
    const angle = random()*Math.PI*2, offset = 9+random()*13;
    return {kind:'search', x, z, reach:pickupReach, item:spec,
      area:{x:x+offset*Math.cos(angle), z:z+offset*Math.sin(angle), radius:34}};
  }

  const starts = new Map(book.map(quest => [quest,stop('start',quest.from)]));
  for (const quest of book) {
    stop('deliver',quest.to);
    for (const item of quest.items || []) stop('pickup',item.at);
  }
  const finished = new Set(done.filter(id => book.some(quest => quest.id === id)));
  if (finished.size === book.length) finished.clear();
  let quest, targets, inventory=[], remaining=0;

  // Begin with a single request. Later on, up to three neighbors ask at once.
  // The party waits until everybody else has been helped.
  function offer() {
    const open = book.filter(q => !finished.has(q.id));
    const ready = open.filter(q => !q.party || open.length === 1);
    const chosen = [];
    for (const q of ready) {
      if (!chosen.some(c => c.from.id === q.from.id)) chosen.push(q);
      if (chosen.length === (finished.size ? 3 : 1)) break;
    }
    quest = undefined;
    inventory = [];
    remaining = 0;
    targets = chosen.map(q => Object.assign(starts.get(q),{quest:q}));
  }

  function nextLeg() {
    if (!targets.length) targets = [stop('deliver',quest.to)];
  }
  function begin(next) {
    quest = next;
    inventory = [...(quest.gives || [])];
    remaining = quest.limit || 0;
    targets = quest.items ? quest.items.map(item => stop('pickup',item.at,item))
      : quest.gather ? gather(quest.gather) : quest.search ? [hide(quest.search)] : [];
    nextLeg();
  }

  // Flags count in order. Everything else can be collected in any direction.
  function reachable() {
    return quest?.gather?.ordered ? targets.slice(0,1) : targets;
  }
  function nearest(x,z) {
    return reachable().reduce((a,b) => distanceTo(a,x,z) <= distanceTo(b,x,z) ? a : b);
  }

  // Starting, picking up and handing over always takes an explicit interaction.
  function interact(x,z) {
    const target = nearest(x,z);
    if (target.kind === 'gather' || !inReach(target,x,z)) return;
    if (target.kind === 'start') {
      begin(target.quest);
      return {kind:'start', stop:target, quest};
    }
    if (target.kind === 'deliver') {
      const completed = quest, onTime = !quest.limit || remaining > 0;
      const reward = quest.reward+(quest.limit && onTime ? quest.bonus : 0);
      const cargo = inventory;
      finished.add(quest.id);
      const allDone = finished.size === book.length;
      if (allDone) finished.clear();
      offer();
      return {kind:'deliver', stop:target, quest:completed, cargo, reward, onTime, allDone};
    }
    inventory.push(target.item.name);
    targets = targets.filter(t => t !== target);
    nextLeg();
    return {kind:target.kind, stop:target, quest};
  }

  // Riding advances the clock and collects anything lying on the trail.
  function ride(x,z,dt) {
    if (!quest) return;
    remaining = Math.max(0,remaining-dt);
    if (!quest.gather || targets[0].kind !== 'gather') return;
    const target = nearest(x,z);
    if (!inReach(target,x,z)) return;
    if (!quest.gather.ordered) inventory.push(target.item.name);
    targets = targets.filter(t => t !== target);
    nextLeg();
    return {kind:'gather', stop:target, quest};
  }

  offer();
  return {
    nearest, interact, ride,
    abandon() { if (quest) offer(); },
    get quest() { return quest },
    get targets() { return targets },
    get inventory() { return inventory },
    get remaining() { return remaining },
    get done() { return [...finished] }
  };
}
