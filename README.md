# Pomodoro_T_SE

A CLI/terminal-themed Pomodoro Timer built as a **StreamElements Custom Widget** overlay for Twitch streams.

Features a modern dark terminal aesthetic (Dracula color palette), ASCII progress bars, a scrolling command log, and full chat command support.

![Theme: Modern Dark CLI](https://img.shields.io/badge/theme-dark_CLI-282a36?style=flat-square&labelColor=282a36&color=50fa7b)
![Platform: StreamElements](https://img.shields.io/badge/platform-StreamElements-282a36?style=flat-square&labelColor=282a36&color=8be9fd)

## What It Looks Like

```
 ● ● ●  pomtimer — bash — 80x24
─────────────────────────────────────────
 14:32:07 [SYS]  PomTimer v1.0.0 loaded
 14:32:07 [INFO] Work: 25m | Break: 5m | Long: 15m
 14:32:07 [INFO] Sessions per cycle: 4
 14:32:08 [DONE] WORK started (25m)
 14:32:09 Cyogen$ pom --status
 14:32:09 [INFO] [RUNNING] WORK — 24:51 — Session 1/4
─────────────────────────────────────────
 Phase: WORK  |  Session: 1/4

                   24:51

 Progress: [██████░░░░░░░░░░░░░░]  30%
─────────────────────────────────────────
 user@pom:~$ _
```

## Features

- **Terminal window chrome** — red/yellow/green title bar dots, monospace font
- **Scrolling command log** — timestamped entries with color-coded prefixes (`[DONE]`, `[INFO]`, `[WARN]`, `[ERR]`)
- **Large countdown timer** — turns yellow at 60s, red + pulsing at 30s
- **ASCII progress bar** — `[████████████░░░░░░░░] 60%`
- **Session tracking** — `Session 2/4` with automatic long break after a full cycle
- **Auto-cycling** — automatically transitions between work and break phases
- **Chat commands** — viewers/mods can control the timer from Twitch chat
- **Fully configurable** — durations, colors, font, permissions, and command prefix all adjustable via StreamElements Fields

## Installation

1. Go to **[StreamElements](https://streamelements.com/)** > **My Overlays**
2. Create a new overlay or edit an existing one
3. Click **Add Widget** > **Static / Custom** > **Custom Widget**
4. Open the widget editor — you'll see tabs for **HTML**, **CSS**, **JS**, **Fields**, and **Data**
5. Copy the contents of each file into the matching tab:

   | File | StreamElements Tab |
   |------|--------------------|
   | `html.html` | HTML |
   | `css.css` | CSS |
   | `js.js` | JS |
   | `fields.json` | Fields |
   | `data.json` | Data |

6. Click **Save**
7. Position and resize the widget on your overlay

## Chat Commands

All commands use the `!pom` prefix by default (configurable in Fields).

| Command | Description |
|---------|-------------|
| `!pom start` | Start the timer (or resume if paused) |
| `!pom pause` | Pause the countdown |
| `!pom skip` | Skip the current phase and move to the next one |
| `!pom reset` | Reset the timer back to Work Session 1 |
| `!pom status` | Display current phase, time remaining, and session info in the terminal log |

### Permission Levels

Who can use chat commands is configurable in the Fields tab:

- **Broadcaster Only** — only the streamer can control the timer
- **Mods & Broadcaster** (default) — moderators and the streamer
- **Everyone** — any viewer in chat

## Configuration

All settings are adjustable through the **Fields** tab in the StreamElements widget editor. No code changes needed.

### Timer Settings

| Field | Default | Description |
|-------|---------|-------------|
| Work Duration | 25 min | Length of each work session |
| Short Break Duration | 5 min | Length of short breaks between sessions |
| Long Break Duration | 15 min | Length of the long break after a full cycle |
| Sessions Before Long Break | 4 | Number of work sessions before a long break |
| Auto-Start Timer | Yes | Automatically start the next phase when one ends |

### Chat Commands

| Field | Default | Description |
|-------|---------|-------------|
| Chat Command Prefix | `!pom` | The prefix for all chat commands |
| Who Can Use Commands | Mods & Broadcaster | Permission level for chat commands |

### Appearance

| Field | Default | Description |
|-------|---------|-------------|
| Font Family | Source Code Pro | Monospace font used in the terminal |
| Background Color | `#1e1e2e` | Terminal background color |
| Accent Color | `#50fa7b` | Progress bar and highlight color |

## Color Palette

Based on the [Dracula](https://draculatheme.com/) color scheme:

| Color | Hex | Usage |
|-------|-----|-------|
| Green | `#50fa7b` | Work phase, success messages, prompt user |
| Cyan | `#8be9fd` | Short break phase, info messages, path |
| Orange | `#ffb86c` | Long break phase |
| Yellow | `#f1fa8c` | Warnings, timer warning (< 60s) |
| Red | `#ff5555` | Errors, timer critical (< 30s), close button |
| Magenta | `#ff79c6` | Chat commands |
| White | `#f8f8f2` | Timer digits, values |
| Comment | `#6272a4` | Timestamps, labels, muted text |

## How It Works

The timer follows the classic Pomodoro Technique cycle:

```
Work (25m) → Short Break (5m) → Work (25m) → Short Break (5m) →
Work (25m) → Short Break (5m) → Work (25m) → Long Break (15m) →
                         ... repeat ...
```

1. **Work session** starts and counts down
2. When work ends, a **short break** begins automatically
3. After the configured number of sessions (default 4), a **long break** triggers instead
4. The cycle then resets and repeats

## License

MIT
