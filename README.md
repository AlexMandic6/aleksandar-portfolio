# Aleksandar Mandić — portfolio MVP

A local, typography-led portfolio prototype for a frontend and full-stack engineer. The original MVP scope and design decisions are in [PORTFOLIO_MVP_HANDOFF.md](PORTFOLIO_MVP_HANDOFF.md).

## Run locally

Requirements: Node.js 20.9+ (verified here with Node 24.21.0) and pnpm. The pnpm version is pinned in `package.json`.

```sh
pnpm install
pnpm run dev
```

Open **http://localhost:3001**.

## Current scope

- Home page with identity, selected client work, a Tech stack showcase, background and contact section. The supplied email, phone, GitHub and LinkedIn are linked there.
- The supplied one-page CV is available locally at `/Aleksandar_Mandic_CV.pdf`; its copy matches the supplied file byte for byte.
- GSAP motion for the hero entrance and Tech stack showcase, with reduced-motion handling. The heading uses manual line wrappers instead of SplitText to keep its accessible name and server markup stable.
- Responsive layouts, keyboard skip link, metadata, custom favicon, error and 404 pages.
- Space Grotesk and Manrope are served as licensed local font package assets via `@fontsource`.

Stack: Next.js 16.4.3 App Router, React 19.2.8, strict TypeScript, Tailwind CSS 4, GSAP 3.15.0, `@gsap/react` 2.1.2, Playwright 1.63.0 and axe.

## Verification

```sh
pnpm run format:check
pnpm run lint
pnpm run typecheck
pnpm run test:e2e
pnpm run build
```

Browser tests cover home section links, 404 recovery, responsive layouts, accessibility, reduced motion, no-JavaScript navigation, contact destinations and the CV download. Home screenshots at desktop, 390px and 360px are saved under `test-results/visual/`.

The Playwright trace is at `test-results/visual/performance-trace.zip` after a full run. A local diagnostic observed one long task and a layout shift sum of about 0.0174 during the traced dev-server session. These are development diagnostics, not field Core Web Vitals or proof of production performance. The Playwright web server stops after the tests; run `pnpm run dev` for a persistent preview.

The current browser tests check that the heading, selected work and links remain usable through motion, route changes and resizing. The reduced-motion check compares visible hero renders over time. Animation frames and the performance trace are review artifacts; the trace test also checks that local layout shift stays below 0.1. The 720px screenshot is named `home-viewport-720.png` because viewport narrowing does not exercise browser-native zoom.

## Before publication

The owner has supplied email, phone, GitHub, LinkedIn and a CV for this local prototype. Before publication, still supply or approve:

- Permission to publish any client details in the CV.
- A production domain for canonical and social metadata.

This local MVP is **not yet ready for public job applications**.

## Next smallest improvement

Review the home page on a real phone and desktop browser with the owner, then tune the hero spacing and readability before adding another project or interaction.
