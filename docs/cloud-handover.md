# Cloud setup and launch proposal

## Repository and hosting

The Cloud checkout tracks [GitHub main](https://github.com/samvaio00/thejumpuniverse/tree/main). The handover baseline is `ea0fb1f49d9b1f260a3eb7225f9404207889ea5d`. Its tree contains the handover and foundation docs, `.nvmrc`, and `.gitignore`. Application code, package manifests, deploy workflows, and test configuration are pending creative direction approval.

The retired GitHub Actions workflow used a direct upload to a Pages project named `thejumpuniverse` from `main` (historical commit `ad3a102`).

Cloud egress denied HTTPS connections to `thejumpuniverse.com` and `api.cloudflare.com`. The environment has no Cloudflare credential binding. The Pages project, production branch, build settings, preview URLs, and rollback target are unverified. To inspect them from Cloud, grant those two hosts and bind a scoped read-only Cloudflare credential through environment settings. Verify preview and rollback before requesting production approval.

## Verified Cloud toolchain

The Node pin is 24.22.3 (Krypton LTS), verified with npm 11.19.1. In Cloud scratch space, a lockfile install with `npm ci` succeeded, Vitest ran a TypeScript test, Astro produced static HTML, and Playwright drove a hydrated React slider with the keyboard in headless Chromium. The smoke project used Astro 7.4.14, @astrojs/react 7.1.9, React and React DOM 19.3.1, TypeScript 7.0.2, Vitest 5.1.2, Playwright 1.65.2, and Chromium 156.0.8078.79. Pin the application dependencies and commit its lockfile when implementation begins. These checks ran entirely in Cloud.

## Creative directions

These sketches explore how the gravity article could look. Future articles can choose their own settings, characters, and illustration styles around the ten everyday demonstrations that best show each change.

### Apartment Field Guide (recommended)

Warm paper `#F6F0E3`, ink `#202823`, and brick red `#9E332A`. Pair Instrument Serif headlines with Atkinson Hyperlegible Next for labels and IBM Plex Mono for measurements. Follow a recurring cast through a day in an apartment building and its neighborhood. Use cutaway rooms, cropped street scenes, and a single animated example beside the master slider in the first viewport. A narrow sticky control shows the current value and reset. Hairline rules keep the scenes in an editorial sequence.

### Municipal Experiment Notice

Warm white `#F7F5EC`, navy `#172937`, and signal yellow `#FFD451`. Pair Barlow Condensed headlines with Source Sans 3 and IBM Plex Mono. Treat each article as an illustrated public notice. Use side-on street vignettes, engineering arrows where they clarify the motion, and concise warnings written by a fictional city office. Keep official-looking annotations sparse so the characters and consequences carry the humor.

### Sunday Science Comics

Use a bright newspaper strip with expressive characters and quick visual punchlines. Move the slider to change the action inside a panel and see the consequence play out.

All three directions use original illustrations with moving parts designed for the physics model. Reduced-motion views use static states and trajectory or distance markers that respond to the slider. Expandable notes hold assumptions, derivations, and references. Visual critique begins once a preview exists.

## Launch candidates

| Candidate | Proposed experiment | Editorial and scientific considerations |
| --- | --- | --- |
| Local gravity (recommended) | Change downward acceleration in a bounded neighborhood from 4.90 to 14.71 m/s², with a normal setting of 9.81 m/s². Start each scene from a defined state after the change. | Familiar action reads immediately. Keep mass, geometry, friction coefficients, and initial conditions fixed where the model calls for them. Handle model limits and thresholds explicitly. |
| Speed of sound in air | In a bounded experiment, vary sound propagation speed around the baseline of approximately 343 m/s in dry air at 20°C. | Use visible wavefronts and arrival markers for door knocks, echoes, and street sounds. Delay alone is hard to read across small distances. Any Doppler or resonance scene needs an explicit model and assumptions about the source. |
| Surface tension of water | Change surface tension around the baseline of approximately 72.8 mN/m for pure water at 20°C. | Droplets, floating objects, and capillary rise offer strong close-ups. Contact angle and wetting assumptions need validation before approving ten distinct scenes. |

The gravity slate is a feasibility sketch. Develop the usual-action and adapted-action views together so readers can compare them at the same gravity setting. For example, show a familiar basketball shot with its original release, then show a player lowering release speed at the same angle to aim for the rim. Use a clear Earth reference and state the assumptions behind the adjustment. Each scene would still need sourced derivations, assumptions, and validation at baseline, bounds, and intermediate settings.

1. A basketball shot changes arc at fixed release speed and angle.
2. A person stepping off a curb takes a different time to reach the pavement at fixed drop height.
3. A mechanical bathroom scale reports a different reading under Earth calibration.
4. An idealized bike braking test changes stopping distance at fixed speed on level ground with a fixed tire friction coefficient.
5. Coffee from a fixed-speed horizontal nozzle lands at a different point on the counter.
6. A playground swing changes period under the small-angle pendulum approximation.
7. A grocery bag stretches a linear spring by a different amount.
8. A cupboard door held shut by a hanging counterweight crosses an opening threshold against a fixed spring torque.
9. A bubble in a sealed, stationary container changes its buoyant force, shown with force markers and a calibrated spring tether.
10. An elevated water tank changes the pressure head at a submerged tap while the water level is held fixed.

The owner’s next decision is visual direction and launch topic. Website implementation and production deployment have separate approval gates.
