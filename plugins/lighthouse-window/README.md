# Lighthouse

A lighthouse on a rocky coast above your Claude Code prompt in the terminal, and the whole shore on the welcome card: a tower banded red and white on the headland, the sea rolling out to the horizon, grass on the clifftop, and the sun or moon low over the water with its light glittering on the swell.

The sea is alive with your real weather. The surf builds with the real wind, scattering whitecaps and throwing spray up off the rocks; in a storm the waves crash white and lightning flickers over the water. Fog rolls in off the sea and softens everything. At night the lantern turns and the beam sweeps out across the sky and the swell, brightest where the fog catches it. The grass and the sky follow the real season along the shore.

Pick **Lighthouse** in `/theme`, set your town for the weather, and the coast is yours.

![The coast at night, the beam sweeping the sky](https://claude-themes.slavetomints.com/assets/img/rotate-lighthouse-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install lighthouse-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install lighthouse-window --marketplace Slavetomints/claude-code-themes
```

Set your town once on any theme with `/plugin configure`, so the weather and surf are yours.

**Network:** `api.weather.gov`, `api.open-meteo.com` and `geocoding-api.open-meteo.com`, only when you set a weather location. No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/lighthouse.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/lighthouse-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#lighthouse-window).
