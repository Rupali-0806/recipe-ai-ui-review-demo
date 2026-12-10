# Recipe AI trials UI review

This standalone review copies the complete React frontend from the `trials` branch at `0caa701`. The reviewer signs in as a student and sees two courses:

- **Computational Thinking** — Grade 6, *Prime and Composite Numbers, Factors and Multiples* with its quiz, plus *Fractions as numbers* and *Reading and constructing bar graphs*, each with the original lesson, seven MathLab problems, and a quiz.
- **AI Explorer** — Grade 10 *Target board* for classification and *Burning candle* for regression, including training and testing stages.

The Node backend serves only these activities from a read-only fixture, their original browser players, and the APIs required by the student review. Server-side progress and sessions are in memory. Browser progress is also stored on the device. Ask Rio gives a scripted hint for each review activity. Narration uses a bundled CPU voice downloaded and verified during the build. There is no database server, GPU, or AI provider account to configure.

## Run locally

Use Node.js 24 and run the following from this folder.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4181. The demo password is `demo123` for each of the following accounts:

- `demo_login` opens the student courses.
- `demo_parent` opens a fictional child's progress, teacher comments, and session-only messages.
- `demo_school` opens the school overview, people, classes, join requests, and statistics with read-only sample records.

## Render

Create a free Node Web Service with this folder as the root directory. The build command is `npm ci --include=dev && npm run build` and the start command is `npm start`. Set `DEMO_HOST=0.0.0.0` and configure `DEMO_PASSWORD` in Render. The health check is `/healthz`.
