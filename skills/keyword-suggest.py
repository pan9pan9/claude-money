# 사용법: python3 skills/keyword-suggest.py "검색어1" "검색어2"
import sys
import urllib.request,urllib.parse,json,time
qs=sys.argv[1:]
def get(u):
    r=urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"})
    b=urllib.request.urlopen(r,timeout=10).read()
    try:return json.loads(b.decode('utf-8'))
    except UnicodeDecodeError:return json.loads(b.decode('cp949'))
for q in qs:
    e=urllib.parse.quote(q)
    out={}
    try: out['G']=get("https://suggestqueries.google.com/complete/search?client=firefox&hl=ko&gl=kr&q="+e)[1]
    except Exception as x: out['G']=repr(x)[:60]
    try: out['N']=[i[0] for i in get("https://ac.search.naver.com/nx/ac?q="+e+"&con=0&frm=nv&ans=2&r_format=json&r_enc=UTF-8&r_unicode=0&t_koreng=1&run=2&rev=4&q_enc=UTF-8&st=100")['items'][0]]
    except Exception as x: out['N']=repr(x)[:60]
    print('##',q);print(' G',out['G']);print(' N',out['N']);time.sleep(.5)
