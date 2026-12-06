"""Run read-only checks against the public Cloudflare Pages site."""

import argparse
from html.parser import HTMLParser
import subprocess

HOSTS = ("https://thejumpuniverse.com", "https://thejumpuniverse.pages.dev")
REVIEW_PATHS = ("/lab/gravity/", "/articles/gravity/")
BASELINE_TITLE = "The Jump Universe — Sky events, and when to look up"


class PageTitle(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_title = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag == "title":
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.parts.append(data)


def fetch(url):
    response = subprocess.run(
        ["curl", "--silent", "--show-error", "--max-time", "15",
         "--write-out", "\n%{http_code}", url],
        check=True, capture_output=True,
    )
    body, status = response.stdout.rsplit(b"\n", 1)
    return int(status), body


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--expected-title", default=BASELINE_TITLE)
    args = parser.parse_args()
    for host in HOSTS:
        status, homepage = fetch(host + "/")
        title = PageTitle()
        title.feed(homepage.decode("utf-8", errors="replace"))
        if status != 200 or "".join(title.parts).strip() != args.expected_title:
            raise SystemExit(f"{host}/: unexpected public homepage (HTTP {status})")
        for path in REVIEW_PATHS:
            status, content = fetch(host + path)
            if status not in (404, 410) and (status != 200 or content != homepage):
                raise SystemExit(f"{host}{path}: separate content at a private review path")
        print(f"{host}/: expected public homepage and no distinct review pages")


if __name__ == "__main__":
    main()
