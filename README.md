# Teleprompter App

[![CI](https://img.shields.io/github/actions/workflow/status/javiguerra144/teleprompter/ci.yml?branch=main&label=CI)](https://github.com/javiguerra144/teleprompter/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Release](https://img.shields.io/badge/Release-semantic--release-e10079?logo=semantic-release&logoColor=white)](https://semantic-release.gitbook.io/semantic-release/)

Markdown-driven teleprompter built with React and Vite. It is designed for live reading workflows where fast script loading, predictable scrolling, and low-friction controls matter more than document editing.

## Overview

The application accepts a local `.md` file or a remote Markdown URL, converts the content into presentation blocks, and renders it in a teleprompter view with adjustable playback and reading aids.

## Features

- Import scripts from local `.md` files or absolute Markdown URLs
- Parse headings into document title, sections, and subsections
- Render prose, code blocks, and collapsible notes from Markdown
- Adjust scroll speed and text size during playback
- Toggle mirrored mode, focus line, and table of contents
- Start playback with a 3-second countdown
- Persist teleprompter preferences in `localStorage`
- Deploy to Vercel, Docker, or Kubernetes

## Requirements

- Node.js 22+
- npm 10+

## Quick Start

```bash
npm install
npm run dev
```

The Vite development server will start locally and expose the teleprompter UI in your browser.

## Supported Markdown Structure

| Markdown | Behavior |
| --- | --- |
| `# H1` | Document title |
| `## H2` | Section marker |
| `### H3` | Subsection marker |
| `#### H4` | Collapsible note |
| Fenced code block | Code panel |
| Paragraphs, lists, blockquotes, tables | Prose content |

## Controls

| Control | Action |
| --- | --- |
| `Space` | Play or pause auto-scroll |
| `Left` / `Right` | Decrease or increase speed |
| `Up` / `Down` | Decrease or increase text size |
| `C` | Start 3-second countdown |
| `R` | Reset scroll position |
| `M` | Toggle mirrored mode |
| `F` | Toggle focus line |
| `T` | Toggle table of contents |

## Scripts

- `npm run dev` starts the Vite development server
- `npm run build` creates a production build in `dist/`
- `npm run preview` serves the production build locally
- `npm run lint` runs ESLint across the project
- `npm run lint:fix` applies safe ESLint fixes
- `npm run release:dry-run` validates the semantic-release pipeline locally
- `npm run release` runs semantic-release

## Quality And Release Workflow

Husky is installed through the `prepare` script.

- `pre-commit` runs `npm run lint`
- `commit-msg` validates Conventional Commits with commitlint
- GitHub Actions runs lint and build checks on pushes and pull requests
- `semantic-release` publishes releases from `main` and `master`
- The release workflow updates `CHANGELOG.md` and the Kubernetes image tag
- The container workflow publishes the release image to GHCR

## Deployment

### Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/javiguerra144/teleprompter)

This project can be deployed to Vercel as a static Vite application with the default settings:

- Framework preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`

You can also deploy from the CLI:

```bash
npm install -g vercel
vercel
```

For production deployment:

```bash
vercel --prod
```

### Docker

Build and run the production container locally:

```bash
docker build -t teleprompter .
docker run --rm -p 8080:80 teleprompter
```

### Kubernetes

Kubernetes manifests live under [`k8s/`](./k8s).

```bash
kubectl apply -k k8s
```

The production image is built from the Vite bundle and served by Nginx.

## Project Structure

- [`src/App.jsx`](./src/App.jsx) handles script import and the initial dropzone UI
- [`src/Teleprompter.jsx`](./src/Teleprompter.jsx) renders playback, controls, and navigation
- [`src/parseScript.js`](./src/parseScript.js) converts Markdown into typed content blocks
