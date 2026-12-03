#!/usr/bin/env python3
"""Builds preview/index.html: inlines shared/lp.css, expands <picture> blocks. Run from repo root."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
css = (root/'shared/lp.css').read_text()
dims = {'hero':(864,1152),'lifestyle':(1152,864),'texture':(1152,864),'shelf':(1152,864),'bundle':(1152,864),'review-1':(1024,1024),'review-2':(1024,1024),'review-3':(1024,1024)}
W = {'hero':[480,768,864],'review-1':[320,640],'review-2':[320,640],'review-3':[320,640]}
DEF=[640,1152]
def pic(name, sizes, alt, eager=False):
    ws = W.get(name,DEF); w,h = dims[name]
    ss = lambda ext: ', '.join(f'img/{name}-{x}.{ext} {x}w' for x in ws)
    attrs = 'fetchpriority="high" decoding="async"' if eager else 'loading="lazy" decoding="async"'
    return (f'<img src="img/{name}-{ws[len(ws)//2]}.webp" srcset="{ss("webp")}" sizes="{sizes}" width="{w}" height="{h}" alt="{alt}" {attrs}>')
html = (root/'shared/index.template.html').read_text()
html = html.replace('/*__CSS__*/', css)
html = re.sub(r'\[\[pic ([\w-]+)\|([^|]*)\|([^|\]]*)(\|eager)?\]\]', lambda m: pic(m[1], m[2], m[3], bool(m[4])), html)
(root/'preview/index.html').write_text(html)
print('index.html', len(html.encode()), 'bytes')
