export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>This page didn't load</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root {
        color-scheme: dark;
        --loopin-background: #0B0300;
        --loopin-surface: #1A1210;
        --loopin-primary: #FF5C24;
        --loopin-primary-dark: #922500;
        --loopin-foreground: #FFFFFF;
        --loopin-muted: #9A928E;
        --loopin-border: rgba(255,255,255,0.06);
      }
      body { font: 15px/1.5 Manrope, system-ui, -apple-system, sans-serif; background: var(--loopin-background); background-image: radial-gradient(circle at 88% 0%, color-mix(in srgb, var(--loopin-primary) 18%, transparent), transparent 42%); color: var(--loopin-foreground); display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; border: 1px solid var(--loopin-border); border-radius: 24px; background: var(--loopin-surface); box-shadow: 0 8px 32px -12px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.05); }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: var(--loopin-muted); margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.625rem 1rem; border-radius: 14px; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: linear-gradient(135deg, var(--loopin-primary) 0%, var(--loopin-primary-dark) 100%); color: var(--loopin-foreground); box-shadow: 0 8px 26px color-mix(in srgb, var(--loopin-primary) 36%, transparent); }
      .secondary { background: transparent; color: var(--loopin-foreground); border-color: rgba(255,255,255,0.3); }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>This page didn't load</h1>
      <p>Something went wrong on our end. You can try refreshing or head back home.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Go home</a>
      </div>
    </div>
  </body>
</html>`;
}
