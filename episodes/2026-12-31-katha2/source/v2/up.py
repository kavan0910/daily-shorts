import sys,json,time,urllib.request,urllib.parse; sys.path.insert(0,'/Users/kavanbrahmbhatt/code/daily-shorts'); import film
B=f'http://127.0.0.1:{film.port()}'; g=lambda: json.load(urllib.request.urlopen(B+'/status',timeout=60))
for n in sys.argv[1:]:
    src=open(n+'.path').read().strip(); m=json.load(open(src+'.json'))['params']; t=time.time()
    try: j=json.load(urllib.request.urlopen(B+'/queue/add',urllib.parse.urlencode(dict(mode='upscale',engine='ltx',upscale_source_path=src,keep_shot='1.0',upscale_start='source',upscale_steps='1',seed='7',prompt=m['prompt'],preset_label='Katha up '+n,frames=m['frames'])).encode(),timeout=60))
    except urllib.error.HTTPError as e: print(n,'REFUSED',e.read().decode()[:500],flush=True); continue
    while True:
        h=[h for h in g()['history'] if h['id']==j['id']]
        if h: break
        time.sleep(4)
    if h[0]['status']=='done': open(n+'.up','w').write(h[0]['output_path'])
    print(n,h[0]['status'],round(time.time()-t),h[0].get('output_path') or h[0].get('error'),flush=True)
