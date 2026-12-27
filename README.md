# boxedin — DIY Moving Website

Static website for **boxedin** (*You pack. We haul.*), ready to host for free on **GitHub Pages** with zero build steps.

## Files

- `index.html` — Main landing page (Hero, How It Works, What's Included, Comparison, Pricing, Quote Request Form, FAQ)
- `styles.css` — Responsive styles and brand theme
- `script.js` — Mobile menu, scroll reveals, package quick-select, FAQ accordion, and quote request form
- `assets/` — Hero trailer image and reusable totes image
- `.nojekyll` — Tells GitHub Pages to serve the site directly as static files

## Customize Before Launching

1. **Business email**: Already set to `mhboxedin@gmail.com` in `index.html` and `script.js`.
2. **Pricing packages** (`index.html`):
   - Currently set to **$349** / **$449** / **$549** (`+$79/day` extra days, `+$149` additional pickup & drop-off). Update in the `#pricing` section and matching `<select>` options in `#book` whenever needed.
3. **Direct form submissions** (`script.js`):
   - Right now, the quote form generates a ready-to-send summary with an **Open in Email App** button and a **Copy Summary** button.
   - To receive submissions automatically without opening the customer's email app, create a free form at [Formspree](https://formspree.io/) (or Web3Forms) and paste the endpoint URL into `FORM_ENDPOINT` at the top of `script.js`.
   - Also update `BUSINESS_EMAIL` in `script.js` to match your real email.

## Host on GitHub Pages

1. Create a new public repository on GitHub (for example, `boxedin`).
2. Upload all files and the `assets/` folder to the root of the `main` branch (or push with Git):
   ```bash
   git init
   git add .
   git commit -m "Initial boxedin website"
   git branch -M main
   git remote add origin https://github.com/<your-username>/boxedin.git
   git push -u origin main
   ```
3. In your GitHub repo, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Choose branch **`main`** and folder **`/ (root)`**, then click **Save**.
6. Wait ~1 minute—your site will be live at `https://<your-username>.github.io/boxedin/`.
   - To use a custom domain (like `boxedinmoving.com`), add it under **Custom domain** on the same Pages settings screen.
