import { longJump } from './longJump';
import { scenes, earthGravity, type SceneId } from './scenes';

type Entry = {
  id: SceneId;
  question: string;
  gravity: number;
  answer: (usual: string, earth: string) => string;
};
function flight(g: number) {
  const trial = longJump(g, 4);
  return (
    trial.sample(trial.duration / 2).y.toFixed(2) +
    ' m above takeoff in a flight lasting ' +
    trial.duration.toFixed(2) +
    ' s'
  );
}
const entries: Entry[] = [
  {
    id: 'scale',
    question: 'Does lower gravity change your mass or your weight?',
    gravity: 4.9,
    answer: (a) =>
      `Your mass stays the same. Weight is the force of gravity on that mass, so halving gravity halves your weight. At 4.90 m/s² a 64 kg person weighs 313.6 N. A spring scale calibrated for Earth reads ${a} kg.`,
  },
  {
    id: 'jump',
    question: 'Would you jump twice as high in half gravity?',
    gravity: 4.9,
    answer: (a, b) =>
      `Yes, if you leave the ground at the same vertical speed and ignore air resistance. Half the gravity doubles peak height above takeoff and time in the air. At 4 m/s and 35°, Sam reaches ${flight(earthGravity)} on Earth. At 4.90 m/s² he reaches ${flight(4.9)}. For a level landing, the range rises from ${b} m to ${a} m. Try adjusting his takeoff speed to land on the Earth mark.`,
  },
  {
    id: 'coffee',
    question: 'Why does coffee travel farther in weaker gravity?',
    gravity: 6.5,
    answer: (a) =>
      `The stream falls more slowly, giving it more time to travel sideways. At 6.50 m/s² a horizontal stream leaving at 0.65 m/s and falling 22 cm lands ${a} cm past the center of a cup positioned for Earth gravity. Move the cup that much farther from the spout.`,
  },
  {
    id: 'shot',
    question: 'How does stronger gravity change a basketball shot?',
    gravity: 14.71,
    answer: (a) =>
      `The ball drops farther in the same time. With the same release speed and 50° angle used on Earth, the ball is ${Math.abs(Number(a)).toFixed(2)} m below rim height at a hoop 4 m away in 14.71 m/s² gravity. A faster release restores the trajectory in this drag-free model.`,
  },
  {
    id: 'swing',
    question: 'Would a playground swing move more slowly in low gravity?',
    gravity: 4.9,
    answer: (a, b) =>
      `Yes. A small-angle pendulum’s period grows with the square root of length divided by gravity. For a 2 m swing, one round trip takes ${a} s at 4.90 m/s² instead of ${b} s on Earth. Shorter chains restore the old rhythm.`,
  },
  {
    id: 'bike',
    question: 'Why can a bicycle take longer to stop in weaker gravity?',
    gravity: 4.9,
    answer: (a) =>
      `Lower gravity reduces the normal force and therefore the maximum tire friction on level ground. At 5 m/s with a friction coefficient of 0.60, braking at the Earth mark carries the bike ${a} m past the line at 4.90 m/s². This excludes reaction time and tipping.`,
  },
  {
    id: 'step',
    question: 'How fast do you land after stepping off a curb?',
    gravity: 14.71,
    answer: (a, b) =>
      `Speed at contact is the square root of twice gravity times the drop height, starting with zero vertical speed. A 24 cm drop gives ${b} m/s on Earth and ${a} m/s at 14.71 m/s². The impact force also depends on how you stop.`,
  },
  {
    id: 'spring',
    question: 'Does a spring stretch more in stronger gravity?',
    gravity: 14.71,
    answer: (a, b) =>
      `Yes, in the linear elastic range. A 3 kg bag extends a 140 N/m spring by ${b} cm on Earth and ${a} cm at 14.71 m/s². This is the resting extension, calculated by dividing weight by spring stiffness.`,
  },
  {
    id: 'tap',
    question: 'Does water flow more slowly in lower gravity?',
    gravity: 4.9,
    answer: (a, b) =>
      `Yes for a gravity-fed tank with a fixed water level. With 65 cm of water head and an ideal 18 mm² outlet, filling 250 mL takes ${a} s at 4.90 m/s² versus ${b} s on Earth. A pressurized tap can behave differently.`,
  },
  {
    id: 'door',
    question: 'When does a counterweight stop closing a door?',
    gravity: 7.87,
    answer: () =>
      `When its closing torque falls below the opposing spring torque. A 1.2 kg weight on a 0.09 m lever balances a 0.85 N·m spring at about 7.87 m/s². Below that threshold the spring wins in this frictionless model.`,
  },
];

export const answers = entries.map(({ id, question, gravity, answer }) => {
  const scene = scenes.find((s) => s.id === id)!;
  const read = (g: number) => scene.trial(g, false).measure.toFixed(2);
  return {
    id,
    question,
    gravity,
    source: scene.source,
    text: answer(read(gravity), read(earthGravity)),
    link: `/articles/gravity/?g=${gravity.toFixed(2)}&notes=1#${id}`,
  };
});
