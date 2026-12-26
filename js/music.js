/*
 * Front Row: the band. Every track is played live by the browser, with no sound files.
 * Notes are semitones above the track's root. Each string is one bar of 16th notes (12 for waltzes).
 * Drums: x = hit, - = rest. Tunes: a letter picks a scale step (a is the root), - = rest.
 */

const TRACKS = {
  pop: { name: 'Bubblegum Pop', note: 'Bright and bouncy', bpm: 118, root: 60, wave: 'square', chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
    kick: 'x---x---x---x---', snare: '----x-------x---', hat: '--x---x---x---x-', bass: 'a--a--a-a--a--a-', tune: ['e-e-g-e-d-e---c-', 'd-d-g-d-b-----d-', 'e-e-g-h-g-e---e-', 'f-e-d-c-d-------'] },
  disco: { name: 'Saturn Disco', note: 'Four on the floor', bpm: 120, root: 57, wave: 'sawtooth', chords: [[0, 3, 7, 10], [5, 8, 12, 15], [-2, 2, 5, 8], [3, 7, 10, 14]], minor: true,
    kick: 'x---x---x---x---', snare: '----x-------x---', hat: 'x-x-x-x-x-x-x-xx', bass: 'a-h-a-h-a-h-a-h-', tune: ['e---e-g-h---g-e-', 'f---f-e-d-------', 'd---d-f-g---f-d-', 'c-d-e-----------'] },
  waltz: { name: 'Midnight Waltz', note: 'Three steps and a turn', bpm: 126, root: 60, wave: 'triangle', steps: 12, chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
    kick: 'x-----------', snare: '------------', hat: '----x---x---', bass: 'a-----------', keys: '----x---x---', tune: ['e-------g---', 'h-------e---', 'f---e---f---', 'd-----------'] },
  rock: { name: 'Back Row Riot', note: 'Loud, with boots on', bpm: 116, root: 52, wave: 'sawtooth', dirty: true, chords: [[0, 7, 12], [3, 10, 15], [5, 12, 17], [-2, 5, 10]], minor: true,
    kick: 'x-----x-x-x-----', snare: '----x-------x--x', hat: 'x-x-x-x-x-x-x-x-', bass: 'a-a-a-a-a-a-a-a-', keys: 'x--x--x-x-------', tune: ['h---------g-e---', 'e---g-----------', 'f---------e-d---', 'd-c-d-----------'] },
  synth: { name: 'Low Orbit', note: 'Cool, floating synths', bpm: 100, root: 57, wave: 'sawtooth', chords: [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 10, 15, 19], [-2, 5, 10, 14]], minor: true,
    kick: 'x-------x-------', snare: '----x-------x---', hat: '--x---x---x---x-', bass: 'aaaaaaaaaaaaaaaa', tune: ['h-----g-----e---', 'c---------------', 'e-----g-----j---', 'i---------------'] },
  bossa: { name: 'Marisol Bossa', note: 'Warm breeze, bare feet', bpm: 104, root: 60, wave: 'sine', chords: [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]],
    kick: 'x-----x-x-----x-', snare: 'x--x--x---x--x--', soft: true, hat: 'x-x-x-x-x-x-x-x-', bass: 'a-----e-a-----e-', keys: '--x--x----x--x--', tune: ['g---e--d--e-----', 'h---g--e--g-----', 'f---d--c--d-----', 'b---d-----------'] },
  lofi: { name: 'Night Bus', note: 'Slow, dusty beats', bpm: 88, root: 58, wave: 'triangle', soft: true, chords: [[0, 3, 7, 10], [5, 8, 12, 15], [-4, 0, 3, 7], [-2, 2, 5, 8]], minor: true,
    kick: 'x------x--x-----', snare: '----x-------x---', hat: 'x-x-x-xxx-x-x-x-', bass: 'a------a--e-----', tune: ['----g-e-----d---', '----c-----------', '----e-d-----c---', '----b-----------'] },
  swing: { name: 'Jukebox Swing', note: 'Finger snaps and a bouncing bass', bpm: 132, root: 60, wave: 'square', chords: [[0, 4, 7, 9], [0, 4, 7, 10], [5, 9, 12, 14], [7, 11, 14, 17]],
    kick: 'x-------x-------', snare: '----x-------x---', hat: 'x---x--xx---x--x', bass: 'a---c---e---f---', keys: '------x-------x-', tune: ['e--ec---e--eg---', 'h---g---e-------', 'f--fd---f--fh---', 'g---f---d-------'] },
  bells: { name: 'First Snow', note: 'Chimes and sleigh bells', bpm: 96, root: 65, wave: 'sine', chime: true, soft: true, chords: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]],
    kick: 'x-------x-------', snare: '----------------', hat: 'x-x-x-x-x-x-x-x-', bass: 'a-------e-------', tune: ['h-g-e-g-h-----j-', 'j-h-f-h-j-------', 'l-j-h-j-l---j-h-', 'i---h---g-------'] },
  jungle: { name: 'Canopy Drums', note: 'Hand drums and marimba', bpm: 108, root: 55, wave: 'triangle', chime: true, chords: [[0, 7, 10], [3, 7, 10], [5, 8, 12], [0, 7, 10]], minor: true,
    kick: 'x--x--x-x--x----', snare: '--x--x--x-x--xx-', soft: true, hat: 'x-xxx-xxx-xxx-xx', bass: 'a--a----a--e----', tune: ['a-c-e-c-e-g-e-c-', 'c-e-g-e-g---e---', 'd-f-h-f-h-f-d---', 'e-c-a-c-a-------'] }
};

