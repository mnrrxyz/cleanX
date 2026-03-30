const DEFAULT_SETTINGS = {
  enabled: true,
  hideTweet: true,      // true = hide full tweet | false = hide media only
  blockPhotos: true,
  blockVideos: true,
  blockGifs: true,
};

let settings = { ...DEFAULT_SETTINGS };

const style = document.createElement('style');
style.textContent = '.cleanx-hidden { display: none !important; }';
document.head.appendChild(style);

function classifyVideoPlayer(player) {
  const video = player.querySelector('video');
  if (video) return video.hasAttribute('loop') ? 'gif' : 'video';
  for (const el of player.querySelectorAll('[aria-label], span')) {
    const text = (el.getAttribute('aria-label') || el.textContent || '').trim();
    if (text === 'GIF') return 'gif';
  }
  return 'video';
}

// Returns the media elements inside the article that are currently blocked.
function getBlockedMedia(article) {
  const blocked = [];

  if (settings.blockPhotos) {
    article.querySelectorAll('[data-testid="tweetPhoto"]').forEach((el) => {
      // Go up to the media container to avoid leaving empty whitespace
      blocked.push(el.closest('[data-testid="tweetPhoto"]')?.parentElement ?? el);
    });
  }

  for (const player of article.querySelectorAll(
    '[data-testid="videoPlayer"], [data-testid="videoComponent"]'
  )) {
    const kind = classifyVideoPlayer(player);
    if (kind === 'gif' && settings.blockGifs) blocked.push(player);
    if (kind === 'video' && settings.blockVideos) blocked.push(player);
  }

  return blocked;
}

function processTweet(article) {
  // Always reset previous state first
  article.classList.remove('cleanx-hidden');
  article.querySelectorAll('[data-cleanx]').forEach((el) => {
    el.style.display = '';
    el.removeAttribute('data-cleanx');
  });

  if (!settings.enabled) return;

  const blocked = getBlockedMedia(article);
  if (blocked.length === 0) return;

  if (settings.hideTweet) {
    article.classList.add('cleanx-hidden');
  } else {
    blocked.forEach((el) => {
      el.style.display = 'none';
      el.setAttribute('data-cleanx', '1');
    });
  }
}

function processAll() {
  document.querySelectorAll('article[data-testid="tweet"]').forEach(processTweet);
}

const MEDIA_SELECTOR =
  '[data-testid="tweetPhoto"], [data-testid="videoPlayer"], [data-testid="videoComponent"]';

const observer = new MutationObserver((mutations) => {
  const toProcess = new Set();

  for (const { addedNodes } of mutations) {
    for (const node of addedNodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue;

      if (node.matches('article[data-testid="tweet"]')) {
        toProcess.add(node);
      } else {
        node.querySelectorAll('article[data-testid="tweet"]').forEach((a) => toProcess.add(a));
      }

      // Media injected after the tweet article (lazy load)
      if (node.matches(MEDIA_SELECTOR)) {
        const article = node.closest('article[data-testid="tweet"]');
        if (article) toProcess.add(article);
      } else {
        node.querySelectorAll(MEDIA_SELECTOR).forEach((media) => {
          const article = media.closest('article[data-testid="tweet"]');
          if (article) toProcess.add(article);
        });
      }
    }
  }

  toProcess.forEach(processTweet);
});

observer.observe(document.body, { childList: true, subtree: true });

chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
  settings = { ...DEFAULT_SETTINGS, ...stored };
  processAll();
});

chrome.storage.onChanged.addListener((changes) => {
  for (const [key, { newValue }] of Object.entries(changes)) {
    if (key in settings) settings[key] = newValue;
  }
  processAll();
});
