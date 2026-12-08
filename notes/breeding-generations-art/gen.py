INK="#0d0d12"; LIME="#b6ff3c"; GOLD="#ffc61a"; PUR="#7a4cf0"; RED="#d9072d"; CREAM="#f4ecd8"; PANEL="#16161f"; MUTE="#b9b4a3"
HF="font-family:'Barlow Condensed','Inter',sans-serif;font-weight:800"
BF="font-family:'Inter',sans-serif;font-weight:500"

def text(x,y,s,size=32,fill=CREAM,anchor="middle",style=BF,extra=""):
    return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" style="{style}" {extra}>{s}</text>'

def plant(cx,base,h,cl,cr,w=1.0):
    # simple stylised plant: stem + 3 leaf pairs; left leaves colour cl, right colour cr
    out=[]
    out.append(f'<rect x="{cx-26*w}" y="{base-34}" width="{52*w}" height="34" rx="6" fill="#050507" stroke="{GOLD}" stroke-width="3"/>')
    top=base-34-h
    out.append(f'<line x1="{cx}" y1="{base-34}" x2="{cx}" y2="{top}" stroke="{CREAM}" stroke-width="4"/>')
    n=3
    for i in range(n):
        y=base-34-h*(0.25+0.28*i)
        L=(46-8*i)*w
        for side,col in((-1,cl),(1,cr)):
            x2=cx+side*L
            out.append(f'<path d="M{cx} {y} Q{cx+side*L*0.5} {y-L*0.55} {x2} {y-L*0.15} Q{cx+side*L*0.5} {y+L*0.15} {cx} {y}Z" fill="{col}" stroke="{INK}" stroke-width="2.5"/>')
    out.append(f'<ellipse cx="{cx}" cy="{top-8}" rx="{13*w}" ry="{24*w}" fill="{cl}" stroke="{INK}" stroke-width="2.5"/>')
    out.append(f'<path d="M{cx} {top-32*w} a{13*w} {24*w} 0 0 1 0 {48*w}Z" fill="{cr}"/>')
    return "".join(out)

COL={"A":LIME,"a":PUR}
def gt(cx,base,g,h=120,w=1.0,label=True):
    s=plant(cx,base,h,COL[g[0]],COL[g[1]],w)
    if label: s+=text(cx,base+44,g,34,CREAM,"middle",HF)
    return s

def arrow(x1,y1,x2,y2,col=GOLD):
    return f'<path d="M{x1} {y1} L{x2} {y2}" stroke="{col}" stroke-width="5" fill="none" marker-end="url(#ah)"/>'

DEFS=f'''<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="{GOLD}"/></marker>
<pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.7" fill="#ffffff" opacity="0.035"/></pattern></defs>'''

def panel(x,y,w,h,title,sub=None):
    s=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="{PANEL}" stroke="{GOLD}" stroke-width="3"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="url(#grain)"/>'
    s+=text(x+w/2,y+56,title,46,GOLD,"middle",HF)
    if sub: s+=text(x+w/2,y+96,sub,28,MUTE)
    return s

def wrap(body,W=1600,H=1100):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="{INK}"/><rect width="{W}" height="{H}" fill="url(#grain)"/>{DEFS}{body}</svg>'


H=1100
def wrapH(body): return wrap(body,1600,H)

def pots(b,x0,step,base,items,w=0.9,lab=True):
    for i,(g,h) in enumerate(items):
        b.append(gt(x0+i*step,base,g,h,w,lab))

def d1():
    b=[]
    b.append(text(800,64,"P → F1 → F2: WHY F1 IS ALIKE AND F2 SPLITS",54,CREAM,"middle",HF))
    py,ph,pw=100,880,740
    for side,(px,title) in enumerate([(40,"TEXTBOOK: TRUE-BREEDING PARENTS"),(820,"REAL CANNABIS: MIXED PARENTS")]):
        b.append(panel(px,py,pw,ph,title))
        cx=px+pw/2
        b.append(text(px+40,py+195,"P",42,GOLD,"start",HF)); b.append(text(px+40,py+232,"parents",27,MUTE,"start"))
        pa,pb=("AA","aa") if side==0 else ("Aa","Aa")
        b.append(gt(cx-60,py+285,pa,80,1.0)); b.append(gt(cx+60,py+285,pb,80,1.0)); b.append(text(cx,py+240,"×",50,GOLD,"middle",HF))
        b.append(arrow(px+325,py+335,px+325,py+380))
        lab,sub=("F1","first cross") if side==0 else ("“F1”","on the pack")
        b.append(text(px+40,py+460,lab,42,GOLD,"start",HF)); b.append(text(px+40,py+497,sub,27,MUTE,"start"))
        if side==0:
            pots(b,px+270,110,py+510,[("Aa",80)]*4)
            b.append(text(cx+40,py+605,"All four get one A and one a.",29,CREAM)); b.append(text(cx+40,py+642,"Same genes, same look.",29,CREAM))
            b.append(arrow(px+325,py+655,px+325,py+695))
            b.append(text(px+40,py+755,"F2",42,GOLD,"start",HF)); b.append(text(px+40,py+792,"F1 × F1",27,MUTE,"start"))
            pots(b,px+270,110,py+815,[("AA",55),("Aa",55),("Aa",55),("aa",55)],0.8)
        else:
            pots(b,px+270,110,py+510,[("AA",100),("Aa",80),("Aa",65),("aa",50)])
            b.append(text(cx+40,py+605,"Labeled F1, but it already splits.",29,CREAM))
            b.append(f'<rect x="{px+30}" y="{py+670}" width="{pw-60}" height="170" rx="14" fill="{INK}" stroke="{LIME}" stroke-width="3"/>')
            b.append(text(cx,py+725,"F1 only means “first generation",32,LIME,"middle",HF+";letter-spacing:0.5px"))
            b.append(text(cx,py+762,"of this cross.”",32,LIME,"middle",HF+";letter-spacing:0.5px"))
            b.append(text(cx,py+812,"Uniform needs true-breeding parents.",29,CREAM))
    b.append(text(800,1030,"A = one version of a gene, a = another. One-gene teaching example; real traits involve many genes.",27,MUTE))
    b.append(text(800,1070,"Illustration by The Stoner Post.",27,GOLD))
    return wrapH("".join(b))

