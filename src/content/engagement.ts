// Per-page events only. No cookies, identifiers, URLs, form data or cross-visit state.
export function observeReading(slug: string) {
  if (
    location.origin !== 'https://thejumpuniverse.com' ||
    navigator.webdriver ||
    navigator.doNotTrack === '1' ||
    ('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)
  )
    return;
  const sent = new Set<string>();
  function count(action: string) {
    if (sent.has(action)) return;
    sent.add(action);
    void fetch('/api/reading/' + slug + '/' + action, {
      method: 'POST',
      credentials: 'omit',
      keepalive: true,
      referrerPolicy: 'no-referrer',
    }).catch(() => {});
  }
  let changed = false;
  const seen = new Set<Element>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio < 0.5) continue;
        seen.add(entry.target);
        if (changed && seen.size >= 2) count('explored');
      }
    },
    { threshold: 0.5 },
  );
  document.querySelectorAll('.story-scene .paired').forEach((el) => observer.observe(el));
  const onClick = (e: Event) => {
    const el = e.target as HTMLElement;
    if (el.closest('.practice .go')) count('attempted');
    if (el.closest('#daily .tools button')) count('daily');
    if (el.closest('.challenge button')) count('prediction');
    if (el.closest('.expand-animation,.story-scene .tools button:first-child')) count('expanded');
  };
  const onInput = (e: Event) => {
    if ((e.target as Element).matches('.gravity-experience input[type=range], [data-master-parameter]')) {
      changed = true;
      count('dial');
    }
  };
  count('opened');
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  return () => {
    observer.disconnect();
    document.removeEventListener('click', onClick);
    document.removeEventListener('input', onInput);
  };
}
