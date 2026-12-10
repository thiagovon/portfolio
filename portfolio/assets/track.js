// Records one anonymous visit: page, ?ref tag, referrer and screen size.
// Location, network and time are added on the server. No cookies, no IP stored.
(function () {
  try {
    if (localStorage.getItem('pf_notrack') === '1') return; // the owner's own browser
  } catch (e) { /* storage blocked: track normally */ }

  // Moving from the intro to the portfolio is the same visit: count it once.
  try {
    if (document.referrer && new URL(document.referrer).origin === location.origin) return;
  } catch (e) { /* bad referrer: ignore */ }

  const params = new URLSearchParams(location.search);
  const payload = {
    page: location.pathname,
    ref: params.get('ref') || '',
    referrer: document.referrer || '',
    lang: navigator.language || '',
    screen: `${screen.width}x${screen.height}`,
  };

  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/track', new Blob([body], { type: 'application/json' }));
  } else {
    fetch('/api/track', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true });
  }
})();
