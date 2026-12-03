#!/bin/sh
# トップページの「新着」は git の最終更新日時を使うため、ビルド前に全履歴を取得する。
# Vercel の clone は浅く、origin も設定されていないので、公開リポジトリの URL を明示する。
# コミット日時だけが必要なので、ファイルの中身 (blob) は取得しない。
[ "$(git rev-parse --is-shallow-repository 2>/dev/null)" = "true" ] || exit 0

git remote add history https://github.com/takam1602/agmachieBlog.git 2>/dev/null
GIT_TERMINAL_PROMPT=0 git fetch --unshallow --filter=blob:none --quiet history || true

if [ "$(git rev-parse --is-shallow-repository)" = "true" ]; then
  echo "warning: git の全履歴を取得できませんでした。新着には日付入りの記事だけが表示されます。" >&2
fi
exit 0
