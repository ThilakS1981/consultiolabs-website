#!/usr/bin/env python3
"""Holt die neuesten Shorts vom YouTube-Kanal und schreibt sie in die Startseite.

Läuft täglich als GitHub Action (.github/workflows/shorts.yml). Es wird nichts von
YouTube eingebettet: Vorschaubilder werden heruntergeladen und lokal ausgeliefert,
die Karten verlinken nur auf YouTube. Dadurch bleibt die Seite ohne Cookies.

Nur Python-Standardbibliothek. Zum lokalen Testen: FEED_FILE=feed.xml OFFLINE=1.
"""
import html
import json
import os
import pathlib
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

HANDLE = "Consultio_Labs"
CHANNEL_URL = f"https://www.youtube.com/@{HANDLE}"
MAX_SHORTS = 4
ROOT = pathlib.Path(__file__).resolve().parent.parent
INDEX = ROOT / "index.html"
THUMBS = ROOT / "assets" / "shorts"
START = "<!-- SHORTS:START (wird automatisch von scripts/update_shorts.py ersetzt) -->"
END = "<!-- SHORTS:ENDE -->"
UA = {"User-Agent": "Mozilla/5.0 (consultiolabs.de shorts updater)", "Accept-Language": "de-DE,de;q=0.9"}
NS = {"a": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
OFFLINE = os.environ.get("OFFLINE") == "1"


def get(url, timeout=20, tries=4):
    """Abruf mit Wiederholung: YouTube antwortet gelegentlich mit 429/5xx."""
    import time
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError) as err:
            code = getattr(err, "code", None)
            if n == tries - 1 or (code is not None and code < 500 and code != 429):
                raise
            wait = 5 * (n + 1) ** 2
            print(f"  {url[:60]}… {err} – neuer Versuch in {wait} s")
            time.sleep(wait)


def channel_id():
    if os.environ.get("CHANNEL_ID"):
        return os.environ["CHANNEL_ID"]
    page = get(CHANNEL_URL).decode("utf-8", "replace")
    for pat in (r'"externalId":"(UC[\w-]{22})"', r'"channelId":"(UC[\w-]{22})"',
                r'youtube\.com/channel/(UC[\w-]{22})'):
        m = re.search(pat, page)
        if m:
            return m.group(1)
    sys.exit("Kanal-ID nicht gefunden. Bitte CHANNEL_ID im Workflow setzen.")


def feed_entries():
    if os.environ.get("FEED_FILE"):
        data = pathlib.Path(os.environ["FEED_FILE"]).read_bytes()
    else:
        cid = channel_id()
        print("Kanal-ID:", cid)
        data = get(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}")
    root = ET.fromstring(data)
    out = []
    for e in root.findall("a:entry", NS):
        vid = e.findtext("yt:videoId", namespaces=NS)
        title = (e.findtext("a:title", namespaces=NS) or "").strip()
        published = e.findtext("a:published", namespaces=NS) or ""
        if vid:
            out.append({"id": vid, "title": title, "published": published})
    out.sort(key=lambda x: x["published"], reverse=True)
    return out


def shorts_from_page():
    """Ersatzweg, wenn der Feed (noch) leer ist: Shorts-Seite des Kanals auslesen, Titel per oEmbed."""
    if OFFLINE:
        return []
    page = get(f"{CHANNEL_URL}/shorts").decode("utf-8", "replace")
    ids = []
    for m in re.finditer(r'"(?:videoId|reelWatchEndpoint":\{"videoId)":"([\w-]{11})"', page):
        if m.group(1) not in ids:
            ids.append(m.group(1))
    for m in re.finditer(r'/shorts/([\w-]{11})', page):
        if m.group(1) not in ids:
            ids.append(m.group(1))
    out = []
    for vid in ids[:MAX_SHORTS]:
        title = ""
        try:
            info = json.loads(get(f"https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/shorts/{vid}"))
            title = info.get("title", "")
        except Exception as err:
            print(f"  oEmbed für {vid} fehlgeschlagen: {err}")
            continue  # ohne oEmbed-Antwort ist das Video vermutlich nicht öffentlich
        out.append({"id": vid, "title": title, "published": ""})
    return out


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


def is_short(vid):
    """/shorts/<id> antwortet bei Shorts mit 200, bei normalen Videos mit einer Weiterleitung."""
    if OFFLINE:
        return True
    opener = urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(urllib.request.Request(f"https://www.youtube.com/shorts/{vid}", headers=UA, method="HEAD"), timeout=15) as r:
            return r.status == 200
    except urllib.error.HTTPError as err:
        loc = err.headers.get("Location", "") if err.headers else ""
        print(f"  /shorts/{vid}: HTTP {err.code} -> {loc[:80]}")
        if 300 <= err.code < 400:
            return "/watch" not in loc  # nur eine Weiterleitung auf /watch bedeutet: normales Video
        return True  # andere Fehler: im Zweifel aufnehmen
    except Exception:
        return True


