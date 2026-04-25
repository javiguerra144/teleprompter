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
- The release workflow generates GitHub releases, updates `CHANGELOG.md`, and rewrites the Kubernetes image tag in `k8s/deployment.yaml`.
- The container workflow publishes the released image to GHCR after a GitHub release is published.
- Commit messages should follow the Conventional Commits format, for example `feat: add countdown overlay`.

## Docker

Build and run the production container locally:

```bash
docker build -t teleprompter .
docker run --rm -p 8080:80 teleprompter
```

The image is built from the Vite production bundle and served by Nginx.

## Kubernetes

Kubernetes manifests live under [`k8s/`](./k8s).

```bash
kubectl apply -k k8s
```

The release process updates the deployment image tag to the released application version before semantic-release commits the release metadata.

## Project structure

- [`src/App.jsx`](./src/App.jsx) handles file loading and the initial dropzone UI.
- [`src/Teleprompter.jsx`](./src/Teleprompter.jsx) renders the teleprompter view and playback controls.
- [`src/parseScript.js`](./src/parseScript.js) converts markdown into typed content blocks.
