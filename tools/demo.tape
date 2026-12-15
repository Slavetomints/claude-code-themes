# Records the README demo: Claude Code with the campfire theme showing, holding on the
# welcome card and the view above the prompt for a few seconds.
#
# Needs VHS (https://github.com/charmbracelet/vhs; on Arch, `sudo pacman -S vhs`) and your
# own logged-in Claude Code with campfire-window@slavetomints-themes installed. Claude Code
# starts with tools/demo-settings.json on top of your settings: the Campfire color theme,
# the README's example town, the default title and an empty status line, so nothing of
# yours is in the recording. Record on a clean main, after dark in Bozeman, for the stars.
# From the repository root:
#
#   vhs tools/demo.tape
#
# Then the README GIF (aim for 1.5 MB or less; lower fps or max_colors if it's bigger) and
# an MP4 for social posts:
#
#   ffmpeg -i assets/demo.mp4 -vf "fps=10,scale=960:-1:flags=neighbor,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 assets/demo.gif
#   ffmpeg -i assets/demo.mp4 -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart assets/demo-social.mp4

Output "assets/demo.mp4"

Set Shell "bash"
Set FontSize 16
Set Width 1400
Set Height 1040
Set Padding 0
Set Framerate 30
Set TypingSpeed 70ms
Set Theme { "name": "Campfire", "background": "#0b0a12", "foreground": "#f4ece4", "cursor": "#ffa04a", "selection": "#4a3438", "black": "#0b0a12", "red": "#ff6b8b", "green": "#7ee0a3", "yellow": "#ffcb6b", "blue": "#9ab0e8", "magenta": "#c4a8f0", "cyan": "#8be9fd", "white": "#f4ece4", "brightBlack": "#5a4a5a", "brightRed": "#ff6b8b", "brightGreen": "#7ee0a3", "brightYellow": "#ffd27a", "brightBlue": "#9ab0e8", "brightMagenta": "#c4a8f0", "brightCyan": "#8be9fd", "brightWhite": "#ffffff" }

# Off camera: start Claude Code. Trust this folder first (start `claude` here once and
# answer the trust prompt), or the recording stops at that screen. Run vhs from a plain
# shell, not from inside Claude Code, which passes its session to the child.
Hide
Type "clear"
Enter
Type "claude --settings tools/demo-settings.json"
Enter
Sleep 7s
Show

# The welcome card, then the view animating above the prompt.
Sleep 10s

Hide
Ctrl+C
Ctrl+C