const LAYERS = { beat: 'Drums', bass: 'Bass', keys: 'Keys', tune: 'Melody' };
const TEMPOS = { slow: { name: 'Slower', rate: 0.88 }, normal: { name: 'As written', rate: 1 }, quick: { name: 'Faster', rate: 1.14 } };

const band = { ctx: null, out: null, noise: null, timer: null, step: 0, next: 0, music: null };

function music_bpm(music) { return TRACKS[music.track].bpm * TEMPOS[music.tempo].rate; }

/** @private Set up the sound system. Must first run from a tap. */
function open_band() {
  if (!band.ctx) {
    band.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const limiter = band.ctx.createDynamicsCompressor();
    band.out = band.ctx.createGain();
    band.out.connect(limiter);
    limiter.connect(band.ctx.destination);
    band.noise = band.ctx.createBuffer(1, band.ctx.sampleRate, band.ctx.sampleRate);
    const data = band.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  band.ctx.resume();
}

/** @private Play one note. */
function play_note(midi, at, length, wave, volume, cutoff) {
  const osc = band.ctx.createOscillator();
  const gain = band.ctx.createGain();
  const filter = band.ctx.createBiquadFilter();
  osc.type = wave;
  osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(filter); filter.connect(gain); gain.connect(band.out);
  osc.start(at); osc.stop(at + length + 0.02);
}

/** @private Play a burst of noise: snares, hats and applause. */
function play_noise(at, length, volume, frequency) {
  const source = band.ctx.createBufferSource();
  const gain = band.ctx.createGain();
  const filter = band.ctx.createBiquadFilter();
  source.buffer = band.noise;
  source.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  filter.Q.value = 0.7;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter); filter.connect(gain); gain.connect(band.out);
  source.start(at, Math.random() * 0.5); source.stop(at + length);
}

/** @private Play a kick drum. */
function play_kick(at, volume) {
  const osc = band.ctx.createOscillator();
  const gain = band.ctx.createGain();
  osc.frequency.setValueAtTime(140, at);
  osc.frequency.exponentialRampToValueAtTime(42, at + 0.13);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
  osc.connect(gain); gain.connect(band.out);
  osc.start(at); osc.stop(at + 0.26);
}

/** @private Turn a tune letter into semitones. */
function scale_note(letter, minor) {
  const scale = minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const n = letter.charCodeAt(0) - 97;
  return scale[n % 7] + Math.floor(n / 7) * 12;
}

