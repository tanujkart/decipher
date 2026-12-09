F='font-family="-apple-system, Helvetica Neue, sans-serif"'
M='font-family="Menlo, Courier New, monospace"'
INK='#1d2420'; G='#2f7d4f'; SOFT='#e7f2ea'; LINE='#cfd6d1'; RED='#c0352b'; AMB='#e8a33d'; BLUE='#2f6fb0'
def lines(x,y,n,w=170,gap=16,skip=()):
    o=''
    ws=[1,.92,.97,.8,.95,.88,1,.75,.93,.9,.98,.7,.94,.86,.6]
    for i in range(n):
        o+=f'<rect x="{x}" y="{y+i*gap}" width="{w*ws[i%len(ws)]:.0f}" height="6" rx="3" fill="{LINE}"/>'
    return o
def pill(cx,cy,r,c='#f6bf98'):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}" stroke="rgba(0,0,0,.22)" stroke-width="1.5"/><line x1="{cx-r*.6}" y1="{cy}" x2="{cx+r*.6}" y2="{cy}" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>'
def chip(x,y,w,icon,text):
    return f'<rect x="{x}" y="{y}" width="{w}" height="50" rx="25" fill="#fff" stroke="{LINE}" stroke-width="1.5"/>{icon}<text x="{x+58}" y="{y+31}" {F} font-size="17" font-weight="700" fill="{INK}">{text}</text>'

S={}
# 1 Reads the paperwork
hl=''.join(f'<rect x="76" y="{y-5}" width="176" height="16" rx="3" fill="#ffe38a" opacity=".85"/>' for y in (112,192,256))
S[1]=f'''
<rect x="60" y="40" width="210" height="320" rx="10" fill="#fff" stroke="#e4e0d6" stroke-width="2"/>
<rect x="80" y="62" width="100" height="10" rx="5" fill="{INK}" opacity=".75"/>
{hl}{lines(80,96,15)}
<path d="M256 115 C 300 115, 300 98, 340 98" fill="none" stroke="{G}" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>
<path d="M256 195 C 300 195, 300 198, 340 198" fill="none" stroke="{G}" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>
<path d="M256 259 C 300 259, 300 298, 340 298" fill="none" stroke="{G}" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>
{chip(340,73,220,pill(371,98,14),'Warfarin 5 mg')}
{chip(340,173,220,f'<circle cx="371" cy="198" r="14" fill="none" stroke="{INK}" stroke-width="2.5"/><path d="M371 190 V198 L377 202" stroke="{INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/>','Every morning')}
{chip(340,273,220,f'<rect x="358" y="286" width="26" height="24" rx="4" fill="#fff" stroke="{INK}" stroke-width="2.5"/><rect x="358" y="286" width="26" height="7" fill="{BLUE}"/><circle cx="371" cy="302" r="3" fill="{RED}"/>','Blood test weekly')}
'''
# 2 Builds the day
S[2]=f'''
<defs><linearGradient id="day" x1="0" x2="1"><stop offset="0" stop-color="#8fcbf5"/><stop offset=".55" stop-color="#fde9b5"/><stop offset=".78" stop-color="#f3a77a"/><stop offset="1" stop-color="#2b3566"/></linearGradient></defs>
<rect x="50" y="90" width="500" height="170" rx="18" fill="url(#day)"/>
<circle cx="96" cy="130" r="18" fill="#ffd23f"/>
<path d="M512 118 a16 16 0 1 0 14 22 a12 12 0 1 1 -14 -22z" fill="#f4f1de"/>
<rect x="50" y="220" width="500" height="40" fill="#d9b88f" opacity=".9"/>
<rect x="50" y="220" width="500" height="40" rx="0" fill="none"/>
<path d="M50 242 V260 a18 18 0 0 0 18 0" fill="none"/>
{pill(120,205,15)}{pill(156,207,12,'#ffffff')}
<ellipse cx="420" cy="207" rx="18" ry="11" fill="#ffffff" stroke="rgba(0,0,0,.22)" stroke-width="1.5"/>
<ellipse cx="300" cy="207" rx="18" ry="11" fill="#ffffff" stroke="rgba(0,0,0,.22)" stroke-width="1.5"/>
<line x1="50" y1="290" x2="550" y2="290" stroke="{INK}" stroke-width="2"/>
''' + ''.join(f'<line x1="{x}" y1="284" x2="{x}" y2="296" stroke="{INK}" stroke-width="2"/><text x="{x}" y="322" text-anchor="middle" {F} font-size="16" font-weight="700" fill="{INK}">{t}</text>' for x,t in ((138,'8 AM'),(300,'2 PM'),(420,'8 PM'),(520,'10 PM'))) + f'''
<g transform="translate(300 60)"><rect x="-80" y="-18" width="164" height="36" rx="18" fill="#fff6e3" stroke="{AMB}" stroke-width="2"/><path d="M-52 9 L-40 -11 L-28 9 Z" fill="{AMB}"/><text x="-40" y="6" text-anchor="middle" {F} font-size="12" font-weight="800" fill="#fff">!</text><text x="-18" y="6" {F} font-size="14" font-weight="700" fill="#8a5a0b">Check timing</text></g>
<path d="M300 78 V188" stroke="{AMB}" stroke-width="2" stroke-dasharray="3 5"/>
'''
# 3 Translates and double-checks
def tcard(x,lab,l1,l2,col):
    return f'<rect x="{x}" y="90" width="160" height="150" rx="14" fill="#fff" stroke="#e4e0d6" stroke-width="2"/><rect x="{x}" y="90" width="160" height="34" rx="14" fill="{col}"/><rect x="{x}" y="110" width="160" height="14" fill="{col}"/><text x="{x+80}" y="113" text-anchor="middle" {F} font-size="13" font-weight="800" fill="#fff" letter-spacing="1">{lab}</text><text x="{x+80}" y="168" text-anchor="middle" {F} font-size="17" font-weight="700" fill="{INK}">{l1}</text><text x="{x+80}" y="194" text-anchor="middle" {F} font-size="17" font-weight="700" fill="{INK}">{l2}</text>'