def d2():
    b=[]
    b.append(text(800,64,"S1 AND BACKCROSS (BX1 → BX3)",54,CREAM,"middle",HF))
    py,ph,pw=100,880,740
    px=40; b.append(panel(px,py,pw,ph,"S1: ONE PLANT, SELFED"))
    cx=px+pw/2
    b.append(text(cx,py+110,"a female plant, made to shed pollen",28,MUTE))
    b.append(gt(cx-60,py+330,"Aa",110,1.1))
    b.append(f'<path d="M{cx+10} {py+215} C{cx+200} {py+160} {cx+230} {py+330} {cx+30} {py+315}" stroke="{GOLD}" stroke-width="5" fill="none" marker-end="url(#ah)"/>')
    b.append(text(cx+205,py+170,"own pollen",29,GOLD))
    b.append(arrow(cx-60,py+395,cx-60,py+450))
    b.append(text(px+40,py+520,"S1",42,GOLD,"start",HF)); b.append(text(px+40,py+557,"seeds",27,MUTE,"start"))
    pots(b,px+270,110,py+610,[("AA",80),("Aa",80),("Aa",80),("aa",80)])
    b.append(text(cx+40,py+700,"Siblings, not clones. A mixed mother (Aa)",29,CREAM)); b.append(text(cx+40,py+738,"passes on a reshuffled mix, so S1s can split.",29,CREAM))
    b.append(f'<rect x="{px+30}" y="{py+780}" width="{pw-60}" height="70" rx="14" fill="{INK}" stroke="{LIME}" stroke-width="3"/>')
    b.append(text(cx,py+825,"Feminized = female-only seed. S1 is one route.",30,LIME,"middle"))
    qx=820
    b.append(panel(qx,py,pw,ph,"BACKCROSS: STEPPING BACK","average share of genes from the recurrent parent"))
    b.append(f'<rect x="{qx+70}" y="{py+150}" width="26" height="26" rx="5" fill="{PUR}"/>'); b.append(text(qx+108,py+172,"donor parent",28,CREAM,"start"))
    b.append(f'<rect x="{qx+380}" y="{py+150}" width="26" height="26" rx="5" fill="{LIME}"/>'); b.append(text(qx+418,py+172,"recurrent parent",28,CREAM,"start"))
    rows=[("F1",50,"donor × recurrent"),("BX1",75,"F1 × recurrent"),("BX2",87.5,"BX1 × recurrent"),("BX3",93.75,"BX2 × recurrent")]
    bx=qx+190; bw=500
    for i,(lab,pct,desc) in enumerate(rows):
        y=py+240+i*140
        b.append(text(qx+40,y+42,lab,46,GOLD,"start",HF))
        b.append(f'<rect x="{bx}" y="{y}" width="{bw}" height="56" rx="12" fill="{PUR}"/>')
        b.append(f'<rect x="{bx+bw*(1-pct/100)}" y="{y}" width="{bw*pct/100}" height="56" rx="12" fill="{LIME}"/>')
        b.append(text(bx+bw*(1-pct/100)+bw*pct/200,y+40,("%g"%pct)+"%",32,INK,"middle",HF))
        b.append(text(bx,y+96,desc,27,MUTE,"start"))
    b.append(text(qx+pw/2,py+800,"Each step halves what is left of the donor.",30,CREAM))
    b.append(text(qx+pw/2,py+840,"Averages only; real plants vary around them.",27,MUTE))
    b.append(text(800,1030,"A = one version of a gene, a = another. Simplified teaching example, not a grow guide.",27,MUTE))
    b.append(text(800,1070,"Illustration by The Stoner Post.",27,GOLD))
    return wrapH("".join(b))

open("breeding-p-f1-f2.svg","w").write(d1())
open("breeding-s1-backcross.svg","w").write(d2())
