import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createQuests, inReach, neighbors, quests} from '../quests.js';
import {doorstep, parking} from '../yards.js';

// Use the game's local Three.js files and the actual seeded world.
registerHooks({resolve(specifier, context, next) {
  const local = {
    'three':'three.module.js',
    'three/addons/utils/BufferGeometryUtils.js':'BufferGeometryUtils.js'
  }[specifier];
  if (!local) return next(specifier,context);
  return {url:new URL('../vendor/'+local,import.meta.url).href, shortCircuit:true};
}});
const {Scene} = await import('three');
const {makeWorld, places, roads, elevation, obstacles, rails, toRoad} = await import('../world.js');
makeWorld(new Scene());

const at = stop => stop.place ? [parking(stop.place).x,parking(stop.place).z] : [stop.x,stop.z];
const only = (...ids) => ({book:ids.map(id => quests.find(q => q.id === id))});
const begin = (...ids) => {
  const ride = createQuests(places,roads,only(...ids));
  const [start] = ride.targets;
  assert.equal(ride.interact(...at(start)).kind,'start');
  return ride;
};

function assertOpen(x, z, name) {
  assert.ok(elevation(x,z)>.17,name+' is dry');
  for (const p of obstacles) assert.ok(Math.hypot(p.x-x,p.z-z)>p.r+.26,name+' is clear of obstacles');
  for (const rail of rails) {
    const t = Math.max(0,Math.min(1,((rail.x-x)*rail.dx+(rail.z-z)*rail.dz)/rail.span));
    assert.ok(Math.hypot(rail.x-t*rail.dx-x,rail.z-t*rail.dz-z)>.46,name+' is clear of fences');
  }
}

test('every neighbor has a dry doorstep and an open place to park', () => {
  const addresses = places.filter(p => p.id).map(p => p.id);
  assert.equal(new Set(addresses).size,addresses.length);
  assert.deepEqual([...addresses].sort(),neighbors.map(n => n.id).sort());
  for (const place of places.filter(p => p.id)) {
    const person = doorstep(place), bike = parking(place);
    assert.ok(elevation(person.x,person.z)>.17,place.id);
    for (const side of [-.7,0,.7])
      assertOpen(bike.x+side*Math.sin(bike.heading),bike.z-side*Math.cos(bike.heading),place.id);
    const ahead = Math.hypot(person.x-bike.x-Math.sin(bike.heading),person.z-bike.z+Math.cos(bike.heading));
    assert.ok(ahead>.9 && ahead<2.2,'the basket is next to '+place.id);
    for (const other of places) if (other !== place)
      assert.ok(Math.hypot(other.x-bike.x,other.z-bike.z)>Math.hypot(place.x-bike.x,place.z-bike.z));
  }
});

test('everything to collect or find can be reached by bicycle', () => {
  for (const quest of quests) {
    if (quest.gather) for (const stop of begin(quest.id).targets) assertOpen(stop.x,stop.z,quest.id);
    for (const [x,z] of quest.search?.hides || []) {
      assertOpen(x,z,quest.id);
      assert.ok(toRoad(x,z)>4,'the hiding place is off the trail');
    }
  }
});

test('the search circle always contains the hiding place', () => {
  for (const id of ['kitten','lamb']) for (let i=0; i<50; i++) {
    const [target] = begin(id).targets;
    assert.ok(Math.hypot(target.x-target.area.x,target.z-target.area.z)<target.area.radius);
  }
});

test('riding past, remote actions and repeated input cannot advance an errand', () => {
  const ride = createQuests(places,roads,only('pancakes'));
  const [start] = ride.targets;
  ride.ride(...at(start),1);
  assert.equal(ride.quest,undefined);
  assert.equal(ride.interact(0,115),undefined);
  assert.equal(ride.interact(...at(start)).kind,'start');
  const [first,second] = ride.targets;
  assert.equal(ride.interact(...at(start)),undefined);
  assert.equal(ride.interact(...at(second)).stop,second);
  assert.equal(ride.interact(...at(second)),undefined);
  assert.deepEqual(ride.inventory,['Eggs']);
  assert.deepEqual(ride.targets,[first]);
  ride.interact(...at(first));
  const [destination] = ride.targets;
  assert.equal(destination.place.id,'grandma');
  assert.equal(ride.interact(...at(start)),undefined);
  const result = ride.interact(...at(destination));
  assert.deepEqual([...result.cargo].sort(),['Eggs','Flour']);
  assert.equal(result.reward,60);
  assert.deepEqual(ride.inventory,[]);
});

test('letters can be caught in any order but flags only count in sequence', () => {
  const letters = begin('letters');
  for (const stop of [...letters.targets].reverse())
    assert.equal(letters.ride(stop.x,stop.z,.01).stop,stop);
  assert.equal(letters.inventory.length,8);
  assert.equal(letters.targets[0].kind,'deliver');
  const lap = begin('lap'), flags = [...lap.targets];
  assert.equal(lap.ride(flags[3].x,flags[3].z,.01),undefined);
  for (const flag of flags) assert.equal(lap.ride(flag.x,flag.z,.01).stop,flag);
  assert.equal(lap.targets[0].kind,'deliver');
});

test('a bonus is paid only before the clock runs out', () => {
  for (const [wait,reward,onTime] of [[10,90,true],[80,60,false]]) {
    const ride = begin('pies');
    assert.deepEqual(ride.inventory,['Pie']);
    ride.ride(0,0,wait);
    const result = ride.interact(...at(ride.targets[0]));
    assert.equal(result.reward,reward);
    assert.equal(result.onTime,onTime);
  }
});

test('giving up drops the cargo and offers the errand again', () => {
  const ride = begin('pies');
  ride.abandon();
  assert.deepEqual(ride.inventory,[]);
  assert.equal(ride.quest,undefined);
  assert.equal(ride.targets[0].quest.id,'pies');
});

test('all errands can be completed, the party comes last and then a new round begins', () => {
  const ride = createQuests(places,roads), order = [];
  assert.equal(ride.targets.length,1);
  assert.equal(ride.targets[0].quest.id,'pancakes');
  for (let step=0, finished=false; !finished; step++) {
    assert.ok(step<200);
    const [stop] = ride.targets;
    if (stop.kind === 'gather') { ride.ride(stop.x,stop.z,.01); continue; }
    if (!ride.quest) {
      assert.ok(ride.targets.length<=3);
      assert.equal(new Set(ride.targets.map(t => t.place)).size,ride.targets.length);
    }
    const event = ride.interact(...at(stop));
    assert.equal(event.stop,stop);
    if (event.kind === 'deliver') { order.push(event.quest.id); finished = event.allDone; }
  }
  assert.equal(order.at(-1),'birthday');
  assert.deepEqual([...order].sort(),quests.map(q => q.id).sort());
  assert.deepEqual(ride.done,[]);
  assert.equal(ride.targets[0].quest.id,'pancakes');
});

test('saved progress resumes and ignores unknown entries', () => {
  const ride = createQuests(places,roads,{done:['pancakes','gone']});
  assert.deepEqual(ride.done,['pancakes']);
  assert.equal(ride.targets.length,3);
  assert.ok(ride.targets.every(t => t.quest.id !== 'pancakes'));
});
