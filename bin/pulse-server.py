#!/usr/bin/env python3
"""Lightweight local HTTP server and live news aggregator for Pulse (127.0.0.1).

Serves the Pulse static assets from the repository root and exposes:
  - GET /api/health             -> JSON health check for install.sh and pulse-doctor
  - GET /api/theme              -> Active dotfiles theme mapping from ~/.config/pulse/theme.json
  - GET /api/live[?refresh=1]   -> Cached live RSS/Atom feeds, Lisboa weather,
                                   CISA KEV CVEs, Google Trends PT, and GitHub AI repos
"""

from __future__ import annotations

import argparse
import concurrent.futures
import email.utils
import functools
import html
import json
import os
import posixpath
import re
import signal
import sys
import threading
import time
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
from zoneinfo import ZoneInfo

LISBON_TZ = ZoneInfo("Europe/Lisbon")

ALLOWED_TOP_LEVEL = {
    "",
    "index.html",
    "styles.css",
    "app.js",
    "data.js",
    "assets",
}

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

LIVE_FEEDS: list[dict[str, str]] = [
    {"id": "bbc-world", "section": "world", "name": "BBC World", "url": "https://feeds.bbci.co.uk/news/world/rss.xml"},
    {"id": "guardian-world", "section": "world", "name": "The Guardian", "url": "https://www.theguardian.com/world/rss"},
    {"id": "publico", "section": "portugal", "name": "Público", "url": "https://feeds.feedburner.com/PublicoRSS"},
    {"id": "observador", "section": "portugal", "name": "Observador", "url": "https://observador.pt/feed/"},
    {"id": "eco-pt", "section": "portugal", "name": "ECO Economia", "url": "https://eco.sapo.pt/feed/"},
    {"id": "google-ai", "section": "ai", "name": "Google AI Blog", "url": "https://blog.google/technology/ai/rss/"},
    {"id": "ars-ai", "section": "ai", "name": "Ars Technica", "url": "https://feeds.arstechnica.com/arstechnica/technology-lab"},
    {"id": "cloudflare", "section": "networking", "name": "Cloudflare Blog", "url": "https://blog.cloudflare.com/rss/"},
    {"id": "apnic", "section": "networking", "name": "APNIC Blog", "url": "https://blog.apnic.net/feed/"},
    {"id": "krebs", "section": "cybersecurity", "name": "Krebs on Security", "url": "https://krebsonsecurity.com/feed/"},
    {"id": "thehackernews", "section": "cybersecurity", "name": "The Hacker News", "url": "https://feeds.feedburner.com/TheHackersNews"},
    {"id": "tomshardware", "section": "gadgets", "name": "Tom's Hardware", "url": "https://www.tomshardware.com/feeds/all"},
    {"id": "rpi-news", "section": "hardware", "name": "Raspberry Pi News", "url": "https://www.raspberrypi.com/news/feed/"},
    {"id": "hackaday", "section": "hardware", "name": "Hackaday", "url": "https://hackaday.com/blog/feed/"},
    {"id": "3dpi", "section": "printing3d", "name": "3D Printing Industry", "url": "https://3dprintingindustry.com/feed/"},
    {"id": "prusa-blog", "section": "printing3d", "name": "Prusa Blog", "url": "https://blog.prusa3d.com/feed/"},
    {"id": "canary-media", "section": "greentech", "name": "Canary Media", "url": "https://www.canarymedia.com/rss.rss"},
    {"id": "electrek", "section": "greentech", "name": "Electrek", "url": "https://electrek.co/feed/"},
    {
        "id": "pt-events",
        "section": "social-pt",
        "name": "Eventos PT",
        "url": "https://news.google.com/rss/search?q=(Lisboa+OR+Porto)+(concerto+OR+exposi%C3%A7%C3%A3o+OR+festival+OR+fim-de-semana)&hl=pt-PT&gl=PT&ceid=PT:pt-150",
    },
    {"id": "pumpkin-pt", "section": "kids-pt", "name": "Pumpkin.pt", "url": "https://pumpkin.pt/feed/"},
    {
        "id": "benfica-news",
        "section": "benfica",
        "name": "SL Benfica Live",
        "url": "https://news.google.com/rss/search?q=%22SL+Benfica%22+OR+Benfica&hl=pt-PT&gl=PT&ceid=PT:pt-150",
    },
    {"id": "maisfutebol", "section": "sports", "name": "Maisfutebol", "url": "https://maisfutebol.iol.pt/rss"},
]

