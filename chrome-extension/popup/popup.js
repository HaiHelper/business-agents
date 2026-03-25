const statusEl = document.getElementById('status');
const urlEl = document.getElementById('currentUrl');

function setStatus(msg, type = '') {
  statusEl.textContent = msg;
  statusEl.className = `status ${type}`;
}

async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// Show current URL
getCurrentTab().then(tab => {
  if (tab?.url) urlEl.textContent = tab.url;
});

// ── SEO Audit ──────────────────────────────────────────────────────────────────
document.getElementById('btnSEO').addEventListener('click', async () => {
  const tab = await getCurrentTab();
  if (!tab?.id) return;

  setStatus('Running SEO audit...', 'loading');

  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const title = document.title;
      const meta = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
      const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
      const h1s = [...document.querySelectorAll('h1')].map(el => el.textContent?.trim());
      const h2s = [...document.querySelectorAll('h2')].map(el => el.textContent?.trim()).slice(0, 5);
      const imgsMissingAlt = [...document.querySelectorAll('img')].filter(img => !img.alt).length;
      const wordCount = document.body.innerText.split(/\s+/).length;

      const issues = [];
      if (!title) issues.push('Missing title');
      if (title.length > 60) issues.push(`Title too long: ${title.length} chars`);
      if (!meta) issues.push('Missing meta description');
      if (meta.length > 160) issues.push(`Meta description too long: ${meta.length} chars`);
      if (h1s.length === 0) issues.push('No H1 tag');
      if (h1s.length > 1) issues.push(`Multiple H1 tags: ${h1s.length}`);
      if (imgsMissingAlt > 0) issues.push(`${imgsMissingAlt} images missing alt text`);
      if (wordCount < 300) issues.push(`Low word count: ${wordCount}`);

      return { title, meta, canonical, h1s, h2s, wordCount, issues };
    },
  });

  const data = results[0]?.result;
  if (!data) return setStatus('Could not read page data.', 'error');

  // Save to local storage for the agent to pick up
  await chrome.storage.local.set({
    pendingSEOAudit: { url: tab.url, ...data, capturedAt: new Date().toISOString() }
  });

  if (data.issues.length === 0) {
    setStatus(`✓ No SEO issues found.\nTitle: "${data.title}"\nWords: ${data.wordCount}`, 'success');
  } else {
    setStatus(`Found ${data.issues.length} issue(s):\n• ${data.issues.join('\n• ')}`, 'error');
  }
});

// ── Scrape Content ─────────────────────────────────────────────────────────────
document.getElementById('btnScrape').addEventListener('click', async () => {
  const tab = await getCurrentTab();
  if (!tab?.id) return;

  setStatus('Scraping page content...', 'loading');

  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      // Remove nav/footer noise
      const clone = document.body.cloneNode(true);
      ['nav', 'footer', 'script', 'style', 'header'].forEach(tag => {
        (clone as Element).querySelectorAll(tag).forEach(el => el.remove());
      });
      const text = (clone as Element).textContent?.replace(/\s+/g, ' ').trim().slice(0, 5000) ?? '';
      return {
        title: document.title,
        text,
        wordCount: text.split(' ').length,
      };
    },
  });

  const data = results[0]?.result;
  if (!data) return setStatus('Could not scrape page.', 'error');

  await chrome.storage.local.set({
    pendingScrape: { url: tab.url, ...data, capturedAt: new Date().toISOString() }
  });

  setStatus(`✓ Captured ${data.wordCount} words from "${data.title}".\nSaved for training doc generation.`, 'success');
});

// ── Generate Content ───────────────────────────────────────────────────────────
document.getElementById('btnContent').addEventListener('click', async () => {
  const tab = await getCurrentTab();
  setStatus(`Page captured: ${tab?.title}\n\nOpen terminal and run:\nnpm run agent:content\n\nto generate content inspired by this page.`, 'success');
  await chrome.storage.local.set({ contentSourceUrl: tab?.url });
});

// ── Social Post ────────────────────────────────────────────────────────────────
document.getElementById('btnSocial').addEventListener('click', async () => {
  const tab = await getCurrentTab();
  if (!tab?.id) return;

  setStatus('Capturing page for social post...', 'loading');

  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => ({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
      ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '',
    }),
  });

  const data = results[0]?.result;
  await chrome.storage.local.set({
    pendingSocialPost: { url: tab?.url, ...data, capturedAt: new Date().toISOString() }
  });

  setStatus(`✓ Captured for social drafting.\nTitle: "${data?.title}"\n\nRun: npm run agent:social`, 'success');
});
