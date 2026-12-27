"""Пакує зведені звуки в контейнери: python3 pack.py <папка з mp3> <boss/snd>. Самі mp3 у репозиторій не кладемо (ліцензія Envato, п. 12)."""
import sys,glob,os,json,struct
def mix(b):
    k=0x5c;o=bytearray(b)
    for i in range(len(o)):k=(k*73+41+(i&255))&255;o[i]^=k
    return bytes(o)
src,out=sys.argv[1:3];h={};body=b""
for f in sorted(glob.glob(src+"/*.mp3")):
    n=os.path.basename(f)[:-4];d=open(f,"rb").read()
    if n.startswith("m_"):open(f"{out}/{n}.pak","wb").write(mix(d))
    else:h[n]=[len(body),len(d)];body+=d
j=json.dumps(h,separators=(",",":")).encode();open(out+"/fx.pak","wb").write(mix(struct.pack("<I",len(j))+j+body));print(len(h),"ефектів")
