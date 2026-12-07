# The Jump Universe — Cloud project handover

## Current operational authority (December 7, 2026)

The owner explicitly revoked the release approval rule and authorized the
agent to handle the project end to end, including deployment, preview, tests,
builds, production and rollback. Earlier approval and launch-lock language in
this historical handover is superseded. Keep working on protected main, use
cloud-hosted scoped credentials, verify releases and retain rollback. No
routine human approval or reviewer integration is required. Follow
AGENTS.md and docs/production-activation.md for current operations.

## Mission
Build and own thejumpuniverse.com as an interactive scientific satire website. Slightly alter a single law of physics, chemistry or natural property and show how familiar daily life changes in funny, scientifically grounded ways. Entertainment first; learning happens naturally. Not a conventional blog, science fiction encyclopedia or generic SaaS site. The previous website is obsolete.

## Non-negotiable article contract
- Exactly one modified law, value or property per article, exactly ten distinct animated everyday-life scenarios, one shared master slider controlling all ten simultaneously.
- Present both approaches side by side in every article. In paired views of the same demonstration, show the usual action with its normal-world inputs held fixed, and show an adapted action under the same altered conditions. Both views follow the one master slider and count together as one demonstration. Keep the real-world reference visible and label what the adaptation changes and what goal it serves.
- Show normal real-world baseline, units, meaningful slider range and current value; provide reset to normal. Prefer a sticky control accessible while scrolling, without obscuring content.
- Choose all ten scenarios for the specific change. Start with familiar real-life actions or objects, then select examples where the altered parameter produces a distinct, scientifically grounded effect the reader can see in motion. Settings, characters, scene categories and illustration styles can vary by article.
- Each scene must visibly respond to slider changes, not just update a caption. Use real dynamic animation, not static illustrations or pre-rendered videos as substitutes. Seamless loops where appropriate; pause offscreen and honor reduced motion.
- Use little text, expressive original illustrations, graphics, walkthroughs, concise witty captions and useful quantitative readouts. No autoplay audio.
- Humor arises from consequences of science: ordinary people, familiar objects, inconveniences, sports, jobs, transport, household tasks. Fictional products, ads, news headlines and regulations are optional satire devices. Recurring characters and coherent visual style are encouraged.
- Include human experiences among the ten demonstrations in each article. Show people doing familiar things and make the changed outcome visible in their action or experience. The setting and art direction can vary by article.
- Keep references and assumptions accessible through progressive disclosure without disrupting the experience.

## Science and editorial process
Define the changed parameter, baseline, units, bounds, what stays fixed, whether the change is sudden or longstanding, and the scope of the hypothetical. Prefer bounded local experiments over unintentionally changing all cosmic history. Derive each scenario from equations or credible evidence; distinguish calculated, inferred and satirical outcomes. Model nonlinear behavior, inverse relationships, thresholds and uncertainty where relevant. Never imply that speculative consequences are established facts. Record sources, derivations and assumptions per scenario; verify baseline, extremes and intermediate values. Reject topics that cannot support ten defensible distinct scenarios. Keep jokes short, original and accessible.

Candidate topics (not approved launch order): local gravity, friction coefficient, speed of sound, water surface tension, air viscosity, thermal conductivity, elasticity, air density, visual persistence, water freezing point. Gravity example: basketball, coffee pouring, bathroom scale, braking, and six further distinct everyday scenarios to be researched. At fixed launch velocity jump height and flight time scale inversely with gravity; fixed-height free-fall time scales as inverse square root; an Earth-calibrated force scale changes its indicated mass but actual mass does not; ideal friction-limited braking distance scales inversely at fixed speed and friction coefficient. These are illustrative models, not a completed article. Example jokes: stop signs become advance notices; basketball has a ceiling problem. Friction example: office chairs, walking, braking, handwriting. No final title, palette or character design has been approved.

## Design

The owner has selected ChatGPT Sites as the design lead. Follow its current
implementation on main, introduced in f11070f, when extending the site.
Use the shared Masthead and the illustrated neighborhood story as the visual
baseline. Later owner-approved Sites updates supersede earlier visual proposals.

Read docs/design/SKILL.md, the owner-selected design guide imported from Google Drive. Apply its anti-slop, editorial hierarchy, typography, modern browser, accessibility and end-to-end critique standards. Its read-only restriction governs the critique workflow, not separately authorized implementation. Conduct critique separately and then implement approved improvements. Avoid generic gradients, glass cards, gratuitous neon, template hero layouts, buzzwords and aimless grids. Establish a bespoke illustrated editorial identity, clear first-five-second experience, mobile-first controls, strong contrast, keyboard support, accessible slider labels and reduced-motion alternatives. Explore visual directions before coding; do not treat earlier schematic prototypes as final design. ChatGPT Sites may help with visual exploration/UI refinement if accessible, but is optional; the cloud agent owns implementation and scientific behavior. Do not require Sites export or integration.

## Architecture and operations
GitHub samvaio00/thejumpuniverse is the durable source of truth. Domain thejumpuniverse.com is on Cloudflare; actual hosting/auth/deploy configuration remains unverified. Development is cloud-only, no Mac Studio/iMac/SSD dependency. Use main directly for all development and commits; no feature branches required. The obsolete application is removed from the current main tree. Preserve Git history for rollback. Do not rewrite history or deploy prematurely. Use preview environments and verify rollback before production. Repository is public: no credentials, private data or unrelated files. Use scoped secrets and never commit them.
Proposed stack, subject to validation: static-first Astro, TypeScript, React islands, SVG/Canvas, Vitest, Playwright. Separate pure scientific models from rendering, shared slider state and article schema. Reusable engine and templates must allow adding articles without rewriting the application. Schema should validate exactly ten scenarios, parameter units/range/default, model functions, assumptions, references, animation assets and copy. Use accessible HTML, responsive layout, performant animation scheduling, optimized assets, SEO metadata, canonical URLs, sitemap and discoverable article pages. No unnecessary backend or paid services. Use supported Node LTS and pin versions after verification; existing .nvmrc reflects earlier setup, not a mandate.
Test scientific formulas, baseline/reset, extremes, intermediate slider changes, all ten animations, keyboard/touch, reduced motion, mobile and desktop layouts, performance and browser compatibility. Review visual output with screenshots and the design guide. No placeholders or broken controls in published articles.

## Ownership and immediate next steps
Cloud agent owns creative direction, science, satire, visual assets, development, QA, deployment, SEO, future articles and maintenance. Work autonomously, document decisions and blockers, and avoid unnecessary manual intervention. First verify cloud repository and main branch, inspect foundation and design guide, establish reproducible cloud tooling, inspect Cloudflare configuration read-only, and report readiness with proposed visual directions and first article candidates. Obtain owner agreement on creative direction before building the site. No production deployment until approved. Keep project context, decisions, tests and progress in GitHub for future sessions. No cloud task has yet been started by the handover author.
