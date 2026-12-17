# Peak-normalises the rendered samples, trims trailing silence and fades the last 3 ms.
# Usage: python3 trim-samples.py <dir>
import sys, wave, array, glob, os
for p in sorted(glob.glob(sys.argv[1]+'/*.wav')):
    w=wave.open(p); n=w.getnframes(); a=array.array('h', w.readframes(n)); w.close()
    peak=max(abs(x) for x in a) or 1
    rms=(sum(x*x for x in a)/len(a))**.5
    # trim trailing near-silence
    end=len(a)
    while end>1000 and abs(a[end-1])<30: end-=1
    g=0.89*32767/peak
    b=array.array('h',[max(-32767,min(32767,int(x*g))) for x in a[:end]])
    # 3 ms fade out
    f=min(144,len(b))
    for i in range(f): b[len(b)-f+i]=int(b[len(b)-f+i]*(f-i)/f)
    o=wave.open(p,'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(48000); o.writeframes(b.tobytes()); o.close()
    print(os.path.basename(p), 'peak %.3f rms %.3f frames %d->%d'%(peak/32767, rms/32767, n, end))
