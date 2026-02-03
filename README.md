# Team Pass — Football & Traits

## Getting started

```bash
npm install
npm run dev   # starts Vite on http://localhost:5173
```

## Production build

```bash
npm run build   # outputs to dist/
npm run preview # optional local preview of the static build
```


## Project structure

- `src/App.jsx` — React component that renders the entire field, handles refs, timers, and the pass/celebration logic.
- `src/index.css` — direct copy of the original styling with tiny tweaks so it plugs into React.
- `src/assets/` — pocket watch, fruit basket, ski, anchor, and soccer ball art used by the buttons and ball.
- `vite.config.js`, `package.json` — standard Vite configuration and scripts (React + SWC).

## AI usage transparency

AI was used for two parts of this project:

1. **`src/App.jsx`** — The section titled `POSITION & PARTICLE MATH (AI-assisted)` (center calculations, particle angles, and fly-to-goal coordinates). The rest — component structure, state management, event handling — was written manually.
2. **`src/index.css`** — Layout, field styling, goal/button/ball visuals, animations, and keyframes were AI-assisted. The CSS variables and general structure were adapted into the React setup.
