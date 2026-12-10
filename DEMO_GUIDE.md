# ConceptLab demo path

## Start the application

Requires Node.js 20.20.0 (see `.node-version`). The running application has no runtime package dependencies or API key.

```powershell
npm run start
```

Open `http://127.0.0.1:4173`.

## Five-minute walkthrough

1. **Explore:** Show the skippable first-visit tour and dismiss it. Point out that the library organizes three Physics concepts by topic and difficulty. Search `motion`, use the difficulty filter, and show the empty state with a search that has no match.
2. **Predict before calculating:** Open **Projectile motion**, set the angle to 30°, enter a range estimate, save it, and run those same settings to see a valid prediction comparison. If any input changes, the saved estimate is marked as belonging to different settings.
3. **Observe cause and effect:** Use the sliders and numeric fields. Point out that the trajectory, range, height, time, and explanation are recalculated from the same deterministic model. Reset the inputs.
4. **Investigate:** Keep launch height at 0 m; save a prediction at 30° and run it, then run 45° and 60° at the same speed. Show that each checkpoint is recorded, then complete the activity and answer both knowledge checks; show that answers have explanations.
5. **Compare concepts:** Open **Force & acceleration**, reverse the sign of the net force, and show the force arrow and signed velocity graph. Open **Pendulum motion**, compare the 1 kg and 3 kg runs at the same length and angle, then double the length and compare the period.
6. **Show persistence and boundaries:** Open **My progress**, show activity, quiz, and run totals plus the rule-based next-step suggestion. Export the notebook JSON and explain that progress stays in this browser; no login, analytics, AI service, or physical equipment is used. Importing replaces local progress only after confirmation; the reset action also confirms before clearing.

## Verification commands

```powershell
npm ci --include=dev
npm run verify
```

The local server binds to loopback (`127.0.0.1`) by default. Set `PORT=0` to let the operating system choose an available port, or set a preferred port in a compatible shell. The server prints the exact URL; the application itself makes no remote requests.

## Render deployment

`render.yaml` configures a free Node 20 web service with build checks and `/healthz` as its health check. Create a Blueprint in Render from this repository's `main` branch. The first request after 15 minutes without traffic may take about a minute while the free service wakes; progress remains in the student's browser, not on the service.
