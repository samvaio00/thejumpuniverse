"""Validate the review bundle or check its URLs without signing in."""

import argparse
import re
import subprocess
from pathlib import Path
from urllib.parse import quote, urlsplit

DIST = Path("dist")
HOST = "https://jump-gravity-review.samvaio.workers.dev"
ACCESS_HOST = "zoho-pricelist.cloudflareaccess.com"
EMAIL_PAGES = {"/newsletter/confirm/", "/newsletter/unsubscribe/"}
REQUIRED = ("index.html", "lab/gravity/index.html", "articles/gravity/index.html")


def check_gate(path):
    result = subprocess.run(
        ["curl", "--silent", "--show-error", "--max-time", "15", "--output", "/dev/null",
         "--write-out", "%{http_code} %{redirect_url}", HOST + quote(path)],
        check=True, capture_output=True, text=True,
    )
    status, redirect = result.stdout.split(" ", 1)
    location = urlsplit(redirect)
    if (
        status not in ("302", "303", "307", "308")
        or location.scheme != "https"
        or location.hostname != ACCESS_HOST
        or location.path != "/cdn-cgi/access/login/" + urlsplit(HOST).hostname
    ):
        raise SystemExit(f"{path}: unexpected response from Cloudflare Access ({status})")
    print(f"{path}: Cloudflare Access sign-in required")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("bundle", "before", "after"))
    mode = parser.parse_args().mode
    assets = sorted(path.relative_to(DIST).as_posix() for path in DIST.rglob("*") if path.is_file())
    index = (DIST / "index.html").read_text()
    for path in REQUIRED:
        if path not in assets or (DIST / path).stat().st_size == 0:
            raise SystemExit(f"Missing review page: {path}")
    pages = ["/" + path.removesuffix("index.html") for path in assets if path.endswith("/index.html")]
    for path in pages:
        if path not in EMAIL_PAGES and f'href="{path}"' not in index:
            raise SystemExit(f"Missing review index link: {path}")
    for page in [path for path in assets if path.endswith(".html")]:
        contents = (DIST / page).read_text()
        refs = re.findall(r'["\x27](/(?:_astro|gravity|sound|tools)/[^"\x27\s]+)["\x27]', contents)
        if page in ("lab/gravity/index.html", "articles/gravity/index.html") and not any(ref.startswith("/_astro/") for ref in refs):
            raise SystemExit(f"Missing compiled app reference: {page}")
        for ref in refs:
            if ref.lstrip("/") not in assets:
                raise SystemExit(f"Missing bundled asset from {page}: {ref}")
    print(f"Bundle includes {len(pages) + 1} review pages and {len(assets)} total files")
    if mode != "bundle":
        paths = ["/", *pages]
        if mode == "after":
            paths.extend("/" + path for path in assets)
        for path in paths:
            check_gate(path)


if __name__ == "__main__":
    main()
