(() => {
  const root = document.documentElement;
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const theme = document.getElementById('theme');
  const consoleOrigin = 'https://api.antl.net';
  const themeStorageKey = 'antlab-product-theme';
  const code = document.getElementById('example-code');
  const panel = document.getElementById('example-panel');
  const model = document.getElementById('model-id');
  const tabs = [...document.querySelectorAll('[data-language]')];
  let language = 'python';

  if (window.parent !== window && document.referrer) {
    try {
      const referrerOrigin = new URL(document.referrer).origin;
      const ancestorIsNewApi = Array.from(location.ancestorOrigins || []).includes(consoleOrigin);
      let verifiedHost = ancestorIsNewApi || referrerOrigin === consoleOrigin;
      try {
        if (referrerOrigin === location.origin && sessionStorage.getItem('antlab-embedded-host') === consoleOrigin) verifiedHost = true;
        if (verifiedHost) sessionStorage.setItem('antlab-embedded-host', consoleOrigin);
      } catch {
        // Referrer and ancestor checks still work when frame storage is unavailable.
      }
      if (verifiedHost) {
        root.classList.add('hosted-in-new-api');
        document.querySelectorAll('a[href]').forEach(link => {
          if (link.origin === consoleOrigin) link.target = '_top';
        });
      }
    } catch {
      // Ignore malformed or restricted referrer values in sandboxed frames.
    }
  }

  function setTheme(dark) {
    root.classList.toggle('dark', dark);
    theme.setAttribute('aria-label', dark ? '切换浅色主题' : '切换深色主题');
    theme.dataset.theme = dark ? 'dark' : 'light';
  }
  let dark = true;
  try {
    dark = localStorage.getItem(themeStorageKey) !== 'light';
  } catch {
    // Default to deep-space dark theme when browser storage is unavailable.
  }
  setTheme(dark);
  theme.addEventListener('click', () => {
    const next = !root.classList.contains('dark');
    root.classList.add('theme-switching');
    setTheme(next);
    void root.offsetHeight;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove('theme-switching'));
    });
    try {
      localStorage.setItem(themeStorageKey, next ? 'dark' : 'light');
    } catch {}
  });

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  }
  menu.addEventListener('click', event => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open && event.detail === 0) nav.querySelector('a').focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) && (!nav.contains(event.target) || event.target.closest('a'))) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  matchMedia('(min-width: 651px)').addEventListener('change', event => {
    if (event.matches) setMenu(false);
  });

  const copyTimers = new WeakMap();
  const copyButtons = [...document.querySelectorAll('[data-copy-target]')];
  function resetCopy(button) {
    clearTimeout(copyTimers.get(button));
    button.classList.remove('is-copied');
    button.querySelector('[data-copy-label]').textContent = button.dataset.originalLabel;
  }
  copyButtons.forEach(button => {
    const label = button.querySelector('[data-copy-label]');
    button.dataset.originalLabel = label.textContent;
    label.setAttribute('aria-live', 'polite');
    button.addEventListener('click', async () => {
      const target = document.getElementById(button.dataset.copyTarget);
      const editable = target instanceof HTMLTextAreaElement;
      try {
        await navigator.clipboard.writeText(editable ? target.value : target.textContent);
        label.textContent = '已复制';
        button.classList.add('is-copied');
      } catch {
        if (editable) {
          target.focus();
          target.select();
        } else {
          const range = document.createRange();
          range.selectNodeContents(target);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
        label.textContent = '请手动复制';
        button.classList.remove('is-copied');
      }
      const status = document.getElementById('copy-status');
      if (status) status.textContent = label.textContent;
      clearTimeout(copyTimers.get(button));
      copyTimers.set(button, setTimeout(() => resetCopy(button), 2200));
    });
  });

  // Quote model IDs for the language being copied, including shell apostrophes.
  function renderExample() {
    if (!code) return;
    const name = model.value.trim() || 'YOUR_MODEL_ID';
    const quoted = JSON.stringify(name);
    let source;
    if (language === 'python') {
      source = `from openai import OpenAI

client = OpenAI(
    base_url="https://api.antl.net/v1",
    api_key="YOUR_API_KEY",
)

result = client.chat.completions.create(
    model=${quoted},
    messages=[{"role": "user", "content": "你好"}],
)
print(result.choices[0].message.content)`;
    } else if (language === 'curl') {
      const payload = JSON.stringify({
        model: name,
        messages: [{ role: 'user', content: '你好' }]
      }, null, 2);
      const shellPayload = payload.replaceAll("'", "'\\''");
      source = `curl https://api.antl.net/v1/chat/completions \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${shellPayload}'`;
    } else {
      source = `接口类型     OpenAI 兼容

接口地址     https://api.antl.net/v1

API 密钥     YOUR_API_KEY

模型名称     ${name}`;
    }

    // Build highlighted text nodes so model names cannot become HTML.
    let tokenPattern;
    if (language === 'python') {
      tokenPattern = /("(?:\\.|[^"\\])*"|\b(?:from|import|print|OpenAI)\b|\b(?:base_url|api_key|model|messages)(?==))/g;
    } else if (language === 'curl') {
      tokenPattern = /("(?:\\.|[^"\\])*"|'(?:\\'|[^'])*'|\bcurl\b|\s-[Hd]\b|https:\/\/[^\s\\]+)/g;
    } else {
      tokenPattern = /(接口类型|接口地址|API 密钥|模型名称|OpenAI 兼容|https:\/\/[^\s]+|YOUR_API_KEY)/g;
    }
    const tokens = source.split(tokenPattern);
    code.replaceChildren();
    for (const token of tokens) {
      if (!token) continue;
      let cls = '';
      if (language === 'python') {
        if (token.startsWith('"')) cls = 'syntax-string';
        else if (/^(from|import|print)$/.test(token)) cls = 'syntax-keyword';
        else if (token === 'OpenAI') cls = 'syntax-command';
        else if (/^(base_url|api_key|model|messages)$/.test(token)) cls = 'syntax-key';
      } else if (language === 'curl') {
        if (token === 'curl') cls = 'syntax-command';
        else if (/^\s-[Hd]$/.test(token)) cls = 'syntax-flag';
        else if (token.startsWith('https://')) cls = 'syntax-key';
        else if (token.startsWith('"') || token.startsWith("'")) cls = 'syntax-string';
      } else {
        if (/^(接口类型|接口地址|API 密钥|模型名称)$/.test(token)) cls = 'syntax-key';
        else if (token.startsWith('https://')) cls = 'syntax-string';
        else if (token === 'OpenAI 兼容') cls = 'syntax-command';
        else if (token === 'YOUR_API_KEY') cls = 'syntax-number';
      }
      if (cls) {
        const span = document.createElement('span');
        span.className = cls;
        span.textContent = token;
        code.append(span);
      } else {
        code.append(document.createTextNode(token));
      }
    }
    copyButtons.filter(button => button.dataset.copyTarget === 'example-code').forEach(resetCopy);
  }
  function selectLanguage(tab) {
    language = tab.dataset.language;
    tabs.forEach(candidate => {
      const active = candidate === tab;
      candidate.setAttribute('aria-selected', String(active));
      candidate.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', tab.id);
    renderExample();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectLanguage(tab));
    tab.addEventListener('keydown', event => {
      const destination = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (destination === undefined) return;
      event.preventDefault();
      selectLanguage(tabs[destination]);
      tabs[destination].focus();
    });
  });
  let syncTimer = null;
  const modelConfig = document.querySelector('.model-config');
  model?.addEventListener('input', () => {
    renderExample();
    if (!modelConfig) return;
    modelConfig.classList.add('is-synced');
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => modelConfig.classList.remove('is-synced'), 420);
  });
  document.querySelectorAll('[data-example]').forEach(link => {
    link.addEventListener('click', () => {
      const requestedTab = tabs.find(tab => tab.dataset.language === link.dataset.example);
      if (requestedTab) selectLanguage(requestedTab);
    });
  });
  renderExample();

  // Keep links from earlier review URLs useful after replacing the page structure.
  const legacyAnchors = { '#portal-2d': '#main', '#portal-guide': '#guide', '#top': '#main', '#connect': '#workbench' };
  function mapLegacyAnchor() {
    const anchor = legacyAnchors[location.hash];
    if (!anchor || !document.querySelector(anchor)) return;
    history.replaceState(null, '', location.pathname + location.search + anchor);
    document.querySelector(anchor).scrollIntoView({ behavior: 'instant' });
  }
  window.addEventListener('hashchange', mapLegacyAnchor);
  mapLegacyAnchor();

  const toc = [...document.querySelectorAll('.about-toc a')];
  if (toc.length) {
    const sections = toc.map(link => document.querySelector(link.hash));
    function updateToc() {
      let current = sections[0];
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (atBottom) {
        current = sections[sections.length - 1];
      } else {
        sections.forEach(section => {
          if (section.getBoundingClientRect().top <= 170) current = section;
        });
      }
      toc.forEach(link => {
        if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
    document.addEventListener('scroll', updateToc, { passive: true });
    updateToc();
  }
})();
