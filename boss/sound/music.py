"""Музика бою: Dark Sci-Fi Action Tension (поява), Cyber Void (хвилі 1-4), Neo Punk (фінал). Кожен файл = 0.5 с хвоста + луп + 0.5 с початку, щоб шов не чути."""
import numpy as np,soundfile as sf,glob,subprocess,os,sys,pyloudnorm as pl
SR=44100;U=sys.argv[1]+'/';rd=lambda p:sf.read(glob.glob(U+p)[0])[0]
XF=int(.03*SR);PAD=SR//2;m=pl.Meter(SR);w=np.linspace(0,1,XF)[:,None]
def cut(x,parts):                        # шматки по межах тактів, стики — кросфейд з матеріалом перед входом
    P=[(int(round(a*SR)),int(round(b*SR))) for a,b in parts];o=[x[a:b].copy() for a,b in P]
    for i in range(len(P)):
        a=P[(i+1)%len(P)][0];pre=x[max(0,a-XF):a]
        if len(pre)==XF:o[i][-XF:]=o[i][-XF:]*np.sqrt(1-w)+pre*np.sqrt(w)
    return np.concatenate(o)
def save(n,x,lufs,br='128k'):
    x=x*10**((lufs-m.integrated_loudness(x))/20);a=np.abs(x);x=np.where(a>.8,np.sign(x)*(.8+.18*np.tanh((a-.8)/.18)),x);L=len(x)
    y=np.concatenate([x[-PAD:],x,x[:PAD]]);sf.write(f'mus/{n}.wav',y,SR);subprocess.run(['ffmpeg','-v','error','-y','-i',f'mus/{n}.wav','-c:a','libmp3lame','-b:a',br,f'mus/{n}.mp3'],check=True)
    print(n,f'loop {L/SR:.4f}s LUFS {m.integrated_loudness(x):.1f} pk {np.abs(x).max():.2f} seam {np.abs(x[0]-x[-1]).max():.3f} (сусідні {np.abs(np.diff(x,axis=0)).max():.2f}) {os.path.getsize(f"mus/{n}.mp3")//1024}KB')
d=rd('dark*/*main.wav');save('m_tension',cut(d,[(16/3,64/3)]),-18.5);save('m_entry',cut(d,[(64/3,128/3)]),-16)
s=[rd(f'cyber-void*/stems/*stem-0{i}.wav') for i in (1,3)];cv=rd('cyber-void*/*main-full.wav')
save('m_w1',cut(s[0]+1.6*s[1],[(8,40)]),-18.5);save('m_w2',cut(cv,[(8,24),(40,56)]),-17.3);save('m_w3',cut(cv,[(24,40),(88,104)]),-16.3);save('m_w4',cut(cv,[(104,120),(120,136)]),-15.3)
o=.07549;np_=cut(rd('neo-punk*/*main-full.wav'),[(57.6+o,96+o)]);save('m_final',np_,-13.2)
sf.write('mus/_n.wav',np.concatenate([np_,np_,np_]),SR);subprocess.run('ffmpeg -v error -y -i mus/_n.wav -af rubberband=tempo=1.25:pitch=1.0594631:transients=crisp -ar 44100 mus/_f.wav',shell=True,check=True)
f=sf.read('mus/_f.wav')[0];k=30.72;save('m_core',cut(f,[(k,2*k)]),-12.4)
