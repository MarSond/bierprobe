/* Statistik: Typen, Ausreißer, Seelenverwandte, Diagramme, Heatmaps */
let statCat = "all";
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const sgn = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + f1(Math.abs(v));
function val(bid, pid, cid) {
  const r = rating(bid, pid);
  if (!r || skipped(bid, pid)) return null;
  if (cid === "all") return rScore(r);
  const v = nv(toObj(r.s), cid);
  return v || null;
}
function dotPlot(rows, P, cid) {
  const S = SM(),
    W = 340,
    L = 108,
    Rr = 330,
    top = 24,
    rh = 32,
    H = top + rows.length * rh + 4,
    X = (v) => (L + ((v - 1) / (S - 1)) * (Rr - L)).toFixed(1);
  let g = `<svg class="dp" viewBox="0 0 ${W} ${H}" role="img" aria-label="Wer hat wie bewertet">`;
  if (S === 5)
    for (let v = 1.5; v < 5; v++) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 2}" y2="${H - 2}" class="dpg2"/>`;
  for (let v = 1; v <= S; v++)
    g += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 6}" y2="${H - 2}" class="dpg"/><text x="${X(v)}" y="13" class="dpt">${v}</text>`;
  rows.forEach((b, i) => {
    const y = top + i * rh + rh / 2,
      vs = P.map((p) => ({ p, v: val(b.id, p.id, cid) })).filter((x) => x.v != null),
      nm = bn(b);
    g += `<text x="0" y="${y + 4}" class="dpl">${esc(nm.length > 15 ? nm.slice(0, 14) + "…" : nm)}</text>`;
    if (!vs.length) return;
    const a = vs.map((x) => x.v),
      mn = Math.min(...a),
      mx = Math.max(...a),
      m = mean(a),
      seen = {};
    g += `<line x1="${X(mn)}" x2="${X(mx)}" y1="${y}" y2="${y}" class="dpr"/>`;
    vs.forEach((x) => {
      const k = (seen[x.v.toFixed(1)] = (seen[x.v.toFixed(1)] || 0) + 1),
        dx = [0, 5, -5, 10, -10, 15, -15][k - 1] || 0;
      g += `<circle cx="${(+X(x.v) + dx).toFixed(1)}" cy="${y}" r="5.5" fill="${col(x.p.c)}" stroke="#fff" stroke-width="1.5"/>`;
    });
    g += `<path d="M${X(m)} ${y - 10}l4 5h-8z" class="dpm"/>`;
  });
  return g + "</svg>";
}
const CTITLE = {
  c0: "Der Augenmensch",
  c1: "Der Etiketten-Fan",
  c2: "Der Feinschmecker",
  c3: "Der Schaumschläger",
  c4: "Der Genießer",
  c5: "Der Nachschenker",
};
const TAG = {
  "Der Optimist": "findet an jedem Bier was Gutes",
  "Der Pessimist": "schwer zu beeindrucken",
  "Der Querdenker": "geht konsequent eigene Wege",
  "Der Konsens-Gaumen": "trifft den Geschmack der Runde",
  "Der Allrounder": "bewertet alles ausgewogen",
};
/* Eine Farbe, eine Bedeutung: grün = über dem Vergleichswert, rot = darunter, weiß = normal */
function div(d, range) {
  if (d == null) return "background:var(--cap);color:var(--mute)";
  const t = Math.max(-1, Math.min(1, d / (range || 1))),
    a = Math.abs(t),
    B = [251, 248, 243],
    C = t >= 0 ? [120, 196, 140] : [236, 130, 112];
  return `background:rgb(${B.map((b, i) => Math.round(b + (C[i] - b) * a))});color:#33241a`;
}
const LEG = (g, r) =>
  `<p class="leg"><span><i style="background:rgb(120,196,140)"></i>${g}</span><span><i style="background:rgb(236,130,112)"></i>${r}</span></p>`;
const rng = (a) => Math.max(0.5, ...a.filter((v) => v != null).map(Math.abs));
function personStats(P, ranked) {
  return P.map((p) => {
    const sc = ranked.map((b) => ({ b, v: val(b.id, p.id, "all") })).filter((x) => x.v != null);
    const dev = mean(
      sc
        .map((x) => {
          const o = P.filter((q) => q.id !== p.id)
            .map((q) => val(x.b.id, q.id, "all"))
            .filter((v) => v != null);
          return o.length ? Math.abs(x.v - mean(o)) : null;
        })
        .filter((v) => v != null),
    );
    const all = [];
    const cat = CATS.map((c) => {
      const v = ranked.map((b) => val(b.id, p.id, c[2])).filter((v) => v != null);
      all.push(...v);
      return mean(v);
    });
    const base = mean(all),
      bias = cat.map((v) => (v == null || base == null ? null : v - base)),
      sorted = [...sc].sort((a, b) => b.v - a.v);
    return {
      p,
      avg: mean(sc.map((x) => x.v)),
      dev,
      cat,
      bias,
      n: sc.length,
      top: sorted[0],
      flop: sorted[sorted.length - 1],
    };
  }).filter((x) => x.n);
}
const argmax = (a) => a.reduce((bi, v, j) => (v != null && (bi < 0 || v > a[bi]) ? j : bi), -1),
  argmin = (a) => a.reduce((bi, v, j) => (v != null && (bi < 0 || v < a[bi]) ? j : bi), -1);
