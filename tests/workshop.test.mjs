import test from 'node:test';
import assert from 'node:assert/strict';
import {acceleration, createWorkshop, parts, prices, ratings, tuning} from '../workshop.js';
import {quests} from '../quests.js';

const stock = {gears:0, wheels:0, tires:0, brakes:0};
function cruise(levels, offroad=false) {
  const bike = tuning(levels);
  let speed = 0;
  for (let i=0; i<6000; i++) speed += acceleration(bike,speed,{pedal:true,offroad})/60;
  return speed;
}

test('the original bicycle still rides the same', () => {
  const bike = tuning(stock);
  for (const speed of [0,4,9,12]) {
    const before = 4.7-.52-.029*speed*speed;
    assert.ok(Math.abs(acceleration(bike,speed,{pedal:true})-before)<.02);
    assert.ok(Math.abs(acceleration(bike,speed,{pedal:true,offroad:true})-(4.7-1.27-.054*speed*speed))<.02);
  }
  assert.ok(Math.abs(cruise(stock)*3.6-43)<1);
});

test('every upgrade improves its rating and what happens on the trail', () => {
  for (const {id} of parts) for (let level=1; level<=prices.length; level++) {
    const before = {...stock,[id]:level-1}, after = {...stock,[id]:level};
    assert.notEqual(ratings(after)[id].value,ratings(before)[id].value);
  }
  for (let level=1; level<=prices.length; level++) {
    assert.ok(cruise({...stock,gears:level})>cruise({...stock,gears:level-1})+1);
    assert.ok(cruise({...stock,tires:level},true)>cruise({...stock,tires:level-1},true)+.5);
  }
});

test('the brake rating is the distance measured on the trail', () => {
  assert.equal(ratings(stock).brakes.value,'6.3');
  assert.equal(ratings({...stock,brakes:3}).brakes.value,'3.7');
});

test('parts cost clovers and stop at the last level', () => {
  const shop = createWorkshop();
  assert.equal(shop.buy('gears'),false);
  assert.equal(shop.levels.gears,0);
  shop.earn(1000);
  for (const cost of prices) {
    const before = shop.coins;
    assert.equal(shop.buy('gears'),true);
    assert.equal(before-shop.coins,cost);
  }
  assert.equal(shop.buy('gears'),false);
  assert.equal(shop.coins,1000-prices.reduce((a,b) => a+b));
});

test('the first errand pays for a first upgrade', () => {
  assert.ok(quests[0].reward>=prices[0]);
});

test('damaged saves never break the bicycle', () => {
  for (const saved of [{},{coins:'x',levels:{gears:99,wheels:-4,tires:null,brakes:1.7}},{coins:-3,levels:null},{coins:1e20}]) {
    const shop = createWorkshop(saved);
    assert.ok(shop.coins>=0);
    for (const {id} of parts) assert.ok([0,1,2,3].includes(shop.levels[id]));
    assert.ok(tuning(shop.levels).top>=12);
    const before = shop.coins;
    if (shop.buy('wheels')) assert.ok(shop.coins<before);
  }
});
