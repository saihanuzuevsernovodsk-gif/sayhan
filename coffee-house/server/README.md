# MONO Coffee API

Small Node.js + Express API for the MONO demo website.

## Endpoints

- `GET /health` — health check.
- `GET /api/menu` — menu data and server-side prices.
- `POST /api/orders` — validates a demo order and calculates its total on the server.

Example request:

```json
{
  "items": [
    { "id": "cappuccino", "quantity": 2 },
    { "id": "cheesecake", "quantity": 1 }
  ]
}
```

No customer contact details are collected. Orders are held in memory only, limited to the latest 100, and are lost when the process restarts. This is intentionally a learning/demo backend, not a production ordering system.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open `http://localhost:3000/health` and `http://localhost:3000/api/menu`.

## Deploy on Render

The repository includes a root `render.yaml` Blueprint. In Render, create a new Blueprint and select this GitHub repository. The service uses `coffee-house/server` as its root directory and configures the GitHub Pages origin for CORS.

After deployment, copy the service URL and set it in `coffee-house/api-config.js` as `window.MONO_API_URL`. Then commit that file. The frontend will request the live menu and send demo orders to this API.

The free Render instance may sleep when idle and take a little time to wake up. In-memory orders are not durable.
