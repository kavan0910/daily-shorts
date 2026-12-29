from playwright.sync_api import sync_playwright
W={'w1':('गणपति बप्पा','font-size:128px;top:240px'),'w2':('मोरया!','font-size:210px;top:200px'),'cta':('Like & subscribe for Bappa','font-size:60px;top:1390px'),
 's1':('वक्रतुण्ड महाकाय','font-size:104px;top:250px'),'s2':('सूर्यकोटि समप्रभ','font-size:104px;top:250px'),'s3':('निर्विघ्नं कुरु मे देव','font-size:104px;top:1380px'),'s4':('सर्वकार्येषु सर्वदा','font-size:104px;top:1380px')}
with sync_playwright() as p:
    b=p.chromium.launch(); g=b.new_page(viewport={'width':1080,'height':1920})
    for n,(t,c) in W.items():
        g.set_content(f"<body style='margin:0'><div id=x style=\"position:absolute;left:0;width:1080px;text-align:center;font-family:'Kohinoor Devanagari','Devanagari MT',Georgia;font-weight:700;color:#FFE6AC;-webkit-text-stroke:14px #2A1206;paint-order:stroke fill;filter:drop-shadow(0 0 22px rgba(255,170,40,.55));{c}\"><span>{t}</span></div>")
        w=g.evaluate("document.querySelector('span').getBoundingClientRect().width"); assert w<960,(n,w)
        g.screenshot(path=n+'.png',omit_background=True)