function persona(pp) {
  const title = {},
    used = new Set(),
    give = (x, t) => {
      if (x && !title[x.p.id] && !used.has(t)) {
        title[x.p.id] = t;
        used.add(t);
      }
    };
  const byAvg = [...pp].sort((a, b) => b.avg - a.avg),
    byDev = [...pp].filter((x) => x.dev != null).sort((a, b) => b.dev - a.dev);
  give(byAvg[0], "Der Optimist");
  give(byAvg[byAvg.length - 1], "Der Pessimist");
  give(byDev[0], "Der Querdenker");
  if (pp.length > 3) give(byDev[byDev.length - 1], "Der Konsens-Gaumen");
  pp.forEach((x) => {
    if (title[x.p.id]) return;
    const c = CATS[argmax(x.bias)];
    give(x, c ? CTITLE[c[2]] || `Der ${c[0]}-Fan` : "Der Allrounder");
    if (!title[x.p.id]) title[x.p.id] = c ? `${c[0]}-Liebhaber` : "Der Allrounder";
  });
  return title;
}
function pairList(PP, ranked) {
  const out = [];
  PP.forEach((a, i) =>
    PP.forEach((b, j) => {
      if (j <= i) return;
      const d = ranked
        .map((x) => {
          const u = val(x.id, a.id, "all"),
            v = val(x.id, b.id, "all");
          return u != null && v != null ? Math.abs(u - v) : null;
        })
        .filter((v) => v != null);
      if (d.length) out.push({ a, b, d: mean(d) });
    }),
  );
  return out.sort((x, y) => x.d - y.d);
}
function oddList(P, ranked, n) {
  const odd = [];
  ranked.forEach((b) =>
    CATS.forEach((c) =>
      P.forEach((p) => {
        const v = val(b.id, p.id, c[2]);
        if (v == null) return;
        const o = P.filter((q) => q.id !== p.id)
          .map((q) => val(b.id, q.id, c[2]))
          .filter((v) => v != null);
        if (!o.length) return;
        const m = mean(o);
        odd.push({ p, b, c, v, m, d: v - m });
      }),
    ),
  );
  odd.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  const r = [],
    sn = {};
  for (const x of odd) {
    const k = x.p.id + x.b.id;
    if (sn[k]) continue;
    sn[k] = 1;
    r.push(x);
    if (r.length === n) break;
  }
  return r;
}
function moreStats(P, B, ranked) {
  if (P.length < 2 || !ranked.length) return "";
  const pp = personStats(P, ranked);
  if (pp.length < 2) return "";
  const title = persona(pp),
    kv = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
  let h = `<h2 class="sec">Wer tickt wie</h2><div class="pcs">${pp
    .map((x) => {
      const bi = argmax(x.bias),
        mi = argmin(x.bias),
        t = title[x.p.id];
      return `<div class="pc"><div class="pch">${dot(x.p.c)}<b>${esc(x.p.name)}</b><span class="num">Ø ${f1(x.avg)}</span></div><div class="pct">${esc(t)}</div><div class="ptag">${esc(TAG[t] || (bi >= 0 ? "achtet besonders auf " + CATS[bi][0] : ""))}</div>
    <dl class="pkv">${kv("Abweichung", x.dev != null ? "±" + f1(x.dev) + " vom Rest" : "–")}${bi >= 0 && x.bias[bi] > 0.05 ? kv("Mag", `${esc(CATS[bi][0])} <span class="pos">${sgn(x.bias[bi])}</span>`) : ""}${mi >= 0 && mi !== bi && x.bias[mi] < -0.05 ? kv("Streng bei", `${esc(CATS[mi][0])} <span class="neg">${sgn(x.bias[mi])}</span>`) : ""}${kv("Liebling", `${esc(bn(x.top.b))} <span>${f1(x.top.v)}</span>`)}${x.flop && x.flop !== x.top ? kv("Flop", `${esc(bn(x.flop.b))} <span>${f1(x.flop.v)}</span>`) : ""}</dl></div>`;
    })
    .join("")}</div>`;
  const bars = (arr, get, fmt, mx) =>
    arr
      .map(
        (x) =>
          `<div class="pb"><span>${dot(x.p.c)} ${esc(x.p.name)}</span><span class="bar"><i style="width:${Math.max(3, (get(x) / mx) * 100).toFixed(1)}%;background:${col(x.p.c)}"></i></span><b>${fmt(get(x))}</b></div>`,
      )
      .join("");
  const ga = [...pp].sort((a, b) => b.avg - a.avg),
    gd = [...pp].filter((x) => x.dev != null).sort((a, b) => b.dev - a.dev);
  h += `<div class="aw2"><div class="card"><div class="cardh"><h3>Wer vergibt wie viel</h3><span class="lbl">Ø</span></div>${bars(ga, (x) => x.avg, f1, SM())}</div>
  ${gd.length ? `<div class="card"><div class="cardh"><h3>Wer weicht am meisten ab</h3><span class="lbl">±</span></div>${bars(gd, (x) => x.dev, f1, Math.max(...gd.map((x) => x.dev), 0.1))}</div>` : ""}</div>`;
  /* Seelenverwandtschaft: mittlere Differenz je Paar */
  const pd = (a, b) => {
    const d = ranked
      .map((x) => {
        const u = val(x.id, a.id, "all"),
          v = val(x.id, b.id, "all");
        return u != null && v != null ? Math.abs(u - v) : null;
      })
      .filter((v) => v != null);
    return d.length ? mean(d) : null;
  };
  const PP = pp.map((x) => x.p),
    M = PP.map((a) => PP.map((b) => (a.id === b.id ? null : pd(a, b)))),
    fl = M.flat().filter((v) => v != null),
    mm = mean(fl),
    R1 = rng(fl.map((v) => v - mm));
  const pairs = [];
  PP.forEach((a, i) =>
    PP.forEach((b, j) => {
      if (j > i && M[i][j] != null) pairs.push({ a, b, d: M[i][j] });
    }),
  );
  pairs.sort((x, y) => x.d - y.d);
  if (pairs.length) {
    const f = pairs[0],
      l = pairs[pairs.length - 1];
    h += `<h2 class="sec">Seelenverwandt?</h2><div class="aw"><div><span class="lbl">Seelenverwandt</span><b>${esc(f.a.name)} &amp; ${esc(f.b.name)}</b><span class="num">±${f1(f.d)}</span></div>${pairs.length > 1 ? `<div><span class="lbl">Wie Kölsch &amp; Alt</span><b>${esc(l.a.name)} &amp; ${esc(l.b.name)}</b><span class="num">±${f1(l.d)}</span></div>` : ""}</div>
    ${PP.length > 2 ? `<div class="scroll" style="margin-top:10px"><table class="heat mat"><thead><tr><th></th>${PP.map((p) => `<th>${esc(p.name.slice(0, 5))}</th>`).join("")}</tr></thead><tbody>${PP.map((a, i) => `<tr><td>${dot(a.c)} ${esc(a.name.slice(0, 8))}</td>${PP.map((b, j) => (i === j ? '<td class="dg"></td>' : `<td style="${div(mm - M[i][j], R1)}">${f1(M[i][j])}</td>`)).join("")}</tr>`).join("")}</tbody></table></div><p class="hint">Zahl = wie weit zwei im Schnitt auseinanderliegen.</p>${LEG("ähnlicher als üblich", "unterschiedlicher als üblich")}` : ""}`;
  }
  /* Top 5 auffällige Einzelwerte */
  const o5 = oddList(P, ranked, 5);
  if (o5.length)
    h += `<h2 class="sec">Top 5 Ausreißer</h2><div class="card odd">${o5.map((x, i) => `<div class="oddr"><span class="num oddn">${i + 1}</span><span class="oddt"><b>${dot(x.p.c)} ${esc(x.p.name)}</b> · ${esc(bn(x.b))}<span class="lbl">${esc(x.c[0])}: ${fv(x.v)} · Rest Ø ${f1(x.m)}</span></span><span class="num oddd ${x.d < 0 ? "neg" : ""}">${sgn(x.d)}</span></div>`).join("")}</div>`;
  h += `<h2 class="sec">Wer hat wie bewertet</h2><div class="card dpc"><div class="catsel">${[["all", "Gesamt"], ...CATS.map((c) => [c[2], c[0]])].map(([k, l]) => `<button class="chip" data-act="sc:${k}" aria-pressed="${statCat === k}">${esc(l)}</button>`).join("")}</div>${dotPlot(ranked, P, CATS.some((c) => c[2] === statCat) ? statCat : "all")}<div class="dpleg">${P.map((p) => `<span>${dot(p.c)} ${esc(p.name)}</span>`).join("")}<span><svg width="10" height="8" viewBox="0 0 10 8"><path d="M5 8l4-8H1z" fill="#33241a"/></svg> Schnitt</span></div></div>`;
  const R2 = rng(pp.flatMap((x) => x.bias));
  h += `<h2 class="sec">Geschmacksprofile</h2><div class="scroll"><table class="heat prof"><thead><tr><th></th>${CATS.map((c) => `<th>${esc(c[0].length > 7 ? c[0].slice(0, 6) + "." : c[0])}</th>`).join("")}</tr></thead><tbody>${pp.map((x) => `<tr><td>${dot(x.p.c)} ${esc(x.p.name.slice(0, 8))}</td>${x.cat.map((v, j) => `<td style="${div(x.bias[j], R2)}">${f1(v)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${LEG("gibt hier mehr als sonst", "gibt hier weniger als sonst")}`;
  return h;
}
