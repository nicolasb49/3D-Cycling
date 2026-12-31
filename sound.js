// Nothing is allocated or played until the rider enables audio.
export function createSound() {
  let context, output, breeze, tread, gravel, wash, foam, shore, voices;
  let enabled = false, paused = false, nextBird = 0, lastBell = -1;
  let nextRipple = 0, nextCall = 0, reply = false, lastMix = -1;
  let suspendTimer;
  const random = (low, high) => low + Math.random() * (high - low);
  const {sin, cos, abs, min, max, exp, PI} = Math;
  const crickets = [
    {frequency:3680, pan:-.63, next:0},
    {frequency:4210, pan:.52, next:0}
  ];

  function pan(destination, value) {
    const node = context.createStereoPanner();
    node.pan.value = value;
    node.connect(destination);
    return node;
  }

  function initialize() {
    context = new (window.AudioContext || window.webkitAudioContext)();
    output = context.createGain();
    output.gain.value = 0;
    output.connect(context.destination);

    const noise = context.createBuffer(2, context.sampleRate * 4, context.sampleRate);
    for (let channel=0; channel<2; channel++) {
      const data = noise.getChannelData(channel);
      for (let i=0; i<data.length; i++) data[i] = random(-1, 1);
    }

    // Stagger the loop offsets to keep the separate bands uncorrelated.
    function layer(type, frequency, resonance, destination=output) {
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = resonance;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(destination);
      source.start(0, random(0, 3));
      return {gain:gain.gain, frequency:filter.frequency};
    }
    breeze = layer('lowpass', 470, -4);
    tread = layer('bandpass', 160, 1.2);
    gravel = layer('bandpass', 1700, .8);
    shore = pan(output, 0);
    wash = layer('bandpass', 560, .74, shore);
    foam = layer('bandpass', 2130, 1.1, shore);
  }

  function setVolume() {
    const active = enabled && !paused;
    clearTimeout(suspendTimer);
    output.gain.setTargetAtTime(active ? .75 : 0, context.currentTime, .027);
    if (active) {
      context.resume().catch(() => {});
      lastMix = -1;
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

  function tone(start, frequency, level, attack, decay, endFrequency=frequency, destination=output) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start+attack+decay*.52);
    }
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(level, start+attack);
    envelope.gain.exponentialRampToValueAtTime(.00001, start+attack+decay);
    oscillator.connect(envelope).connect(destination);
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

  const jingles = {
    start:[523,659], pickup:[659,880], collect:[988,1319], flag:[784,1175],
    deliver:[523,659,784,1047], upgrade:[392,523,659,784,1047,1319]
  };
  function quest(kind) {
    if (!enabled || paused) return;
    jingles[kind].forEach((hz,i) => tone(context.currentTime+i*.095,hz,.038,.009,.42));
  }

  // A meow glides up and down again. A bleat wavers on one low note.
  function animal(kind, nearness, side) {
    if (!enabled || paused) return;
    const now = context.currentTime, level = .006+.05*nearness*nearness;
    const position = pan(output,max(-.8,min(.8,side)));
    const pitch = random(.94,1.07);
    if (kind === 'meow') {
      for (const [n,share] of [[1,1],[2,.4],[3,.16]]) {
        tone(now,590*n*pitch,level*share,.05,.24,930*n*pitch,position);
        tone(now+.17,930*n*pitch,level*share,.05,.42,520*n*pitch,position);
      }
    } else {
      for (let i=0; i<7; i++) for (const [n,share] of [[1,1],[2,.55],[3,.3]]) {
        tone(now+i*.075,(i%2 ? 415 : 455)*n*pitch,level*.8*share,.018,.1,(i%2 ? 440 : 425)*n*pitch,position);
      }
    }
  }

  function birdsong(now, daylight) {
    const pitch = random(1650, 2450);
    const count = Math.floor(random(2, 5));
    const tree = pan(output, random(-.72, .72));
    let start = now;
    for (let i=0; i<count; i++) {
      const f = pitch*random(.89, 1.11);
      const duration = random(.11, .23);
      tone(start, f, random(.011, .018)*daylight, .025, duration,
        f * (i === count - 1 ? .79 : 1.28), tree);
      start += random(.13, .22);
    }
    nextBird = now + random(7, 17);
  }

  // One short train of chirps per insect. Each has a different rhythm,
  // position and carrier, with long rests between phrases.
  function chirp(now, insect, darkness) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = insect.frequency * random(.977, 1.023);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0, now);
    oscillator.connect(envelope).connect(pan(output, insect.pan + random(-.14,.14)));
    let t = now;
    const level = random(.004, .008) * darkness;
    const calls = Math.floor(random(2, 5));
    for (let i=0; i<calls; i++) {
      const spacing = random(.027, .036);
      for (const strength of [.44, 1, .83, .51]) {
        envelope.gain.linearRampToValueAtTime(level*strength, t+.006);
        envelope.gain.linearRampToValueAtTime(0, t+.021);
        t += spacing;
        envelope.gain.setValueAtTime(0, t);
      }
      t += random(.11, .19);
      envelope.gain.setValueAtTime(0, t);
    }
    oscillator.start(now);
    oscillator.stop(t);
    insect.next = t + random(.7, 3.9);
  }

  // A short stereo impulse with a soft onset leaves space around the calls.
  // Normalizing by the sample rate keeps the tail level consistent.
  function whaleVoices() {
    const bus = context.createGain();
    bus.gain.value = 0;
    bus.connect(output);
    const rate = context.sampleRate;
    const impulse = context.createBuffer(2, Math.floor(2.9*rate), rate);
    const scale = Math.sqrt(15 / rate);
    for (let side=0; side<2; side++) {
      const data = impulse.getChannelData(side);
      for (let i=0; i<data.length; i++) {
        const t = i/rate;
        data[i] = scale*random(-1,1)*exp(-2.5*t)*(1-exp(-31*t));
      }
    }
    const echo = context.createConvolver();
    echo.normalize = false;
    echo.buffer = impulse;
    const wet = context.createGain();
    wet.gain.value = .58;
    bus.connect(echo).connect(wet).connect(output);
    return bus;
  }

  function whaleSong(now) {
    if (!voices) voices = whaleVoices();
    const start = now+.04;
    const duration = reply ? random(2.45,3.3) : random(3.9,5);
    const root = reply ? random(181,206) : random(107,123);
    const position = pan(voices, reply ? -.34 : -.12);
    position.pan.linearRampToValueAtTime(reply ? .05 : .28, start+duration);
    // The lower voice swells up through a fifth. Its smaller companion
    // answers with a descending glide. Upper harmonics recede first.
    const contour = reply
      ? [1.01,1.14,1.1,1.02,.91,.86,.89,.84,.77]
      : [.89,.96,1.13,1.38,1.48,1.45,1.41,1.28,1.18];
    const levels = [.031, .016, .006, .002];
    for (let k=0; k<levels.length; k++) {
      const voice = context.createOscillator();
      const envelope = context.createGain();
      const level = levels[k] * (reply ? .71 : 1);
      const pitch = root*(k+1)*(1+k*.0014);
      voice.connect(envelope).connect(position);
      for (let i=0; i<contour.length; i++) {
        const t = start+duration*i/(contour.length-1);
        const hz = pitch*contour[i];
        if (!i) voice.frequency.setValueAtTime(hz, t);
        else voice.frequency.exponentialRampToValueAtTime(hz, t);
      }
      const end = start+duration*(1-.055*k);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(level*.54, start+.34);
      envelope.gain.linearRampToValueAtTime(level, start+duration*.36);
      envelope.gain.linearRampToValueAtTime(level*.73, start+duration*.58);
      envelope.gain.exponentialRampToValueAtTime(.00001, end);
      voice.start(start);
      voice.stop(end+.02);
    }
    nextCall = start+duration+(reply ? random(3,5) : random(-.7,.3));
    reply = !reply;
  }

  function lakeside(now, state, gust) {
    const {x=0,z=115,heading=0,elapsed=now} = state;
    // Follow the same irregular shoreline as the terrain. Sound pans to
    // the near bank as the rider changes heading on either side of the lake.
    const dx = (x+99)/91, dz = (z-10)/142;
    const edge = Math.hypot(dx,dz)+.029*sin(z*.078)+.018*cos(x*.11);
    const proximity = min(1,max(0,(1.31-edge)/.31));
    const level = proximity*proximity*(3-2*proximity);
    const bearing = -.69*(dx*cos(heading)+dz*sin(heading))/max(1,Math.hypot(dx,dz));
    shore.pan.setTargetAtTime(bearing, now, .24);
    const wave = .5+.32*sin(elapsed*2.35)+.18*sin(elapsed*1.63);
    wash.gain.setTargetAtTime(level*(.033+.067*wave+.024*gust), now, .18);
    wash.frequency.setTargetAtTime(410+wave*300, now, .26);
    foam.gain.setTargetAtTime(.034*level*wave*wave, now, .11);
    if (level>.22 && now>=nextRipple) {
      const f = random(380,810);
      tone(now, f, level*random(.003,.008), .007, .105, f*1.43, shore);
      nextRipple = now + random(.42, 2.4);
    }
  }

  function update(speed, offroad, isPaused=false, state={}) {
    if (paused !== isPaused) {
      paused = isPaused;
      if (enabled) setVolume();
    }
    if (!enabled || paused) return;
    const now = context.currentTime;
    // Web Audio interpolates the mix between updates.
    if (now-lastMix < .025) return;
    lastMix = now;
    const {night=0,dusk=0,visitors=0} = state;
    const motion = min(1, abs(speed)/11);
    const gust = state.wind?.strength ?? .38;
    const hush = 1-.22*night-.16*visitors;
    breeze.gain.setTargetAtTime((.029+.087*gust+.214*motion)*hush, now, .29);
    breeze.frequency.setTargetAtTime(325+260*gust+365*motion-85*night, now, .33);
    tread.gain.setTargetAtTime((offroad ? .31 : .18)*motion*hush, now, .09);
    tread.frequency.setTargetAtTime(85+175*motion, now, .12);
    gravel.gain.setTargetAtTime((offroad ? .066 : .017)*motion*hush, now, .1);
    lakeside(now, state, gust);
    const daylight = (1-night)*(1-.72*dusk);
    if (daylight>.21 && now>=nextBird) birdsong(now, daylight);
    const insects = min(1,night+.6*dusk)*(1-.4*visitors);
    if (insects>.12) {
      for (const bug of crickets) if (now>=bug.next) chirp(now, bug, insects);
    }
    if (visitors<.005) {
      nextCall = now+.17;
      reply = false;
    } else if (now>=nextCall) {
      whaleSong(now);
    }
    if (voices) voices.gain.setTargetAtTime(visitors, now, .29);
  }

  return {toggle, update, bell, quest, animal};
}
