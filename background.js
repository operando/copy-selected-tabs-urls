const MENU_ID = 'copy-selected-tab-urls';

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  // タブバーの右クリックメニュー。Chrome 149時点では
  // chrome://flags/#extension-tab-context-menu を有効にしないと表示されない
  chrome.contextMenus.create({
    id: MENU_ID,
    title: '選択中のタブのURLをコピー',
    contexts: ['tab'],
  });
  // フラグなしでも使えるフォールバック: ページ内の右クリックメニュー
  chrome.contextMenus.create({
    id: MENU_ID + '-page',
    title: '選択中のタブのURLをコピー',
    contexts: ['page', 'frame', 'selection', 'link', 'image', 'video', 'audio', 'editable'],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (String(info.menuItemId).startsWith(MENU_ID)) copyHighlightedTabUrls(tab);
});

// ツールバーのアイコンクリックでも同じ動作
chrome.action.onClicked.addListener((tab) => {
  copyHighlightedTabUrls(tab);
});

async function copyHighlightedTabUrls(clickedTab) {
  let tabs = await chrome.tabs.query({
    highlighted: true,
    windowId: clickedTab.windowId,
  });

  // 選択範囲に含まれていないタブを右クリックした場合は、そのタブだけを対象にする
  if (!tabs.some((t) => t.id === clickedTab.id)) {
    tabs = [clickedTab];
  }

  const text = tabs.map((t) => t.url).join('\n');
  try {
    const result = await copyToClipboard(text);
    if (!result?.ok) throw new Error('execCommand("copy") returned false');
    // コピーした件数をバッジで一時表示
    chrome.action.setBadgeBackgroundColor({ color: '#2e7d32' });
    chrome.action.setBadgeText({ text: String(tabs.length) });
  } catch (e) {
    console.error('コピー失敗:', e);
    chrome.action.setBadgeBackgroundColor({ color: '#c62828' });
    chrome.action.setBadgeText({ text: 'ERR' });
  }
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 1500);
}

// Service Worker からは直接クリップボードに書けないため offscreen document を経由する
async function copyToClipboard(text) {
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['CLIPBOARD'],
      justification: 'タブのURLをクリップボードにコピーするため',
    });
  }
  return chrome.runtime.sendMessage({ type: 'copy', text });
}
