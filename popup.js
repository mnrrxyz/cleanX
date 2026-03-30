const DEFAULT_SETTINGS = {
  enabled: true,
  hideTweet: true,
  blockPhotos: true,
  blockVideos: true,
  blockGifs: true,
};

const allKeys = Object.keys(DEFAULT_SETTINGS);

function updateModeHint(hideTweet) {
  document.getElementById('modeHint').textContent = hideTweet
    ? 'tweet is removed from timeline'
    : 'only media is hidden, text stays';
}

function setEnabled(enabled) {
  ['hideTweet', 'blockPhotos', 'blockVideos', 'blockGifs'].forEach((id) => {
    document.getElementById(id).disabled = !enabled;
  });
  document.getElementById('modeSection').classList.toggle('dimmed', !enabled);
  document.getElementById('subSection').classList.toggle('dimmed', !enabled);
}

chrome.storage.sync.get(DEFAULT_SETTINGS, (stored) => {
  const s = { ...DEFAULT_SETTINGS, ...stored };
  allKeys.forEach((id) => {
    document.getElementById(id).checked = s[id];
  });
  setEnabled(s.enabled);
  updateModeHint(s.hideTweet);
});

allKeys.forEach((id) => {
  document.getElementById(id).addEventListener('change', (e) => {
    const value = e.target.checked;
    chrome.storage.sync.set({ [id]: value });
    if (id === 'enabled') setEnabled(value);
    if (id === 'hideTweet') updateModeHint(value);
  });
});
