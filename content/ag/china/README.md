# CIAME 2026 改訂版：TeX / Markdown 共通素材

- `ciame2026_revised.tex` : LuaLaTeX 用の報告書本文。`images/` を参照します。
- `ciame2026_revised.md` : Markdown 版。同じ見出し・段落・画像を掲載します。
- `CIAME_2026_QA_source.pdf` : 18ページの提供原資料（TeX版では付録として埋め込み）。
- `images/` : 元画像15点。ファイル名は変更していません。
- `image_manifest.csv` : 元ファイルとMarkdownの画像説明を結びつける一覧。
- `rewrite_image_urls.py` : Markdown内の画像パスだけをR2公開URLへ書き換えるツール。アップロードはしません。

## ローカルで読む

Markdownファイルと `images/` フォルダを同じ階層に置けば相対リンクのまま画像を閲覧できます。

## R2公開後

たとえばR2に `docs/ciame2026/IMG_8503.jpeg` のようなキーで画像を配置したら：

```bash
python3 rewrite_image_urls.py \
  --base-url https://pub-xxxxxxxx.r2.dev/docs/ciame2026/ \
  --input ciame2026_revised.md --output ciame2026_r2.md
```

出力例：

```md
![会場配置（現地撮影）](https://pub-xxxxxxxx.r2.dev/docs/ciame2026/IMG_8503.jpeg)
```

Web公開先が `https://pub-...r2.dev/docs/ciame2026/` でも独自ドメインでも、`--base-url` だけを変えられます。**写真の実アップロードや公開設定は行いません。**

## LuaLaTeX

```bash
lualatex -interaction=nonstopmode ciame2026_revised.tex
lualatex -interaction=nonstopmode ciame2026_revised.tex
```

補足：PDF版は原資料PDF全18ページを付録に含みますが、Markdown版では原資料PDFへのリンクを置いています。テキスト内容の対応を優先したため、図表の組版・改ページは一致しません。
