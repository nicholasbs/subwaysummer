// Build every station; dump the full map image; check every platform is reachable from the stairs via tp-warps.
const fs = require('fs');
module.exports = async (H) => {
  await H.newGame(); await H.adv(10); await H.wait(300);
  const ids = await H.ev(() => Object.keys(G.Subway.STATIONS));
  for (const id of ids) {
    await H.tp('station:' + id, 'stairs'); await H.wait(150);
    const r = await H.ev(() => {
      const M = G.game.map, W = M.w, Hh = M.h;
      const cv = document.createElement('canvas'); cv.width = W * 16; cv.height = Hh * 16; const c = cv.getContext('2d'); c.drawImage(M.base, 0, 0); c.drawImage(M.over, 0, 0);
      // flood fill incl. tp warps, ignoring turnstile fare
      const seen = new Set(), q = [[8, 7]]; seen.add('8,7');
      while (q.length) { const [x, y] = q.pop(); const w = M.warps[x + ',' + y]; const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]; if (w && w.tp) nb.push([w.tp.x, w.tp.y]); for (const [nx, ny] of nb) { const k = nx + ',' + ny; if (seen.has(k) || M.isSolid(nx, ny)) continue; seen.add(k); q.push([nx, ny]); } }
      const bad = M.tracks.filter((t) => !seen.has('20,' + t.edge)).map((t) => t.id);
      const badP = M.plats.filter((P) => !seen.has('20,' + (P.y + P.rows - 1)) && !seen.has('20,' + P.y)).map((P) => P.idx);
      return { png: cv.toDataURL(), h: Hh, tracks: M.tracks.map((t) => t.line + (t.dir < 0 ? '-' : '+') + ':' + t.lab).join(' | '), plats: M.plats.map((P) => P.lines + ' ' + P.sign).join(' | '), bad, badP };
    });
    fs.writeFileSync((process.env.SHOTS || '/tmp/') + 'st_' + id + '.png', Buffer.from(r.png.split(',')[1], 'base64'));
    console.log(id, 'h=' + r.h, '\n   tracks:', r.tracks, '\n   plats:', r.plats, r.bad.length || r.badP.length ? '\n   UNREACHABLE ' + JSON.stringify([r.bad, r.badP]) : '');
  }
  console.log('errs', H.errs.length);
};
