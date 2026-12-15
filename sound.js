// The audio graph is only created after a user gesture.
export function createSound() {
  let context, output, breeze, tread, gravel;
  let enabled = false, paused = false, nextBird = 0, lastBell = -1;
  let suspendTimer;
  const random = (low, high) => low + Math.random() * (high - low);

  function initialize() {
    context = new (window.AudioContext || window.webkitAudioContext)();
    output = context.createGain();
    output.gain.value = 0;
    output.connect(context.destination);

    const noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i=0; i<data.length; i++) data[i] = random(-1, 1);

    function layer(type, frequency, resonance) {
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = resonance;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(output);
      source.start(0, random(0, 3));
      return {gain:gain.gain, frequency:filter.frequency};
    }
    breeze = layer('lowpass', 470, -4);
    tread = layer('bandpass', 160, 1.2);
    gravel = layer('bandpass', 1700, .8);
  }

  function setVolume() {
    const active = enabled && !paused;
    clearTimeout(suspendTimer);
    output.gain.setTargetAtTime(active ? .75 : 0, context.currentTime, .027);
    if (active) {
      context.resume().catch(() => {});
      nextBird = context.currentTime + random(1, 3);
    } else {
      suspendTimer = setTimeout(() => context.suspend().catch(() => {}), 250);
    }
  }

  function toggle() {
    if (!context) {
      if (!(window.AudioContext || window.webkitAudioContext)) return false;
      initialize();
    }
    enabled = !enabled;
    setVolume();
    return enabled;
  }

  function tone(start, frequency, level, attack, decay, endFrequency=frequency) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start+attack+decay*.52);
    }
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(level, start+attack);
    envelope.gain.exponentialRampToValueAtTime(.00001, start+attack+decay);
    oscillator.connect(envelope).connect(output);
    oscillator.start(start);
    oscillator.stop(start+attack+decay+.01);
  }

  function bell() {
    if (!enabled || paused) return;
    const now = context.currentTime;
    if (now-lastBell < .26) return;
    lastBell = now;
    // The slightly different resonances on each strike create a natural beating sound.
    for (const [delay, pitch, volume] of [[0, 1, 1], [.124, 1.007, .66]]) {
      const start = now + delay;
      tone(start, 1370*pitch, .091*volume, .002, 1.75);
      tone(start, 1375*pitch, .045*volume, .002, 1.35);
      tone(start, 2284*pitch, .035*volume, .001, .58);
      tone(start, 3298*pitch, .015*volume, .001, .25);
    }
  }

  function birdsong(now) {
    const pitch = random(1650, 2450);
    const count = Math.floor(random(2, 5));
    let start = now;
    for (let i=0; i<count; i++) {
      const f = pitch*random(.89, 1.11);
      const duration = random(.11, .23);
      tone(start, f, random(.011, .018), .025, duration, f * (i === count - 1 ? .79 : 1.28));
      start += random(.13, .22);
    }
    nextBird = now + random(7, 17);
  }

  function update(speed, offroad, isPaused=false) {
    if (paused !== isPaused) {
      paused = isPaused;
      if (enabled) setVolume();
    }
    if (!enabled || paused) return;
    const now = context.currentTime;
    const motion = Math.min(1, Math.abs(speed) / 11);
    const gust = 1 + .14*Math.sin(now*1.03) + .11*Math.sin(now*.63);
    breeze.gain.setTargetAtTime((.052 + .24*motion)*gust, now, .24);
    breeze.frequency.setTargetAtTime(440 + 390*motion, now, .31);
    tread.gain.setTargetAtTime((offroad ? .31 : .18)*motion, now, .09);
    tread.frequency.setTargetAtTime(85 + 175*motion, now, .12);
    gravel.gain.setTargetAtTime((offroad ? .066 : .017)*motion, now, .1);
    if (now > nextBird) birdsong(now);
  }

  return {toggle, update, bell};
}