/** @private Play everything that falls on one 16th note. */
function play_step(step, at) {
  const music = band.music;
  const track = TRACKS[music.track];
  const steps = track.steps || 16;
  const sixteenth = 15 / music_bpm(music);
  const bar = Math.floor(step / steps) % 4;
  const s = step % steps;
  const chord = track.chords[bar];
  const soft = track.soft ? 0.5 : 1;

  if (music.layers.beat) {
    if (track.kick[s] === 'x') play_kick(at, 0.75 * (track.soft ? 0.7 : 1));
    if (track.snare[s] === 'x') play_noise(at, track.soft ? 0.05 : 0.16, 0.34 * soft, track.soft ? 2600 : 1800);
    if (track.hat[s] === 'x') play_noise(at, 0.045, 0.13 * (s % 4 ? 0.7 : 1), track.chime ? 9500 : 8000);
  }
  if (music.layers.bass && track.bass[s] !== '-') {
    play_note(track.root - 24 + chord[0] + scale_note(track.bass[s], track.minor), at, sixteenth * 2.2, 'triangle', 0.42, 700);
    play_note(track.root - 24 + chord[0] + scale_note(track.bass[s], track.minor), at, sixteenth * 1.8, 'sawtooth', 0.09, 420);
  }
  if (music.layers.keys && (track.keys ? track.keys[s] === 'x' : s === 0)) {
    const length = track.keys ? sixteenth * 3 : sixteenth * steps * 0.95;
    chord.forEach(function (n) { play_note(track.root + n, at, length, track.dirty ? 'sawtooth' : track.wave === 'sine' ? 'triangle' : track.wave, track.dirty ? 0.1 : 0.06, track.dirty ? 2400 : 1500); });
  }
  if (music.layers.tune && track.tune[bar][s] !== '-') {
    const midi = track.root + 12 + scale_note(track.tune[bar][s], track.minor);
    play_note(midi, at, sixteenth * (track.chime ? 6 : 3.4), track.wave, track.wave === 'sine' || track.wave === 'triangle' ? 0.2 : 0.075, 3200);
    if (track.chime) play_note(midi + 12, at, sixteenth * 4, 'sine', 0.06, 6000);
  }
}

/** @private Keep the next moment of music queued up. */
function keep_playing() {
  if (band.ctx.state !== 'running') return;
  // After a pause, start from now rather than rushing to catch up.
  if (band.next < band.ctx.currentTime - 0.2) band.next = band.ctx.currentTime + 0.05;
  while (band.next < band.ctx.currentTime + 0.18) {
    play_step(band.step, band.next);
    band.next += 15 / music_bpm(band.music);
    band.step++;
  }
}

/** Start a track from the top. `music` is read live, so changes are heard straight away. */
function start_music(music) {
  stop_music();
  open_band();
  band.music = music;
  band.step = 0;
  band.next = band.ctx.currentTime + 0.06;
  band.out.gain.cancelScheduledValues(0);
  band.out.gain.value = 0.8;
  band.timer = setInterval(keep_playing, 40);
}

function stop_music() {
  clearInterval(band.timer);
  band.timer = null;
}

/** Fade out over a few seconds, for the end of a show. */
function fade_music(seconds) {
  if (!band.ctx) return;
  band.out.gain.setValueAtTime(band.out.gain.value, band.ctx.currentTime);
  band.out.gain.linearRampToValueAtTime(0.0001, band.ctx.currentTime + seconds);
}

/** Applause: lots of tiny claps. */
function clap(seconds, volume) {
  if (!band.ctx || band.ctx.state !== 'running') return;
  for (let i = 0; i < seconds * 34; i++) {
    const at = Math.random() * seconds;
    play_noise(band.ctx.currentTime + at, 0.03 + Math.random() * 0.03, volume * (1 - at / seconds * 0.7) * Math.random(), 900 + Math.random() * 1500);
  }
}
