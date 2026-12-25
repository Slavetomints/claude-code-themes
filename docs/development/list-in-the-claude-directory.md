# List the themes in the Claude directory

The Claude directory is Anthropic's plugin listing, which Claude Code shows to everyone as the `claude-plugins-official` marketplace. Each theme here is listed there separately. This page is the owner's checklist for getting them listed, and for listing a new theme once it merges.

Sources: [submit a plugin](https://claude.com/docs/plugins/submit.md), [publish to the directory](https://claude.com/docs/directory/publish.md), [pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist.md).

## Before you start

- **A Verified organization.** The directory takes mods (a `modules` entry in `hooks/hooks.json`), their `.ts` and `.tsx` source, and `plugin.json` fields it doesn't list (like `network`) only from Verified organizations, and every theme is a mod. Request it in the portal: **Submissions**, **Help and appeals**, **Request verified**. It needs a paid plan and a proven domain (`slavetomints.com`), and a person at Anthropic decides it.
- A claude.ai account on Pro, Max, Ultra, Team or Enterprise (free accounts can't submit), with GitHub connected on claude.ai through an account that can push to `Slavetomints/claude-code-themes`.
- **One submission per plugin folder.** This repo has thirteen plugins, so thirteen submissions. All the cities are one plugin, `city-window`.
- **Release first.** Each listing follows a release tag, not `main` (see below), so push the `v<version>` tag before submitting. `release.yml` then adds each plugin's `<plugin>--v<version>` tag.
- **At most 10 submissions a day** per organization, drafts and withdrawn ones included. Thirteen takes two days.
- Each theme already passes the checklist's hard rules, and `claude plugin validate --profile directory --strict plugins/<theme>` checks them locally:
  - a valid name, plus a version, description, author and license
  - a README of at least 40 words outside code blocks
  - under 512 files, and no non-image file over 256 KiB
  - no binaries but the icon
  - a repository under 50 MiB archived
- Each README names every host it calls (**Network**), and its **What it runs, reads, writes and sends** section lists every hook, program, file, stored value and request. The scan still reports these as findings that refuse the version, since it can't confirm them from code; the section is what the appeal points the reviewer to (see [Expected findings and the appeal](#expected-findings-and-the-appeal)).

## Submitting one theme

At [claude.ai/directory/manage](https://claude.ai/directory/manage):

1. **Submit new**, then **Plugin bundle**.
2. **Repository:** `Slavetomints/claude-code-themes`. **Plugin path:** `plugins/<theme>`, from the table below. **Branch or tag:** the plugin's release tag, like `campfire-window--v1.4.0`. Don't leave it empty: an empty field follows `main`, so every merge, including the ones that land without your review, would reach directory users.
3. **Validate.** Expect the findings under [Expected findings and the appeal](#expected-findings-and-the-appeal) and nothing else. Anything new: fix it, merge, release, and validate again.
4. **Listing details** come from the plugin's `plugin.json` and README. Check them.
5. **Data handling:** the answers are below.
6. **Compliance:** your contact email, and the four acknowledgements. Those are you agreeing to Anthropic's directory terms, so tick them yourself.
7. **Review and submit:** keep publishing manual, so a version that passes the scan still waits for you, then **Submit for review**. (The update setting, webhook or scheduled check, matters little when the listing follows a tag.)

Review time isn't fixed. A version passes, gets held for a reviewer (not a rejection), or fails. Until a new version is published, the listing keeps the last one.

## The themes

| Plugin path | Listed as | Hosts | What it sends |
| --- | --- | --- | --- |
| `plugins/cabin-window` | Cabin Window | `api.weather.gov`, `api.open-meteo.com`, `geocoding-api.open-meteo.com` | The town you set, only if you set one |
| `plugins/campfire-window` | Starlit Camp | the same three | The town you set, only if you set one |
| `plugins/christmas-window` | Christmas | the same three | The town you set, only if you set one |
| `plugins/city-window` | City Skyline | `api.weather.gov`, `api.open-meteo.com` | The chosen city's own coordinates, never yours |
| `plugins/diner-window` | Diner | the same three as Cabin | The town you set, only if you set one |
| `plugins/garden-window` | Garden | the same three as Cabin | The town you set, only if you set one |
| `plugins/lighthouse-window` | Lighthouse | the same three | The town you set, only if you set one |
| `plugins/neon-window` | Neon City | the same three | The town you set, only if you set one |
| `plugins/newyear-window` | New Year | the same three | The town you set, only if you set one |
| `plugins/space-window` | Space Station | `api.wheretheiss.at`, `services.swpc.noaa.gov`, `api.open-meteo.com`, `api.weather.gov`, `geocoding-api.open-meteo.com` | Nothing to the ISS and NOAA feeds. The point under the ISS to Open-Meteo. The town you set, if any |
| `plugins/train-window` | Train Window | the same three as Cabin | The town you set, only if you set one |
| `plugins/workstation-window` | Workstation | the same three | The town you set, only if you set one |
| `plugins/wrigleyville-window` | Wrigleyville | `api.weather.gov`, `api.open-meteo.com` | Wrigley Field's coordinates, never yours |

**Names:** the directory refuses a display name another listing owns. Campfire was renamed Starlit Camp for that reason (a connector owns "Campfire"); its plugin name stays `campfire-window`.

**Order:** submit the first ten on day one. Leave Wrigleyville and any two others for day two, Wrigleyville after reading the [Anthropic Software Directory Policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy). Its marquee shows real trademarks (WRIGLEY FIELD, HOME OF CHICAGO CUBS), and the submission pages don't say how brand use is treated. If you're new to the portal, submit one theme first (Starlit Camp, `plugins/campfire-window`, is a good one) to learn the form, then the rest.

## Data-handling answers

The same for every theme, adjusted for what the table says it sends.

- **Does it read or store personal data?** Only what you choose to give it. You can set an optional weather location (a town, or latitude and longitude), which Claude Code keeps as a plugin option. The plugin keeps the latest weather and the nearest weather station for that place in Claude Code's plugin storage on your machine. For its info box it reads the current repository's `git status` and the session's usage on your machine; neither leaves it. The City Skyline, Wrigleyville and Space Station themes work without any location.
- **Does it send data anywhere besides its declared connectors?** It has no connectors. It calls only the hosts in its `network.hosts`. With a location set, it sends the place name to Open-Meteo's geocoder (skipped if you give coordinates), and the coordinates to the National Weather Service and Open-Meteo for the weather. The city and Wrigleyville themes send only their own fixed coordinates. The Space Station theme also asks wheretheiss.at and NOAA for public feeds, and Open-Meteo for the weather at the point under the ISS. Requests carry a User-Agent naming the project and nothing that identifies you.
- **How long is data kept?** On your machine, the plugin keeps only the latest weather and the nearest station, each replaced on the next refresh. It keeps nothing anywhere else. The weather services' own logs follow their policies.
- **Is it intended for people under 18?** No, it isn't directed at them. It's a decoration for a developer tool.

## Expected findings and the appeal

Validation of every theme (checked on Starlit Camp at 1807121) shows these, and nothing more. They are known and planned for.

**Blocking: 3, all lifted by Verified status.** Mods, their `.ts`/`.tsx` source, and the `network` field in `plugin.json` are accepted only from Verified organizations. Once Verified, they stop blocking (`network` stays as a warning).

**Will be refused: 8, kept on purpose and appealed.** The scan can't confirm these from code, so it refuses the version until a reviewer agrees. Each is covered in the plugin README's **What it runs, reads, writes and sends** section.

| Finding | Why it stays |
| --- | --- |
| Writes a settings file; write the path as fixed text | The color theme goes to `~/.claude/themes/<slug>.json`, the folder `/theme` lists themes from. The path holds the home folder, so it can't be fixed text. Without it the theme can't be picked and its colors can't follow the season. |
| Says what it sends and where (two of these) | The weather requests. The scan's only answer for them is the README. |
| Write each address as one fixed https address, or name the hosts | The live-feed fetch, used only by Space Station. Writing Space's hosts into the shared module would make every other theme look like it calls hosts it doesn't declare. |
| Says which programs it runs and why | `date +%z` and `git status`, for the info box's clock and the branch, `*` and ↑↓ marks. Kept by choice: without `git status` the card loses the dirty mark and the arrows. |
| Runs only fixed commands | Both commands are already fixed text in the call; the scan reports it anyway. |
| Write the whole command as fixed text | The same two commands. |
| A `command.run` hook must return `next(e)` unchanged | `/welcome` answers its own command with `{ text }`, the way the API's documentation says to serve a command a mod registers. It matches only `{ command: 'welcome' }`, and passes the command on when another theme is showing, answering itself only if none of them does. |

The 2 warnings (`icon` is read only by the directory; `network` is unknown to Claude Code) need nothing.

### Appealing

The portal lets you submit with these findings. The scan then refuses the version, and you appeal it:

1. Open the plugin from **Submissions**, select **Appeal this decision**, paste the statement below, and select **Send appeal**. Replies show on the appeal's case page.
2. A member who can edit the plugin can appeal each decision once, by the deadline the plugin's page shows.
3. **Appeal before you change anything.** A new commit replaces the version, and its appeal no longer applies.
4. **Every release needs its own appeal**, for each theme, since each release is a new version. Thirteen per release. The statement is the same each time.
5. If the page offers no appeal, write to `directory@anthropic.com`.

The statement (the same for every theme; the README it points to is each theme's own):

```text
Each refused finding is disclosed in this plugin's README, under "What it runs, reads, writes and sends":

- Settings file: it writes one file, its terminal color theme at ~/.claude/themes/<slug>.json, which Claude Code's /theme lists. The path holds the user's home folder, so it can't be fixed text. It rewrites the file only when its contents change, and writes nothing else.
- What it sends and where, and its hosts: only to the https hosts in plugin.json network.hosts, listed in the README with what each request carries and how often. Requests carry the User-Agent "claude-code-themes (a Claude Code plugin)" and nothing that identifies the user. The weather fetches go to fixed hosts and paths, with only the place filled in: its name for the geocoder, its coordinates for Open-Meteo and the National Weather Service, then the NWS forecast office, grid square and station id that come back. The one fetch that takes its whole address from the theme is the live-feed fetch, which only the Space Station theme uses; every other theme lists no live feeds, so it never runs.
- Programs: two fixed commands, written as fixed text at the call, each with a 5-second limit: `date +%z` (the time zone, for the clock) and `git status --porcelain=v1 --branch` in the current repository (the branch and changes in the info box). Their output stays on the machine.
- command.run: the hook matches only the plugin's own `/welcome` command, registered with $.command.register, and answers it with { text } as the API documentation describes. It passes /welcome on with next(e) when another theme is showing, answers only if none does, and never sees another command.

The source is readable TypeScript, every engine call is in hooks/shared/register.tsx, and CI runs strict and directory-profile validation on every change.
```

## After approval

- Merges to `main` don't reach the directory. Only a release does.
- On each release, after `release.yml` adds the new `<plugin>--v<version>` tags, change each listing's tag on its **Settings** tab, then **Check for new commits**. That's thirteen edits a release, and it's the gate that keeps unreviewed work out.
- Raise `version` with every release, as `tools/check-versions.sh` already requires. Keep publishing manual, so each passing version also waits for your publish.
- Each release's new versions are refused again until appealed: send the [appeal](#appealing) for each theme once its new tag is in.
- A plugin's repository and folder can't change after submission. Renaming a theme's folder means a new submission.
- A new theme, once it merges, gets its own submission following this page.
