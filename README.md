# Frontend Mentor - Pomodoro app solution

This is a solution to the [Pomodoro app challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/pomodoro-app-KBFnycJ6G). Frontend Mentor challenges help you improve your coding skills by building realistic projects.

## Table of contents

- [Overview](#overview)
  - [The challenge](#the-challenge)
  - [Screenshot](#screenshot)
  - [Links](#links)
- [My process](#my-process)
  - [Built with](#built-with)
  - [Running it locally](#running-it-locally)
  - [How the CSS is organised: CUBE CSS in Sass](#how-the-css-is-organised-cube-css-in-sass)
  - [The timer: timestamps, not ticks](#the-timer-timestamps-not-ticks)
  - [The circular progress bar](#the-circular-progress-bar)
  - [Themes without a flash](#themes-without-a-flash)
  - [The settings dialog](#the-settings-dialog)
  - [Accessibility decisions](#accessibility-decisions)
  - [Where I changed the design, and why](#where-i-changed-the-design-and-why)
  - [What I learned](#what-i-learned)
  - [What tripped me up](#what-tripped-me-up)
  - [Checks](#checks)
  - [Continued development](#continued-development)
  - [Useful resources](#useful-resources)
  - [AI Collaboration](#ai-collaboration)
- [Author](#author)

## Overview

A Pomodoro timer with pomodoro, short break and long break modes, a circular progress ring, and settings for the three lengths, the font (sans, serif or mono) and the accent colour (red, cyan or purple). Settings are saved in `localStorage`. Built for Frontend Mentor's Advanced CSS techniques path with Next.js (exported as a static site) and Sass organised with CUBE CSS.

### The challenge

Users should be able to:

- Set a pomodoro timer and short & long break timers
- Customize how long each timer runs for
- See a circular progress bar that updates every minute and represents how far through their timer they are
- Customize the appearance of the app with the ability to set preferences for colors and fonts

### Screenshot

![The timer at desktop width in the red, sans-serif theme: the pomodoro mode selected, 17:59 left with PAUSE below it, and the progress ring about three quarters full](./screenshot.jpg)

![The settings dialog at desktop width: three time inputs (25, 5, 15), the font choices with the sans font selected, the colour choices with red selected, and the Apply button](./screenshot-settings.jpg)

<img src="./screenshot-mobile.jpg" alt="The timer on a 375px phone in the cyan, serif theme, 17:59 left" width="375">

### Links

- Solution URL: [My Frontend Mentor solutions](https://www.frontendmentor.io/profile/Avi-E-Koenig?tab=solutions)
- Code: [GitHub repository](https://github.com/Avi-E-Koenig/pomodoro-app)
- Live Site URL: [pomodoro-app-chi-fawn.vercel.app](https://pomodoro-app-chi-fawn.vercel.app/)

## My process

### Built with

- [Next.js](https://nextjs.org/) 16 (App Router) with `output: 'export'`: the page is prerendered HTML, hosted on [Vercel](https://vercel.com/)
- React 19 and TypeScript; `useReducer` for the timer, `useSyncExternalStore` for the saved settings
- [Sass](https://sass-lang.com/) (SCSS) organised with [CUBE CSS](https://cube.fyi/), linted with Stylelint (`stylelint-config-standard-scss`) and formatted with Prettier
- An SVG progress ring, container query units, `color-mix()`, `:has()`, a native `<dialog>`
- Kumbh Sans, Roboto Slab and Space Mono self-hosted by `next/font`
- [Vitest](https://vitest.dev/) for the timer and settings logic, with [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) for the user flows; Playwright for behaviour tests in Chromium, Firefox and WebKit

### Running it locally

```sh
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in out/
npm test           # Vitest
npm run lint && npm run lint:css
```

### How the CSS is organised: CUBE CSS in Sass

`app/styles/main.scss` imports the layers once, and the `@use` order is the cascade order:

- `global/`: tokens (colours, spacing, fonts and the two theme switches), a reset, body styles
- `utilities/`: `visually-hidden`
- `blocks/`: `pomodoro` (the page column), `mode-tabs`, `timer-dial`, `settings`

The theme lives in two custom properties, `--color-accent` and `--font-app`. `<html data-color="cyan" data-font="serif">` swaps them, so no component knows which theme is active.

### The timer: timestamps, not ticks

The timer is a pure reducer in `lib/timer.ts` (idle → running ⇄ paused → finished). It never counts ticks: starting stores the moment the timer will reach zero, and each tick reads `Date.now()` against it. Browsers slow intervals down in background tabs, so a tick-counting timer falls behind; this one is exact whenever you come back, and it catches up on `visibilitychange`. The reducer takes `now` as an argument, so the tests can jump ten minutes without waiting.

A `useTimer` hook (`hooks/useTimer.ts`) wires the reducer to the clock: the tick interval, the `visibilitychange` catch-up, and resetting the timer when new lengths arrive. The component only renders the state and calls `toggle` / `selectMode`.

The reset for new lengths happens during render (React's [adjusting state when a prop changes](https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes) pattern), not in an Apply handler. New lengths can come from Apply, from another tab (the `storage` event) or from the saved settings on first load; reacting to the value covers all three in one place, and no frame shows the old length. The cost is one extra render when the lengths change.

The remaining time is also shown in the tab title while the timer runs.

### The circular progress bar

The ring is an SVG `<circle>` with `stroke-dasharray` set to its circumference and `stroke-dashoffset` set to the part of the time that has passed. The SVG is rotated `-90deg` so it starts at 12 o'clock, like the design. Its `viewBox` matches the Figma ring (339px, 11px stroke), so it scales with the dial and the stroke stays in proportion on phones.

The dial itself is a size container: the time and the label are sized in `cqi`, so the whole dial shrinks to fit a 320px screen without breakpoints.

The brief says the ring "updates every minute". Mine moves with every tick, because a ring that jumps once a minute looks frozen. That's a deliberate change.

### Themes without a flash

The page is prerendered with the defaults (red, sans). A small inline script in `<head>` reads the saved settings and sets `data-color` and `data-font` before the first paint, so a cyan or serif theme never flashes red. React then reads the same settings through `useSyncExternalStore` (server snapshot: the defaults; browser snapshot: `localStorage`), which also follows changes made in another tab.

Changing the font or colour keeps a running timer going; only new lengths reset it.

### The settings dialog

It's a native `<dialog>` opened with `showModal()`, so focus is trapped, Esc closes it, and focus returns to the gear button. Closing without Apply discards the changes: the dialog is remounted with a fresh draft each time it opens.

- Lengths are `<input type="number">` fields (1–99 minutes, clamped on blur). The design's up/down arrows are mouse shortcuts; keyboard users already have ↑/↓ in the field, so the arrows are out of the tab order.
- Font and colour are radio groups in `<fieldset>`s, drawn as the design's circles. The radios are visually hidden inside their labels, and `:has(:checked)` and `:has(:focus-visible)` style the circle.
- Settings are saved in `localStorage`. If storage is blocked or full, reading and writing it throws; the store catches that and keeps the settings in memory for the visit instead of crashing.

### Accessibility decisions

- **The mode buttons are toggle buttons (`aria-pressed`), not tabs or radios.** Picking a mode resets the timer, so it's an action. With radios, arrowing through the options would reset the timer at each step.
- **The time is a `role="timer"`, and a separate `role="status"` region speaks the changes:** "short break, 5 minutes" after a mode change, "pomodoro timer running", "pomodoro timer paused at 23:59", "pomodoro time is up". Screen readers aren't asked to read the time every second, and nothing is announced on page load.
- **The whole dial is the start/pause button's click target** (a stretched `::after`), while its accessible name stays "start" or "pause".
- **Large text:** with a 32px default font, the mode buttons wrap instead of spilling out of the bar, the START label follows the font size, and the settings card wraps its rows and scrolls on short screens.

### Where I changed the design, and why

Each change fixes a contrast failure I measured. Everything else follows the Figma file.

| Design                                                   | Measured        | Change                                                                |
| -------------------------------------------------------- | --------------- | --------------------------------------------------------------------- |
| Inactive mode text: #d7e0ff at 40% on #161932, 14px bold | 3.19:1 (AA 4.5) | 55% opacity, 4.80:1                                                   |
| Settings input labels: #1e213f at 40% on white, 12px     | 2.41:1          | 65% opacity, 4.95:1                                                   |
| Apply: white text on the accent, 16px bold               | 2.78:1 on red   | dark #1e213f text, as on the active mode button: 5.61:1 (red) or more |

### What I learned

- **Container query units make a component scale as a unit.** Sizing the dial's text in `cqi` let the same dial work from 410px down to 272px with no breakpoint.
- **`useSyncExternalStore` is the right tool for `localStorage` in a prerendered app.** It gives a server snapshot and a browser snapshot, so hydration matches and the saved settings arrive without a setState inside an effect.
- **"Adjust state during render" beats an effect for derived resets.** When new lengths arrive, the component resets the timer in the same render instead of showing the old length for a frame.

### What tripped me up

- **A positioned element paints over earlier siblings, shadow included.** The dial is `position: relative`, so its large box-shadow covered the mode bar and the gear, and the active pill came out darker than in Figma. Giving the bar and gear their own layer fixed it.
- **The design centres the digits, not the digits plus label.** Centring the two as a group put PAUSE about 17px too high. A three-row grid (`1fr auto 1fr`) keeps the time dead centre with the label hanging below.
- **A grid's implicit column grows to its widest item.** At 32px text the settings header made the card wider than the screen until the column became `minmax(0, 1fr)`.

### Checks

- Vitest: unit tests for the timer reducer, settings parsing and the storage fallback, plus React Testing Library tests that use the app like a user: switching modes, start/pause/resume, finishing and restarting, applying and discarding settings, clamping lengths and loading saved settings.
- axe-core (WCAG 2.2 A/AA and best practices): no violations on the timer at 375px and 1440px, running and idle, or in the open settings dialog.
- Lighthouse on the live site: 100 in all four categories on mobile and desktop. CLS is 0.
- html-validate on the exported HTML: nothing from our markup. What's left is React's own serialisation (`charSet`, `async=""`, `checked=""`, a `_R_` id).
- Behaviour tests (Playwright) in Chromium, Firefox and WebKit, on the build and on the live site: countdown, pause and resume, mode switching, Esc discards changes, focus returns to the gear, lengths are clamped, settings and theme persist after a reload, and a colour change keeps the timer running.
- Visual comparison with the Figma frames: the red/sans theme at 375px, 768px and 1440px, serif/cyan at 1440px, mono/purple at 375px and 1440px, and the settings dialog at 375px and 1440px.
- No sideways scrolling or overlapping from 320px to 1920px in all three engines, including landscape phones, 200% and 400% zoom, and 20px and 32px default text. The open settings dialog was checked at 320px to 1440px, on landscape phones and with 32px text: no overflow, and Apply always reachable by keyboard.

### Continued development

- An optional sound and notification when a timer finishes, and moving on to the next mode automatically. Both are new behaviour beyond the design, so I left them out.

### Useful resources

- [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) (React docs): how the saved settings are read, with a server snapshot for the prerendered page.
- [Adjusting some state when a prop changes](https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes) (React docs): the pattern `useTimer` uses to reset the timer for new lengths without an effect.
- [Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) (MDN): the `visibilitychange` catch-up when a background tab comes back.
- [`<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) (MDN): what `showModal()` gives for free (focus trap, Esc, inert page).
- [ARIA timer role](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/timer_role) (MDN): why the time isn't read out every second.
- [stroke-dashoffset](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/stroke-dashoffset) (MDN): the progress ring.
- [Container queries and their units](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries) (MDN): sizing the dial's text in `cqi`.
- [CUBE CSS](https://cube.fyi/): how the Sass is organised.
- [Testing Library guiding principles](https://testing-library.com/docs/guiding-principles/): why the component tests query by role and label, like a user.

### AI Collaboration

I used [Claude Code](https://claude.com/claude-code) as a pair programmer:

- I chose the stack (Next.js static export on Vercel, Sass with CUBE CSS) and decided every change from the design. Claude read the values from the Figma file and drafted the components, the Sass, the tests and this README.
- Scripted checks compared the build with the design, ran axe-core, html-validate, Lighthouse and the behaviour tests, and checked screen sizes, zoom and text sizes in three browser engines.

## Author

- Frontend Mentor - [@Avi-E-Koenig](https://www.frontendmentor.io/profile/Avi-E-Koenig)
- GitHub - [@Avi-E-Koenig](https://github.com/Avi-E-Koenig)
