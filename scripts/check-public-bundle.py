"""Validate and identify an isolated public release candidate."""

import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit
import subprocess

ROOT = Path("dist-public")
PAGES = {"index.html", "articles/gravity/index.html", "404.html"}
CONFIG = {"_headers"}
IMAGES = {f"gravity/{name}.webp" for name in
          ("shot", "coffee", "swing", "step", "bike", "scale", "spring", "jump", "tap", "door")}


def inventory():
    files = sorted(path for path in ROOT.rglob("*") if path.is_file())
    names = {path.relative_to(ROOT).as_posix() for path in files}
    assert {name for name in names if name.endswith(".html")} == PAGES, "Unexpected public routes"
    assert IMAGES <= names, "Missing article artwork"
    assert CONFIG <= names, "Missing public response policy"
    assert (ROOT / "_headers").read_text() == "/*\n  Cache-Control: public, max-age=0, must-revalidate, no-transform\n"
    for name in names:
        assert name in PAGES | IMAGES | CONFIG or (
            name.startswith("_astro/") and name.endswith((".js", ".css"))
            and "GravityLab." not in name
        ), f"Unexpected public asset: {name}"
    for name in PAGES - {"404.html"}:
        page = (ROOT / name).read_text()
        assert 'name="robots" content="noindex"' not in page
        assert 'rel="canonical"' in page
        assert "/lab/" not in page and "workers.dev" not in page
    return [{"path": path.relative_to(ROOT).as_posix(),
             "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}
            for path in files]


def fetch(url):
    result = subprocess.run(
        ["curl", "--silent", "--show-error", "--max-time", "15", "--output", "-",
         "--write-out", "\n%{http_code}", url],
        check=True, capture_output=True,
    )
    body, status = result.stdout.rsplit(b"\n", 1)
    return int(status), body


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", help="Read-only post-release check of exact candidate bytes")
    args = parser.parse_args()
    files = inventory()
    digest = hashlib.sha256(json.dumps(files, sort_keys=True).encode()).hexdigest()
    print(f"Public artifact SHA-256: {digest}")
    print(json.dumps(files, indent=2))
    if args.base:
        base = args.base.rstrip("/")
        parsed = urlsplit(base)
        assert parsed.scheme == "https" and parsed.hostname in (
            "thejumpuniverse.com", "thejumpuniverse.pages.dev"
        ), "Unexpected production host"
        for entry in files:
            if entry["path"] in CONFIG:
                continue  # Wrangler consumes this configuration; it is not a served asset.
            route = "/__public-release-missing-page__" if entry["path"] == "404.html" else "/" + entry["path"]
            if route.endswith("index.html"):
                route = route.removesuffix("index.html")
            status, body = fetch(base + route)
            expected_status = 404 if entry["path"] == "404.html" else 200
            assert status == expected_status, f"{route}: HTTP {status}"
            assert hashlib.sha256(body).hexdigest() == entry["sha256"], f"Content mismatch: {route}"
        status, _ = fetch(base + "/lab/gravity/")
        assert status in (404, 410), "Private lab route is available"
        status, _ = fetch(base + "/_headers")
        assert status == 404, "Response configuration must not be served"
        headers = subprocess.check_output(["curl", "--silent", "--show-error", "--head", "--max-time", "15", base + "/"], text=True)
        assert any(line.lower().startswith("cache-control:") and "no-transform" in line.lower()
                   for line in headers.splitlines()), "Public response transformation is not disabled"
        print(f"{base}: exact candidate bytes and private-route exclusion verified")


if __name__ == "__main__":
    main()
