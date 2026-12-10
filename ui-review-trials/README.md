# Recipe AI trials UI review

This standalone review copies the complete React frontend from the `trials` branch at `0caa701`. The reviewer signs in as a student and sees two courses:

- **Computational Thinking** — Grade 5, Angles Part 1, *Discovering angles through turns and openings*. Includes the original interactive lesson, seven MathLab problems, and the quiz.
- **AI Explorer** — *Target board* and *Burning candle*, the original classification and regression experiments.

The Node backend serves only these activities from a read-only fixture, their original browser players, and the APIs required by the student review. Server-side progress and sessions are in memory. Browser progress is also stored on the device. Ask Rio gives a scripted hint for each review activity. Narration uses a bundled CPU voice downloaded and verified during the build. There is no database server, GPU, or AI provider account to configure.

## Run locally

Use Node.js 24 and run the following from this folder.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4181 and sign in as `trials_reviewer` with local password `AnglesReview-Local5`.

## Render

Create a free Node Web Service with this folder as the root directory. The build command is `npm ci --include=dev && npm run build` and the start command is `npm start`. Set `DEMO_HOST=0.0.0.0` and a private `DEMO_PASSWORD` of at least 16 characters in Render. The health check is `/healthz`. The hosted build requires its own review password.
