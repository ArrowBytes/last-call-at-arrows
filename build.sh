#!/bin/sh
# Collects the files the website needs into ./site, ready for Cloudflare Pages.
# Usage: sh build.sh https://your-address   (the address makes the preview picture work in shared links)
cd "$(dirname "$0")" || exit 1
rm -rf site && mkdir -p site/js && cp js/*.js site/js/ && cp index.html style.css icon.svg icon-*.png share.jpg site.webmanifest robots.txt 404.html _headers site/
[ -n "$1" ] && sed -i.bak "s#content=\"share.jpg\"#content=\"${1%/}/share.jpg\"#" site/index.html && rm -f site/index.html.bak
du -sh site
