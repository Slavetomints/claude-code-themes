# Changelog

Every theme shares one version, so each release lists what changed across all of them. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/): changes collect under **Unreleased** as they merge, and a release turns that section into its version. Each entry links the pull requests behind it, and each version's heading links everything that went into it.

## [Unreleased](https://github.com/Slavetomints/claude-code-themes/compare/v1.5.0...main)

## [1.5.0](https://github.com/Slavetomints/claude-code-themes/compare/v1.4.0...v1.5.0) - 2026-12-24

### Added

- **Workstation** (`workstation-window`): a desk by a window, in your pick of two (the `style` option). `retro` is a beige tower and a CRT glowing green text; `modern` is a power user's desk with three monitors of code on one arm, an RGB tower, a mechanical keyboard lit key by key and bias lighting. The screens type, scroll and graph, the window shows your real weather with rain on the glass and snow piling up, the room goes dark at night but for the screens and the lamp, and a pumpkin or a little tree sits on the desk in October and December. ([#284](https://github.com/Slavetomints/claude-code-themes/pull/284))
- **Diner** (`diner-window`): a booth by the window of an all-night diner. Its neon sign hangs backwards in the glass, buzzing out a letter now and then, over coffee and a slice of the season's pie. The counter has stools, a waitress and a cook behind the pass; the street outside has traffic, a gas station and your real weather, with the neon smeared across a wet road. At night the room is lit by the sign, the kitchen and the lamps. ([#293](https://github.com/Slavetomints/claude-code-themes/pull/293))

### Changed

