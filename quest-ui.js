import {Vector3} from 'three';
import {createQuests, distanceTo, inReach} from './quests.js';

const colors = {start:'#176b54', pickup:'#b25c0b', search:'#2576a8', gather:'#7a4fc4', deliver:'#cb3f51'};
const $ = id => document.getElementById(id);

export function createQuestUI({places, roads, story, audio, workshop, done, park, changed, openShop}) {
  const quests = createQuests(places,roads,{done});
  const panel = $('delivery'), goal = $('goal'), detail = $('detail'), distance = $('distance');
  const bag = $('bag'), pin = $('pin'), bubble = $('bubble'), clock = $('clock');
  const button = $('interact'), action = button.querySelector('span');
  const talk = $('talk'), speech = $('speech'), next = $('next'), decline = $('decline'), upgrade = $('upgrade');
  const paths = {};
  for (const kind in colors) {
    paths[kind] = new Path2D($(kind+'-icon').getAttribute('d'));
  }
  const point = new Vector3();
  let focus, nearby, markers=[], bubbleAt, bubbleUntil=0, elapsed=0, scene=null, status='';

  function write(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }
  function refresh() {
    focus = null;
    story.arrange(quests.targets,quests.quest);
  }
  function say(id, text) {
    bubbleAt = id;
    bubbleUntil = elapsed+3.2;
    bubble.textContent = text;
  }
  const repack = () => story.pack(quests.inventory);

  // A conversation walks through its lines. The last one starts or ends the errand.
  function showLine() {
    const last = scene.line === scene.lines.length-1;
    $('speaker').textContent = scene.stop.who;
    speech.textContent = scene.lines[scene.line];
    const reward = $('reward');
    reward.hidden = !last;
    if (last && scene.kind === 'ask') {
      const {quest} = scene;
      const pay = quest.reward+(quest.bonus ? ' + '+quest.bonus+' bonus' : '');
      $('amount').textContent = pay;
      $('note').textContent = quest.title;
      next.lastElementChild.textContent = 'Let’s go';
    } else if (last) {
      $('amount').textContent = '+'+scene.result.reward;
      $('note').textContent = scene.result.quest.limit ? scene.result.onTime ? 'On time, bonus earned' : 'Too late for the bonus' : scene.result.quest.title;
      next.lastElementChild.textContent = 'Keep riding';
    } else next.lastElementChild.textContent = 'Next';
    decline.hidden = scene.kind !== 'ask';
    upgrade.hidden = !(last && scene.kind === 'thanks' && workshop.affordable());
  }

  function converse(kind, stop, details) {
    story.transition(() => {
      park(story.parking(stop.place));
      const quest = details.quest;
      scene = {kind, stop, line:0, shown:false, ...details,
        lines:kind === 'ask' ? quest.ask : details.result.onTime ? quest.thanks : quest.late};
      story.open(kind,stop,{party:quest.party && kind === 'thanks'});
      if (kind === 'thanks') story.handOver(details.result.cargo,{happy:details.result.onTime,party:quest.party});
      document.body.classList.add('cinema');
    });
  }

  function leave(after) {
    if (story.changing) return;
    story.transition(() => {
      story.close();
      scene = null;
      talk.hidden = true;
      document.body.classList.remove('cinema');
      after?.();
    });
  }

  function advance() {
    if (!scene?.shown || scene.leaving || story.changing) return;
    if (scene.line < scene.lines.length-1) {
      scene.line++;
      showLine();
      return;
    }
    if (scene.kind === 'thanks') return leave();
    const {quest,stop} = scene;
    quests.interact(stop.x,stop.z);
    audio.quest('start');
    refresh();
    if (!quest.gives) return leave();
    scene.leaving = true;
    talk.hidden = true;
    story.give(stop,quest.gives,() => { repack(); leave(); });
  }
  function dismiss() {
    if (!scene?.shown || scene.leaving) return;
    if (scene.kind === 'ask') leave();
    else if (scene.line === scene.lines.length-1) leave();
    else { scene.line = scene.lines.length-1; showLine(); }
  }

  function interact(x,z) {
    if (scene) return advance();
    if (story.changing) return;
    const stop = quests.nearest(x,z);
    if (stop.kind === 'gather' || !inReach(stop,x,z)) return;
    if (stop.kind === 'start') return converse('ask',stop,{quest:stop.quest});
    const result = quests.interact(x,z);
    refresh();
    if (result.kind === 'deliver') {
      workshop.earn(result.reward);
      changed();
      return converse('thanks',stop,{quest:result.quest,result});
    }
    audio.quest('pickup');
    if (result.kind === 'search') {
      story.collect(stop,stop.item.name,() => { repack(); story.love(); });
      audio.animal(stop.item.sound,1,0);
    } else {
      story.give(stop,[stop.item.name],repack);
      say(stop.place.id,stop.item.say);
    }
  }

  function show(stop, close) {
    focus = stop;
    nearby = close;
    const {quest, inventory, targets} = quests;
    const {kind} = stop;
    panel.style.setProperty('--accent',colors[kind]);
    for (const icon of panel.querySelectorAll('use')) icon.setAttribute('href','#'+kind+'-icon');
    // Draw the current stop last when several bearings coincide at the rim.
    markers = targets.map(t => ({
      x:t.area?.x ?? t.x, z:t.area?.z ?? t.z, area:t.area?.radius, dot:kind === 'gather' && t !== stop,
      color:colors[t.kind], icon:paths[t.kind], primary:t===stop
    })).sort((a,b) => a.primary-b.primary);
    button.hidden = !close || kind === 'gather';
    bag.replaceChildren();
    if (kind === 'start') {
      goal.textContent = close ? stop.quest.title : stop.who+(targets.length > 1 ? ' needs a hand' : ' needs your help');
      status = close ? '' : stop.name;
      action.textContent = 'Talk to '+stop.who;
    } else if (kind === 'pickup') {
      goal.textContent = stop.name;
      status = stop.item.name+' from '+stop.who;
      action.textContent = 'Pick up '+stop.item.name.toLowerCase();
    } else if (kind === 'gather') {
      const {count=quest.gather.points?.length,label,ordered} = quest.gather;
      goal.textContent = quest.title;
      status = count-targets.length+' of '+count+' '+label+(ordered ? '' : ' collected');
    } else if (kind === 'search') {
      goal.textContent = 'Find '+stop.item.label;
      action.textContent = 'Pick up '+stop.item.label;
    } else {
      goal.textContent = 'Ride to '+stop.who;
      status = stop.name;
      action.textContent = quest.gather?.ordered ? 'Finish the lap' : 'Hand over to '+stop.who;
    }
    if (!quest?.items) return;
    for (const name of [...(quest.gives || []),...quest.items.map(i => i.name)]) {
      const entry = document.createElement('span');
      entry.textContent = name;
      if (inventory.includes(name)) entry.className = 'packed';
      bag.append(entry);
    }
  }

  // The hiding place stays secret. Only the circle and the calls give it away.
  function hint(stop, meters, x, z) {
    const inside = Math.hypot(stop.area.x-x,stop.area.z-z) < stop.area.radius+4;
    const call = stop.item.sound === 'meow' ? 'meow' : 'bleat';
    if (meters < 13) return 'So close! Look around';
    if (meters < 26) return 'A '+call+', very near';
    return inside ? 'You hear a faint '+call : 'Search the circle on the map';
  }

  // Project only the nearby objective into the HUD. The pin never enters the
  // 3D scene, so it cannot change lighting, water reflections or collisions.
  function place(element, camera, limit=.95) {
    camera.updateMatrixWorld();
    point.project(camera);
    element.hidden = point.z>1 || point.z< -1 || Math.abs(point.x)>limit || Math.abs(point.y)>.85;
    if (element.hidden) return;
    element.style.transform = 'translate(-50%,-100%) translate('+
      (1+point.x)*innerWidth/2+'px,'+(1-point.y)*innerHeight/2+'px)';
  }
  function project(stop, camera, meters) {
    if (nearby || scene || meters > 105 || stop.kind === 'search') {
      pin.hidden = true;
      return;
    }
    if (stop.kind === 'gather') point.set(stop.x,story.ground(stop)+(quests.quest.gather.ordered ? 4 : 2.3),stop.z);
    else story.head(stop.place.id,point).y += Math.min(3,meters*.05);
    place(pin,camera);
    pin.style.opacity = Math.min(1,(105-meters)/20);
  }

  // Called for every frame of riding, with the clock stopped during a scene.
  function ride(x,z,dt) {
    if (scene || story.changing) return;
    const event = quests.ride(x,z,dt);
    if (!event) return;
    const {ordered,name} = event.quest.gather;
    audio.quest(ordered ? 'flag' : 'collect');
    if (ordered) story.cheer(16);
    else story.collect(event.stop,name,repack);
    refresh();
  }

  function update(x,z,camera,now) {
    elapsed = now;
    if (scene && !scene.shown && story.ready && !story.changing) {
      scene.shown = true;
      talk.hidden = false;
      showLine();
    }
    const stop = quests.nearest(x,z);
    const close = inReach(stop,x,z);
    if (stop!==focus || close!==nearby) show(stop,close);
    const meters = distanceTo(stop,x,z);
    write(detail,stop.kind === 'search' ? hint(stop,meters,x,z) : status);
    const away = stop.area ? Math.max(0,Math.hypot(stop.area.x-x,stop.area.z-z)-stop.area.radius) : close ? 0 : meters;
    write(distance,away ? Math.round(away)+' m' : '');
    const {quest,remaining} = quests;
    clock.hidden = !quest?.limit;
    if (quest?.limit) {
      const seconds = Math.ceil(remaining);
      write(clock,seconds ? Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0') : 'No bonus');
      clock.classList.toggle('hurry',seconds < 16);
    }
    project(stop,camera,meters);
    if (bubbleUntil > elapsed && !scene) {
      story.head(bubbleAt,point);
      place(bubble,camera,.8);
    } else bubble.hidden = true;
    return markers;
  }

  next.onclick = advance;
  decline.onclick = dismiss;
  upgrade.onclick = () => { if (scene?.shown && !scene.leaving) leave(openShop); };
  refresh();
  return {
    button, interact, advance, dismiss, ride, update,
    upgrade() { if (!upgrade.hidden) upgrade.onclick(); },
    abandon() { quests.abandon(); repack(); refresh(); },
    get busy() { return !!scene || story.changing },
    get active() { return !!quests.quest },
    get done() { return quests.done }
  };
}
