"""Звуковий дизайн Краба-404. Голос і скрегіт повністю синтезовані; постріли — на семплах Drop, удари — з імпактами."""
import numpy as np, soundfile as sf, subprocess, os, sys
from scipy.signal import lfilter, butter, sosfilt, fftconvolve, resample
SR=44100; R=np.random.default_rng(404); PI2=2*np.pi
n_=lambda d:int(d*SR); T=lambda d:np.arange(n_(d))/SR
def curve(d,*pts):                       # (час 0..1, значення) у лог-шкалі
    x=np.linspace(0,1,n_(d)); return np.exp(np.interp(x,[p[0] for p in pts],np.log([p[1] for p in pts])))
def lin(d,*pts): return np.interp(np.linspace(0,1,n_(d)),[p[0] for p in pts],[p[1] for p in pts])
def smooth(n,hz): k=max(2,n//max(2,int(SR/hz)));return np.interp(np.linspace(0,k,n),np.arange(k+1),R.uniform(-1,1,k+1))
def flt(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(o,min(hi,20000),'low',fs=SR,output='sos'),x)
    return x
def svf(x,fc,q):                         # смуговий фільтр зі змінною частотою, блоками
    y=np.zeros_like(x); zi=np.zeros(2); B=64
    for i in range(0,len(x),B):
        w=PI2*min(fc[i],18000)/SR; a=np.sin(w)/(2*q); b=np.array([a,0,-a])/(1+a); A=np.array([1,-2*np.cos(w)/(1+a),(1-a)/(1+a)])
        y[i:i+B],zi=lfilter(b,A,x[i:i+B],zi=zi)
    return y
def crush(x,hz,bits=7):
    k=np.floor(np.arange(len(x))*hz/SR)*SR/hz; y=x[np.minimum(k.astype(int),len(x)-1)]; q=2**(bits-1); return np.round(y*q)/q
def norm(x,p=1.): return x*p/(np.abs(x).max()+1e-9)
def env(d,a=.004,r=.08,hold=1.): t=T(d); return np.minimum(1,t/a)*np.clip((d-t)/r,0,1)**1.5*hold
def comb(x,f,g):
    k=int(SR/f); a=np.zeros(k+1);a[0]=1;a[k]=-g; return lfilter([1],a,x)
def mix(d,*L):                           # (сигнал, старт, рівень)
    o=np.zeros(n_(d))
    for x,s,g in L: i=n_(s); m=min(len(x),len(o)-i); o[i:i+m]+=x[:m]*g
    return o
def pitch(x,k): return resample(x,int(len(x)/k))
def fade(x,d,r=.15): x=x[:n_(d)].copy(); m=min(len(x),n_(r)); x[-m:]*=np.linspace(1,0,m)**1.5; return x

# ---- метал: модальні резонатори ----
MODE=np.array([1,1.47,2.09,2.56,3.39,4.08,5.2,6.63,8.1,9.7])
def plate(x,f,dec=.4,bright=1.):
    y=np.zeros_like(x)
    for i,m in enumerate(MODE):
        w=f*m*R.uniform(.985,1.015)
        if w>17000: break
        r=np.exp(-1/(SR*dec/(1+i*.35))); y+=lfilter([1-r],[1,-2*r*np.cos(PI2*w/SR),r*r],x)*w**.25*(.8+.2*bright)**i
    return norm(y)
def clang(f,d=.8,dec=.25): x=np.zeros(n_(d)); k=n_(.004); x[:k]=R.uniform(-1,1,k)*np.linspace(1,0,k); return plate(x,f,dec)
def scrape(d,rate,f,rough=.35,dec=.05):  # stick-slip: зриви металу по металу
    n=n_(d); ph=np.cumsum(rate*(1+rough*smooth(n,60)))/SR; tick=np.diff(np.floor(ph),prepend=0)>0
    x=tick*R.uniform(.4,1,n)+R.normal(0,.012,n); a=plate(x,f,dec); b=svf(x,curve(d,(0,f*5),(.45,f*8.5),(1,f*3.6)),9)
    return norm(np.tanh(2.5*(norm(a)+.9*norm(b))))
# ---- голос: рознесені субгармоніки + FM + кільцева модуляція + форманти, що їдуть ----
VOW=dict(a=(760,1250,2900),e=(480,1900,2700),i=(300,2400,3300),o=(430,820,2500),u=(320,700,2300))
def voice(d,f0,v0,v1,ring=137.,growl=31.,fm=2.2,cr=9000,bits=7,noise=.25,size=.8,chaos=.05,grit=3.,rmix=.55):
    n=n_(d); f=f0*(1+chaos*smooth(n,38)+chaos*.6*smooth(n,130)); ph=PI2*np.cumsum(f)/SR
    s=np.sin(ph*1.414+1.5*np.sin(ph*.5)); x=np.tanh(3*np.sin(ph+fm*s))+.6*np.sin(ph*.5+fm*.7*s)+.45*np.sign(np.sin(ph*1.007))+noise*R.normal(0,1,n)
    g=np.cumsum(growl*(1+.3*smooth(n,9)))/SR; x*=.45+.55*(np.mod(g,1)<.58).astype(float)
    y=np.zeros(n); A,B=VOW[v0],VOW[v1]
    for k in range(3): y+=svf(x,curve(d,(0,A[k]*size),(1,B[k]*size)),6+2*k)*(1,.85,.7)[k]
    y=norm(y)+.22*norm(flt(x,None,300)); y=(1-rmix)*y+rmix*y*np.sin(PI2*np.cumsum(ring*(1+.12*smooth(n,6)))/SR)*1.5
    y=.6*y+.4*crush(norm(y),cr,bits); y=comb(y,ring*2.02,.45); return norm(np.tanh(grit*norm(y)))
def stutter(x,at,l,k):                   # збій: зациклений уламок
    i,m=n_(at),n_(l); g=x[i:i+m]*np.minimum(1,np.minimum(np.arange(m),np.arange(m)[::-1])/60); return np.concatenate([x[:i]]+[g*(.95**j) for j in range(k)]+[x[i+m:]])
# ---- енергія ----
def zap(d,f0,f1,fm=3.,r=2.7,k=5):
    t=T(d); f=f1+(f0-f1)*np.exp(-t*k/d); p=PI2*np.cumsum(f)/SR; return norm(np.sin(p+fm*np.exp(-t*3/d)*np.sin(p*r)))*env(d,.001,d*.7)
def sub(d,f0,f1,k=7): t=T(d); return np.tanh(1.6*np.sin(PI2*np.cumsum(f1+(f0-f1)*np.exp(-t*k/d))/SR))*np.exp(-t*3.2/d)*np.minimum(1,t/.002)*np.clip((d-t)/.05,0,1)
def crack(d=.05): return norm(flt(R.normal(0,1,n_(d)),1500)*np.exp(-T(d)*110))
def arc(d,dens=70): n=n_(d); x=(R.random(n)<dens/SR)*R.uniform(-1,1,n); y=lfilter([1],[1,-.93],x); return norm(flt(y*(1+R.normal(0,2,n)),900))*env(d,.002,d*.6)
def blast(d,lo=900,k=5): t=T(d); return norm(svf(R.normal(0,1,n_(d)),curve(d,(0,lo),(.2,lo*.4),(1,60)),.7)*np.exp(-t*k/d))
def debris(d,c=14,f=900): return norm(mix(d,*[(clang(f*R.uniform(.6,3.2),.35,R.uniform(.03,.12)),d*.75*R.beta(1.1,2.2),R.uniform(.2,.8)) for _ in range(c)]))
def servo(d,f0,f1): t=T(d); f=curve(d,(0,f0),(1,f1))*(1+.02*np.sin(PI2*23*t)); p=PI2*np.cumsum(f)/SR; return norm(np.sin(p+1.8*np.sin(p*.5)+.9*np.sin(p*3.01)))*env(d,.02,.05)
def whoosh(d,f0,f1): return norm(svf(R.normal(0,1,n_(d)),curve(d,(0,f0),(1,f1)),2.2))*np.sin(np.pi*np.linspace(0,1,n_(d)))**1.4
def load(f): x,_=sf.read(f'src/{f}.wav'); return x.mean(1) if x.ndim>1 else x
D=[load(f'd{i}') for i in range(1,6)]; IMP=load('imp')[n_(1.12):]; LAND=load('land'); MET=load('metal')
# ---- арена: синтетичний відгук ----
def ir(d,dc,lo): t=T(d); return [flt(R.normal(0,1,n_(d))*np.exp(-t*dc),lo,5200)*np.minimum(1,t/.012) for _ in range(2)]
IRS,IRL=ir(.5,11,220),ir(1.5,4.2,160)
OUT={}
AIR=dict(hurt=.7,pain=.9,agony=1.,roar=2.6,laugh=1.2,daze=1.,death=1.4,hit=2.2,shot=.8,step=2.5,landing=2.,rise=.8,explode=1.6,me=1.2,atk_mouth=2.2,atk_all=2.2,atk_claw=2.2,atk_eyes=.8,atk_pods=.8,charge_mouth=1.6,charge_claw=1.2)
def put(name,x,wet=.16,big=False,peak=.9,w=.25,drive=1.25):
    x=norm(flt(np.asarray(x,float),28)); g=AIR.get(name,AIR.get(name.rstrip('12345'),.5)); x=norm(x+g*flt(x,1500,None,1)); I=IRL if big else IRS; tail=len(I[0]); x=np.concatenate([x,np.zeros(tail)]); dl=n_(.011)
    ch=[]
    for c in (0,1):
        r=fftconvolve(x,I[c])[:len(x)]; h=flt(x,500); h=np.concatenate([np.zeros(dl),h[:-dl]])*(w if c else -w)*.5
        ch.append(x+h+norm(r)*wet*np.sqrt((x**2).mean())*6)
    y=np.stack(ch,1); y=np.tanh(drive*y/np.abs(y).max()); y*=peak/np.abs(y).max()
    a=np.abs(y).max(1); last=np.nonzero(a>.0035)[0][-1]; y=y[:last+1]; m=min(len(y),n_(.06)); y[-m:]*=np.linspace(1,0,m)[:,None]; OUT[name]=y

# ============ ГОЛОС КРАБА ============
def pain(d,f,k,v=('a','i'),glitch=0):
    c=curve(d,(0,f*.75),(.08,f*1.9),(.35,f*1.25),(1,f*.55)); a=voice(d,c,*v,ring=R.uniform(95,210),growl=R.uniform(24,44),fm=1.6+k,cr=11000-3500*k,size=R.uniform(.72,.95),grit=2.4+k*2,chaos=.05+.05*k)
    s=scrape(d*.9,curve(d*.9,(0,90),(.25,210+90*k),(1,35)),R.uniform(330,560)); e=lin(d,(0,0),(.02,1),(.5,.8),(1,0))
    x=mix(d+.12,(a*e,0,1),(s*lin(d*.9,(0,.2),(.15,1),(1,0)),.02,.5+.2*k),(servo(d*.6,1900,420),.05,.12+.08*k))
    return stutter(x,d*R.uniform(.16,.3),R.uniform(.028,.05),glitch) if glitch else x
for i,(d,f,v) in enumerate([(.5,185,('a','i')),(.42,240,('e','a')),(.58,155,('o','e')),(.46,275,('i','e')),(.54,205,('a','u'))],1): put(f'hurt{i}',pain(d,f,.35,v),.14)
for i,(d,f,v) in enumerate([(.85,150,('a','i')),(.95,120,('e','o')),(.78,190,('i','a')),(.9,135,('o','i'))],1): put(f'pain{i}',pain(d,f,.8,v,3),.2)
for i,(d,f,v) in enumerate([(1.15,125,('a','i')),(1.3,165,('i','o')),(1.1,105,('e','i'))],1):
    put(f'agony{i}',mix(d+.6,(pain(d,f,1.2,v,6),0,1),(pain(d*.7,f*2.02,1.,v,4),.07,.4),(arc(.9,120),.1,.35)),.25,True)
def roar(d,f,v=('o','a'),k=1.):
    c=curve(d,(0,f*.6),(.14,f*1.35),(.55,f*1.1),(1,f*.5)); e=lin(d,(0,0),(.07,1),(.65,.9),(1,0))
    L=[(voice(d,c*m,*v,ring=r,growl=g,fm=2.4*k,cr=8500,size=.62*z,grit=4,chaos=.07)*e,s,a) for m,r,g,z,s,a in ((1,71,23,1,0,1),(1.51,113,29,1.2,.03,.55),(.5,47,17,.85,0,.75))]
    h=voice(d*.8,curve(d*.8,(0,f*3),(.3,f*6.2),(.7,f*5),(1,f*2.2)),'e','i',ring=333,growl=47,fm=3,size=1.1,grit=3)*lin(d*.8,(0,0),(.25,1),(1,0))
    s=scrape(d*.85,curve(d*.85,(0,30),(.3,170),(.7,120),(1,22)),250,.5,.09)*lin(d*.85,(0,0),(.2,1),(1,0))
    return mix(d+.05,*L,(h,d*.1,.55*k),(s,d*.06,.95),(sub(d*.8,70,38,2),0,.4))
put('roar1',roar(2.1,88),.3,True); put('roar2',roar(2.5,104,('a','i'),1.35),.3,True)
def laugh(f,c=5):                        # глузування, коли влучив у гравця
    return mix(1.25,*[(voice(.15,curve(.15,(0,f*1.3*(.93**i)),(1,f*.7*(.93**i))),'a','e',ring=121,growl=38,size=.7,grit=3.5)*env(.15,.004,.07),.02+i*.16+R.uniform(0,.02),1-.09*i) for i in range(c)],(scrape(.5,curve(.5,(0,60),(1,14)),420)*env(.5,.02,.3),.72,.3))
put('laugh1',laugh(165),.2); put('laugh2',laugh(120,6),.2)
def chatter(d,c):                        # клацання щелеп + уривки машинної мови
    t=np.cumsum(R.uniform(.03,.09,c)); return mix(d,*[(clang(R.uniform(900,2300),.1,.018),a,R.uniform(.4,1)) for a in t],*[(voice(.09,curve(.09,(0,R.uniform(250,700)),(1,R.uniform(180,520))),*R.choice(list('aeiou'),2),ring=R.uniform(150,420),growl=60,size=1.05)*env(.09,.003,.04),a+.01,.45) for a in t[::3]])
for i in (1,2,3): put(f'idle{i}',chatter(.95,11),.2,peak=.7)
put('daze',mix(1.7,(voice(1.5,curve(1.5,(0,210),(.3,150),(1,42)),'a','u',ring=83,growl=19,fm=2,cr=5000,bits=5,size=.7)*lin(1.5,(0,.9),(.6,.7),(1,0)),0,1),(servo(1.4,1300,70),.05,.35),(scrape(1.2,curve(1.2,(0,70),(1,9)),300,.6),.25,.45)),.22,True)
dd=3.6; sc=mix(dd,(voice(dd,curve(dd,(0,120),(.12,420),(.4,360),(.7,140),(1,26)),'a','i',ring=97,growl=27,fm=3.4,cr=6000,bits=5,size=.7,grit=4.5,chaos=.12)*lin(dd,(0,0),(.04,1),(.7,.8),(1,0)),0,1),(roar(2.6,96,('a','o'),1.4),.05,.8),(scrape(3.,curve(3.,(0,120),(.4,240),(1,7)),280,.6,.1),.3,.55),(servo(2.8,2600,40),.7,.3))
put('death',stutter(stutter(sc,1.1,.06,5),2.1,.09,4),.3,True)

# ============ ПОСТРІЛИ ГРАВЦЯ: Drop + клацання + FM-зап + повітря ============
for i,(k,p,f0) in enumerate([(0,1.22,3400),(2,1.12,2900),(3,1.3,4200),(4,1.06,2500),(1,.94,2100)],1):
    b=fade(pitch(D[k],p),.62,.35); hi=1+.12*i
    put(f'shot{i}',mix(.8,(crack(),0,.55),(flt(b,55),.002,1),(zap(.24,f0,170,3+.4*i),0,.42*hi),(zap(.18,f0*1.51,300,5,1.41),.018,.2*hi),(whoosh(.42,3200,600),.03,.3),(arc(.3,160),.03,.13*i/2)),.1)
put('shotfinal',mix(2.6,(whoosh(.5,300,5200),0,.5),(servo(.45,180,2600),0,.3),(crack(.08),.42,.8),(pitch(D[1],.8),.42,1),(pitch(D[0],1.6),.44,.5),(zap(.7,5200,90,6),.42,.5),(arc(1.2,260),.45,.35)),.25,True)

# ============ ВЛУЧАННЯ В КРАБА: транзієнт + броня + саб + розряд + уламки ============
for i,(f,p) in enumerate([(310,1.25),(255,1.1),(390,1.35),(220,1.),(285,.92)],1):
    put(f'hit{i}',mix(1.1,(crack(.06),0,.7),(fade(pitch(MET,p),.7,.5),.003,.6),(clang(f,.7,.16),.004,.5),(sub(.42,190,42),0,.95),(blast(.5,2600,7),0,.6),(arc(.45,150),.05,.3),(debris(.8,8+i*2),.12,.26)),.14)
for i,p in enumerate((1.,.86,1.14),1):   # відпала деталь
    put(f'break{i}',mix(1.9,(fade(pitch(IMP,p*1.15),1.5,1.),0,.75),(clang(150*p,1.3,.4),.01,.5),(scrape(.6,curve(.6,(0,260),(1,25)),240*p)*env(.6,.01,.4),.06,.55),(sub(.7,130,30),0,.8),(debris(1.5,26,620),.2,.45),(arc(.8,190),.1,.3)),.2,True)

# ============ АТАКИ КРАБА ============
def riser(d,f0,f1,trem=(5,34)):
    t=T(d); f=curve(d,(0,f0),(1,f1)); p=PI2*np.cumsum(f)/SR; q=PI2*np.cumsum(lin(d,(0,trem[0]),(1,trem[1])))/SR
    return norm((np.sin(p+2*np.sin(p*1.5))+.5*np.sin(p*2.01))*(.55+.45*np.sin(q)))*lin(d,(0,.08),(.85,1),(1,0))
C=dict(eyes=(320,2300,('i','e'),240),claw=(110,640,('o','a'),130),pods=(180,900,('e','a'),170),mouth=(60,420,('u','a'),95),all=(55,1500,('o','i'),80))
for n,(a,b,v,f) in C.items():
    d=1.5; put(f'charge_{n}',mix(d,(riser(d,a,b),0,.7),(voice(d,curve(d,(0,f*.5),(1,f*1.5)),*v,ring=f*.8,growl=20,size=.7)*lin(d,(0,.1),(.8,.8),(1,0)),0,.5),(scrape(d*.9,curve(d*.9,(0,8),(1,130)),380,.3,.06)*lin(d*.9,(0,.2),(1,.8)),0,.32)),.18,peak=.75)
def beam(d,f,lo): 
    t=T(d); p=PI2*np.cumsum(f*(1+.03*np.sin(PI2*31*t)+.02*smooth(n_(d),50)))/SR; x=np.tanh(2.5*(np.sin(p+2.5*np.sin(p*1.003))+np.sin(p*1.5+3*np.sin(p*.25)))); return norm(x+.5*flt(R.normal(0,1,n_(d)),2500)*(.5+.5*np.sign(np.sin(PI2*57*t)))+lo*np.sin(PI2*52*t))*lin(d,(0,1),(.7,.75),(1,0))
put('atk_eyes',mix(1.6,(crack(.05),0,.6),(pitch(D[2],1.35),0,.7),(zap(.35,6200,700,5,1.9),0,.4),(beam(.85,410,.2),.015,.6),(arc(.9,220),.05,.3)),.16)
put('atk_mouth',mix(2.6,(crack(.08),0,.7),(pitch(D[1],.72),0,1),(beam(1.15,118,.9),.02,.8),(beam(1.0,356,0),.03,.3),(roar(1.2,95),.02,.35),(blast(1.2,3000,3),0,.45)),.25,True)
put('atk_claw',mix(1.7,(servo(.16,240,1500),0,.3),(clang(180,.8,.25),.07,.55),(crack(.05),.08,.5),(pitch(D[0],.84),.08,1),(zap(.5,1500,60,7,.51),.08,.5),(whoosh(.55,260,2400),.1,.45)),.18)
def rocket(p): return mix(.75,(crack(.04),0,.6),(fade(pitch(D[3],p),.5,.3),0,.8),(whoosh(.6,700*p,3600*p),.01,.6),(blast(.35,4200,6),0,.4))
put('atk_pods',mix(1.6,*[(rocket(1.35+.14*(i%3)+.05*i),i*.06*1.0+(i//3)*.02,.75) for i in range(6)]),.16)
put('atk_all',mix(3.,(crack(.09),0,.8),(pitch(D[1],.62),0,1),(pitch(D[2],1.2),.03,.5),(beam(1.3,96,1),.02,.8),(beam(1.2,520,0),.04,.35),(roar(1.5,112,('a','i'),1.3),0,.45)),.3,True)
# удар по гравцю: глухий імпакт + збій системи + писк
def me(k): 
    x=mix(1.7,(crack(.06),0,.5),(fade(pitch(IMP,.9+.12*k),1.3,.9),0,.85),(sub(.6,150,32),0,1),(norm(crush(R.normal(0,1,n_(.35)),1500+900*k,3))*env(.35,.001,.25),.02,.35),(np.sin(PI2*(3100+500*k)*T(1.1))*np.exp(-T(1.1)*4),.08,.1),(servo(.7,900,110),.12,.25)); return stutter(x,.09,.035,3)
for k in (1,2,3): put(f'me{k}',me(k),.14)

# ============ СВІТ ============
for i in (1,2,3): put(f'step{i}',mix(1.3,(sub(.55,95,26),0,1),(fade(pitch(LAND[n_(1.12):],1.1+.08*i),.9,.6),0,.6),(servo(.3,170+40*i,90),0,.3),(debris(.6,6,1400),.08,.15)),.25,True)
put('rise',mix(2.6,(fade(pitch(IMP,.85),2.4,1.6),0,.7),(scrape(1.6,curve(1.6,(0,20),(.6,150),(1,30)),170,.5,.1)*env(1.6,.1,.6),.05,.55),(servo(1.4,70,800),.05,.3),(blast(1.6,1600,3),0,.5)),.25,True)
put('landing',mix(4.,(LAND[n_(1.1):],0,.9),(fade(IMP,3.4,2.4),.0,.9),(sub(1.1,110,22),0,1),(clang(120,1.8,.55),.02,.4),(debris(1.6,22,700),.15,.3)),.3,True)
put('boom1',mix(1.6,(blast(1.5,1800,5),0,1),(sub(.9,120,28),0,.9),(fade(pitch(IMP,1.3),1.2,.9),0,.5),(debris(1.,10),.15,.25)),.22,True)
put('boom2',mix(1.4,(blast(1.2,2600,6),0,1),(sub(.7,150,34),0,.8),(clang(230,.8,.2),.01,.35),(arc(.7,200),.05,.4)),.22,True)
put('explode',mix(6.,(crack(.12),0,1),(pitch(D[1],.5),0,.8),(fade(pitch(IMP,.7),5.5,4),0,1),(LAND[n_(1.1):],.05,.7),(sub(2.2,140,18,4),0,1),(blast(3.5,3500,4),0,.9),(debris(4.,60,520),.35,.5),(arc(2.4,160),.2,.35),(scrape(1.8,curve(1.8,(0,190),(1,8)),160,.6,.12)*env(1.8,.02,1.2),.9,.4)),.35,True)

os.makedirs('out',exist_ok=True)
for f in os.listdir('out'): os.remove('out/'+f)
for n,y in OUT.items():
    sf.write(f'out/{n}.wav',y,SR); subprocess.run(['ffmpeg','-v','error','-y','-i',f'out/{n}.wav','-c:a','libmp3lame','-b:a','96k',f'out/{n}.mp3'],check=True)
import json; tot=0
for n,y in OUT.items():
    m=y.mean(1); S=np.abs(np.fft.rfft(m))**2; fr=np.fft.rfftfreq(len(m),1/SR); k=min(len(y),n_(.4)); z=os.path.getsize(f'out/{n}.mp3'); tot+=z
    print(f'{n:13s} {len(y)/SR:4.2f}s rms.4 {20*np.log10(np.sqrt((y[:k]**2).mean())):6.1f} cent {int((S*fr).sum()/S.sum()):5d} onset {np.argmax(np.abs(m)>.25)/SR*1000:5.0f}ms  low {S[fr<150].sum()/S.sum():.2f} hi {S[fr>2000].sum()/S.sum():.2f}')
print('total KB',tot//1024,len(OUT))