def arr(x): return f'<path d="M{x} 165 H{x+28}" stroke="{G}" stroke-width="3" stroke-linecap="round"/><path d="M{x+20} 157 L{x+30} 165 L{x+20} 173" fill="none" stroke="{G}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
def ok(x,t): return f'<rect x="{x}" y="285" width="140" height="42" rx="21" fill="{SOFT}" stroke="#b9d9c4" stroke-width="1.5"/><circle cx="{x+24}" cy="306" r="11" fill="{G}"/><path d="M{x+18} 306 l4 4 l8 -8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="{x+44}" y="312" {F} font-size="16" font-weight="700" fill="#1f5c39">{t}</text>'
S[3]=tcard(30,'ENGLISH','Take 5 mg','every morning',INK)+arr(194)+tcard(225,'ESPAÑOL','Tome 5 mg','cada mañana',G)+arr(389)+tcard(420,'CHECK','Take 5 mg','each morning',BLUE)+ok(70,'Drug')+ok(230,'Dose')+ok(390,'Time')
# 4 Draws each step
S[4]=f'''
<g transform="translate(70 50) rotate(-3)">
<rect width="210" height="290" rx="16" fill="#fff" stroke="#e4e0d6" stroke-width="2"/>
<defs><clipPath id="c1"><rect width="210" height="130" rx="16"/></clipPath><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fcbf5"/><stop offset="1" stop-color="#fde9b5"/></linearGradient></defs>
<g clip-path="url(#c1)"><rect width="210" height="130" fill="url(#sky)"/><circle cx="170" cy="32" r="15" fill="#ffd23f"/><rect y="96" width="210" height="34" fill="#d9b88f"/>{pill(80,86,17)}
<path d="M118 92 h50 a25 18 0 0 1 -50 0z" fill="#fff" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/></g>
<circle cx="26" cy="26" r="15" fill="{INK}"/><text x="26" y="32" text-anchor="middle" {F} font-size="16" font-weight="800" fill="#fff">1</text>
<rect x="18" y="150" width="140" height="13" rx="6" fill="{INK}"/><rect x="18" y="178" width="170" height="8" rx="4" fill="#b8c2bc"/><rect x="18" y="194" width="130" height="8" rx="4" fill="#b8c2bc"/>
<rect x="18" y="226" width="110" height="34" rx="17" fill="{SOFT}" stroke="#b9d9c4" stroke-width="2"/><path d="M34 237 h6 l8 -6 v22 l-8 -6 h-6z" fill="#1f5c39"/><rect x="58" y="240" width="56" height="8" rx="4" fill="#1f5c39" opacity=".6"/>
</g>
<g transform="translate(320 50) rotate(3)">
<rect width="210" height="290" rx="16" fill="#fff" stroke="#e4e0d6" stroke-width="2"/>
<defs><clipPath id="c2"><rect width="210" height="130" rx="16"/></clipPath></defs>
<g clip-path="url(#c2)"><rect width="210" height="130" fill="#fbe6e3"/></g>
<path d="M105 38 C 75 50, 72 95, 98 104 C 128 98, 138 58, 105 38z" fill="#4f9a3e"/><path d="M103 44 C 100 70, 100 88, 98 104" stroke="#2d6b25" stroke-width="2.5" fill="none"/>
<circle cx="105" cy="70" r="44" fill="none" stroke="{RED}" stroke-width="8"/><line x1="74" y1="39" x2="136" y2="101" stroke="{RED}" stroke-width="8" stroke-linecap="round"/>
<circle cx="26" cy="26" r="15" fill="{INK}"/><text x="26" y="32" text-anchor="middle" {F} font-size="16" font-weight="800" fill="#fff">2</text>
<rect x="18" y="150" width="120" height="13" rx="6" fill="{INK}"/><rect x="18" y="178" width="170" height="8" rx="4" fill="#b8c2bc"/><rect x="18" y="194" width="150" height="8" rx="4" fill="#b8c2bc"/>
<rect x="18" y="226" width="110" height="34" rx="17" fill="{SOFT}" stroke="#b9d9c4" stroke-width="2"/><path d="M34 237 h6 l8 -6 v22 l-8 -6 h-6z" fill="#1f5c39"/><rect x="58" y="240" width="56" height="8" rx="4" fill="#1f5c39" opacity=".6"/>
</g>
'''
# 5 Human sign-off
rows=''.join(f'<rect x="108" y="{y}" width="20" height="20" rx="5" fill="{G}"/><path d="M112 {y+10} l4 4 l8 -8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="140" y="{y+6}" width="{w}" height="8" rx="4" fill="{LINE}"/>' for y,w in ((110,120),(150,140),(190,100),(230,130)))
S[5]=f'''
<rect x="80" y="50" width="240" height="310" rx="14" fill="#c9a77a"/>
<rect x="94" y="70" width="212" height="278" rx="8" fill="#fff"/>
<rect x="160" y="38" width="80" height="30" rx="8" fill="#8c8f8d"/>
{rows}
<g transform="translate(250 300) rotate(-12)"><circle r="44" fill="none" stroke="{G}" stroke-width="4"/><circle r="36" fill="none" stroke="{G}" stroke-width="1.5"/><text y="6" text-anchor="middle" {F} font-size="11" font-weight="900" fill="{G}" letter-spacing=".5">APPROVED</text></g>
<circle cx="450" cy="140" r="42" fill="#f1c9a5"/>
<path d="M408 128 a42 42 0 0 1 84 0 q-20 -14 -42 -10 q-22 -4 -42 10z" fill="#3b2f2a"/>
<path d="M370 330 q0 -110 80 -110 q80 0 80 110z" fill="#4f8fbf"/>
<path d="M430 222 l20 34 l20 -34" fill="#3a76a6"/>
<rect x="470" y="262" width="40" height="26" rx="4" fill="#fff"/><rect x="476" y="270" width="28" height="4" rx="2" fill="{LINE}"/><rect x="476" y="278" width="20" height="4" rx="2" fill="{LINE}"/>
<path d="M412 236 q-6 30 10 46" stroke="#2b2b2b" stroke-width="3" fill="none"/><circle cx="424" cy="286" r="7" fill="#8c8f8d"/>
'''
# 6 Keeps a record
def blk(x,lab,h,icon):
    return f'<rect x="{x}" y="140" width="110" height="130" rx="14" fill="#fff" stroke="#e4e0d6" stroke-width="2"/>{icon}<text x="{x+55}" y="235" text-anchor="middle" {F} font-size="14" font-weight="800" fill="{INK}">{lab}</text><text x="{x+55}" y="256" text-anchor="middle" {M} font-size="11.5" fill="#727c76">{h}</text>'
