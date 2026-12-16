import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {createDeliveries, inReach, missions} from '../deliveries.js';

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
const {makeWorld, places, elevation, obstacles, rails} = await import('../world.js');
makeWorld(new Scene());

function yard({place}) {
  const angle = place.object.rotation.y;
  return [place.x+8*Math.sin(angle), place.z+8*Math.cos(angle)];
}

test('every stop has a reachable approach in front of its existing building', () => {
  const addresses = places.filter(p => p.id).map(p => p.id);
  assert.equal(new Set(addresses).size, addresses.length);
  for (const order of missions) {
    const {start, pickups, destination} = createDeliveries(places,[order]).route;
    assert.notEqual(start.place,destination.place);
    for (const stop of [start,...pickups,destination]) {
      const [x,z] = yard(stop);
      assert.ok(inReach(stop,x,z));
      assert.ok(elevation(x,z)>.17);
      assert.ok(obstacles.every(p => Math.hypot(p.x-x,p.z-z)>p.r+.26),stop.name);
      for (const rail of rails) {
        const t = Math.max(0,Math.min(1,((rail.x-x)*rail.dx+(rail.z-z)*rail.dz)/rail.span));
        assert.ok(Math.hypot(rail.x-t*rail.dx-x,rail.z-t*rail.dz-z)>.46,stop.name);
      }
    }
  }
});

test('riding past stops, remote actions and repeated input cannot advance a delivery', () => {
  const ride = createDeliveries(places);
  const {start,pickups,destination} = ride.route;
  const [first,second] = pickups;
  const visit = stop => ride.interact(...yard(stop));
  assert.equal(ride.nearest(...yard(start)),start);
  assert.equal(ride.interact(0,115),undefined);
  assert.equal(visit(first),undefined);
  assert.equal(visit(destination),undefined);
  assert.equal(visit(start),start);
  assert.equal(visit(start),undefined);
  assert.equal(ride.nearest(...yard(second)),second);
  assert.equal(ride.inventory.size,0);
  assert.equal(visit(second),second);
  assert.equal(visit(second),undefined);
  assert.equal(visit(destination),undefined);
  assert.equal(ride.interact(0,115),undefined);
  assert.deepEqual([...ride.inventory],[second.item]);
  assert.deepEqual(ride.targets,[first]);
  assert.equal(visit(first),first);
  assert.deepEqual(ride.targets,[destination]);
  assert.equal(ride.inventory.size,2);
  assert.equal(visit(start),undefined);
  assert.equal(visit(destination),destination);
  assert.equal(ride.inventory.size,0);
  assert.equal(visit(destination),undefined);
  assert.deepEqual(ride.targets,[ride.route.start]);
});

test('orders can be completed in reverse pickup order and cycle back to the first', () => {
  const ride = createDeliveries(places);
  for (const order of missions) {
    const {start,pickups,destination,title} = ride.route;
    assert.equal(title,order.title);
    assert.equal(ride.interact(...yard(start)),start);
    for (const stop of [...pickups].reverse()) {
      assert.equal(ride.interact(...yard(stop)),stop);
      assert.ok(ride.inventory.has(stop.item));
      assert.ok(!ride.targets.includes(stop));
    }
    assert.equal(ride.interact(...yard(destination)),destination);
    assert.equal(ride.inventory.size,0);
  }
  assert.equal(ride.route.title,missions[0].title);
  assert.equal(ride.interact(...yard(ride.route.start)).kind,'start');
  assert.equal(ride.targets.length,missions[0].items.length);
});
