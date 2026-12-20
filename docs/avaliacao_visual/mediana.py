import glob,re,sys,statistics
# uso: python mediana.py eval_vN  -> mediana Laupp/Paris das respostas AGY_RESPOSTA_*.md da pasta
rows={}
for f in sorted(glob.glob(sys.argv[1]+'/AGY_RESPOSTA_*.md')):
    t=open(f,encoding='utf-8').read()
    for m in re.finditer(r'\|\s*((?i:Home|Lista|Ficha))\s*\|\s*([A-Za-z]+)[^|]*\|\s*(\d+(?:,\d+)?)\s*\|\s*(\d+(?:,\d+)?)\s*\|',t):
        k=(m.group(1).capitalize(),m.group(2).lower()); rows.setdefault(k,[[],[]])
        rows[k][0].append(float(m.group(3).replace(',','.'))); rows[k][1].append(float(m.group(4).replace(',','.')))
print('| Pagina | Aparelho | Laupp (mediana) | Paris (mediana) | n |')
tl=[];tp=[]
for k,(a,b) in rows.items():
    print(f'| {k[0]} | {k[1]} | {statistics.median(a):g} | {statistics.median(b):g} | {len(a)} |'); tl.append(statistics.median(a)); tp.append(statistics.median(b))
print('media',round(sum(tl)/len(tl),2),round(sum(tp)/len(tp),2))
