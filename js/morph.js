/* DOM sanft angleichen statt neu aufbauen */
/* DOM sanft angleichen statt neu aufbauen: Fokus, Eingaben, Scroll und Animationen bleiben erhalten */
function morph(a, b) {
  if (a.nodeType === 1) {
    const act = a === document.activeElement && (a.tagName === "INPUT" || a.tagName === "TEXTAREA");
    if (a.id === "qr" && a.dataset.done) return;
    for (const at of [...a.attributes])
      if (!b.hasAttribute(at.name) && !(a.tagName === "DETAILS" && at.name === "open")) a.removeAttribute(at.name);
    for (const at of [...b.attributes]) if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
    if (act) return;
    if (a.tagName === "TEXTAREA") {
      if (a.value !== b.value) a.value = b.value;
      return;
    }
    if (a.tagName === "INPUT") {
      if (a.type !== "file" && a.value !== (b.getAttribute("value") || "")) a.value = b.getAttribute("value") || "";
      return;
    }
  }
  /* Kinder abgleichen; Blöcke mit data-k werden nie verschoben, nur davor eingefügt – so bleibt ein Fokus erhalten */
  const key = (n) => (n.nodeType === 1 ? n.getAttribute("data-k") : null),
    bc = [...b.childNodes],
    bk = new Set(bc.map(key).filter(Boolean));
  let i = 0;
  for (const y of bc) {
    let x = a.childNodes[i];
    while (x && key(x) && !bk.has(key(x))) {
      a.removeChild(x);
      x = a.childNodes[i];
    }
    if (!x) {
      a.appendChild(y);
      i++;
      continue;
    }
    const kx = key(x),
      ky = key(y);
    if (kx !== ky) {
      a.insertBefore(y, x);
      i++;
      continue;
    }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) {
      a.replaceChild(y, x);
      i++;
      continue;
    }
    if (x.nodeType !== 1) {
      if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue;
    } else morph(x, y);
    i++;
  }
  while (a.childNodes.length > i) a.removeChild(a.lastChild);
}