def thumbnail(vid):
    THUMBS.mkdir(parents=True, exist_ok=True)
    dest = THUMBS / f"{vid}.jpg"
    if dest.exists() or OFFLINE:
        return dest.exists()
    for name in ("oardefault.jpg", "hq720.jpg", "hqdefault.jpg"):
        try:
            data = get(f"https://i.ytimg.com/vi/{vid}/{name}")
            if len(data) > 2000:
                dest.write_bytes(data)
                return True
        except Exception:
            continue
    return False


PLAY = ('<span style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 64px; height: 64px; '
        'border-radius: 999px; background: #FFFFFF; border: 2px solid #1B2A41; display: flex; align-items: center; justify-content: center">'
        '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="#1B2A41"><path d="M8 5l11 7-11 7z"></path></svg></span>')

CARD = ('<a href="https://www.youtube.com/shorts/{id}" target="_blank" rel="noopener noreferrer" '
        'style="text-decoration: none; color: #1B2A41; display: flex; flex-direction: column; gap: 14px">'
        '<span style="position: relative; display: block; aspect-ratio: 9 / 16; border: 2px solid #1B2A41; border-radius: 20px; '
        'overflow: hidden; background: #E3F5F3; box-shadow: 4px 4px 0 #1B2A41">'
        '{img}{play}</span>'
        '<span style="font-family: \'Space Grotesk\', sans-serif; font-weight: 600; font-size: 19px; line-height: 1.3">{title}</span></a>')

MORE = ('<a href="https://www.youtube.com/@Consultio_Labs/shorts" target="_blank" rel="noopener noreferrer" '
        'style="text-decoration: none; color: #1B2A41; display: flex; flex-direction: column; gap: 14px">'
        '<span style="aspect-ratio: 9 / 16; border: 2px dashed #1B2A41; border-radius: 20px; background: #E3F5F3; display: flex; '
        'flex-direction: column; align-items: center; justify-content: center; gap: 14px; padding: 24px; box-sizing: border-box; text-align: center">'
        '<span style="font-family: \'Space Grotesk\', sans-serif; font-weight: 700; font-size: 22px; line-height: 1.25">Weitere Shorts sind in Arbeit</span>'
        '<span style="font-size: 15px; line-height: 1.5; color: #3D4C66">Abonniere den Kanal, dann verpasst du keinen.</span>'
        '<span style="display: inline-flex; align-items: center; min-height: 44px; padding: 10px 18px; border: 2px solid #1B2A41; '
        'border-radius: 12px; background: #30A8A2; font-weight: 600; box-shadow: 3px 3px 0 #1B2A41">Kanal abonnieren</span></span>'
        '<span style="font-family: \'Space Grotesk\', sans-serif; font-weight: 600; font-size: 19px; line-height: 1.3">Alle Shorts auf YouTube</span></a>')


def render(shorts):
    cards = []
    for s in shorts:
        img = ""
        if (THUMBS / f"{s['id']}.jpg").exists():
            img = (f'<img src="assets/shorts/{s["id"]}.jpg" alt="" loading="lazy" '
                   'style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover">')
        title = re.sub(r"\s*#[\w-]+", "", s["title"]).strip() or s["title"]  # Hashtags wie #shorts weglassen
        cards.append(CARD.format(id=html.escape(s["id"]), img=img, play=PLAY, title=html.escape(title)))
    if len(shorts) < MAX_SHORTS:
        cards.append(MORE)
    return ('<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(220px, 42%), 1fr)); gap: 24px">\n'
            + "\n".join(cards) + "\n</div>")


def main():
    shorts = []
    try:  # Hauptquelle: Shorts-Seite des Kanals (neueste zuerst)
        shorts = shorts_from_page()
        print(f"Von der Shorts-Seite gelesen: {len(shorts)}", [s["title"] for s in shorts])
    except Exception as err:
        print(f"::warning::Shorts-Seite nicht lesbar: {err}")
    if not shorts:  # Ersatz: RSS-Feed
        try:
            entries = feed_entries()
            print(f"Videos im Feed: {len(entries)}")
            shorts = [e for e in entries if is_short(e["id"])][:MAX_SHORTS]
            print(f"Davon Shorts: {len(shorts)}")
        except Exception as err:
            print(f"::warning::YouTube war nicht erreichbar ({err}). Startseite bleibt unverändert, nächster Versuch beim nächsten Lauf.")
            return
    if not shorts:
        print("Noch keine Shorts im Feed, Startseite bleibt unverändert.")
        return
    for s in shorts:
        thumbnail(s["id"])
    keep = {f"{s['id']}.jpg" for s in shorts}
    for f in THUMBS.glob("*.jpg"):
        if f.name not in keep:
            f.unlink()
    page = INDEX.read_text(encoding="utf-8")
    i, j = page.index(START) + len(START), page.index(END)
    new = page[:i] + "\n" + render(shorts) + "\n" + page[j:]
    if new != page:
        INDEX.write_text(new, encoding="utf-8")
        print("Startseite aktualisiert:", ", ".join(s["title"] for s in shorts))
    else:
        print("Keine Änderung.")


if __name__ == "__main__":
    main()
