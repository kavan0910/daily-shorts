"""Trend scout for Katha: the scout's own parser, Hindu story searches, India, two windows (this month, this year). Public pages, logged out."""
import sys,json,time,urllib.parse,urllib.request,datetime as dt; sys.path.insert(0,str(__import__("pathlib").Path(__file__).resolve().parents[1]))
import scout
import re
def count(t):
    m=re.match(r'([\d.,]+)\s*(\w+)?',t.strip()); u=(m[2] or '').lower() if m else ''
    if u and u not in U: print('unknown unit',t)
    return int(float(m[1].replace(',',''))*U.get(u,1)) if m else 0
U={'thousand':1e3,'k':1e3,'lakh':1e5,'lakhs':1e5,'crore':1e7,'crores':1e7,'million':1e6,'m':1e6,'billion':1e9}
scout.count=count
_p=scout.parse_youtube
scout.parse_youtube=lambda h,q:_p(h.replace("\u00a0"," ").replace("\\u00a0"," ").replace("\u202f"," "),q)
from concurrent.futures import ThreadPoolExecutor
Q=["mahakal ki kahani","mahadev shorts story","shiv ji ki kahani animation","महादेव की कहानी","hanuman ji ki kahani","hanuman animation shorts","हनुमान जी की कहानी","krishna story shorts animation","krishna mahabharat shorts","महाभारत की कहानी","karna vs arjun shorts","abhimanyu chakravyuh shorts","mahabharat war scene ai","ramayan story shorts","ramayan ai animation","ravan story shorts","vishnu avatar story shorts","narsimha avatar shorts","maa kali story shorts","maa durga story shorts","ganesh ji ki kahani shorts","jyotirling ki kahani","hindu mythology shorts","sanatan dharma facts shorts","indian mythology ai film","shani dev ki kahani","parshuram story shorts","ghatotkacha mahabharat shorts"]
def get(a):
    q,sp,w=a
    for k in range(2):
        try:
            r=urllib.request.Request(f"https://www.youtube.com/results?search_query={urllib.parse.quote_plus(q)}&sp={sp}&hl=en&gl=IN",headers={"User-Agent":scout.UA,"Accept-Language":"en-IN"}); x=scout.parse_youtube(urllib.request.urlopen(r,timeout=25).read().decode("utf-8","replace"),q); time.sleep(1.2); return [{**v,"window":w} for v in x]
        except Exception as e: err=str(e)[:90]; time.sleep(2)
    print("skipped",q,w,err); return []
jobs=[(q,sp,w) for q in Q for sp,w in (("EgQIBBAJ","new"),("EgIQCQ%3D%3D","all"))]
with ThreadPoolExecutor(3) as ex: rows=[v for r in ex.map(get,jobs) for v in r]
db={}
for v in rows:
    o=db.get(v["id"]); db[v["id"]]={**v,"found":(o["found"]+[v["found"]] if o else [v["found"]])}
json.dump(list(db.values()),open(str(__import__("pathlib").Path(__file__).resolve().parents[1] / "drafts" / "katha_trends.json"),"w"),ensure_ascii=False,indent=0)
V=sorted(db.values(),key=lambda v:-v["views"]); print(len(V),"different Shorts;",sum(v["age_h"]<=24*45 for v in V),"from the last 45 days")
for v in V[:70]: print(f"{v['views']:>12,} {v['age_h']/24:5.0f}d {v['id'][3:]} {v['title'][:105]}")
print("--- fastest now (views an hour, last 45 days)")
for v in sorted((v for v in V if v["age_h"]<=24*45),key=lambda v:-v["views"]/max(v["age_h"],12))[:40]: print(f"{v['views']/max(v['age_h'],12):>8,.0f}/h {v['views']:>11,} {v['age_h']/24:4.0f}d {v['id'][3:]} {v['title'][:100]}")
