export const earth = 343;
export const speeds = { label: 'Speed of sound', unit: 'm/s', normal: earth, min: 171.5, max: 514.5 };
const book = 'https://openstax.org/books/university-physics-volume-1/pages/';
const speed = '17-2-speed-of-sound',
  waves = '16-5-interference-of-waves',
  music = '17-5-sources-of-musical-sound',
  doppler = '17-7-the-doppler-effect',
  beats = '17-6-beats';
export const round = (n: number, d = 2) => String(Number(n.toFixed(d)));
export const cinema = (c: number, advance: number) => (1000 * 68.6) / c - advance;
export const fromDays = (day: number) => ({
  distance: 60 + ((day * 17) % 41),
  delay: 200 + ((day * 7) % 11) * 10,
});
// A clock cycle is a physical interval in seconds, stretched to one common screen loop per pair.
function scene(
  id: string,
  title: string,
  joke: string,
  question: string,
  text: string,
  ref: string,
  notes: string,
  metric: string,
  unit: string,
  input: string,
  inputUnit: string,
  usual: number,
  adjust: (c: number) => number,
  measure: (c: number, u: number) => number,
  seconds: number,
) {
  const run = (c: number, adapted = false) => {
    const u = adapted ? adjust(c) : usual;
    return { u, y: measure(c, u) };
  };
  return {
    id,
    title,
    joke,
    question,
    text,
    source: book + ref,
    notes,
    metric,
    unit,
    input,
    inputUnit,
    run,
    seconds,
  };
}
export const scenes = [
  scene(
    'cinema',
    'The punch line arrives by bus',
    'Jo sees the clapboard snap. The front row laughs. Her row is still expecting a plot.',
    'How fast does sound travel in air?',
    'At about 20 °C, sound travels roughly 343 m/s. It takes 200 ms to cross 68.6 m. At half speed it takes 400 ms.',
    speed,
    'The picture cuts at 400 ms. Send the clap d/c seconds before the cut so it arrives on cue. Ignore light travel time and device latency. Gold marks the sound front, white marks the picture cue.',
    'Audio minus picture',
    'ms',
    'Audio lead',
    'ms',
    200,
    (c) => 68600 / c,
    cinema,
    0.8,
  ),
  scene(
    'alley',
    'A wall with expensive opinions',
    'The alley surveyor has doubled the rent. His only witness is an echo.',
    'How does sound speed affect echo ranging?',
    'The return from a wall 34.3 m away takes 2 × 34.3 / c seconds. A meter set to 343 m/s reports 68.6 m at half speed.',
    speed,
    'The pulse returns to its source. The 0–75 m dial has 5 m ticks and shows half the elapsed time times the meter setting. Set it to local c to recover the true range. Assume one normal reflection.',
    'Meter reading',
    'm',
    'Calibration',
    'm/s',
    343,
    (c) => c,
    (c, u) => (34.3 * u) / c,
    0.5,
  ),
  scene(
    'parade',
    'A parade one beat behind',
    'Sam booked a marching band. The other end of the street got a canon.',
    'Can a drumbeat arrive a full beat late?',
    'Yes. Over 171.5 m at 343 m/s the delay is half a second, exactly one beat at 120 beats per minute.',
    speed,
    'Two stationary drum stands use the same clock. Delay in beats = (171.5/c) × tempo/60. Change both tempos so each pulse lands on the next downbeat. One bright arc per strike.',
    'Travel in beats',
    'beats',
    'Tempo',
    'bpm',
    120,
    (c) => (60 * c) / 171.5,
    (c, u) => (171.5 * u) / (60 * c),
    2.1,
  ),
  scene(
    'tram',
    'The tram auditions for soprano',
    'The driver insists it was middle management that raised the tone.',
    'Why does an approaching horn sound higher?',
    'An approaching source compresses the spacing of successive fronts. At 20 m/s a 323 Hz tone reaches a stationary listener at 343 Hz in reference air.',
    doppler,
    'Heard frequency = f c/(c − 20). Retune the approaching tram to keep 343 Hz at the platform. The tram starts 50 m away. Each arc groups 16 cycles, emitted from the moving horn. Ignore acceleration.',
    'Heard pitch',
    'Hz',
    'Horn',
    'Hz',
    323,
    (c) => (343 * (c - 20)) / c,
    (c, u) => (u * c) / (c - 20),
    0.9,
  ),
  scene(
    'flags',
    'The bunting inspector',
    'Maya promised each flag its own crest. The ribbon budget has entered arbitration.',
    'Does a slower wave have a shorter wavelength?',
    'At a fixed 343 Hz, halving sound speed halves wavelength from 1 m to 0.5 m. The source still vibrates 343 times a second.',
    speed,
    'Wavelength = c/f. Retune the speaker to keep crests a metre apart on the measuring line. The trace shows pressure versus position along 4 m. Flags mark metres and do not ride the air.',
    'Wavelength',
    'm',
    'Speaker',
    'Hz',
    343,
    (c) => c,
    (c, u) => c / u,
    0.009,
  ),
  scene(
    'organ',
    'An organ with a sliding lease',
    'The town organist has applied for a longer loft.',
    'What sets the pitch of an open organ pipe?',
    'An ideal pipe open at both ends fits half a wavelength. At 343 m/s an effective length of 0.50 m gives 343 Hz.',
    music,
    'Fundamental = c/(2L). Slide the right end to retain concert committee pitch, 343 Hz. The curve is acoustic pressure with zero variation at the openings. Effective length already accounts for the ends.',
    'Fundamental',
    'Hz',
    'Pipe length',
    'cm',
    50,
    (c) => (50 * c) / 343,
    (c, u) => c / ((2 * u) / 100),
    0.009,
  ),
  scene(
    'studio',
    'The disappearing soloist',
    'Maya blames the microphone. It has found the quietest address in the building.',
    'Where is the first pressure node by a hard wall?',
    'At one quarter wavelength from a rigid wall. For 171.5 Hz in reference air this is 50 cm.',
    waves,
    'Equal incident and reflected waves give a pressure pattern proportional to cos(2πfx/c). Move the mic to the first zero. The wall is at left. Ignore other reflections. A real room will rarely be silent.',
    'Mic from first node',
    'cm',
    'Mic from wall',
    'cm',
    50,
    (c) => (100 * c) / (4 * 171.5),
    (c, u) => u - (100 * c) / (4 * 171.5),
    0.016,
  ),
  scene(
    'booth',
    'The anti-karaoke booth',
    'Two loudspeakers have been hired to keep one stool quiet.',
    'Can two speakers cancel a note?',
    'Yes, at one spot. Equal 343 Hz tones arriving half a cycle apart cancel. A 0.5 m path difference does this at 343 m/s.',
    waves,
    'At this seat the longer path adds 0.5/c seconds. Delay the short path to make the phase gap a half cycle in either direction. Pressure amplitude relative to one speaker = 2|cos(π f Δt)|. Traces show the two inputs at the seat and their sum. No broadband cancellation.',
    'Sum amplitude',
    '× one',
    'Short path delay',
    'ms',
    0,
    (c) => (500 / c >= 500 / 343 ? 500 / c - 500 / 343 : 500 / c + 500 / 343),
    (c, u) => 2 * Math.abs(Math.cos(Math.PI * 343 * (0.5 / c - u / 1000))),
    0.012,
  ),
  scene(
    'boat',
    'A metronome with oars',
    'The rowing coach has replaced the coxswain with two almost identical whistles.',
    'How can motion create audible beats?',
    'Approaching a 343 Hz shore tone at 3 m/s raises it to 346 Hz in reference air. Mixing with 343 Hz on board gives three beats per second.',
    beats,
    'Moving observer hears f(1 + v/c). Difference from onboard f is fv/c. Row at 3c/343 m/s for three beats per second. The light follows the absolute envelope |cos(π Δf t)| of equal tones, not loudness. Shore is 12 m ahead at the start.',
    'Beat rate',
    'Hz',
    'Boat speed',
    'm/s',
    3,
    (c) => (3 * c) / 343,
    (c, u) => (343 * u) / c,
    2,
  ),
  scene(
    'ferry',
    'Last call chases the ferry',
    'Jo waves from the pier. The captain has asked her to start waving yesterday.',
    'Can sound catch a departing ferry?',
    'At 10 m/s the ferry moves while the call travels. Starting 99.9 m apart, the sound catches it after 99.9/(343 − 10) = 0.30 s in reference air.',
    speed,
    'Catch time = initial gap/(c − 10). Change the departure gap at the instant of calling so the bell reaches the receiver on the mast in 300 ms. Straight constant motion away from the pier. No reaction delay.',
    'Catch time',
    'ms',
    'Starting gap',
    'm',
    99.9,
    (c) => 0.3 * (c - 10),
    (c, u) => (1000 * u) / (c - 10),
    0.75,
  ),
];
export type Scene = (typeof scenes)[number];
export const idList = scenes.map((s) => s.id);
export function result(s: Scene, c: number, adapted: boolean) {
  const { y, u } = s.run(c, adapted),
    ref = s.run(earth).y;
  const reading = Math.abs(y) < 1e-7 ? '0' : round(y, 3);
  return {
    value: reading + ' ' + s.unit,
    ratio:
      Math.abs(ref) < 1e-7
        ? Math.abs(y) < 1e-7
          ? 'On target'
          : s.id === 'cinema'
            ? y > 0
              ? 'Late'
              : 'Early'
            : s.id === 'studio'
              ? y > 0
                ? 'Beyond node'
                : 'Before node'
              : 'Above zero'
        : round(y / ref, 3) + '× Earth',
    action: s.input + ' ' + round(u, 4) + ' ' + s.inputUnit,
  };
}
