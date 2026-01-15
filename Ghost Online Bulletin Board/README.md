# Ghost Online Bulletin Board - Chrome拡張機能

このフォルダをZIPしてChrome Web Storeに提出してください。

## 提出方法

1. このフォルダ（Ghost Online Bulletin Board）全体をZIPファイルに圧縮
2. Chrome Web Store Developer Dashboardにアクセス
3. 新しいアイテムを作成
4. ZIPファイルをアップロード

## フォルダ構成

```
Ghost Online Bulletin Board/
├── manifest.json          # 拡張機能の設定ファイル
├── background/
│   └── background.js      # バックグラウンドスクリプト
├── content/
│   ├── api.js            # API接続ユーティリティ
│   ├── ghost.js          # メインUI要素
│   └── ghost.css         # スタイルシート
├── icons/                # 拡張機能アイコン
└── _locales/            # 多言語対応ファイル
```

## 注意事項

- このフォルダは本番環境用に設定されています
- API URLは `https://ogiharadevelopment.net/api` に設定されています
- 拡張機能名は「Ghost Online Bulletin Board」に設定されています
