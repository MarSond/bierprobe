"""Nachgebauter ntfy-Server für Playwright-Tests.

Alle Seiten eines Tests teilen sich eine FakeNtfy-Instanz: POST hängt eine
Nachricht an, /sse liefert alle Nachrichten (ab `since`) und schließt dann –
EventSource verbindet sich danach selbst neu, wie bei einem echten Abbruch.
"""
import json
import pathlib
import re
import time

# Server-Adresse aus js/config.js, damit die Tests auch mit eigenem Server laufen.
NT = re.search(r'const NT = "([^"]+)"', (pathlib.Path(__file__).parent.parent / "js/config.js").read_text()).group(1)


class FakeNtfy:
    def __init__(self):
        self.msgs = []

    def _add_raw(self, body: str):
        self.msgs.append({"id": "m%07d" % len(self.msgs), "event": "message", "message": body})

    def seed(self, k, v, t=None, d="seed"):
        """Nachricht so ablegen, als hätte ein anderes Handy sie geschickt."""
        self._add_raw(json.dumps({"k": k, "v": v, "t": t or int(time.time() * 1000) - 10_000 + len(self.msgs), "d": d}))

    def keys(self):
        """Alle gesendeten Schlüssel (Bündel werden aufgelöst)."""
        out = []
        for m in self.msgs:
            x = json.loads(m["message"])
            out += [y["k"] for y in x["b"]] if "b" in x else [x["k"]]
        return out

    async def handler(self, route, req):
        if req.method == "POST":
            self._add_raw(req.post_data)
            await route.fulfill(status=200, body="{}")
        elif "/sse" in req.url:
            since = req.url.split("since=")[-1]
            start = 0
            if since != "all":
                for i, m in enumerate(self.msgs):
                    if m["id"] == since:
                        start = i + 1
            body = 'event: open\ndata: {"event":"open"}\n\n' + "".join("data: " + json.dumps(m) + "\n\n" for m in self.msgs[start:])
            await route.fulfill(status=200, body=body, headers={"content-type": "text/event-stream"})
        else:
            await route.fulfill(status=404)

    async def attach(self, context):
        await context.route(NT + "**", self.handler)


NAMES = ["Martin", "Grigori", "Michel", "Oli", "Tilmann"]
COLORS = ["#d7301f", "#f5a300", "#2f6fd6", "#8a4fd1", "#1f9e8a"]
BEERS = ["Kauzen", "Lager", "Krombacher", "Schneiders Weisse", "Hohenthanner", "Kuchlbauer Fe",
         "Weltenburger Kloster", "Ayinger", "Perlenbacher", "Grantler", "Becks"]


def seed_evening(ntfy: FakeNtfy, rated=None, show=True, seed=7):
    """Ein typischer Abend: 5 Leute, 11 Biere. `rated` = wie viele Biere bewertet sind."""
    import random
    rnd = random.Random(seed)
    pids = ["p%04d" % i for i in range(len(NAMES))]
    bids = ["b%04d" % i for i in range(len(BEERS))]
    for i, n in enumerate(NAMES):
        ntfy.seed("p:" + pids[i], {"name": n, "c": COLORS[i], "t": 1000 + i})
    for i, n in enumerate(BEERS):
        ntfy.seed("b:" + bids[i], {"name": n, "t": 2000 + i})
    rated = len(bids) if rated is None else rated
    bias = [0.3, 0, -0.4, 0.5, -0.1]
    for pi, pid in enumerate(pids):
        m = {}
        for bid in bids[:rated]:
            base = 3 + rnd.uniform(-1, 1)
            o = {"c%d" % c: max(1, min(5, round(base + bias[pi] + rnd.uniform(-1.2, 1.2)))) for c in range(6)}
            o["_"] = 5
            m[bid] = o
        ntfy.seed("r:" + pid, {"at": bids[max(0, rated - 1)], "m": m, "n": {bids[0]: "lecker"} if rated else {}, "x": {}})
    if rated and rated < len(bids):
        ntfy.seed("m:round", {"b": bids[rated - 1], "seen": bids[: rated - 1], "at": 1})
    if show:
        ntfy.seed("m:show", {"id": "show01", "at": 1})
    return pids, bids