def link(x): return f'<ellipse cx="{x}" cy="205" rx="12" ry="7" fill="none" stroke="{G}" stroke-width="3.5"/><ellipse cx="{x+14}" cy="205" rx="12" ry="7" fill="none" stroke="{G}" stroke-width="3.5"/>'
doc=lambda x:f'<rect x="{x+40}" y="160" width="30" height="40" rx="4" fill="#fff" stroke="{INK}" stroke-width="2.5"/><rect x="{x+46}" y="170" width="18" height="3" fill="{INK}"/><rect x="{x+46}" y="178" width="18" height="3" fill="{INK}"/><rect x="{x+46}" y="186" width="12" height="3" fill="{INK}"/>'
gear=lambda x:f'<circle cx="{x+55}" cy="180" r="16" fill="none" stroke="{INK}" stroke-width="2.5"/><circle cx="{x+55}" cy="180" r="5" fill="{INK}"/>'+''.join(f'<rect x="{x+52}" y="158" width="6" height="8" fill="{INK}" transform="rotate({a} {x+55} 180)"/>' for a in range(0,360,60))
globe=lambda x:f'<circle cx="{x+55}" cy="180" r="18" fill="none" stroke="{INK}" stroke-width="2.5"/><ellipse cx="{x+55}" cy="180" rx="8" ry="18" fill="none" stroke="{INK}" stroke-width="2"/><line x1="{x+37}" y1="180" x2="{x+73}" y2="180" stroke="{INK}" stroke-width="2"/>'
person=lambda x:f'<circle cx="{x+55}" cy="172" r="9" fill="{INK}"/><path d="M{x+37} 200 q0 -18 18 -18 q18 0 18 18z" fill="{INK}"/>'
S[6]=f'''
<g transform="translate(300 85)"><rect x="-20" y="-6" width="40" height="32" rx="6" fill="{G}"/><path d="M-12 -6 v-8 a12 12 0 0 1 24 0 v8" fill="none" stroke="{G}" stroke-width="5"/><circle cy="9" r="4" fill="#fff"/></g>
{blk(24,'Source','a3f9…',doc(24))}{link(140)}{blk(170,'Extract','7c1e…',gear(170))}{link(286)}{blk(316,'Translate','e04b…',globe(316))}{link(432)}{blk(462,'Approved','91d2…',person(462))}
<text x="300" y="320" text-anchor="middle" {F} font-size="15" fill="#45504a">Each entry is sealed to the one before it</text>
'''
for n,body in S.items():
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="1200" height="800"><rect width="600" height="400" fill="#f7f5f0"/>{body}</svg>'
    open(f'decipherstep{n}.svg','w').write(svg)
    open(f'_s{n}.html','w').write(f'<!DOCTYPE html><html><body style="margin:0">{svg}</body></html>')
