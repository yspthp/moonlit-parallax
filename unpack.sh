#!/usr/bin/env bash
set -euo pipefail

curl -fSL "https://drive.usercontent.google.com/download?id=1idSTTaFehfP_xb9FcEu6YuDwODrTmkYu&export=download&confirm=t" -o /tmp/site.zip
unzip -t /tmp/site.zip
unzip -o /tmp/site.zip -d .
rm -f README.md unpack.sh

cat << 'EOF' | sha256sum -c -
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  .nojekyll
636e9d6eb862b71e4ebcddd7906243353a6b26f30f88b49d0819a5921e47afa1  index.html
c1b5d7ee6b96e4e94cb7f57061addf406ddbe5b8f7e1620e9ef821288b45ea3e  styles.css
e3619dfa5affa3589a00a93b45d97800e2c8fdc8d5a21ea8b7d7968ecab05fd3  app.js
0e253f37734941c0434306ca7c4d384c506c967362391b972bec2ef50763c9bc  assets/layers/s1-lake-3840.webp
b450c297faab44b878eb8457047e3dc01c6140e82d7b13fe13c5c4171b2f7941  assets/layers/s1-near-3840.webp
f6c48717e9ea612f56024fa2d5aa728511e8ae877978e67207296fa31c11a8a1  assets/layers/s1-sky-3840.webp
98eae96cb6d57501f6e3daa675cd4469258307f10d6b234ac7cbac31aea8f53c  assets/layers/s1-subject-3840.webp
EOF

git config user.name "yspthp"
git config user.email "yspthp@users.noreply.github.com"
git add -A
git add -f .nojekyll
git commit -m "Deploy moonlit-parallax static site files"
git push origin main