WMO_WEATHER_CODES: dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Rime fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Dense drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    71: "Light snow",
    80: "Rain showers",
    81: "Showers",
    82: "Heavy showers",
    95: "Thunderstorm",
}

TAG_RE = re.compile(r"<[^>]+>")
IMG_SRC_RE = re.compile(r'<img[^>]+src=["\'](https?://[^"\']+)["\']', re.IGNORECASE)
WS_RE = re.compile(r"\s+")
POST_FOOTER_RE = re.compile(r"\s*The post .+ appeared first on .+\.?$", re.IGNORECASE)
ATOM_NS = "{http://www.w3.org/2005/Atom}"
MEDIA_NS = "{http://search.yahoo.com/mrss/}"
HT_NS = "{https://trends.google.com/trending/rss}"


def theme_config_path() -> Path:
    config_home = Path(os.environ.get("XDG_CONFIG_HOME", str(Path.home() / ".config")))
    return config_home / "pulse" / "theme.json"


def cache_file_path() -> Path:
    state_home = Path(os.environ.get("XDG_STATE_HOME", str(Path.home() / ".local" / "state")))
    return state_home / "pulse" / "live-cache.json"


def clean_text(raw: str | None, max_len: int = 190) -> str:
    if not raw:
        return ""
    text = html.unescape(raw)
    text = TAG_RE.sub(" ", text)
    text = html.unescape(text)
    text = POST_FOOTER_RE.sub("", text)
    text = WS_RE.sub(" ", text).strip()
    if len(text) > max_len:
        text = text[: max_len - 1].rsplit(" ", 1)[0].rstrip(".,;:") + "…"
    return text


def parse_timestamp_ms(raw: str | None) -> int:
    if not raw:
        return int(time.time() * 1000)
    raw = raw.strip()
    try:
        dt = email.utils.parsedate_to_datetime(raw)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return int(dt.timestamp() * 1000)
    except Exception:
        pass
    try:
        iso = raw[:-1] + "+00:00" if raw.endswith("Z") else raw
        dt = datetime.fromisoformat(iso)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return int(dt.timestamp() * 1000)
    except Exception:
        return int(time.time() * 1000)


