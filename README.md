# Learnable — AI meets UI interaction

An interactive way to learn Machine Learning, Deep Learning, and Reinforcement Learning. Instead of reading walls of math, you play with each model — drag a regression point, place walls and rewards in a grid world, tune a neural network's shape — and watch the numbers respond in real time.

## Features

- **15 models across ML, DL, and RL**, each with its own hands-on visual playground and a live graphical panel that reacts to what you do on the left (not a static, disconnected chart).
- **Floating pill navbar** with ML / DL / RL dropdowns for quick navigation.
- **Bold, minimal SaaS-style design** with a full light/dark theme (toggle bottom-right).
- **A "?" help button** on every model page explaining exactly how to interact with it.
- Built entirely with hand-rolled SVG visualizations and charts — no charting library.

### Models

| Category | Models |
|---|---|
| Machine Learning | Linear Regression, Logistic Regression, Decision Tree, K-Means Clustering, K-Nearest Neighbors, Support Vector Machine |
| Deep Learning | Neural Network (MLP), Convolutional Neural Network, Recurrent Neural Network, Transformer, Generative Adversarial Network |
| Reinforcement Learning | Q-Learning, Deep Q-Network, Policy Gradient, Actor-Critic |

## Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) for tooling
- [Tailwind CSS v4](https://tailwindcss.com/) for styling
- [Framer Motion](https://www.framer.com/motion/) for animation
- [React Router](https://reactrouter.com/) for routing

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL in your browser.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server with hot reload |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint |

## Project structure

```
src/
  components/
    charts/       reusable chart primitives (line/bar) + per-model chart logic
    viz/          interactive per-model playground components
    Navbar.tsx, Hero.tsx, WidgetGrid.tsx, ThemeToggle.tsx, HelpTip.tsx, Footer.tsx
  data/
    models.ts     metadata for all 15 models (descriptions, variants, how-to text)
  lib/
    rng.ts        seeded PRNG used for stable demo data
    liveData.ts   shared type for the visual → chart live-data contract
  pages/
    Home.tsx, ModelDetail.tsx
```
