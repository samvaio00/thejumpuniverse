export const earthGravity = 9.81;
export const gravityBounds = { min: 4.90, max: 14.71 };
export const court = {
  releaseHeight: 2.10,
  rimHeight: 3.05,
  rimDistance: 4.00,
  angle: 50 * Math.PI / 180,
};

export function speedForRim(gravity: number) {
  const { releaseHeight, rimHeight, rimDistance, angle } = court;
  const drop = releaseHeight + rimDistance * Math.tan(angle) - rimHeight;
  return rimDistance / Math.cos(angle) * Math.sqrt(gravity / (2 * drop));
}

export function shot(gravity: number, adapted: boolean) {
  return launch(gravity,speedForRim(adapted ? gravity : earthGravity));
}

export function launch(gravity:number, speed:number) {
  const horizontal = speed * Math.cos(court.angle);
  const vertical = speed * Math.sin(court.angle);
  const groundTime = (vertical + Math.sqrt(vertical ** 2 + 2 * gravity * court.releaseHeight)) / gravity;
  const rimTime = court.rimDistance / horizontal;
  const position = (time: number) => ({
    x: horizontal * time,
    y: court.releaseHeight + vertical * time - gravity * time ** 2 / 2,
  });
  return {
    speed, position, rimTime, groundTime,
    rimOffset: position(rimTime).y - court.rimHeight,
    rimVerticalSpeed: vertical - gravity * rimTime,
  };
}
