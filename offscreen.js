// offscreen document はフォーカスを持たず navigator.clipboard が使えないため execCommand を使う
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type !== 'copy') return;
  const el = document.getElementById('clip');
  el.value = msg.text;
  el.select();
  const ok = document.execCommand('copy');
  sendResponse({ ok });
});
