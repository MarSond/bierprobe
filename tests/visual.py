"""Screenshots fester Zustände – zum Vergleichen vor/nach einer Änderung.

    python3 tests/visual.py index.html out/vorher
    python3 tests/visual.py index.html out/nachher
    python3 tests/visual.py --diff out/vorher out/nachher
"""
import asyncio
import pathlib
import sys

from playwright.async_api import async_playwright

from fake_ntfy import FakeNtfy, seed_evening

HIDE = ".toast{display:none!important}"  # Hinweise verschwinden zeitgesteuert – nicht vergleichen


async def page_for(browser, html, ntfy, hash_="bp-visualtest01"):
    ctx = await browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, reduced_motion="reduce")
    await ntfy.attach(ctx)
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(pathlib.Path(html).resolve().as_uri() + "#" + hash_)
    await pg.add_style_tag(content=HIDE)
    await pg.wait_for_timeout(1500)
    return pg, errs


async def shoot(pg, out, name, full=True):
    await pg.wait_for_timeout(300)
    await pg.screenshot(path=str(out / f"{name}.png"), full_page=full)


async def run(html, out):
    out = pathlib.Path(out)
    out.mkdir(parents=True, exist_ok=True)
    errs_all = []
    async with async_playwright() as p:
        b = await p.chromium.launch()

        # A) Runde läuft: 4 von 11 Bieren durch, gemeinsamer Modus
        n = FakeNtfy()
        seed_evening(n, rated=4, show=False)
        pg, errs = await page_for(b, html, n)
        errs_all += errs
        await pg.click('.tabs [data-act="tab:setup"]')
        await shoot(pg, out, "01_runde")
        await pg.click("[data-act=catEdit]")
        await shoot(pg, out, "02_kategorien_aendern")
        await pg.click("[data-act=catCancel]")
        await pg.click('[data-act="me:p0000"]')
        await pg.click('.tabs [data-act="tab:rate"]')
        await shoot(pg, out, "03_bewerten_aufgeloest")
        await pg.click('[data-act="go:b0001"]')
        await shoot(pg, out, "04_bewerten_frueheres")
        await pg.click('.tabs [data-act="tab:rank"]')
        await shoot(pg, out, "05_ranking_vor_ehrung")
        await pg.click('.tabs [data-act="tab:setup"]')
        await pg.click(".blm >> nth=2")
        await shoot(pg, out, "06_bier_fenster", full=False)
        await pg.click("#sheet .sbg", position={"x": 10, "y": 10})
        await pg.click("[data-act=catEdit]")
        await pg.click("[data-act=addC]")
        await shoot(pg, out, "07_neue_kategorie", full=False)

        # B) Abend vorbei, Siegerehrung gelaufen
        n2 = FakeNtfy()
        seed_evening(n2, show=True)
        pg2, errs = await page_for(b, html, n2, "bp-visualtest02")
        errs_all += errs
        await pg2.click('.tabs [data-act="tab:rank"]')
        await shoot(pg2, out, "08_statistik")
        await pg2.click('[data-act="sc:c2"]')
        await shoot(pg2, out, "09_statistik_geschmack")

        # C) Superprost (ohne Bewegung)
        await pg2.click('.tabs [data-act="tab:setup"]')
        await pg2.click('[data-act="me:p0001"]')
        await pg2.evaluate("Math.random=()=>0.42")
        await pg2.click("#spb")
        await pg2.click("#spb")
        await pg2.wait_for_timeout(1200)
        await pg2.evaluate("document.querySelectorAll('#sp canvas').forEach(c=>c.remove())")
        await shoot(pg2, out, "10_superprost", full=False)
        await b.close()
    print("Fehler auf der Seite:", errs_all or "keine")
    return not errs_all


def diff(a, b):
    from PIL import Image, ImageChops
    a, b = pathlib.Path(a), pathlib.Path(b)
    ok = True
    for f in sorted(a.glob("*.png")):
        g = b / f.name
        if not g.exists():
            print(f"{f.name}: fehlt"); ok = False; continue
        x, y = Image.open(f).convert("RGB"), Image.open(g).convert("RGB")
        if x.size != y.size:
            print(f"{f.name}: Größe {x.size} → {y.size}"); ok = False; continue
        box = ImageChops.difference(x, y).getbbox()
        print(f"{f.name}: {'gleich' if not box else 'Unterschied in ' + str(box)}")
        ok &= not box
    return ok


if __name__ == "__main__":
    if sys.argv[1] == "--diff":
        sys.exit(0 if diff(sys.argv[2], sys.argv[3]) else 1)
    sys.exit(0 if asyncio.run(run(sys.argv[1], sys.argv[2])) else 1)
