// Each part has three upgrades. The first entry describes the bike as delivered.
export const parts = [
  {id:'gears', name:'Gears', effect:'Higher top speed', tiers:['Village gears','Tall gears','Race gears','Falcon gears']},
  {id:'wheels', name:'Wheels', effect:'Faster acceleration', tiers:['Spoked wheels','Light wheels','Deep rims','Comet discs']},
  {id:'tires', name:'Tires', effect:'More speed on grass', tiers:['Trail tires','Knobby tires','Meadow tires','Goat tires']},
  {id:'brakes', name:'Brakes', effect:'Shorter stops, tighter turns', tiers:['Rim brakes','Disc brakes','Sport discs','Feather brakes']}
];
export const prices = [50,90,150];
const top = [12,13.9,15.8,18];
const push = [4.18,5.1,6.1,7.3];
const grass = [1,.68,.4,.16];
const stopping = [8.7,11,13.5,16.5];
const stiffness = [.78,.68,.57,.45];

export function tuning({gears,wheels,tires,brakes}) {
  return {top:top[gears], push:push[wheels], grass:grass[tires], brake:stopping[brakes], stiffness:stiffness[brakes]};
}

// Forward acceleration on level or sloping ground in metres per second squared.
export function acceleration(bike, speed, {pedal, brake, offroad, incline=0}) {
  const drive = pedal ? bike.push*(1-(speed/bike.top)**2) : -.52-.029*speed*speed;
  const rough = offroad ? bike.grass*(.75+.025*speed*speed) : 0;
  return drive-rough-(brake ? bike.brake : 0)-6*Math.sin(incline);
}

// Sharp steering eases off at speed. Better brakes keep more of it.
export function turnRate(bike, speed) {
  return 1.72-Math.min(1,speed/12)*bike.stiffness;
}

export function ratings(levels) {
  const bike = tuning(levels);
  // Solve for the speed at which pedaling and rolling through grass balance.
  const meadow = Math.sqrt((bike.push-.75*bike.grass)/(bike.push/bike.top**2+.025*bike.grass));
  let speed=0, sprint=0;
  while (speed < 8) {
    speed += .02*acceleration(bike,speed,{pedal:true});
    sprint += .02;
  }
  // Braking on level ground from 12 m/s, the original top speed.
  let stop=0;
  speed=12;
  while (speed > 0) {
    speed += acceleration(bike,speed,{brake:true})/60;
    stop += Math.max(0,speed)/60;
  }
  return {
    gears:{value:Math.round(bike.top*3.6), unit:'km/h top speed'},
    wheels:{value:sprint.toFixed(1), unit:'s to 29 km/h'},
    tires:{value:Math.round(meadow*3.6), unit:'km/h on grass'},
    brakes:{value:stop.toFixed(1), unit:'m to stop from 43 km/h'}
  };
}

const whole = n => Number.isFinite(n) ? Math.min(999999,Math.max(0,Math.floor(n))) : 0;

export function createWorkshop(saved={}) {
  let coins = whole(saved.coins);
  const levels = {};
  for (const {id} of parts) levels[id] = Math.min(prices.length,whole(saved.levels?.[id]));
  const price = id => prices[levels[id]];
  return {
    levels, price,
    get coins() { return coins },
    earn(amount) { coins += amount; },
    canBuy:id => price(id) <= coins,
    affordable:() => parts.some(({id}) => price(id) <= coins),
    buy(id) {
      const cost = price(id);
      if (!(cost <= coins)) return false;
      coins -= cost;
      levels[id]++;
      return true;
    }
  };
}

// Browsers may refuse storage for local files. The ride then lasts one session.
const slot = 'clover-valley';
export function load() {
  try { return JSON.parse(localStorage.getItem(slot)) || {}; } catch { return {}; }
}
export function save(state) {
  try { localStorage.setItem(slot,JSON.stringify(state)); } catch {}
}
