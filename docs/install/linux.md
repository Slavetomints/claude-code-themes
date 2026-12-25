# Install on Linux

Linux is where the themes are developed and tested (Arch, Alacritty). Everything here works in any true-color terminal.

## Before you start

- **Claude Code 2.1 or newer** with plugin support (`claude --version`). Install it from [claude.com/claude-code](https://claude.com/claude-code).
- **A true-color terminal that draws block characters itself**, so the pixels tile without gaps: Alacritty, kitty, WezTerm, Ghostty or foot all work. The default GNOME/KDE terminals usually do too.
- **Room to draw**: about 10 free rows above the prompt, and 60+ columns for the welcome card.

## Add the marketplace and install a theme

In your shell:

```sh
claude plugin marketplace add Slavetomints/claude-code-themes
claude plugin install campfire-window@slavetomints-themes
```

Or inside Claude Code:

```text
/plugin marketplace add Slavetomints/claude-code-themes
/plugin install campfire-window@slavetomints-themes
```

Swap `campfire-window` for any theme in the [install table](../../README.md#from-github-recommended). A theme starts drawing in your next session, or right away after `/reload-plugins`.

## Install them all

```sh
claude plugin marketplace add Slavetomints/claude-code-themes && for t in cabin-window city-window space-window neon-window train-window campfire-window christmas-window newyear-window lighthouse-window garden-window wrigleyville-window workstation-window diner-window; do claude plugin install $t@slavetomints-themes; done
```

## Next

Pick the theme in `/theme`, then set your town so the weather and sky are yours: `/plugin configure <theme>@slavetomints-themes`. Each theme's page has the details; start from the [docs index](../../README.md).
