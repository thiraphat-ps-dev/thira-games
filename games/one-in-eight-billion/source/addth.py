import json,re
s=open('src/head.html',encoding='utf8').read()
s=re.sub(r",?\s*/\*CAI\*/.*?/\*END\*/\]\)|\n/\*CAI\*/Lang.*?/\*END\*/\n",lambda m:"])" if m[0].endswith("])") else "",s,flags=re.S)
have=set(json.loads('"%s"'%m) for m in re.findall(r'\["((?:[^"\\]|\\.)*)","',s))
L=[l.rstrip('\n').split('|') for l in open('cai_th.txt',encoding='utf8') if l.strip()]
assert all(len(l)==2 for l in L),[l for l in L if len(l)!=2]
N=[l for l in L if l[0] not in have]
i=s.index('Lang([[');j=s.index('</script>',i)
b=s[:j].rstrip().rstrip(';');assert b.endswith('])');s=b[:-2]+",\n/*CAI*/"+json.dumps(N,ensure_ascii=False,separators=(',',':'))[1:-1]+"/*END*/])\n"+s[j:]
s=s.replace('to one house in Bangkok, and live there while the whole world leans on the price of coffee.','to one house in Bangkok or Cairo, and live there while the whole world leans on the price of coffee and bread.')
open('src/head.html','w',encoding='utf8',newline='\n').write(s);print(len(N),'added')
have|={l[0] for l in L}
# plain string literals in the Cairo files that no line covers
pat=[re.compile('^'+re.sub(r'\\\{\d\\\}','.+',re.escape(h))+'$') for h in have if '{0}' in h]
for f in('src/cai/t.js','src/cai/z.js'):
    t=open(f,encoding='utf8').read()
    for m in re.findall(r"'((?:[^'\\\n]|\\.)*)'",t):
        if re.search(r'^[A-Z].*[a-z ]',m) and not re.search(r'[;(=/]',m) and m not in have and not any(p.match(m) for p in pat):print('MISS',m[:120])
