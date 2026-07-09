# Copy Selected Tab URLs

選択中のタブのURLをまとめてクリップボードにコピーするChrome拡張。

Cmd+クリック(Windowsは Ctrl+クリック)や Shift+クリックで複数タブを選択し、右クリックメニューから全タブのURLを改行区切りで一括コピーできます。

## インストール

1. Chromeで `chrome://extensions` を開く
2. 右上の「デベロッパーモード」をON
3. 「パッケージ化されていない拡張機能を読み込む」→ このフォルダを選択

要 Chrome 123 以上(manifest の `minimum_chrome_version` で制限)。

## 使い方

コピーの起点は3つあります。どれも動作は同じです。

| 起点 | 操作 |
|---|---|
| タブバーの右クリック | タブを複数選択 → タブを右クリック → 「選択中のタブのURLをコピー」 ※要フラグ(下記) |
| ページ内の右クリック | タブを複数選択 → ページ内を右クリック → 「選択中のタブのURLをコピー」 |
| ツールバーのアイコン | タブを複数選択 → 拡張アイコンをクリック |

- コピーに成功するとアイコンに **緑バッジでコピー件数** が1.5秒表示されます。失敗時は **赤バッジで「ERR」** が出ます(詳細はService Workerのコンソールに記録)
- 選択に含まれていないタブを右クリックした場合は、そのタブ1つだけをコピーします

### タブバーの右クリックメニューを使うには(Chrome 149時点)

タブバー(タブストリップ)への拡張メニュー表示は、Chrome 149時点ではフラグの背後にあります:

1. `chrome://flags/#extension-tab-context-menu` を開く
2. 「Extension Tab Context Menu」を **Enabled** にしてChromeを再起動

Chromiumの最新開発版では `kExtensionTabContextMenu` がデフォルト有効に変更済みのため、近い将来のバージョンではフラグなしで表示される見込みです。フラグを有効にしない場合も、ページ内右クリックとツールバーアイコンはそのまま使えます。

## ファイル構成

```
manifest.json   … MV3。permissions: contextMenus / tabs / offscreen / clipboardWrite
background.js   … メニュー登録、選択タブのURL収集、バッジ表示
offscreen.html  … クリップボード書き込み用の不可視ページ
offscreen.js    … execCommand('copy') でクリップボードに書き込み
```

## 実装メモ(ハマりどころ)

- **`contexts: ['tab']` はAPIとしては通るがUIに出ない場合がある。** ContextType enum に `"tab"` は存在するため `contextMenus.create()` はエラーにならないが、タブバーへの実際の表示は Chromium の `kExtensionTabContextMenu` フィーチャーフラグに依存する(Chrome 149ではデフォルト無効)。「エラーは出ないのにメニューが出ない」という分かりにくい挙動になる。
- **MV3のService Workerは直接クリップボードに書けない。** `navigator.clipboard` はSWに存在しないため、offscreen document(`reasons: ['CLIPBOARD']`)を作り、そこへメッセージを送って書き込む。offscreen documentはフォーカスを持てず `navigator.clipboard.writeText()` が使えないので、`textarea` + `document.execCommand('copy')` を使う(Google公式サンプルと同じ構成)。
- **`clipboardWrite` 権限が必須。** ユーザー操作の文脈を持たないoffscreen document内の `execCommand('copy')` は、この権限がないと**エラーを出さずに黙って失敗**する。忘れやすいので注意。
- 選択中のタブは `chrome.tabs.query({ highlighted: true, windowId })` で取得できる。URLを読むには `tabs` 権限が必要。

## 参考

- [chrome.contextMenus API](https://developer.chrome.com/docs/extensions/reference/api/contextMenus)
- [chrome.offscreen API](https://developer.chrome.com/docs/extensions/reference/api/offscreen)
- [公式サンプル: offscreen-clipboard-write](https://github.com/GoogleChrome/chrome-extensions-samples/tree/main/functional-samples/cookbook.offscreen-clipboard-write)
- Chromiumのフラグ実装: [`kExtensionTabContextMenu`](https://chromium.googlesource.com/chromium/src/+/main/extensions/common/extension_features.cc)(タブメニューへの反映は `chrome/browser/ui/tabs/tab_menu_model.cc`)
