import re,html,sys
src=open(sys.argv[1],encoding='utf-8').read().split('\n')
def inl(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'`([^`]+)`',r'<code>\1</code>',t)
    t=re.sub(r'\*\*([^*]+)\*\*',r'<b>\1</b>',t)
    t=re.sub(r'(?<![*\w])\*([^*\n]+)\*(?!\w)',r'<i>\1</i>',t)
    t=re.sub(r'(https?://[^\s<)]+)',r'<a href="\1">\1</a>',t)
    return t
out=[];i=0;lst=None
def close():
    global lst
    if lst: out.append('</%s>'%lst); lst=None
while i<len(src):
    l=src[i]
    if l.startswith('```'):
        close(); j=i+1; buf=[]
        while not src[j].startswith('```'): buf.append(src[j]); j+=1
        out.append('<pre>'+html.escape('\n'.join(buf))+'</pre>'); i=j+1; continue
    if l.startswith('|') and i+1<len(src) and re.match(r'^\|[\s:|-]+\|$',src[i+1]):
        close(); hdr=[c.strip() for c in l.strip('|').split('|')]; i+=2; rows=[]
        while i<len(src) and src[i].startswith('|'): rows.append([c.strip() for c in src[i].strip('|').split('|')]); i+=1
        out.append('<table><tr>'+''.join('<th>%s</th>'%inl(c) for c in hdr)+'</tr>'+''.join('<tr>'+''.join('<td>%s</td>'%inl(c) for c in r)+'</tr>' for r in rows)+'</table>'); continue
    m=re.match(r'^(#{1,4}) (.*)',l)
    if m: close(); n=len(m.group(1)); out.append('<h%d>%s</h%d>'%(n,inl(m.group(2)),n)); i+=1; continue
    if l.startswith('> '): close(); out.append('<blockquote>%s</blockquote>'%inl(l[2:])); i+=1; continue
    if l.strip()=='---': close(); out.append('<hr>'); i+=1; continue
    m=re.match(r'^(\s*)- (\[[ x]\] )?(.*)',l)
    if m:
        if lst!='ul': close(); out.append('<ul>'); lst='ul'
        box='☐ ' if m.group(2) else ''
        out.append('<li>%s%s</li>'%(box,inl(m.group(3)))); i+=1; continue
    if not l.strip(): close(); i+=1; continue
    close(); out.append('<p>%s</p>'%inl(l)); i+=1
close()
css="""body{font-family:Arial,Helvetica,sans-serif;max-width:19cm;margin:24px auto;line-height:1.45;font-size:11pt;color:#1a1a1a;padding:0 12px}
h1{font-size:22pt;color:#17A7C5}h2{font-size:16pt;border-bottom:2px solid #17A7C5;padding-bottom:3px;margin-top:28px;page-break-after:avoid}
h3{font-size:13pt;margin-top:20px;page-break-after:avoid}h4{font-size:11pt}
table{border-collapse:collapse;width:100%;margin:10px 0;font-size:9.5pt}td,th{border:1px solid #999;padding:4px 6px;vertical-align:top}th{background:#e8f4f8}
blockquote{border-left:4px solid #17A7C5;background:#f3fafc;margin:10px 0;padding:6px 12px}
pre{background:#f4f4f4;padding:8px;font-size:9pt;overflow:auto}code{background:#f0f0f0;padding:0 3px;border-radius:3px;font-size:9.5pt}
hr{border:0;border-top:1px solid #ccc;margin:18px 0}p{margin:6px 0}li{margin:3px 0}@media print{h2{page-break-before:auto}}"""
open(sys.argv[2],'w',encoding='utf-8').write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>ProHealth: Cola da Pré-banca</title><style>%s</style></head><body>%s</body></html>'%(css,'\n'.join(out)))
