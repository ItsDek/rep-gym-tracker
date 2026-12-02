# Rep: gym tracker PWA

Vite + TypeScript, no framework. Data stays on your phone (localStorage).

- **Today**: today's planned session, log sets with steppers, rest timer, muscle map, form tips, "what to do next" suggestions
- **Plan**: Mon-Sun plan, session builder with per-muscle "good enough" goals, and a check that the whole week is balanced
- **Stats**: workouts, volume, streak, muscle balance (10-20 sets per week), weekly charts, PRs, body weight
- **Progress**: per-exercise charts (top weight, estimated 1RM, volume, reps)
- **Settings**: rest timer, body weight, JSON backup/restore, CSV export

## Develop
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build into dist/
```

## Deploy to GitHub Pages (free)
1. Push this folder to a GitHub repo (branch `main`).
2. Repo **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` builds and deploys via `.github/workflows/deploy.yml`.

### Custom domain
1. DNS: add a `CNAME` record, e.g. `gym` → `<your-user>.github.io`.
2. Create `public/CNAME` containing `gym.yourdomain.com`, commit, push.
3. Settings → Pages → Custom domain → enter it → tick **Enforce HTTPS**.

Asset paths are relative (`base: './'`), so it works on a custom domain or at `user.github.io/repo/`.

## Install on iPhone
Open the site in Safari → Share → **Add to Home Screen**. Updates install automatically on the next launch.

## Notes
- Today → **Muscles**: pick the muscles for a day and the session is rebuilt around them (keeps what you already did or swapped in; optionally saved to the plan).
- **Week review** (Today and Stats): sessions done, sets per muscle vs 10-20, skipped sessions, muscles still short after your plan, too-heavy warnings and new bests. Browse earlier weeks.
- Today spots when you logged a different session than planned and offers to switch, and offers yesterday's session if you skipped it.
- Tap a planned exercise → **Swap** to use another machine (today only, or in your plan too).
- The exercise sheet shows rest time between sets and warns when reps collapse (weight too heavy).
- Sets logged before 04:00 count toward the previous day (late sessions stay together).
- Muscle counts: a direct set counts 1, a set where the muscle only helps counts 0.5.
- Assisted machines: log the assistance; "load moved" = body weight − assistance.
- Back up regularly (Settings → Export backup). Deleting the home-screen app erases its data.
- Icons: `npm run icons` regenerates them (needs Python + Pillow).

See CREDITS.md for third-party artwork.
