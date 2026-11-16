# Achillees landing page

A static, single-page site. No build step and no npm dependencies.

## Run it locally

```bash
npm start
```

Then open http://localhost:3000. To use another port: `node server.mjs 8080`.

You can also open `index.html` directly in a browser, or use the VS Code Live Server extension.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page markup: nav, hero, quick check, sections, footer |
| `styles.css` | All styles; colour and type tokens are at the top in `:root` |
| `main.js` | Quick check logic, deadline calendar, coverage list, hero word swap, nav underline, scroll reveal, footer wordmark fit |
| `assets/` | Achilles shield logo (white and navy). The navy one is the favicon |
| `server.mjs` | Tiny local static server used by `npm start` |

## External resources

Loaded from CDNs, so the page needs an internet connection to look right:

- Google Fonts: Bricolage Grotesque, Space Grotesk, JetBrains Mono
- Motion 11.11.13 from jsDelivr, for the scroll blur-fade. If it fails to load, the page falls back to the browser's built-in animation.

## Before launch

- The "Check idea or feature" buttons point at the tool on claude.ai. Replace that URL with the tool's real address once it is hosted.
- The quick check, plan file and site map show example data. Review the comparison table wording.
- Rules are as of 14 Nov 2026. Nothing on the page is legal advice.
