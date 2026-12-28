# Manish — portfolio

**Live: [www.manisht.site](https://www.manisht.site)**

A drivable 3D construction lot. Each building is one discipline, each block one skill.
Drive onto a pad to raise a building; hover (or tap) a block to see its skill.
The plain résumé (R) has everything in text and prints to PDF.

## Edit your details
Everything personal is in `src/data.ts`: name, surname, email, GitHub/LinkedIn, summary,
specializations and the 14 skill districts (title, one-line description, colour, footprint).

## Run
    npm install
    npm run dev       # http://localhost:5173
    npm run build     # static site in dist/ — deploy to Vercel, Netlify, Cloudflare Pages, S3…

## Controls
W A S D / arrows drive · Shift boost · Space brake · hit a yellow ramp for a slow-motion jump · click a building to drive there
Drag to rotate · Q / E rotate · scroll, + / − to zoom · 0 reset view
T guided tour (P pause · , previous · . next) · M site map · R résumé · C contact · H head office · N sound · Esc close
Phones get an on-screen stick, tap to drive, pinch to zoom.
