# Recipe AI UI review demo

Sign in as `demo_login` with password `demo123`.

This standalone folder includes the React frontend source in `src/`, the activity players and assets in `public/`, and the local Node.js API in `demo/`. It runs with Node.js 24 or later and requires no database, API keys, or sibling repository.

The student roadmap contains exactly one activity per module.

- **Computational Thinking** opens *Packing Equal Boxes*, an interactive lesson with one MathLab problem and a short quiz.
- **AI Explorer** opens *Sort the Toy Boxes*, a classification experiment with four sample trials, a divider to fit, and a prediction.

The demo includes the student profile, progress, badges and analytics screens. Ask Rai shows a sample response in the Computational Thinking flow. The demo server generates narration audio offline. The lesson players also support browser speech and captions if the audio is unavailable. Session data lives in memory while the demo server is running. Some activity progress also lives in the browser.

## Run with Docker

Run these commands from `ui-review-demo/`. Docker builds the React frontend and serves it with the local API. The port mapping makes the demo available on your computer at http://127.0.0.1:4180.

```sh
docker build -t recipe-ai-ui-demo .
docker run --rm -p 127.0.0.1:4180:4180 recipe-ai-ui-demo
```

If you already have a `dist/` build, install the runtime dependency and serve it directly with Node.js.

```sh
npm ci --omit=dev
node demo/start.mjs
```

Open http://127.0.0.1:4180 and use the demo credentials above.

## Develop and build

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4180. The development server runs the same local API and credentials. Stop any server already using that port before switching between modes. Run `npm run build` followed by `npm start` to serve a fresh production build.

The demo uses synthetic fixtures and a local API. On Render, the production server requires a reviewer password before serving any app page, asset, or API request. Set `DEMO_REVIEW_PASSWORD_HASH` to the SHA-256 hex digest of a strong, randomly generated reviewer password. Share the password privately with reviewers. After unlocking the site, reviewers sign in with the demo student credentials above. Local reviews can use the default loopback server without a reviewer password.
