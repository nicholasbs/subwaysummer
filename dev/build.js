// Builds dist/: a body-only page (for hosts that wrap it in their own skeleton) + bundled assets.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'dist');
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>'));
const scripts = [...body.matchAll(/<script src="([^"]+)"><\/script>\n?/g)].map((m) => m[1]);
const own = scripts.filter((s) => !s.includes('lib/'));
fs.writeFileSync(path.join(out, 'game.js'), own.map((s) => '// ---- ' + s + '\n' + fs.readFileSync(path.join(root, s), 'utf8')).join('\n;\n'));
fs.copyFileSync(path.join(root, 'js/lib/three.min.js'), path.join(out, 'three.min.js'));
fs.copyFileSync(path.join(root, 'style.css'), path.join(out, 'style.css'));
const markup = body.replace(/<script src="[^"]+"><\/script>\n?/g, '').trim();
const page = `<title>Subway Summer</title>
<meta name="theme-color" content="#17141f">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
<style>:root { color-scheme: dark; } body { background: #17141f; }</style>
${markup}
<script src="three.min.js"></script>
<script src="game.js"></script>
`;
fs.writeFileSync(path.join(out, 'subwaysummer.html'), page);
// local test wrapper mimicking a host skeleton
fs.writeFileSync(path.join(out, 'test.html'), '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>' + page + '</body></html>');
console.log('built', fs.readdirSync(out).map((f) => f + ' ' + fs.statSync(path.join(out, f)).size).join(', '));
