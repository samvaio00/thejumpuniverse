import { earthGravity, gravityBounds, shot } from '../science/basketball';

export { earthGravity, gravityBounds };
export type SceneId = 'shot' | 'coffee' | 'swing' | 'step' | 'bike' | 'scale' | 'spring' | 'jump' | 'tap' | 'door';
export type Trial = {
  duration: number;
  measure: number;
  setup: string;
  sample: (seconds: number) => { x: number; y: number };
};
type Scene = {
  id: SceneId;
  title: string;
  intro: string;
  usual: string;
  adapted: string;
  metric: string;
  unit: string;
  science: string;
  source: string;
  trial: (g: number, adapted: boolean) => Trial;
};
const g0 = earthGravity;
const openstax = 'https://openstax.org/books/university-physics-volume-1/pages/';
const ratio = (g: number) => g / g0;
const point = (x: number, y = 0) => ({ x, y });
const clamp = (t: number, duration: number) => Math.min(Math.max(t, 0), duration);
const steady = (measure: number, setup: string, input: number): Trial => ({ duration: 0, measure, setup, sample: () => point(measure, input) });

export const scenes = [
  {
    id: 'shot', title: 'The shot you know by heart',
    intro: 'Sam has made this shot a hundred times. The hoop is still in the same place.',
    usual: 'Keep the Earth release speed.', adapted: 'Change release speed and keep the same aim.',
    metric: 'Height from rim', unit: 'm',
    science: 'Projectile motion gives y = h + v sin(θ)t − gt²/2. The ball leaves 2.10 m above the court at 50°, 4.00 m from the hoop. The adjusted release solves for a descending pass through the 3.05 m rim height. The model ends at the hoop plane and ignores drag, spin and contact.',
    source: openstax + '4-3-projectile-motion',
    trial(g, adapted) {
      const flight = shot(g, adapted);
      return { duration: flight.rimTime, measure: flight.rimOffset, setup: `${flight.speed.toFixed(2)} m/s release`, sample: t => flight.position(clamp(t, flight.rimTime)) };
    },
  },
  {
    id: 'coffee', title: 'Coffee has a longer commute',
    intro: 'Jo aims a horizontal coffee stream at the center of the mug.',
    usual: 'Keep the mug in its Earth position.', adapted: 'Move the mug to catch the stream.',
    metric: 'Landing offset from mug', unit: 'cm',
    science: 'A horizontal stream with a fixed 0.65 m/s exit speed falls 0.22 m in √(2h/g) seconds. A stream within 2.2 cm of center counts as caught. Drop positions follow x = vt and y = h − gt²/2. Treat the jet as independent droplets and omit drag. Splash and steam are illustrative.',
    source: openstax + '4-3-projectile-motion',
    trial(g, adapted) {
      const duration = Math.sqrt(.44 / g);
      const landing = .65 * duration;
      const target = adapted ? landing : .65 * Math.sqrt(.44 / g0);
      return { duration, measure: 100 * (landing - target), setup: `${(100 * target).toFixed(1)} cm mug position`, sample(t) {
        const time = clamp(t, duration);
        return point(.65 * time, .22 - g * time ** 2 / 2);
      } };
    },
  },
  {
    id: 'swing', title: 'The swing that took its time',
    intro: 'Maya likes the rhythm of her usual swing. How long should the new chains be?',
    usual: 'Keep the 2.00 m chains.', adapted: 'Change chain length to recover the Earth rhythm.',
    metric: 'Round trip', unit: 's',
    science: 'The small-angle pendulum period is T = 2π√(L/g). Both rides start at 14° from rest. The adjusted length is 2.00g/g₀ m. The small-angle approximation is about 0.4% low at 14°. The model treats rider and seat as a point mass at fixed distance from the pivot, with no pumping or damping.',
    source: openstax + '15-4-pendulums',
    trial(g, adapted) {
      const length = adapted ? 2 * ratio(g) : 2;
      const duration = 2 * Math.PI * Math.sqrt(length / g);
      return { duration, measure: duration, setup: `${length.toFixed(2)} m chain`, sample: t => point(length, 14 * Math.PI / 180 * Math.cos(2 * Math.PI * t / duration)) };
    },
  },
  {
    id: 'step', title: 'The last step',
    intro: 'Maya steps off a stoop. The drop height affects how fast her shoes meet the pavement.',
    usual: 'Drop from the usual 24 cm step.', adapted: 'Choose a height that matches Earth landing speed.',
    metric: 'Speed at landing', unit: 'm/s',
    science: 'Starting with zero vertical speed, contact speed is √(2gh). The adjusted step is 0.24g₀/g m high. The dots mark equal time intervals along the drop. The model excludes active takeoff, leg motion during flight and impact forces.',
    source: openstax + '3-5-free-fall',
    trial(g, adapted) {
      const height = adapted ? .24 / ratio(g) : .24;
      const duration = Math.sqrt(2 * height / g);
      return { duration, measure: g * duration, setup: `${(100 * height).toFixed(1)} cm step`, sample: t => point(height, Math.max(0, height - g * clamp(t, duration) ** 2 / 2)) };
    },
  },
  {
    id: 'bike', title: 'Where should Jo brake?',
    intro: 'Jo approaches a chalk line at 5 m/s. Where should the braking start?',
    usual: 'Start braking at the usual mark.', adapted: 'Move the braking point to stop at the line.',
    metric: 'Stopping offset from line', unit: 'm',
    science: 'On level ground, the ideal friction-limited deceleration is μg with μ = 0.60. Distance is v²/(2μg). The comparison starts at brake application and excludes reaction time, brake limits, weight transfer, tire changes and tipping.',
    source: openstax + '6-2-friction',
    trial(g, adapted) {
      const deceleration = .60 * g;
      const duration = 5 / deceleration;
      const distance = 12.5 / deceleration;
      const start = adapted ? distance : 12.5 / (.60 * g0);
      return { duration, measure: distance - start, setup: `${start.toFixed(2)} m braking mark`, sample(t) {
        const time = clamp(t, duration);
        return point(-start + 5 * time - .5 * deceleration * time ** 2);
      } };
    },
  },
  {
    id: 'scale', title: 'Same person, different number',
    intro: 'Sam steps onto a spring scale. The scale feels weight and displays kilograms.',
    usual: 'Read the Earth-calibrated dial.', adapted: 'Calibrate the dial for local gravity.',
    metric: 'Scale reading', unit: 'kg',
    science: 'A stationary 64 kg person exerts force mg. The Earth dial divides by g₀. The adjusted dial divides by local g. We show the equilibrium reading. The pointer reveal does not model spring damping or the force during a step.',
    source: openstax + '5-4-mass-and-weight',
    trial: (g, adapted) => steady(adapted ? 64 : 64 * ratio(g), `Calibrated at ${(adapted ? g : g0).toFixed(2)} m/s²`, 64 * g),
  },
  {
    id: 'spring', title: 'Keep the groceries off the floor',
    intro: 'Jo hangs a grocery bag on a spring hook. The bag stretches the spring under its own weight.',
    usual: 'Keep the 140 N/m spring.', adapted: 'Choose a stiffness that preserves the clearance.',
    metric: 'Spring extension', unit: 'cm',
    science: 'At equilibrium Hooke’s law gives extension mg/k. The bag is 3.0 kg and the adapted stiffness is 140g/g₀ N/m. The animation shows the approach to the final position as a measurement reveal. It does not predict the transient bounce or damping.',
    source: openstax + '15-1-simple-harmonic-motion',
    trial(g, adapted) {
      const stiffness = adapted ? 140 * ratio(g) : 140;
      return steady(100 * 3 * g / stiffness, `${stiffness.toFixed(1)} N/m spring`, stiffness);
    },
  },
  {
    id: 'jump', title: 'Land on the chalk mark',
    intro: 'Sam has a favorite practice mark in the long-jump pit. The usual takeoff may miss it.',
    usual: 'Use the usual takeoff speed.', adapted: 'Scale takeoff speed while keeping the same angle.',
    metric: 'Distance to landing', unit: 'm',
    science: 'The launch and landing reference points have equal height. At 35°, range is v² sin(2θ)/g. The Earth launch speed is 4 m/s. Scaling speed by √(g/g₀) restores the Earth range. The model tracks a point representing the jumper and excludes body rotation, drag and foot reach.',
    source: openstax + '4-3-projectile-motion',
    trial(g, adapted) {
      const angle = 35 * Math.PI / 180;
      const speed = 4 * Math.sqrt(adapted ? ratio(g) : 1);
      const duration = 2 * speed * Math.sin(angle) / g;
      return { duration, measure: speed * Math.cos(angle) * duration, setup: `${speed.toFixed(2)} m/s takeoff`, sample(t) {
        const time = clamp(t, duration);
        return point(speed * Math.cos(angle) * time, speed * Math.sin(angle) * time - .5 * g * time ** 2);
      } };
    },
  },
  {
    id: 'tap', title: 'The slowest glass of water',
    intro: 'A small tank feeds a tap by gravity alone. Maya is already late.',
    usual: 'Keep the water surface 0.65 m above the outlet.', adapted: 'Adjust the height of the tank.',
    metric: 'Time to fill 250 mL', unit: 's',
    science: 'Torricelli’s ideal outlet speed is √(2gh). At fixed area 18 mm², flow is area × speed and fill time is volume divided by flow. Adjust the head to 0.65g₀/g m. The tank is large enough that its surface stays effectively fixed. The glass ticks mark one-second fill intervals. Ignore plumbing losses and assume incompressible water.',
    source: openstax + '14-6-bernoullis-equation',
    trial(g, adapted) {
      const head = adapted ? .65 / ratio(g) : .65;
      const flow = .000018 * Math.sqrt(2 * g * head);
      const duration = .00025 / flow;
      return { duration, measure: duration, setup: `${head.toFixed(2)} m water head`, sample: t => point(head, clamp(t, duration) / duration) };
    },
  },
  {
    id: 'door', title: 'The cupboard that forgets to close',
    intro: 'A little counterweight helps a cabinet door close against a spring.',
    usual: 'Keep the 1.2 kg counterweight.', adapted: 'Change the counterweight mass.',
    metric: 'Closing torque margin', unit: 'N·m',
    science: 'Closing torque comes from mg times a 0.09 m effective lever arm. The opening spring supplies 0.85 N·m. Positive net torque favors closing. Adjust mass to 1.2g₀/g kg to restore the Earth margin. This is a frictionless threshold model with constant effective torques. The illustrated movement shows direction, with timing for illustration.',
    source: openstax + '10-6-torque',
    trial(g, adapted) {
      const mass = adapted ? 1.2 / ratio(g) : 1.2;
      return steady(mass * g * .09 - .85, `${mass.toFixed(2)} kg counterweight`, mass);
    },
  },
] satisfies Scene[];

export type GravityScene = Scene;
