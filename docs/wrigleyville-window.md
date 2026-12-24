# Wrigleyville

A box at Wrigley Field above the [Claude Code](https://claude.com/claude-code) prompt, and the red marquee at Clark and Addison on the welcome card. Part of [claude-code-themes](../README.md).

![A summer game from a box at Wrigley Field](../assets/wrigleyville-window/hero.png)

## What you see

- **The view from a box**: the suite's counter along the bottom with a hot dog, a scorecard and a drink, the green steel columns and the deck above, and the field below.
- **The field**: the diamond with its dirt skin and mound, the foul lines out to the yellow foul poles, and the outfield grass mown in stripes.
- **The ivy** on the outfield wall, turning with the real season: light green in spring, deep green in summer, red in autumn, bare vines over the brick in winter.
- **The old scoreboard** over center field, NATIONAL and AMERICAN either side of the umpires and the batter, its clock on top and the yardarm of pennants above; the batter's eye below it; the video boards in left and right; the bleachers full of Cubs blue.
- **The rooftops** across Waveland and Sheffield, with their rooftop stands, and Lakeview's high-rises beyond.
- **A game, in season**: from April to September the Cubs are in the field in home whites, a batter at the plate, the pitcher throwing, the lights on for a night game, and the tarp out in a rain delay. From October to March the park is empty, the grass dormant or under snow.
- **The marquee** on the welcome card: WRIGLEY FIELD on its arched crown, HOME OF CHICAGO CUBS, and your title on its message board, lit at night, in front of the park's green steel and cream panels, with the red tile awning and its WELCOME TO THE FRIENDLY CONFINES banner over the gates: standing open on the lit concourse in season, roll-up shutters down the rest of the year.
- **Chicago's own weather**, sun and clock, from Wrigley Field.
- **The Wrigleyville color theme** for the terminal: Cubs blue and red, the marquee's cream, and an ivy green that turns with the season.

![The box through the seasons: a summer game, a night game, the October ivy and the winter snow](../assets/wrigleyville-window/seasons.png)

![The marquee on the welcome card](../assets/wrigleyville-window/cards.png)

![The weather at Wrigley: clear, rain (and a rain delay), snow, fog and a thunderstorm](../assets/wrigleyville-window/weather.png)

## Install

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install wrigleyville-window@slavetomints-themes
```

Then pick **Wrigleyville** in `/theme`. There's no location to set.

## Options

| Option | What it does | Default |
| --- | --- | --- |
| `clock` | `place` shows Chicago's local time on the welcome card and Wrigleyville's own sun; `mine` shows your clock instead. | `place` |
| `temperatureUnit` | `F` or `C`, for the welcome card. | `F` |
| `season` | `auto` follows the calendar; pick a season to pin it. Whether a game is on follows the season and the month. | `auto` |
| `title` | Shown in lights on the marquee's message board. | `WRIGLEYVILLE` |
| `weather` | `auto` shows the real weather at Wrigley Field. Pick a condition to preview it. | `auto` |
| `timeOfDay` | `auto` follows the sun over Wrigleyville. Pick one to preview it. | `auto` |

## Where the weather comes from

The National Weather Service's latest observation at Wrigley Field's own coordinates (Open-Meteo when it doesn't report a temperature). Nothing about you is sent.
