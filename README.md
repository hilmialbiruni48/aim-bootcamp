# AIM LAB — Aim Bootcamp

A browser-based, first-person shooter (FPS) aim trainer inspired by Aim Lab. Built with React, TypeScript, Vite, Tailwind CSS, and a lightweight pure-math 3D HTML5 Canvas engine—zero external 3D library bloat, responsive across desktop, tablet, mobile, and ultrawide aspect ratios.

## Features

- **True 3D First-Person Arena**
  - Perspective-projected checkered training room with recessed back wall, corner crates, grounded floor shadows, glowing 3D cyan sphere targets, and 3D tumbling shard bursts.
  - Camera rotates in 3D (`yaw`/`pitch`) around a **fixed center crosshair** using exact ray-sphere hit detection.
  - Layered first-person **two-handed Glock-style pistol viewmodel** with camera sway, recoil kick, slide blowback, and muzzle flash glow (toggleable).
- **6 Aim Lab-Style Training Modes** (selectable `30s` / `60s` / `90s` duration):

| Mode | Category | Targets | Default | Description |
| --- | --- | --- | --- | --- |
| **Gridshot** | Flicking | 3 | 60s | 3 orbs on a `5×4` wall grid for rhythm and speed |
| **Microshot** | Precision | 3 | 60s | Small center-clustered orbs for fingertip micro-corrections |
| **Sixshot** | Speed | 6 | 60s | 6 small wide-spread orbs for rapid target switching |
| **Spidershot** | Flicking | 1 | 60s | Alternates between a gold center anchor and outer flick orbs |
| **StrafeTrack** | Tracking | 1 | 45s | Keep the center crosshair on the continuously moving orb |
| **Reactshot** | Reaction | 1 | 30s | Single orb with a shrinking timeout ring |

- **Aim Lab-Style HUD & Post-Task Results**
  - Angled top chevron HUD displaying score (`PTS`), countdown clock, accuracy (`%`), streak badge, and quick controls.
  - Rank tiers from **Bronze** to **Grandmaster** with rating ring (`0–100`) and next-tier progress bar.
  - Kill-time trend chart (Recharts), normalized hit & miss heatmap with **directional miss bias**, actionable strength/weakness insights, and per-mode local leaderboard (`localStorage`, migrates legacy v1 entries automatically).
- **Customization & Settings**
  - **Camera Sensitivity** (`0.20×`–`3.00×`) with live `cm/360°` reference (@ 800 DPI) and quick presets (`Low`, `Med`, `High`, `Pro+`).
  - **Crosshair** style (`Dot`, `Cross`, `Ring`), color, and size with live preview.
  - Toggles for **Invert Y-Axis**, **Show Hands & Pistol**, **Sound Effects** (Web Audio API with streak pitch scaling), **Target Floor Shadows**, and **Muzzle Flash Glow**.
- **Cross-Device Responsive Controls**
  - Adaptive FOV and DPR-scaled canvas (`ResizeObserver` + `100dvh` + safe-area insets) for portrait/landscape phones, tablets, 4:3, 16:9, and 21:9 displays.
  - **Desktop**: Pointer Lock API for FPS mouse aim + left click to shoot, with seamless click/drag fallback if Pointer Lock is blocked.
  - **Mobile / Touch**: Drag anywhere to aim the camera and tap the bottom-right `FIRE` button (auto-tracks in StrafeTrack).

## Controls

| Action | Desktop | Mobile / Touch |
| --- | --- | --- |
| Aim camera | Move mouse (Pointer Lock) or drag | Drag anywhere on screen |
| Shoot | Left click | Tap `FIRE` button |
| Pause / Resume | `Esc` | Top-right Pause button |
| Restart task | `R` | Pause menu / HUD restart icon |
| Back to lobby | `Q` (while paused) | Pause menu / HUD home icon |

## Getting Started

```sh
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Build production bundle to `dist/` |
| `npm run build:dev` | Build in development mode |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the repository |

## Project Structure

```text
src/
├── types/
│   └── game.ts               # Modes, stats, rank tiers, leaderboard & settings types
├── lib/
│   └── aimUtils.ts           # 3D camera projection, raycast hit math, rank & bias analytics
├── hooks/
│   ├── useGameEngine.ts      # Countdown, rAF loop, mode spawning, hit/miss & tracking state
│   ├── useLeaderboard.ts     # Per-mode localStorage leaderboard (v1 migration) & settings
│   └── useSoundEffects.ts    # Web Audio synthesizer with streak pitch scaling
└── components/game/
    ├── AimTrainer.tsx        # Top-level game state coordinator & keyboard shortcuts
    ├── StartScreen.tsx       # Task hub, category filters, duration picker & records tab
    ├── ModeSelector.tsx      # Mode cards with SVG previews and personal best badges
    ├── GameCanvas.tsx        # 3D checkered room, spheres, shards, pistol viewmodel & input
    ├── HUD.tsx               # Angled chevron score/timer/accuracy bar
    ├── PauseMenu.tsx         # Pause overlay with resume/restart/settings/lobby actions
    ├── SettingsModal.tsx     # Sensitivity, crosshair, audio & visual toggles
    ├── ResultScreen.tsx      # Rank gauge, KPIs, kill-time chart, heatmap & insights
    └── Leaderboard.tsx       # Per-mode top scores list
```

## Tech Stack

- **Vite** + **React 18** + **TypeScript**
- **Tailwind CSS** + **shadcn/ui** (Radix UI) + **lucide-react**
- **Recharts** (post-task kill-time analytics)
- **HTML5 2D Canvas** (custom pure-math 3D projection) & **Web Audio API**

## Author & License

Copyright © 2025 **Biru** 🔵.
