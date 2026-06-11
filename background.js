const PROXY_SCHEME_MAP = {
  http: 'PROXY',
  https: 'HTTPS',
  socks5: 'SOCKS5',
};

const FIREFOX_TYPE_MAP = {
  http: 'http',
  https: 'http',
  socks5: 'socks',
};

const isFirefox = typeof browser !== 'undefined' && typeof browser.proxy !== 'undefined' && typeof browser.proxy.onRequest !== 'undefined';
const api = typeof browser !== 'undefined' ? browser : chrome;

// ─── Rule Storage ───

async function getRules() {
  const { rules } = await api.storage.local.get('rules');
  return rules || [];
}

// ─── Chrome MV3: PAC Script ───

function generatePacScript(rules) {
  const enabledRules = rules.filter(r => r.enabled);
  if (enabledRules.length === 0) return null;

  const entries = enabledRules.map(r => {
    const scheme = PROXY_SCHEME_MAP[r.proxyType] || 'PROXY';
    return `    if (shExpMatch(host, "${r.sourceIP}")) return "${scheme} ${r.proxyHost}:${r.proxyPort}";`;
  });

  return `
function FindProxyForURL(url, host) {
${entries.join('\n')}
  return "DIRECT";
}`.trim();
}

async function applyProxyChrome() {
  const rules = await getRules();
  const pacScript = generatePacScript(rules);

  if (!pacScript) {
    await chrome.proxy.settings.clear({ scope: 'regular' });
    return;
  }

  await chrome.proxy.settings.set({
    value: {
      mode: 'pac_script',
      pacScript: { data: pacScript },
    },
    scope: 'regular',
  });
}

// ─── Firefox MV2: proxy.onRequest ───

let firefoxListener = null;

async function applyProxyFirefox() {
  if (firefoxListener) {
    browser.proxy.onRequest.removeListener(firefoxListener);
    firefoxListener = null;
  }

  const rules = await getRules();
  const enabledRules = rules.filter(r => r.enabled);

  if (enabledRules.length === 0) return;

  const ruleMap = {};
  for (const r of enabledRules) {
    ruleMap[r.sourceIP] = {
      type: FIREFOX_TYPE_MAP[r.proxyType] || 'http',
      host: r.proxyHost,
      port: parseInt(r.proxyPort),
    };
  }

  firefoxListener = (requestInfo) => {
    let host;
    try {
      host = new URL(requestInfo.url).hostname;
    } catch {
      return { type: 'direct' };
    }
    return ruleMap[host] || { type: 'direct' };
  };

  browser.proxy.onRequest.addListener(firefoxListener, { urls: ['<all_urls>'] });
}

// ─── Unified ───

async function applyProxy() {
  if (isFirefox) {
    await applyProxyFirefox();
  } else {
    await applyProxyChrome();
  }
}

// ─── Events ───

api.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.rules) {
    applyProxy();
  }
});

applyProxy();

api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'applyProxy') {
    applyProxy().then(() => sendResponse({ ok: true }));
    return true;
  }
});
