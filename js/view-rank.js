/* Ansicht „Ranking“ und Export für die Gruppe */
const revealed = () => sets().live === true || !!ev("m:show");
function rankV() {
  const { P, B, rows, ranked } = stats(),
    shown = !!ev("m:show");
  let dn = 0;
  for (const b of B) for (const p of P) if (done(b.id, p.id)) dn++;
  const tot = B.length * P.length,
    allDone = tot > 0 && dn === tot;
  const prog =
    !tog() && P.length
      ? `<h2 class="sec">Wer ist wie weit?</h2>${P.map((p) => {
          const d = B.filter((b) => done(b.id, p.id)).length;
          return `<div class="cr"><span>${dot(p.c)} ${esc(p.name)}</span><span class="bar"><i style="width:${B.length ? (d / B.length) * 100 : 0}%"></i></span><span>${d}/${B.length}</span></div>`;
        }).join("")}`
      : "";
  if (!ranked.length)
    return emptyV(
      "Noch keine Wertungen",
      "Erst bewerten – dann gibt's hier die Siegerehrung.",
      "tab:rate",
      "Zum Bewerten",
    );
  const start = `<div class="card empty hero">${GL(dn / Math.max(1, tot))}<h3>${allDone ? "Alle Biere durch!" : "Noch nicht alle durch"}</h3><p>${allDone ? "Zeit für die Siegerehrung – läuft auf allen Handys gleichzeitig." : `${dn} von ${tot} Wertungen fertig. Ihr könnt trotzdem schon starten.`}</p><button class="btn amber big" data-act="fin">Siegerehrung starten</button></div>`;
  if (!revealed()) return start + prog;
  let h = shown
    ? ""
    : `<p class="hint" style="margin:0 0 6px"><b>Zwischenstand</b> – das Ergebnis gibt's bei der Siegerehrung.</p>`;
  const top = ranked.slice(0, 3);
  h += `<div class="podium">${[1, 0, 2].map((i) => (top[i] ? `<div class="pod p${i + 1}"><div class="pp">${pic(top[i])}</div><b>${esc(bn(top[i]))}</b><span class="num sv">${f1(top[i].avg)}</span><div class="base">${i + 1}</div></div>` : "<div></div>")).join("")}</div>`;
  h += shown
    ? `<div class="quick"><button class="btn amber" data-act="result">Ergebnis teilen</button><button class="btn ghost" data-act="copyRes">Text kopieren</button></div>`
    : `<button class="btn amber big" data-act="fin">Siegerehrung starten</button>`;
  h +=
    `<h2 class="sec">Alle Biere</h2>` +
    ranked
      .map(
        (b, i) =>
          `<details class="rk" data-k="${b.id}"><summary><span class="num rkn">${i + 1}</span><span class="th">${pic(b)}</span><span class="rkm"><b>${esc(bn(b))}</b><span class="bar"><i style="width:${(b.avg / SM()) * 100}%"></i></span></span><span class="num rks">${f1(b.avg)}</span></summary><div class="rkd">${CATS.map((c, j) => `<div class="cr"><span>${esc(c[0])}</span><span class="bar"><i style="width:${((b.cat[j] || 0) / SM()) * 100}%"></i></span><span>${f1(b.cat[j])}</span></div>`).join("")}<button class="btn ghost" style="min-height:44px;margin-top:10px" data-act="rateB:${b.id}">Meine Wertung ansehen/ändern</button><ul class="tl">${b.per.map((x) => `<li>${dot(x.p.c)} <b>${esc(x.p.name)}</b>: ${f1(rScore(x.r))}${x.r.note ? `<q>${esc(x.r.note)}</q>` : ""}</li>`).join("")}</ul></div></details>`,
      )
      .join("");
  const rest = rows.filter((r) => r.avg == null);
  if (rest.length) h += `<p class="hint">Noch ohne Wertung: ${rest.map((r) => esc(bn(r))).join(", ")}</p>`;
  h += moreStats(P, B, ranked);
  const aw = [];
  CATS.forEach((c, j) => {
    const best = ranked.filter((r) => r.cat[j] != null).sort((a, b) => b.cat[j] - a.cat[j])[0];
    if (best) aw.push(["Top " + c[0], bn(best), f1(best.cat[j])]);
  });
  const z = ranked.filter((r) => r.sd != null).sort((a, b) => b.sd - a.sd)[0];
  if (z && z.sd > 0) aw.push(["Zankapfel des Abends", bn(z), "±" + f1(z.sd)]);
  h +=
    `<h2 class="sec">Auszeichnungen</h2><div class="aw">${aw.map((a) => `<div><span class="lbl">${esc(a[0])}</span><b>${esc(a[1])}</b><span class="num">${esc(a[2])}</span></div>`).join("")}</div>` +
    (shown ? "" : prog);
  {
    const dv = ranked.flatMap((b) =>
        P.map((p) => {
          const v = rScore(rating(b.id, p.id));
          return v == null ? null : v - b.avg;
        }),
      ),
      R0 = rng(dv);
    h += `<h2 class="sec">Wer hat was vergeben</h2><div class="scroll"><table class="heat"><thead><tr><th>Bier</th>${P.map((p) => `<th>${esc(p.name.slice(0, 6))}</th>`).join("")}<th>Ø</th></tr></thead><tbody>${ranked
      .map(
        (b) =>
          `<tr><td>${esc(bn(b))}</td>${P.map((p) => {
            const v = rScore(rating(b.id, p.id));
            return `<td style="${div(v == null ? null : v - b.avg, R0)}">${f1(v)}</td>`;
          }).join("")}<td class="num">${f1(b.avg)}</td></tr>`,
      )
      .join("")}</tbody></table></div>${LEG("fand es besser als die anderen", "schlechter als die anderen")}`;
  }
  return h;
}
function resultText() {
  const { P, ranked } = stats(),
    S = SM(),
    L = [],
    md = ["🥇", "🥈", "🥉"];
  L.push(
    `🍺 *Die große Bierprobe* – ${new Date().toLocaleDateString("de-DE")}`,
    `${P.length} Tester · ${ranked.length} Biere · Wertung 1–${S}`,
    "",
  );
  L.push("🏆 *Podium*");
  ranked.slice(0, 3).forEach((b, i) => L.push(`${md[i]} ${bn(b)} – ${f1(b.avg)}`));
  if (ranked.length > 3) {
    L.push("", "📋 *Alle Biere*");
    ranked.forEach((b, i) => L.push(`${i + 1}. ${bn(b)} – ${f1(b.avg)}${b.sd != null ? ` (±${f1(b.sd)})` : ""}`));
  }
  const cw = CATS.map((c, j) => {
    const x = ranked.filter((r) => r.cat[j] != null).sort((a, b) => b.cat[j] - a.cat[j])[0];
    return x ? `${c[0]}: ${bn(x)} (${f1(x.cat[j])})` : null;
  }).filter(Boolean);
  if (cw.length) {
    L.push("", "🎖️ *Kategorie-Sieger*", ...cw);
  }
  const z = ranked.filter((r) => r.sd != null).sort((a, b) => b.sd - a.sd)[0];
  if (z && z.sd > 0) L.push(`⚔️ Zankapfel: ${bn(z)} (±${f1(z.sd)})`);
  const pp = personStats(P, ranked);
  if (pp.length > 1) {
    const t = persona(pp);
    L.push("", "🧑‍🤝‍🧑 *Wer tickt wie*");
    pp.forEach((x) =>
      L.push(
        `${x.p.name} – ${t[x.p.id]} (Ø ${f1(x.avg)}) · Liebling: ${bn(x.top.b)}${x.flop && x.flop !== x.top ? ` · Flop: ${bn(x.flop.b)}` : ""}`,
      ),
    );
    const pr = pairList(
      pp.map((x) => x.p),
      ranked,
    );
    if (pr.length) {
      L.push(`💞 Seelenverwandt: ${pr[0].a.name} & ${pr[0].b.name} (±${f1(pr[0].d)})`);
      if (pr.length > 1) {
        const l = pr[pr.length - 1];
        L.push(`🍻 Wie Kölsch & Alt: ${l.a.name} & ${l.b.name} (±${f1(l.d)})`);
      }
    }
    const od = oddList(P, ranked, 3);
    if (od.length) {
      L.push("", "🤯 *Ausreißer*");
      od.forEach((x) => L.push(`${x.p.name} gab ${bn(x.b)} bei ${x.c[0]} eine ${fv(x.v)} (Rest Ø ${f1(x.m)})`));
    }
  }
  const notes = [];
  ranked.forEach((b) =>
    P.forEach((p) => {
      const r = rating(b.id, p.id);
      if (r && r.note) notes.push(`„${r.note}“ – ${p.name} über ${bn(b)}`);
    }),
  );
  if (notes.length) {
    L.push("", "💬 *Senf des Abends*", ...notes.slice(0, 6));
  }
  const sp = Object.keys(E).filter((k) => k[0] === "s" && ev(k)).length;
  if (sp) L.push("", `🎉 ${sp} Superprost${sp === 1 ? "" : "s"} verschossen`);
  L.push("", `🔗 Zur Runde (Statistiken ca. 12 Std. abrufbar): ${link()}`);
  return L.join("\n");
}
