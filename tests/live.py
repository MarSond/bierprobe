"""Live-Test: 5 Handys, gemeinsamer Modus, 3 Biere, Siegerehrung.

    python3 tests/live.py index.html

Prüft u. a.: Beitreten, Warte-Box aktualisiert sich auch während jemand im
Senf-Feld tippt (Fokus bleibt), alle springen gemeinsam weiter, Siegerehrung
erscheint auf allen Handys, Superprost kommt bei allen an.
"""
import asyncio
import pathlib
import sys

from playwright.async_api import async_playwright

from fake_ntfy import FakeNtfy

NAMES = ["Martin", "Oli", "Anna", "Ben", "Su"]
fails = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)


async def rate(pg, vals):
    n = await pg.eval_on_selector_all(".crit", "e=>e.length")
    for i in range(n):
        await pg.click(f'.crit >> nth={i} >> [data-act$=":{vals[i % len(vals)]}"]')


async def main(html):
    url = pathlib.Path(html).resolve().as_uri() + "#bp-livetest0001"
    ntfy = FakeNtfy()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs = []
        pgs = []
        for i in range(len(NAMES)):
            ctx = await b.new_context(viewport={"width": 390, "height": 844})
            await ntfy.attach(ctx)
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e, i=i: errs.append(f"{NAMES[i]}: {e}"))
            pgs.append(pg)
        a = pgs[0]
        await a.goto(url)
        await a.wait_for_timeout(800)
        await a.fill("#pN", "Martin")
        await a.press("#pN", "Enter")
        for n in ["Früh Kölsch", "Uerige Alt", "Tegernseer Hell"]:
            await a.fill("#bN", n)
            await a.press("#bN", "Enter")
        for i, pg in enumerate(pgs[1:], 1):
            await pg.goto(url)
            await pg.wait_for_timeout(900)
            await pg.click('.tabs [data-act="tab:setup"]')
            await pg.fill("#pN", NAMES[i])
            await pg.press("#pN", "Enter")
        await a.wait_for_timeout(3500)
        chips = await a.eval_on_selector_all(".chipw", "e=>e.length")
        check(chips == 5, f"Martin sieht alle 5 Tester ({chips})")
        for pg in pgs:
            await pg.click('.tabs [data-act="tab:rate"]')

        for beer in range(3):
            await rate(a, [4, 3, 5])
            await a.click("#note")
            await a.type("#note", "lecker", delay=20)
            for pg in pgs[1:]:
                await rate(pg, [3, 4, 2])
            await a.wait_for_timeout(4500)
            done = await a.eval_on_selector_all(".wch.ok", "e=>e.length")
            focus = await a.evaluate("document.activeElement.id")
            check(done == 5, f"Bier {beer + 1}: Warte-Box zeigt alle fertig ({done}/5), obwohl Senf-Feld fokussiert")
            check(focus == "note", f"Bier {beer + 1}: Fokus bleibt im Senf-Feld ({focus or 'weg'})")
            await a.eval_on_selector(".nx", "e=>e.click()")
            await a.wait_for_timeout(3500)
            if beer < 2:
                names = [await pg.text_content(".bname") for pg in pgs]
                check(len(set(names)) == 1, f"alle Handys beim selben nächsten Bier ({names[0]})")

        await a.click(".tabs [data-act=\"tab:rank\"]")
        await a.click("[data-act=fin]")
        await a.click("[data-act=fin]")
        await pgs[2].wait_for_timeout(3000)
        check(await pgs[2].is_visible("#fin"), "Siegerehrung läuft auch bei Anna")
        await a.wait_for_timeout(11000)
        if await a.is_visible("#fin"):
            await a.click("[data-act=finClose]")
        for pg in pgs[1:]:
            await pg.wait_for_timeout(200)
            if await pg.is_visible("#fin"):
                await pg.click("[data-act=finClose]")

        await pgs[3].click("#spb")
        await pgs[3].click("#spb")
        await a.wait_for_timeout(3500)
        check(await a.is_visible("#sp"), "Superprost von Ben kommt bei Martin an")
        check(not errs, "keine JavaScript-Fehler" + (": " + "; ".join(errs) if errs else ""))
        print(f"Sync-Nachrichten gesamt: {len(ntfy.msgs)}")
        await b.close()


if __name__ == "__main__":
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else "index.html"))
    sys.exit(1 if fails else 0)
