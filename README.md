# Screen Time Tracker

A year-long screen time tracker. Type in the minutes for each category, light up the bulbs and get Bulby's verdict.

- `app/`: the app. Plain HTML, CSS and JavaScript with nothing to build. Only this folder is published.
- `tests/`: checks for the sums and saving (`npm test`).

Run it with `npm start`, then open http://localhost:4174. Pushing to `main` tests it and publishes it to GitHub Pages.

Everything is saved in the browser on the device being used (`localStorage`). Nothing is sent anywhere, and devices don't share data. Installing needs the app to be served over HTTPS (or `localhost`).