def fetch_bytes(url: str, timeout: float = 8.0, max_bytes: int = 3_000_000) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/rss+xml, application/atom+xml, application/xml, application/json, text/xml, */*",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read(max_bytes)


def extract_image(node: ET.Element, raw_html: str) -> str | None:
    for tag in (f"{MEDIA_NS}content", f"{MEDIA_NS}thumbnail", "enclosure"):
        el = node.find(tag)
        if el is not None:
            url = el.attrib.get("url", "")
            if url.startswith(("https://", "http://")):
                mime = el.attrib.get("type", "")
                if not mime or mime.startswith("image/"):
                    return url
    match = IMG_SRC_RE.search(raw_html or "")
    if match:
        return match.group(1)
    return None


def parse_feed_items(raw: bytes, feed_name: str, limit: int = 6) -> list[dict[str, object]]:
    cleaned = raw.lstrip()
    root = ET.fromstring(cleaned)
    items: list[dict[str, object]] = []

    rss_items = root.findall(".//item")
    if rss_items:
        for node in rss_items[:limit]:
            title = clean_text(node.findtext("title"), max_len=140)
            link = (node.findtext("link") or "").strip()
            raw_desc = node.findtext("description") or node.findtext("{http://purl.org/rss/1.0/modules/content/}encoded") or ""
            summary = clean_text(raw_desc, max_len=185)
            pub_raw = node.findtext("pubDate") or node.findtext("{http://purl.org/dc/elements/1.1/}date")
            source_el = node.find("source")
            source_name = clean_text(source_el.text, max_len=40) if (source_el is not None and source_el.text) else feed_name
            if not title:
                continue
            # Strip duplicate trailing " - Source" from Google News titles
            if source_el is not None and source_el.text and title.endswith(f" - {source_el.text.strip()}"):
                title = title[: -(len(source_el.text.strip()) + 3)].strip()
            if summary == title:
                summary = ""
            items.append(
                {
                    "title": title,
                    "summary": summary,
                    "source": source_name or feed_name,
                    "publishedAt": parse_timestamp_ms(pub_raw),
                    "url": link if link.startswith(("https://", "http://")) else "",
                    "image": extract_image(node, raw_desc),
                }
            )
        return items

    atom_entries = root.findall(f".//{ATOM_NS}entry")
    for node in atom_entries[:limit]:
        title = clean_text(node.findtext(f"{ATOM_NS}title"), max_len=140)
        link = ""
        for link_el in node.findall(f"{ATOM_NS}link"):
            rel = link_el.attrib.get("rel", "alternate")
            href = link_el.attrib.get("href", "")
            if rel == "alternate" and href.startswith(("https://", "http://")):
                link = href
                break
            if not link and href.startswith(("https://", "http://")):
                link = href
        raw_desc = node.findtext(f"{ATOM_NS}summary") or node.findtext(f"{ATOM_NS}content") or ""
        summary = clean_text(raw_desc, max_len=185)
        pub_raw = node.findtext(f"{ATOM_NS}published") or node.findtext(f"{ATOM_NS}updated")
        if not title:
            continue
        items.append(
            {
                "title": title,
                "summary": summary,
                "source": feed_name,
                "publishedAt": parse_timestamp_ms(pub_raw),
                "url": link,
                "image": extract_image(node, raw_desc),
            }
        )
    return items


def fetch_single_feed(feed: dict[str, str]) -> tuple[str, list[dict[str, object]] | None]:
    try:
        raw = fetch_bytes(feed["url"], timeout=8.0)
        items = parse_feed_items(raw, feed["name"], limit=6)
        return feed["id"], items
    except Exception:
        return feed["id"], None


def fetch_weather() -> dict[str, object] | None:
    url = (
        "https://api.open-meteo.com/v1/forecast"
        "?latitude=38.7223&longitude=-9.1393"
        "&current=temperature_2m,weather_code,wind_speed_10m"
        "&daily=temperature_2m_max,temperature_2m_min"
        "&timezone=Europe%2FLisbon"
    )
    try:
        data = json.loads(fetch_bytes(url, timeout=6.0))
        cur = data.get("current", {})
        daily = data.get("daily", {})
        code = int(cur.get("weather_code", 2))
        temp_c = round(float(cur.get("temperature_2m", 15)))
        wind = round(float(cur.get("wind_speed_10m", 10)))
        highs = daily.get("temperature_2m_max") or [temp_c + 2]
        lows = daily.get("temperature_2m_min") or [temp_c - 3]
        return {
            "tempC": temp_c,
            "condition": WMO_WEATHER_CODES.get(code, "Partly cloudy"),
            "highC": round(float(highs[0])),
            "lowC": round(float(lows[0])),
            "windKmh": wind,
        }
    except Exception:
        return None


def fetch_google_trends_pt() -> list[dict[str, object]] | None:
    try:
        raw = fetch_bytes("https://trends.google.com/trending/rss?geo=PT", timeout=6.0)
        root = ET.fromstring(raw.lstrip())
        out: list[dict[str, object]] = []
        for idx, node in enumerate(root.findall(".//item")[:6]):
            topic = clean_text(node.findtext("title"), max_len=64)
            traffic = clean_text(node.findtext(f"{HT_NS}approx_traffic"), max_len=24) or "Trending"
            news = node.find(f"{HT_NS}news_item")
            context = ""
            url = f"https://trends.google.com/trending?geo=PT"
            if news is not None:
                context = clean_text(news.findtext(f"{HT_NS}news_item_title"), max_len=140)
                nurl = (news.findtext(f"{HT_NS}news_item_url") or "").strip()
                if nurl.startswith(("https://", "http://")):
                    url = nurl
            if not context:
                context = "Trending search topic across Portugal right now."
            if not topic:
                continue
            out.append(
                {
                    "platform": "x" if idx % 2 == 0 else "instagram",
                    "region": "Portugal · Google Trends",
                    "topic": topic,
                    "volume": f"{traffic} searches",
                    "context": context,
                    "url": url,
                }
            )
        return out if out else None
    except Exception:
        return None


def fetch_github_ai_repos() -> list[dict[str, object]] | None:
    since = (datetime.now(timezone.utc) - timedelta(days=30)).strftime("%Y-%m-%d")
    url = (
        f"https://api.github.com/search/repositories"
        f"?q=topic:ai+pushed:>{since}&sort=stars&order=desc&per_page=4"
    )
    try:
        data = json.loads(fetch_bytes(url, timeout=7.0))
        items = data.get("items") or []
        out: list[dict[str, object]] = []
        for repo in items[:4]:
            stars = int(repo.get("stargazers_count", 0))
            stars_label = f"{stars / 1000:.1f}k ★" if stars >= 1000 else f"{stars} ★"
            lang = repo.get("language") or "AI repo"
            out.append(
                {
                    "name": repo.get("full_name", "unknown/repo"),
                    "kind": lang,
                    "metric": stars_label,
                    "summary": clean_text(repo.get("description") or "Active AI open-source repository.", max_len=160),
                    "url": repo.get("html_url", "https://github.com/trending"),
                }
            )
        return out if out else None
    except Exception:
        return None


def format_lisbon_kickoff(iso_str: str | None) -> tuple[str, str]:
    if not iso_str:
        return "TBD", "TBD"
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00")).astimezone(LISBON_TZ)
        tz_abbr = dt.tzname() or "WET"
        day_label = dt.strftime("%a %-d %b · %H:%M") + f" {tz_abbr}"
        short_time = dt.strftime("%H:%M") if dt.date() == datetime.now(LISBON_TZ).date() else dt.strftime("%-d %b")
        return day_label, short_time
    except Exception:
        return iso_str[:16], "TBD"


def normalize_club_name(name: str) -> str:
    cleaned = (name or "").strip()
    if cleaned.lower() == "benfica":
        return "SL Benfica"
    return cleaned


def fetch_benfica_match_center() -> dict[str, object] | None:
    """Fetch live Liga Portugal standings + SL Benfica next fixture & last result from ESPN."""
    standings_url = "https://site.web.api.espn.com/apis/v2/sports/soccer/por.1/standings"
    results_url = "https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/1929/schedule"
    fixtures_url = "https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/1929/schedule?fixture=true"

    standings: list[dict[str, object]] = []
    benfica_row: dict[str, object] | None = None
    last_match: dict[str, object] | None = None
    next_match: dict[str, object] | None = None

    try:
        st_data = json.loads(fetch_bytes(standings_url, timeout=7.0))
        entries = (st_data.get("children") or [{}])[0].get("standings", {}).get("entries") or []
        for entry in entries:
            team = entry.get("team", {})
            tid = str(team.get("id", ""))
            cname = normalize_club_name(team.get("displayName", ""))
            stats = {s.get("name"): s.get("displayValue") for s in entry.get("stats", [])}
            pos = int(float(stats.get("rank") or 0))
            played = int(float(stats.get("gamesPlayed") or 0))
            pts = int(float(stats.get("points") or 0))
            gd = str(stats.get("pointDifferential") or "0")
            is_slb = tid == "1929" or "benfica" in cname.lower()
            row = {
                "pos": pos,
                "club": cname,
                "played": played,
                "pts": pts,
                "gd": gd,
                "highlight": is_slb,
            }
            if is_slb:
                benfica_row = row
            if len(standings) < 4:
                standings.append(row)
        if benfica_row and not any(r.get("highlight") for r in standings):
            standings.append(benfica_row)
    except Exception:
        pass

    try:
        res_data = json.loads(fetch_bytes(results_url, timeout=7.0))
        for ev in res_data.get("events") or []:
            comp = (ev.get("competitions") or [{}])[0]
            state_name = comp.get("status", {}).get("type", {}).get("name", "")
            if state_name not in ("STATUS_FULL_TIME", "STATUS_FINAL_AET", "STATUS_FINAL_PEN"):
                continue
            competitors = comp.get("competitors") or []
            home_c = next((c for c in competitors if c.get("homeAway") == "home"), None)
            away_c = next((c for c in competitors if c.get("homeAway") == "away"), None)
            if not home_c or not away_c:
                continue
            home_name = normalize_club_name(home_c.get("team", {}).get("displayName", ""))
            away_name = normalize_club_name(away_c.get("team", {}).get("displayName", ""))
            h_score = home_c.get("score", {}).get("displayValue", "0")
            a_score = away_c.get("score", {}).get("displayValue", "0")
            venue = comp.get("venue", {}).get("fullName", "")
            league_name = ev.get("league", {}).get("name") or "Liga Portugal"
            when_label, _ = format_lisbon_kickoff(ev.get("date"))
            last_match = {
                "competition": league_name,
                "home": home_name,
                "away": away_name,
                "score": f"{h_score} - {a_score}",
                "venue": venue or "Portugal",
                "note": f"Full time · {when_label}" + (f" · {venue}" if venue else ""),
            }
            break
    except Exception:
        pass

    try:
        fix_data = json.loads(fetch_bytes(fixtures_url, timeout=7.0))
        now_utc = datetime.now(timezone.utc)
        candidates = []
        for ev in fix_data.get("events") or []:
            iso = ev.get("date")
            if not iso:
                continue
            try:
                dt = datetime.fromisoformat(iso.replace("Z", "+00:00"))
            except Exception:
                continue
            comp = (ev.get("competitions") or [{}])[0]
            state_name = comp.get("status", {}).get("type", {}).get("name", "")
            if state_name in ("STATUS_FULL_TIME", "STATUS_FINAL_AET", "STATUS_FINAL_PEN"):
                continue
            if dt >= now_utc - timedelta(hours=3):
                candidates.append((dt, ev, comp))
        candidates.sort(key=lambda x: x[0])
        if candidates:
            dt, ev, comp = candidates[0]
            competitors = comp.get("competitors") or []
            home_c = next((c for c in competitors if c.get("homeAway") == "home"), None)
            away_c = next((c for c in competitors if c.get("homeAway") == "away"), None)
            home_name = normalize_club_name(home_c.get("team", {}).get("displayName", "")) if home_c else "SL Benfica"
            away_name = normalize_club_name(away_c.get("team", {}).get("displayName", "")) if away_c else ""
            opponent = away_name if "benfica" in home_name.lower() else home_name
            venue = comp.get("venue", {}).get("fullName", "") or "TBD"
            league_name = ev.get("league", {}).get("name") or "Liga Portugal"
            kickoff, short_time = format_lisbon_kickoff(ev.get("date"))
            status_desc = comp.get("status", {}).get("type", {}).get("shortDetail") or ""
            is_today = dt.astimezone(LISBON_TZ).date() == datetime.now(LISBON_TZ).date()
            next_match = {
                "competition": league_name,
                "fixture": f"{home_name} vs {away_name}" if away_name else ev.get("name", "SL Benfica"),
                "opponent": opponent,
                "kickoff": kickoff,
                "shortTime": short_time,
                "isToday": is_today,
                "venue": venue,
                "broadcast": status_desc if ("'" in status_desc or "HT" in status_desc) else ("BTV / Sport TV" if "Estádio da Luz" in venue else "Sport TV / DAZN PT"),
            }
    except Exception:
        pass

    if not standings and not last_match and not next_match:
        return None
    return {
        "standings": standings,
        "lastMatch": last_match,
        "nextMatch": next_match,
        "benficaRank": benfica_row,
    }


def fetch_cisa_kev() -> list[dict[str, object]] | None:
    url = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
    try:
        data = json.loads(fetch_bytes(url, timeout=8.0, max_bytes=4_000_000))
        vulns = data.get("vulnerabilities") or []
        latest = sorted(vulns, key=lambda v: v.get("dateAdded", ""), reverse=True)[:5]
        out: list[dict[str, object]] = []
        for v in latest:
            cve_id = v.get("cveID", "")
            vendor = clean_text(v.get("vendorProject", ""), max_len=36)
            product = clean_text(v.get("product", ""), max_len=44)
            ransomware = v.get("knownRansomwareCampaignUse", "") == "Known"
            date_added = v.get("dateAdded", "")
            out.append(
                {
                    "cve": cve_id,
                    "product": f"{vendor} {product}".strip() or cve_id,
                    "severity": "Critical" if ransomware else "High",
                    "status": f"CISA KEV · {date_added}",
                }
            )
        return out if out else None
    except Exception:
        return None


class LiveAggregator:
    def __init__(self, refresh_interval: int = 300, verbose: bool = False) -> None:
        self.refresh_interval = max(60, refresh_interval)
        self.verbose = verbose
        self._lock = threading.Lock()
        self._refresh_lock = threading.Lock()
        self._snapshot: dict[str, object] = {}
        self._last_refresh_monotonic = 0.0
        self._stop_event = threading.Event()
        self._load_disk_cache()

    def _load_disk_cache(self) -> None:
        path = cache_file_path()
        if not path.is_file():
            return
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and "feeds" in data:
                with self._lock:
                    self._snapshot = data
        except (OSError, json.JSONDecodeError):
            pass

    def _save_disk_cache(self, snapshot: dict[str, object]) -> None:
        path = cache_file_path()
        try:
            path.parent.mkdir(parents=True, exist_ok=True)
            tmp = path.with_suffix(".json.tmp")
            tmp.write_text(json.dumps(snapshot, separators=(",", ":")) + "\n", encoding="utf-8")
            tmp.replace(path)
        except OSError:
            pass

    def refresh_now(self, force: bool = False) -> dict[str, object]:
        with self._refresh_lock:
            now_mono = time.monotonic()
            with self._lock:
                has_data = bool(self._snapshot)
                existing = dict(self._snapshot)
            if has_data and not force and (now_mono - self._last_refresh_monotonic) < self.refresh_interval:
                return existing
            if has_data and force and (now_mono - self._last_refresh_monotonic) < 15.0:
                return existing

            started = time.monotonic()
            feeds_out: dict[str, list[dict[str, object]]] = {}
            old_feeds = existing.get("feeds", {}) if isinstance(existing.get("feeds"), dict) else {}

            with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
                feed_futures = [pool.submit(fetch_single_feed, f) for f in LIVE_FEEDS]
                weather_fut = pool.submit(fetch_weather)
                trends_fut = pool.submit(fetch_google_trends_pt)
                repos_fut = pool.submit(fetch_github_ai_repos)
                cves_fut = pool.submit(fetch_cisa_kev)
                benfica_fut = pool.submit(fetch_benfica_match_center)

                feeds_ok = 0
                for fut in feed_futures:
                    fid, items = fut.result()
                    if items:
                        feeds_out[fid] = items
                        feeds_ok += 1
                    elif fid in old_feeds:
                        feeds_out[fid] = old_feeds[fid]

                weather = weather_fut.result() or existing.get("weather")
                trends = trends_fut.result() or existing.get("trends")
                repos = repos_fut.result() or existing.get("githubRepos")
                cves = cves_fut.result() or existing.get("cves")
                benfica_match = benfica_fut.result() or existing.get("benficaMatch")

            duration_ms = int((time.monotonic() - started) * 1000)
            snapshot: dict[str, object] = {
                "feeds": feeds_out,
                "weather": weather,
                "trends": trends,
                "githubRepos": repos,
                "cves": cves,
                "benficaMatch": benfica_match,
                "meta": {
                    "fetchedAt": int(time.time() * 1000),
                    "feedsOk": feeds_ok,
                    "feedsTotal": len(LIVE_FEEDS),
                    "durationMs": duration_ms,
                },
            }

            with self._lock:
                self._snapshot = snapshot
                self._last_refresh_monotonic = time.monotonic()
            self._save_disk_cache(snapshot)

            if self.verbose:
                print(
                    f"pulse-live refreshed: {feeds_ok}/{len(LIVE_FEEDS)} feeds in {duration_ms}ms",
                    flush=True,
                )
            return snapshot

    def get_snapshot(self, force_refresh: bool = False) -> dict[str, object]:
        if force_refresh:
            return self.refresh_now(force=True)
        with self._lock:
            if self._snapshot:
                return dict(self._snapshot)
        return self.refresh_now(force=False)

    def start_background_loop(self) -> threading.Thread:
        def _loop() -> None:
            self.refresh_now(force=False)
            while not self._stop_event.wait(self.refresh_interval):
                self.refresh_now(force=False)

        thread = threading.Thread(target=_loop, name="pulse-live-refresh", daemon=True)
        thread.start()
        return thread

    def stop(self) -> None:
        self._stop_event.set()


class PulseHTTPRequestHandler(SimpleHTTPRequestHandler):
    server_version = "PulseHTTP/1.1"
    verbose = False
    port_number = 8765
    aggregator: LiveAggregator | None = None

    def log_message(self, format: str, *args: object) -> None:
        if self.verbose:
            super().log_message(format, *args)

    def _send_json(
        self,
        payload: dict[str, object],
        status: int = HTTPStatus.OK,
        allow_extension_cors: bool = False,
    ) -> None:
        body = (json.dumps(payload, separators=(",", ":")) + "\n").encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if allow_extension_cors:
            origin = self.headers.get("Origin", "")
            if origin.startswith(("chrome-extension://", "http://127.0.0.1:", "http://localhost:")):
                self.send_header("Access-Control-Allow-Origin", origin)
                self.send_header("Vary", "Origin")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _is_allowed_path(self, raw_path: str) -> bool:
        path = posixpath.normpath(unquote(urlsplit(raw_path).path))
        parts = [p for p in path.split("/") if p]
        if any(p.startswith(".") or p == ".." for p in parts):
            return False
        if not parts:
            return True
        return parts[0] in ALLOWED_TOP_LEVEL

    def _handle_api(self) -> bool:
        parsed = urlsplit(self.path)
        route = parsed.path
        if route == "/api/health":
            meta = {}
            if self.aggregator is not None:
                snap = self.aggregator._snapshot
                if isinstance(snap, dict) and isinstance(snap.get("meta"), dict):
                    meta = snap["meta"]
            self._send_json(
                {
                    "ok": True,
                    "service": "pulse",
                    "port": self.port_number,
                    "live": meta,
                },
                allow_extension_cors=True,
            )
            return True
        if route == "/api/theme":
            path = theme_config_path()
            if path.is_file():
                try:
                    data = json.loads(path.read_text(encoding="utf-8"))
                    if isinstance(data, dict):
                        self._send_json(data)
                        return True
                except (OSError, json.JSONDecodeError):
                    pass
            self._send_json({"theme": None})
            return True
        if route == "/api/live":
            if self.aggregator is None:
                self._send_json({"feeds": {}, "meta": {"feedsOk": 0, "feedsTotal": 0}})
                return True
            qs = parse_qs(parsed.query)
            force = qs.get("refresh", ["0"])[0] in ("1", "true", "yes")
            snapshot = self.aggregator.get_snapshot(force_refresh=force)
            self._send_json(snapshot)
            return True
        return False

    def list_directory(self, path: str | os.PathLike[str]) -> None:
        self.send_error(HTTPStatus.NOT_FOUND, "Not found")
        return None

    def do_GET(self) -> None:
        if self._handle_api():
            return
        if not self._is_allowed_path(self.path):
            self.send_error(HTTPStatus.NOT_FOUND, "Not found")
            return
        super().do_GET()

    def do_HEAD(self) -> None:
        if self._handle_api():
            return
        if not self._is_allowed_path(self.path):
            self.send_error(HTTPStatus.NOT_FOUND, "Not found")
            return
        super().do_HEAD()

    def end_headers(self) -> None:
        route = urlsplit(self.path).path
        if not route.startswith("/api/"):
            if route.startswith("/assets/"):
                self.send_header("Cache-Control", "public, max-age=3600")
            else:
                self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Serve Pulse locally on 127.0.0.1")
    parser.add_argument(
        "--host",
        default=os.environ.get("PULSE_HOST", "127.0.0.1"),
        help="Bind host (default: 127.0.0.1)",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=int(os.environ.get("PULSE_PORT", "8765")),
        help="Bind port (default: 8765)",
    )
    parser.add_argument(
        "--directory",
        default=str(Path(__file__).resolve().parent.parent),
        help="Pulse root directory to serve",
    )
    parser.add_argument(
        "--refresh-seconds",
        type=int,
        default=int(os.environ.get("PULSE_REFRESH_SECONDS", "300")),
        help="Background live feed refresh interval in seconds (default: 300)",
    )
    parser.add_argument("--no-live", action="store_true", help="Disable background live feed polling")
    parser.add_argument("--verbose", action="store_true", help="Log every HTTP request and refresh")
    args = parser.parse_args(argv)

    root = Path(args.directory).resolve()
    if not (root / "index.html").is_file():
        print(f"pulse-server: index.html not found in {root}", file=sys.stderr)
        return 1

    aggregator = LiveAggregator(refresh_interval=args.refresh_seconds, verbose=args.verbose)
    if not args.no_live:
        aggregator.start_background_loop()

    handler_cls = type(
        "ConfiguredPulseHandler",
        (PulseHTTPRequestHandler,),
        {"verbose": args.verbose, "port_number": args.port, "aggregator": aggregator},
    )
    handler = functools.partial(handler_cls, directory=str(root))
    server = ReusableThreadingHTTPServer((args.host, args.port), handler)

    def _shutdown(_signum: int, _frame: object) -> None:
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, _shutdown)
    signal.signal(signal.SIGINT, _shutdown)

    if args.verbose:
        print(f"pulse-server listening on http://{args.host}:{args.port} ({root})", flush=True)

    try:
        server.serve_forever(poll_interval=0.5)
    except KeyboardInterrupt:
        pass
    finally:
        aggregator.stop()
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
