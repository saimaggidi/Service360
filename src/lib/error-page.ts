export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Something went wrong — VYAVAST ERP</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      * { box-sizing: border-box; }
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: linear-gradient(180deg, #f8fafc 0%, #ffffff 55%, rgba(240, 249, 255, 0.5) 100%); color: #0f172a; display: grid; place-items: center; min-height: 100dvh; margin: 0; padding: 1.5rem; }
      .card { max-width: 42rem; width: 100%; background: rgba(255, 255, 255, 0.95); border: 1px solid rgba(226, 232, 240, 0.8); border-radius: 1rem; box-shadow: 0 20px 25px -5px rgba(226, 232, 240, 0.5), 0 8px 10px -6px rgba(226, 232, 240, 0.5); text-align: center; padding: 2.5rem 2rem; }
      .brand { display: inline-flex; align-items: center; gap: 0.5rem; border: 1px solid rgba(226, 232, 240, 0.8); background: #f8fafc; border-radius: 9999px; padding: 0.25rem 0.75rem; margin-bottom: 1.25rem; font-size: 0.6875rem; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; color: #334155; }
      .brand img { width: 16px; height: 16px; object-fit: contain; }
      .illustration { max-width: 320px; width: 100%; margin: 0 auto 1.5rem; border-radius: 1rem; overflow: hidden; border: 1px solid #f1f5f9; background: #f8fafc; }
      .illustration img { display: block; width: 100%; height: auto; }
      .badge { display: inline-flex; align-items: center; border-radius: 9999px; background: #f0f9ff; border: 1px solid rgba(186, 230, 253, 0.8); color: #0369a1; font-size: 0.75rem; font-weight: 700; padding: 0.125rem 0.75rem; }
      h1 { font-size: 1.75rem; font-weight: 800; letter-spacing: -0.025em; margin: 0.75rem 0 0; color: #0f172a; }
      p { color: #475569; margin: 0.5rem auto 0; max-width: 28rem; font-size: 0.875rem; }
      .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; margin-top: 1.75rem; }
      a, button { padding: 0.625rem 1.25rem; border-radius: 0.75rem; font: inherit; font-size: 0.875rem; font-weight: 600; cursor: pointer; text-decoration: none; border: 1px solid transparent; transition: background-color 0.15s ease; }
      .primary { background: #0f2547; color: #fff; }
      .primary:hover { background: #1e3a5f; }
      .secondary { background: #fff; color: #334155; border-color: #e2e8f0; }
      .secondary:hover { background: #f8fafc; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="brand">
        <img src="/brand/vyavast-icon.png" alt="VYAVAST" />
        <span>VYAVAST ERP</span>
      </div>
      <div class="illustration">
        <img src="/brand/404-illustration.jpg" alt="Page unavailable" />
      </div>
      <div class="badge">Error 404</div>
      <h1>Something went wrong</h1>
      <p>This page couldn't be loaded right now. You can try refreshing or return to the home page.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Refresh Page</button>
        <a class="secondary" href="/">Go to Home</a>
      </div>
    </div>
  </body>
</html>`;
}
