#!/usr/bin/env bash
# 강호노트 배포: 빌드 → 공유 이미지 → 자동 점검(폰·PC 전 페이지) → 통과할 때만 push
# 사용: bash tools/deploy.sh "커밋 메시지"
#   작업 폴더 구조: $WORK/src, $WORK/tools  (원본)   ·  $SITE (= git 저장소 rnrwndgur124-a11y/ganghonote)
# 저장소에 CNAME 파일이 있으면 자체 도메인(루트), 없으면 github.io/ganghonote 하위 경로로 빌드한다.
set -euo pipefail
WORK="$(cd "$(dirname "$0")/.." && pwd)"
SITE="${SITE:-/home/claude/gh-site}"
MSG="${1:-강호노트 업데이트}"
cd "$WORK"
pip list 2>/dev/null | grep -qi playwright || pip install -q --break-system-packages playwright
python3 -m playwright install chromium >/dev/null 2>&1 || true
rm -rf /tmp/gh-build && mkdir -p /tmp/gh-build
if [ -f "$SITE/CNAME" ]; then
  DOMAIN="$(tr -d '[:space:]' < "$SITE/CNAME")"
  OUT=/tmp/gh-build
  SITE_BASE="https://$DOMAIN" CNAME=1 python3 tools/build.py "$OUT"
  python3 tools/gen_og.py "$OUT" >/dev/null
  python3 tools/check.py "$OUT"
  SRC_DIR="$OUT"
else
  OUT=/tmp/gh-build/ganghonote
  PREFIX=/ganghonote SITE_BASE=https://rnrwndgur124-a11y.github.io/ganghonote CNAME=0 python3 tools/build.py "$OUT"
  python3 tools/gen_og.py "$OUT" >/dev/null
  PREFIX=/ganghonote python3 tools/check.py /tmp/gh-build
  SRC_DIR="$OUT"
fi
echo "점검 통과"
cd "$SITE"
find . -mindepth 1 -maxdepth 1 ! -name .git ! -name CNAME -exec rm -rf {} +
cp -r "$SRC_DIR"/. .
mkdir -p _src && cp -r "$WORK/src" "$WORK/tools" _src/
find _src -name '*.html' -exec sh -c 'mv "$0" "$0.txt"' {} \;
git add -A
if git diff --cached --quiet; then echo "바뀐 것 없음"; exit 0; fi
git -c user.name=rnrwndgur124-a11y -c user.email=rnrwndgur124-a11y@users.noreply.github.com commit -qm "$MSG"
git -c push.negotiate=true push -q origin main 2>&1 | grep -v -i negotiat || true
git log --oneline -1
