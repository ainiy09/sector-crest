// Синтез звуков и проигрывание WAV.
var Up = {
  grunt: {
    pitch: 78,
    rasp: 530,
    duration: .28,
    wave: "triangle"
  },
  runner: {
    pitch: 159,
    rasp: 1230,
    duration: .2,
    wave: "sawtooth"
  },
  bomber: {
    pitch: 57,
    rasp: 315,
    duration: .36,
    wave: "sawtooth"
  },
  spitter: {
    pitch: 110,
    rasp: 1430,
    duration: .36,
    wave: "triangle"
  },
  armor: {
    pitch: 42,
    rasp: 280,
    duration: .49,
    wave: "sawtooth"
  },
  venom: {
    pitch: 73,
    rasp: 1760,
    duration: .51,
    wave: "triangle"
  }
};
const skAudioCache = new WeakMap();
function skClip(ctx, key) {
  let cache = skAudioCache.get(ctx);
  if (!cache) {
    cache = new Map();
    skAudioCache.set(ctx, cache);
  }
  if (cache.has(key)) return cache.get(key);
  const clip = skContent.clips.get(key);
  if (!clip) return null;
  const buf = ctx.createBuffer(1, clip.samples.length, clip.rate);
  const pcm = buf.getChannelData(0);
  for (let k = 0; k < pcm.length; k++) pcm[k] = clip.samples[k] / 32768;
  cache.set(key, buf);
  return buf;
}
function skPlayClip(ctx, key, when, amp, rate = 1, pan = 0, dest = ctx.destination, limit = null, cutoff = 0, onEnd = null) {
  let buffer = skClip(ctx, key);
  if (!buffer) return null;
  let src = ctx.createBufferSource(),
    gain = ctx.createGain(),
    filter = cutoff ? ctx.createBiquadFilter() : null,
    panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  src.buffer = buffer;
  src.playbackRate.value = rate;
  let duration = buffer.duration / rate;
  if (limit) duration = Math.min(duration, limit);
  let end = when + duration;
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(amp, when + .003);
  gain.gain.setValueAtTime(amp, Math.max(when + .004, end - .025));
  gain.gain.linearRampToValueAtTime(0, end);
  src.connect(gain);
  let tail = gain;
  if (filter) {
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    filter.Q.value = .7;
    tail.connect(filter);
    tail = filter;
  }
  if (panner) {
    panner.pan.value = Math.max(-.95, Math.min(.95, pan));
    tail.connect(panner);
    tail = panner;
  }
  tail.connect(dest);
  src.onended = () => {
    src.disconnect();
    gain.disconnect();
    filter?.disconnect();
    panner?.disconnect();
    onEnd?.();
  };
  src.start(when);
  src.stop(end + .006);
  return src;
}
function Fp(i) {
  let t = i.createBuffer(1, Math.ceil(.62 * i.sampleRate), i.sampleRate),
    n = t.getChannelData(0);
  for (let f = 0; f < n.length; f++) n[f] = Math.random() * 2 - 1;
  let s = new Map();
  function r(f, d, g) {
    let x = i.currentTime,
      m = i.createGain();
    if (m.gain.value = f, i.createStereoPanner) {
      let p = i.createStereoPanner();
      p.pan.value = Math.max(-.92, Math.min(.92, d)), m.connect(p).connect(i.destination), setTimeout(() => {
        m.disconnect(), p.disconnect();
      }, Math.ceil(g * 1e3) + 35);
    } else m.connect(i.destination), setTimeout(() => m.disconnect(), Math.ceil(g * 1e3) + 35);
    return {
      gain: m,
      time: x
    };
  }
  function o(f, d, g, x, m, p = "triangle", T = 0) {
    let v = f.time + T,
      _ = i.createOscillator(),
      w = i.createGain();
    _.type = p, _.frequency.setValueAtTime(d, v), _.frequency.exponentialRampToValueAtTime(Math.max(19, g), v + x), w.gain.setValueAtTime(m, v), w.gain.exponentialRampToValueAtTime(1e-4, v + x), _.connect(w).connect(f.gain), _.start(v), _.stop(v + x);
  }
  function a(f, d, g, x, m, p = "bandpass", T = 0) {
    let v = f.time + T,
      _ = i.createBufferSource(),
      w = i.createGain(),
      E = i.createBiquadFilter();
    E.type = p, E.Q.value = p === "bandpass" ? 1.2 : .68, E.frequency.setValueAtTime(d, v), E.frequency.exponentialRampToValueAtTime(g, v + x), w.gain.setValueAtTime(m, v), w.gain.exponentialRampToValueAtTime(1e-4, v + x), _.buffer = t, _.connect(E).connect(w).connect(f.gain), _.start(v), _.stop(v + x);
  }
  function c(f, d) {
    if (f === Vt[0]) {
      let src = skPlayClip(i, "iskra:shot" + (Math.random() < .5 ? 1 : 2), i.currentTime + .002, .72, 1, 0, i.destination, .92);
      if (src && !d) return;
    }
    let g = r(.74, 0, .38);
    if (f.type === "flame") a(g, 1700, 530, .27, .11, "bandpass"), o(g, 83, 48, .15, .035);else if (f.type === "grenade") o(g, 95, 34, .21, .23, "triangle"), a(g, 560, 250, .15, .16, "lowpass");else if (d === "push") o(g, 270, 66, .19, .15, "triangle"), o(g, 490, 113, .12, .072, "sine", .018), a(g, 850, 300, .12, .1);else if (d === "blast") o(g, 126, 37, .21, .18, "sawtooth"), a(g, 3300, 340, .16, .2, "lowpass"), a(g, 2260, 970, .083, .05, "bandpass", .021);else {
      let x = f.rays > 1,
        m = x ? .2 : .13;
      o(g, f.tone, f.tone * .31, m, x ? .18 : .125, "triangle"), a(g, x ? 3800 : 2300 + f.tone * 5, x ? 455 : 890, m, x ? .28 : .17, "lowpass"), f.pierce >= 3 && o(g, 610, 142, .15, .065, "sine");
    }
  }
  let voiceActive = 0,
    ambientActive = 0;
  function l(f, d, g, x, muffled = false) {
    if (g < .035 || voiceActive >= 10 || d === "ambient" && ambientActive >= 3) return;
    let event = ["ambient", "attack", "dead", "hit"].includes(d) ? d : "attack",
      tag = f + ":" + event,
      now = i.currentTime,
      cool = event === "ambient" ? .70 : event === "hit" ? .18 : event === "dead" ? .13 : .28;
    if (now - (s.get(tag) ?? -Infinity) < cool) return;
    s.set(tag, now);
    const variant = event === "ambient" || event === "dead" ? Math.random() < .5 ? 0 : 1 : 0;
    let bank = typeof skBomberAudio !== "undefined" && f === "bomber" ? skBomberAudio[event] : null;
    let key = bank ? "bomber:import:" + bank[Math.floor(Math.random() * bank.length)] : f + ":" + event + ":" + variant,
      rate = .91 + Math.random() * .18,
      amp = g * (event === "ambient" ? .56 : event === "hit" ? .43 : event === "dead" ? .77 : .72) * (muffled ? .53 : 1);
    let cutoff = muffled ? 920 : 1300 + g * 3300;
    voiceActive++;
    if (event === "ambient") ambientActive++;
    const done = () => {
      voiceActive = Math.max(0, voiceActive - 1);
      if (event === "ambient") ambientActive = Math.max(0, ambientActive - 1);
    };
    if (!skPlayClip(i, key, now + .004, amp, rate, x, i.destination, null, cutoff, done)) done();
  }
  function h(f, d) {
    if (f < .02) return;
    let g = r(f * .75, d, .58);
    o(g, 116, 29, .46, .38, "triangle"), a(g, 4300, 370, .4, .32, "lowpass"), a(g, 3150, 720, .26, .12, "bandpass", .07);
  }
  function u(f, d) {
    if (f < .03) return;
    let g = r(f * .44, d, .59);
    o(g, 680, 1130, .27, .25, "triangle"), o(g, 1140, 695, .28, .21, "triangle", .27), a(g, 1300, 620, .43, .09);
  }
  return {
    weapon: c,
    monster: l,
    explosion: h,
    alarm: u
  };
}