- **Every frame draws faster**: the shared color mixing no longer builds a function on every call. The lighthouse's view draws more than three times as fast, and the train's view and Halcyon's welcome card about twice as fast, with every picture the same. ([#278](https://github.com/Slavetomints/claude-code-themes/pull/278))
- **Campfire is now Starlit Camp**, its display name everywhere; the plugin is still `campfire-window`. ([#143](https://github.com/Slavetomints/claude-code-themes/pull/143))
- **Site**: each theme's playground shows the welcome card beside the view. ([#216](https://github.com/Slavetomints/claude-code-themes/pull/216))

### Fixed

- **Fires, snow and rain move at their right speed again** in Claude Code 2.1.353 and later, which run a theme's code about ten times slower. A late frame now makes up the steps it missed, and a frame only works out the cells that changed, so in clear weather most take a tenth of the time or less, with every picture the same. ([#290](https://github.com/Slavetomints/claude-code-themes/pull/290))
- **`/welcome`** says to run `/reload-plugins` when the theme that should be showing was switched on after the session started, instead of failing with a message for plugin authors. ([#292](https://github.com/Slavetomints/claude-code-themes/pull/292))
- **Wrigleyville**: the tarp comes out for a delay in any wet weather, sleet, hail and storms included ([#272](https://github.com/Slavetomints/claude-code-themes/pull/272)), and the marquee on the welcome card has its entrance gates, open and lit in season and shuttered after it ([#273](https://github.com/Slavetomints/claude-code-themes/pull/273)).
- **Space Station**: its live feeds start once per session instead of stacking up timers. ([#208](https://github.com/Slavetomints/claude-code-themes/pull/208))
- **City**: a city's fireworks night follows the city's own weekday, not the viewer's. ([#286](https://github.com/Slavetomints/claude-code-themes/pull/286))
- **Weather**: a place given with a US state code ("Bozeman, MT") resolves to that state ([#209](https://github.com/Slavetomints/claude-code-themes/pull/209)); light and heavy storms read at the right intensity ([#210](https://github.com/Slavetomints/claude-code-themes/pull/210)); a forecast grid with missing values falls back instead of breaking ([#215](https://github.com/Slavetomints/claude-code-themes/pull/215)); and the info box says the weather is unavailable when the place lookup is down ([#218](https://github.com/Slavetomints/claude-code-themes/pull/218)).
- **Info box**: it keeps the whole branch name and shows a detached head ([#213](https://github.com/Slavetomints/claude-code-themes/pull/213)), and drops the branch when `git status` fails ([#217](https://github.com/Slavetomints/claude-code-themes/pull/217)).
- **Site**: the docs search reruns once its index loads ([#221](https://github.com/Slavetomints/claude-code-themes/pull/221)) and searches the whole of each page ([#222](https://github.com/Slavetomints/claude-code-themes/pull/222)). Every page passes an accessibility check: no sideways scrolling on a phone, a skip link, named landmarks, headings in order, keyboard-scrollable code blocks, underlined links, readable playground buttons, and the playground's state announced to screen readers ([#246](https://github.com/Slavetomints/claude-code-themes/pull/246), [#247](https://github.com/Slavetomints/claude-code-themes/pull/247), [#248](https://github.com/Slavetomints/claude-code-themes/pull/248), [#249](https://github.com/Slavetomints/claude-code-themes/pull/249), [#250](https://github.com/Slavetomints/claude-code-themes/pull/250), [#251](https://github.com/Slavetomints/claude-code-themes/pull/251), [#252](https://github.com/Slavetomints/claude-code-themes/pull/252), [#253](https://github.com/Slavetomints/claude-code-themes/pull/253)).

### Security

- The development tools' copy of katex is pinned past a published advisory. It never shipped in a theme. ([#274](https://github.com/Slavetomints/claude-code-themes/pull/274))
- CI's Python linters install from a hash-pinned lock file. ([#275](https://github.com/Slavetomints/claude-code-themes/pull/275))

### Docs and tooling

- **Guides for contributors**: the contributor workflow ([#261](https://github.com/Slavetomints/claude-code-themes/pull/261)), how a scene is drawn ([#262](https://github.com/Slavetomints/claude-code-themes/pull/262)), testing ([#256](https://github.com/Slavetomints/claude-code-themes/pull/256)), debugging ([#260](https://github.com/Slavetomints/claude-code-themes/pull/260)), code standards ([#231](https://github.com/Slavetomints/claude-code-themes/pull/231)), a glossary ([#259](https://github.com/Slavetomints/claude-code-themes/pull/259)), setup troubleshooting ([#239](https://github.com/Slavetomints/claude-code-themes/pull/239)), the settled decisions ([#257](https://github.com/Slavetomints/claude-code-themes/pull/257), [#282](https://github.com/Slavetomints/claude-code-themes/pull/282)), the maintainer guide ([#258](https://github.com/Slavetomints/claude-code-themes/pull/258)), and AGENTS.md for other AI tools ([#276](https://github.com/Slavetomints/claude-code-themes/pull/276)).
- **What each theme does**: every plugin's README lists each hook, program, file and request it makes ([#141](https://github.com/Slavetomints/claude-code-themes/pull/141), [#219](https://github.com/Slavetomints/claude-code-themes/pull/219), [#220](https://github.com/Slavetomints/claude-code-themes/pull/220)), and the Claude directory guides match the display names and plan the appeals ([#139](https://github.com/Slavetomints/claude-code-themes/pull/139), [#148](https://github.com/Slavetomints/claude-code-themes/pull/148)).
- **Checks**: ESLint, with doc comments required on every export ([#232](https://github.com/Slavetomints/claude-code-themes/pull/232), [#263](https://github.com/Slavetomints/claude-code-themes/pull/263)); type checks for the tools and the root engine ([#235](https://github.com/Slavetomints/claude-code-themes/pull/235), [#223](https://github.com/Slavetomints/claude-code-themes/pull/223)); markdownlint, yamllint and ruff ([#236](https://github.com/Slavetomints/claude-code-themes/pull/236)); the tests on macOS and Windows ([#224](https://github.com/Slavetomints/claude-code-themes/pull/224)); every theme's frame time ([#225](https://github.com/Slavetomints/claude-code-themes/pull/225)); every playground bundle ([#234](https://github.com/Slavetomints/claude-code-themes/pull/234)); and the site's accessibility ([#271](https://github.com/Slavetomints/claude-code-themes/pull/271)).
- **Working on it**: one command runs every check and one fixes what it can ([#254](https://github.com/Slavetomints/claude-code-themes/pull/254)), pinned tool versions ([#240](https://github.com/Slavetomints/claude-code-themes/pull/240)), shared VS Code settings ([#241](https://github.com/Slavetomints/claude-code-themes/pull/241)), a dev container ([#264](https://github.com/Slavetomints/claude-code-themes/pull/264)), an optional pre-commit hook ([#270](https://github.com/Slavetomints/claude-code-themes/pull/270)), and previews and a showcase that draw the same on any day ([#286](https://github.com/Slavetomints/claude-code-themes/pull/286)).
- **Issues and pull requests**: docs and tracking issue forms ([#242](https://github.com/Slavetomints/claude-code-themes/pull/242)), a check that each PR links an issue ([#243](https://github.com/Slavetomints/claude-code-themes/pull/243)), stale reminders ([#244](https://github.com/Slavetomints/claude-code-themes/pull/244)), triage labels ([#245](https://github.com/Slavetomints/claude-code-themes/pull/245)), and a fuller PR template ([#255](https://github.com/Slavetomints/claude-code-themes/pull/255)).
- **Engine and tests**: every engine call is written in one module, where the Claude directory's scan reads it ([#146](https://github.com/Slavetomints/claude-code-themes/pull/146)); the weather service path is tested ([#211](https://github.com/Slavetomints/claude-code-themes/pull/211)), the slowest tests get room ([#230](https://github.com/Slavetomints/claude-code-themes/pull/230)), and the lighthouse's spray test is seeded ([#238](https://github.com/Slavetomints/claude-code-themes/pull/238)).
- **Dependencies**: Claude Code 2.1.354 with its install script approved ([#212](https://github.com/Slavetomints/claude-code-themes/pull/212), [#281](https://github.com/Slavetomints/claude-code-themes/pull/281)), TypeScript 5.9 ([#283](https://github.com/Slavetomints/claude-code-themes/pull/283)), and the site's gems ([#280](https://github.com/Slavetomints/claude-code-themes/pull/280)).

## [1.4.0](https://github.com/Slavetomints/claude-code-themes/compare/a8242e9...v1.4.0) - 2026-12-24

### Added

- **Wrigleyville** (`wrigleyville-window`): a box at Wrigley Field, the ivy on the outfield wall turning with the seasons, the old green scoreboard, the video boards, the bleachers and the rooftops across Waveland; a game on from April to September, with the lights on at night and the tarp out in a rain delay; the red marquee at Clark and Addison on the welcome card, in Chicago's own weather. ([#129](https://github.com/Slavetomints/claude-code-themes/pull/129))
- **Space Station**: the Earth below shows the live weather under the ISS, wherever it is. ([#119](https://github.com/Slavetomints/claude-code-themes/pull/119))
- **Site**: a live playground for every theme ([#92](https://github.com/Slavetomints/claude-code-themes/pull/92), [#87](https://github.com/Slavetomints/claude-code-themes/pull/87), [#91](https://github.com/Slavetomints/claude-code-themes/pull/91), [#117](https://github.com/Slavetomints/claude-code-themes/pull/117)), and the docs on the site ([#90](https://github.com/Slavetomints/claude-code-themes/pull/90)).

### Changed

- **Shared engine**: every weather looks like itself in every theme (freezing rain beads and glazes, sleet and hail are pellets, a mix is wet, rain shows against a gray sky), and campfire's twisting tornado comes down in every theme with a sky. The Christmas, Lighthouse, New Year and Garden themes gain clouds, wind, a distant thunderhead and the tornado. ([#109](https://github.com/Slavetomints/claude-code-themes/pull/109), [#112](https://github.com/Slavetomints/claude-code-themes/pull/112))
- **Christmas**: at midnight the view goes up on the roof, Santa in the chimney and the sleigh waiting; more presents and half-eaten cookies after. ([#118](https://github.com/Slavetomints/claude-code-themes/pull/118))
- **Lighthouse**: a sturdier tower, and a calm sea that no longer twinkles like falling weather. ([#116](https://github.com/Slavetomints/claude-code-themes/pull/116))
- **Garden**: a richer scene. ([#68](https://github.com/Slavetomints/claude-code-themes/pull/68))
- **Icons**: each plugin's icon is a focused crop of its card instead of the whole scene squeezed in. ([#120](https://github.com/Slavetomints/claude-code-themes/pull/120))

### Fixed

- **Christmas**: heavy snow no longer whites out the window. ([#113](https://github.com/Slavetomints/claude-code-themes/pull/113))
- **Train**: rain and snow tell apart in the carriage window. ([#111](https://github.com/Slavetomints/claude-code-themes/pull/111))
- **Garden**: the koi stay in the pond. ([#115](https://github.com/Slavetomints/claude-code-themes/pull/115))
- **City and Halcyon**: a city keeps its layout through any weather, season or hour. ([#114](https://github.com/Slavetomints/claude-code-themes/pull/114))
- **Site**: the hero's margin. ([#89](https://github.com/Slavetomints/claude-code-themes/pull/89))

### Docs and tooling

- Contributor onboarding and a page per city ([#69](https://github.com/Slavetomints/claude-code-themes/pull/69), [#70](https://github.com/Slavetomints/claude-code-themes/pull/70)), issues filed through their forms ([#108](https://github.com/Slavetomints/claude-code-themes/pull/108), [#133](https://github.com/Slavetomints/claude-code-themes/pull/133)), and the themes prepared for the Claude directory ([#135](https://github.com/Slavetomints/claude-code-themes/pull/135)).
- CI checks the city's playground bundle and the PR title scopes, and checks the docs' own links against the checkout ([#71](https://github.com/Slavetomints/claude-code-themes/pull/71), [#72](https://github.com/Slavetomints/claude-code-themes/pull/72), [#73](https://github.com/Slavetomints/claude-code-themes/pull/73), [#131](https://github.com/Slavetomints/claude-code-themes/pull/131), [#137](https://github.com/Slavetomints/claude-code-themes/pull/137)); the site's assets are cache-busted ([#110](https://github.com/Slavetomints/claude-code-themes/pull/110)); and the showcase GIFs are refreshed ([#93](https://github.com/Slavetomints/claude-code-themes/pull/93)).

## [1.3.0](https://github.com/Slavetomints/claude-code-themes/compare/1d0a6fc...a8242e9) - 2026-12-22

### Added

- **Garden** (`garden-window`): a Japanese garden through the seasons, a maple that blossoms in spring and reddens in autumn, a koi pond that ripples in the rain, a stone lantern lit at night and snow-capped in winter, and an arched red bridge. ([#58](https://github.com/Slavetomints/claude-code-themes/pull/58))
- **Site**: a new face, and a roadmap of what's coming. ([#63](https://github.com/Slavetomints/claude-code-themes/pull/63))

### Docs and tooling

- Claude Code 2.1.353 in CI, and the Pages upload action updated ([#59](https://github.com/Slavetomints/claude-code-themes/pull/59), [#60](https://github.com/Slavetomints/claude-code-themes/pull/60)).

## [1.2.0](https://github.com/Slavetomints/claude-code-themes/compare/ec5b7e3...1d0a6fc) - 2026-12-22

### Added

- **Lighthouse** (`lighthouse-window`): a lighthouse on a rocky coast, the sea rolling to the horizon with surf that builds in the real wind and crashes on the rocks in a storm, fog off the water, and the beam sweeping the sky at night. ([#55](https://github.com/Slavetomints/claude-code-themes/pull/55))
- **City**: New York ([#56](https://github.com/Slavetomints/claude-code-themes/pull/56)), then London, Paris, Tokyo, Hong Kong, Toronto, Sydney, Los Angeles, Seattle and San Francisco ([#57](https://github.com/Slavetomints/claude-code-themes/pull/57)).

### Changed

- **Campfire**: meteors streak out from their shower's radiant. ([#40](https://github.com/Slavetomints/claude-code-themes/pull/40))

### Fixed

- The themes' icons and showcase art are back in step with what they draw. ([#54](https://github.com/Slavetomints/claude-code-themes/pull/54))

### Docs and tooling

- Commitlint lets Dependabot's commits through. ([#62](https://github.com/Slavetomints/claude-code-themes/pull/62))

## [1.1.0](https://github.com/Slavetomints/claude-code-themes/compare/b8f18ec...ec5b7e3) - 2026-12-22

### Added

- **New Year** (`newyear-window`): a city skyline at night, with lit windows and your real weather, that counts down to midnight by your own clock and then fills the sky with fireworks over the new year; it takes over on New Year's Eve and New Year's Day. ([#39](https://github.com/Slavetomints/claude-code-themes/pull/39))
- **Shared engine**: digits in the welcome-card font, and fireworks that a theme can dial up and down. ([#39](https://github.com/Slavetomints/claude-code-themes/pull/39))

## [1.0.0](https://github.com/Slavetomints/claude-code-themes/tree/b8f18ec) - 2026-12-14

The first release: seven themes on one shared engine.

### Added

- **Cabin**, **City** (Chicago), **Space Station**, **Halcyon**, **Train** and **Campfire**, each with its view above the prompt, its welcome card and a seasonal color theme, on your real season, sun and weather.
- **Christmas** (`christmas-window`): a living room on Christmas Eve, a fire under the mantel, a tree and a window onto the weather. ([#28](https://github.com/Slavetomints/claude-code-themes/pull/28))
- **City**: real cities shown at their own local time and in their own weather. ([#27](https://github.com/Slavetomints/claude-code-themes/pull/27))
- **Shared options**: set the weather location, the title and the temperature unit once, on any theme, and the others use them. ([#23](https://github.com/Slavetomints/claude-code-themes/pull/23))

### Docs and tooling

- Conventional commits, PR titles from the branch name, label categories and the tag convention ([#21](https://github.com/Slavetomints/claude-code-themes/pull/21), [#37](https://github.com/Slavetomints/claude-code-themes/pull/37), [#3](https://github.com/Slavetomints/claude-code-themes/pull/3)); every dependency pinned and workflow permissions narrowed ([#24](https://github.com/Slavetomints/claude-code-themes/pull/24)); repository polish ([#1](https://github.com/Slavetomints/claude-code-themes/pull/1)), a note on required reviews for when a maintainer joins ([#38](https://github.com/Slavetomints/claude-code-themes/pull/38)), and the slowest tests split to fit the runner ([#26](https://github.com/Slavetomints/claude-code-themes/pull/26)).
- Dependency updates ([#2](https://github.com/Slavetomints/claude-code-themes/pull/2), [#25](https://github.com/Slavetomints/claude-code-themes/pull/25)).

### New contributors

- @Slavetomints started the project.
- @dependabot made their first contribution in [#2](https://github.com/Slavetomints/claude-code-themes/pull/2).
