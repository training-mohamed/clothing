#!/bin/bash
set -e
cd "$(dirname "$0")"
{
  cat src/head_top.html
  cat src/base.css
  echo ""
  cat src/extra.css
  echo "</style>"
  echo "</head>"
  cat src/body.html
  echo "<script>"
  cat src/dict.js src/core.js src/nav.js src/cam.js src/decorate.js src/dp.js src/pdf.js src/drive.js src/lang.js \
      src/app1.js src/app2.js src/app3.js src/app4.js
  echo "</script>"
  echo "</body>"
  echo "</html>"
} > index.html
echo "built $(wc -c < index.html) bytes"
