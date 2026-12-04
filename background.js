/**
 * Background Service Worker for X Media Downloader & Stitcher
 * Handles cross-origin downloads and CORS-free media/API fetching in MV3.
 */

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const chunks = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
  }
  return btoa(chunks.join(''));
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return;

  if (msg.type === 'DOWNLOAD_FILE') {
    chrome.downloads.download(
      {
        url: msg.url,
        filename: msg.filename,
        conflictAction: 'uniquify'
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          sendResponse({ ok: false, error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ ok: true, downloadId });
        }
      }
    );
    return true;
  }

  if (msg.type === 'FETCH_JSON') {
    fetch(msg.url)
      .then(async (resp) => {
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        sendResponse({ ok: true, data });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.type === 'FETCH_MEDIA_DATA_URL') {
    fetch(msg.url)
      .then(async (resp) => {
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const contentType = resp.headers.get('content-type') || msg.mimeType || 'video/mp4';
        const buffer = await resp.arrayBuffer();
        const base64 = arrayBufferToBase64(buffer);
        sendResponse({ ok: true, dataUrl: `data:${contentType};base64,${base64}` });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});
