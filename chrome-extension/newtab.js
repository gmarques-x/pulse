const DEFAULT_URL = "http://127.0.0.1:8765/";

async function loadTargetUrl() {
  try {
    const res = await fetch(chrome.runtime.getURL("config.json"));
    if (res.ok) {
      const data = await res.json();
      if (typeof data.url === "string" && /^http:\/\/127\.0\.0\.1:\d+\/?$/.test(data.url)) {
        return data.url;
      }
    }
  } catch {
    // Fall back to default local URL
  }
  return DEFAULT_URL;
}

async function openPulse() {
  const targetUrl = await loadTargetUrl();
  const healthUrl = new URL("api/health", targetUrl).toString();
  const panel = document.getElementById("offlinePanel");
  const targetLabel = document.getElementById("targetUrl");
  const openDirect = document.getElementById("openDirect");

  if (targetLabel) targetLabel.textContent = targetUrl;
  if (openDirect) openDirect.href = targetUrl;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1200);

  try {
    const res = await fetch(healthUrl, { cache: "no-store", signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      window.location.replace(targetUrl);
      return;
    }
  } catch {
    clearTimeout(timer);
  }

  if (panel) panel.classList.add("is-visible");
}

document.getElementById("retryBtn")?.addEventListener("click", openPulse);
openPulse();
