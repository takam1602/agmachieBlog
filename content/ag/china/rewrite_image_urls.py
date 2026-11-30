#!/usr/bin/env python3
"""Rewrite local Markdown image paths to a Cloudflare R2 public prefix.
Usage:
 python3 rewrite_image_urls.py --base-url https://pub-XXX.r2.dev/docs/ciame2026/ \
       --input ciame2026_revised.md --output ciame2026_r2.md
No uploads or network calls are performed.
"""
import argparse,re
from pathlib import Path
from urllib.parse import quote
ap=argparse.ArgumentParser()
ap.add_argument('--base-url',required=True,help='R2 public URL prefix ending in /')
ap.add_argument('--input',default='ciame2026_revised.md')
ap.add_argument('--output',default='ciame2026_r2.md')
a=ap.parse_args()
if not a.base_url.startswith('https://'):
 ap.error('Use an HTTPS public URL prefix')
base=a.base_url.rstrip('/')+'/'
text=Path(a.input).read_text(encoding='utf-8')
def repl(m):
 name=m.group(2)
 return f'![{m.group(1)}]({base}{quote(name)})'
new,n=re.subn(r'!\[([^\]]*)\]\(images/([^\s)]+)\)',repl,text)
Path(a.output).write_text(new,encoding='utf-8')
print(f'Rewrote {n} image URLs -> {a.output}')
