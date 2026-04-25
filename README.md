# Teleprompter App

Markdown-driven teleprompter built with React and Vite. The app accepts a `.md` file, parses headings and prose into presentation blocks, and provides playback controls for live reading.

## Requirements

- Node.js 22+
- npm 10+

## Getting started

```bash
npm install
npm run dev
```

## Available scripts

- `npm run dev` starts the Vite development server.
- `npm run build` creates a production build in `dist/`.
- `npm run preview` serves the production build locally.
- `npm run lint` runs ESLint across the project.
- `npm run lint:fix` applies safe ESLint fixes.
- `npm run release:dry-run` validates the semantic-release pipeline locally.
- `npm run release` runs semantic-release.

## Git hooks

Husky is installed through the `prepare` script.

- `pre-commit` runs `npm run lint`
- `commit-msg` validates Conventional Commits with commitlint

## Release process

This project uses semantic-release on `main` and `master`.

- GitHub Actions runs CI on pushes and pull requests.
- The release workflow generates GitHub releases and updates `CHANGELOG.md`.
- Commit messages should follow the Conventional Commits format, for example `feat: add countdown overlay`.

## Project structure

- [`src/App.jsx`](./src/App.jsx) handles file loading and the initial dropzone UI.
- [`src/Teleprompter.jsx`](./src/Teleprompter.jsx) renders the teleprompter view and playback controls.
- [`src/parseScript.js`](./src/parseScript.js) converts markdown into typed content blocks.
