# Garden

A Japanese garden above your Claude Code prompt in the terminal, and the whole garden on the welcome card: a maple leaning over a koi pond, an arched red bridge, a stone lantern on the far bank, and hills behind.

The garden turns with the real season. In spring the maple is heavy with cherry blossom and petals drift down; in summer it is deep green; in autumn it burns red and orange and the leaves fall; in winter it stands bare, snow on the ground and capping the lantern. The koi turn under the surface of the pond, which ripples in the rain, and at night the lantern glows and throws its light across the water. The weather over the garden is your real weather.

Pick **Garden** in `/theme`, set your town for the weather, and the garden is yours.

![The garden in spring, blossom over the koi pond](https://claude-themes.slavetomints.com/assets/img/rotate-garden-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install garden-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install garden-window --marketplace Slavetomints/claude-code-themes
```

Set your town once on any theme with `/plugin configure`, so the weather over the garden is yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/garden.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/garden-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#garden-window).
