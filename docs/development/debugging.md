# Debugging

How to see what a theme is doing when it doesn't do what you expect. For problems setting up, see [troubleshooting](getting-set-up.md#troubleshooting); for writing tests, [testing](testing.md).

## Run the theme from your checkout

Load one theme straight from your working folder, for this session only, without installing anything:

```sh
claude --plugin-dir plugins/cabin-window
```

`--plugin-dir` can repeat, or point at `plugins/` to load all of them. Pick the theme in `/theme` to see it. After an edit, run `/reload-plugins` to load the new code and `/welcome` to redraw the card.

If you installed the themes from your clone instead (`claude plugin marketplace add ./claude-code-themes`), they load from whatever branch is checked out there, so a broken branch breaks your terminal: work in a git worktree beside it ([troubleshooting](getting-set-up.md#your-installed-themes-broke-when-you-switched-branches)).

## When it won't load

Validate it first. Strict validation type-checks the module and its tests and names the file and line:

```sh
claude plugin validate --strict plugins/cabin-window
```

Its notes list the hooks the module registers, the engine calls it makes and the hosts it fetches, which is a quick way to see that a change did what you meant. A module that loads but throws at runtime shows in the debug log:

```sh
claude --plugin-dir plugins/cabin-window --debug-file /tmp/claude-debug.log
```

Then search the file for the plugin's name. What the engine logs with `$.ui.log` (a color theme it couldn't write, for one) lands there too. `--debug=hooks` narrows the log to hooks.

## See one weather, season or time

Each theme's options pin what it draws, so you don't wait for the weather or the night:

| Option | Values |
| --- | --- |
| `weather` | `auto`, or a preset: `snow`, `thunderstorm`, `freezing-rain`, `tornado` and the rest (`PRESETS` in `shared/conditions.ts`) |
| `timeOfDay` | `auto`, `dawn`, `day`, `dusk`, `night` |
| `season` | `auto`, `spring`, `summer`, `autumn`, `winter` |

Set them with `/plugin configure <theme>@slavetomints-themes`, or in the theme's playground on the site, which runs the same drawing code in your browser.

## Draw a frame without a terminal

The preview tools render frames to PNG the way a terminal draws them, at 8 by 16 pixels a cell:

```sh
tools/preview.sh          # every theme's previews into assets/<theme>/
```

To look at one scene in one state, write a few lines against its drawing functions: make it with the conditions you want, step it, paint it, and save the cells, as `tools/render.ts` does for the cabin. A test is often quicker still: make the scene with a seeded `rng` and check the pixel or field you care about.

## The weather it fetched

The card's info box shows the temperature and words the weather service sent, and where it came from. With a location set, the request goes to the National Weather Service in the US and Open-Meteo elsewhere (the [README's Privacy section](../../README.md#privacy) lists every request). To see the raw reply, run the same request yourself:

```sh
curl -s -A 'claude-code-themes (a Claude Code plugin)' 'https://api.weather.gov/points/45.6800,-111.0400'
```

The reading is cached for 15 minutes, so a new location or a changed weather may take that long to show; changing `weatherLocation` fetches right away.
