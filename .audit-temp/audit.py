import json, concurrent.futures, urllib.request, urllib.error, socket, ipaddress, re
from urllib.parse import urlsplit
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect)
def run(item):
 url=item['url']; row={**item}
 try:
  host=urlsplit(url).hostname
  addresses=socket.getaddrinfo(host,None,type=socket.SOCK_STREAM)
  if not addresses or any(not ipaddress.ip_address(a[4][0]).is_global for a in addresses):
   row['error']='non-public DNS address';return row
  req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (compatible; source-audit/1.0)','Range':'bytes=0-65535'})
  with opener.open(req,timeout=8) as r:
   body=r.read(65536).decode('utf-8','replace');row['status']=r.status;row['content_type']=r.headers.get('Content-Type','');row['title']=re.sub(r'\s+',' ',(re.search(r'<title[^>]*>(.*?)</title>',body,re.I|re.S) or [None,''])[1])[:160];row['snippet']=re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',body))[:240];row['catalog_hints']=list(dict.fromkeys(re.findall(r'[\w./-]*(?:games|catalog|projects)[\w./-]*\.(?:json|js)',body,re.I)))[:12]
 except urllib.error.HTTPError as e: row['status']=e.code;row['location']=e.headers.get('Location','')[:300]
 except Exception as e: row['error']=str(e)[:180]
 return row
items=json.load(open('.audit-temp/targets.json'))
with concurrent.futures.ThreadPoolExecutor(max_workers=24) as pool: results=list(pool.map(run,items))
open('.audit-temp/results.json','w').write(json.dumps(results,ensure_ascii=False,indent=1))
print('checked',len(results),'HTTP success',sum(200<=r.get('status',0)<300 for r in results))
