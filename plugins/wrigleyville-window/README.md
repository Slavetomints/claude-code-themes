# Wrigleyville

A box at Wrigley Field above your Claude Code prompt in the terminal, and the red marquee at Clark and Addison on the welcome card.

From the box you look out over the field: the diamond and the players, the striped outfield grass, the ivy on the outfield wall, the old green scoreboard over center field with its clock and pennants, the video boards, the bleachers, and the rooftops across Waveland and Sheffield. The ivy turns with the real season: light green in spring, deep green in summer, red in autumn, bare in winter. From April to September a game is on, with a full house, the lights on for a night game and the tarp out in a rain delay; the rest of the year the park sits empty, under snow in winter. The welcome card is the marquee itself, WRIGLEY FIELD, HOME OF CHICAGO CUBS, with your title on its message board. The weather, the sun and the clock are Chicago's own.

Pick **Wrigleyville** in `/theme` and you're in the box.

![The view from a box at Wrigley Field](https://claude-themes.slavetomints.com/assets/img/rotate-wrigleyville-window.png)

## Install

```
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install wrigleyville-window@slavetomints-themes
```

On Claude Code 2.1.275 or later, one line does both:

```
/plugin install wrigleyville-window --marketplace Slavetomints/claude-code-themes
```

There's no location to set: the weather comes from Wrigley Field.

**Network:** `api.weather.gov` and `api.open-meteo.com`, for the weather at Wrigley Field (its coordinates, never yours). No accounts, keys or tracking.

**On your machine:** for the info box it runs `date +%z` (your time zone) and `git status --porcelain=v1 --branch` in the current repository, and nothing else; it writes its terminal color theme to `~/.claude/themes/wrigleyville.json` and keeps the latest weather and the nearest weather station in Claude Code's plugin storage. Nothing is sent anywhere but the hosts above.

More: the [full docs](https://github.com/Slavetomints/claude-code-themes/blob/main/docs/wrigleyville-window.md), and [this theme on the site](https://claude-themes.slavetomints.com/#wrigleyville-window).
