// Content script — runs on every page
// Currently passive: just listens for commands from the popup

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'EXTRACT_SEO') {
    const data = {
      title: document.title,
      metaDescription: document.querySelector('meta[name="description"]')?.content ?? '',
      h1: [...document.querySelectorAll('h1')].map(el => el.textContent?.trim()),
      h2: [...document.querySelectorAll('h2')].map(el => el.textContent?.trim()).slice(0, 10),
      canonical: document.querySelector('link[rel="canonical"]')?.href ?? '',
      wordCount: document.body.innerText.split(/\s+/).length,
      url: window.location.href,
    };
    sendResponse(data);
  }

  if (message.type === 'EXTRACT_CONTENT') {
    const body = document.body.cloneNode(true);
    ['nav', 'footer', 'script', 'style'].forEach(tag =>
      (body).querySelectorAll(tag).forEach(el => el.remove())
    );
    sendResponse({
      title: document.title,
      content: (body).innerText?.replace(/\s+/g, ' ').trim().slice(0, 8000),
      url: window.location.href,
    });
  }
});
