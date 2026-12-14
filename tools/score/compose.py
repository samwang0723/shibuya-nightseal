"""Original score for 夜行. Times are beats, pitches are MIDI note numbers."""
import sys
from pathlib import Path
from studio import Song, bank

# Bass, open fifth and two voices. The upper voices can move over a pedal.
D=(38,45,53,64); Bb=(34,41,57,62); F=(41,48,57,65); C=(36,43,52,62)
Gm=(31,38,58,65); Am=(33,40,55,60); A=(33,40,55,61)
Eb=(39,46,55,62); Em=(40,47,55,66); Bm=(35,42,54,62)
G=(31,38,55,59); E=(40,47,56,62); Fs=(30,37,52,58)
def bed(s,t,c,d,v,strings=True):
    r,f,a,b=c
    s.play('sub',t,r-12 if r>=40 else r,d*.94,v*.84)
    s.play('mist',t,f+12,d,v*.42,-.12,.76)
    if strings:s.chords(t,[r+12,a,b],d*.94,v*.52)
def rise(s,t,beats,level):
    s.play('wash',t-beats,60,beats,level*.42,-.4)
    s.play('low',t-beats,61,beats,level*.55,reverse=True)
def down(s,t,v):
    s.play('boom',t,59,3.1,v)
    s.play('skin',t,36,1.3,v*.76)

def shibuya():
    s=Song('shibuya',74,4,20,3.8)
    # A four-note question. The train, the departure and the shrine answer it.
    ask=[(.38,69,1.1),(1.5,74,1.35),(3,76,.48,.77),(3.51,77,1.81),(6,72,1.17,.68)]
    answer=[(0,69,1.5),(1.91,67,.5,.71),(2.5,65,1.9),(4.83,64,.57,.65),(5.5,62,2.4)]
    for i,c in enumerate([D,Bb,F,C,Gm,D,Bb,A,D,C,Bb,F,Gm,Am,Bb,A,D,Bb,Gm,(33,40,50,64)]):
        t=i*4;r,f,a,b=c
        bed(s,t,c,4,.38 if i<8 or i>=16 else .54,i>=3 and i!=16)
        s.play('pno',t,r+12,3.6,.59)
        if i%2==0:s.play('mallet',t+.04,f+12,2,.21,.32,.66)
        if i in (4,8,12,16):s.play('low',t,57,4,.55)
        if 4<=i<16:
            for k,n in enumerate([f+12,b,a+12,b]):
                s.play('pno',t+.5+k,n,.92,.29-k*.02,.18,.35)
            s.play('pulse',t+2.75,r,.62,.32)
        if i in (7,15,19):rise(s,t+4,3,.46)
    for j,phrase in enumerate([ask,answer,[(0,67,1.75),(2,70,.4),(2.5,69,1.65),(5.5,65,1.65)],[(0,62,.84),(1,65,1.48),(3,69,1),(5,73,2.4)]]):
        s.line('pno',j*8,phrase,.86,echo=.23)
        s.line('pno',32+j*8,phrase,.78,echo=.16)
        s.line('vn',32+j*8,phrase,.26,shift=0,wet=.82)
    s.line('hp',64,ask,.56,echo=.22)
    s.line('pno',72,[(0,70,1.1),(1.5,69,.6),(2.5,65,1.3),(4,64,3.1)],.78,echo=.18)
    return s

def train():
    s=Song('blackout',82,5,16,4.1)
    for i,r in enumerate([28,28,29,28,24,28,26,29,28,31,29,28,24,26,29,28]):
        t=i*5
        s.play('sub',t,r,4.74,.34)
        s.play('mist',t,r+24,4.62,.17,.14,.62)
        s.play('tr',t+.05,r+12,4.84,.19 if i<8 else .32,.13,.8)
        s.play('mist',t,59 if r not in [29,26] else 60,5,.17,-.4,.83)
        # Broken 3+2 wheel pattern. Do not duplicate the diegetic door signals.
        for j in (0,.46,1.52,2.5,3,3.5,4.48):
            if i%4==3 and j>=2:continue
            s.play('dust',t+j,60,.18,.22 if j in [0,3] else .09,.29)
            if j in [0,1.52,3]:
                s.play('pz',t+j,r+12,.66,.48 if j==0 else .26)
        if i in [0,4,8,13]:
            s.play('iron',t,46,2.1,.17,-.47,1,echo=.31)
        if i in (3,7,11,15):
            s.play('pno',t+.8,64,2.68,.4,.4,.83,reverse=True)
        if i>=8 and i<14:
            s.play('vc',t,r+19,4.8,.22)
            s.play('vn',t+2,[71,72,74,71,67,69][i-8],2.6,.13)
    motif=[(.2,76,.83),(1.21,77,.65,.64),(3,71,1.65),(7.5,67,.7,.83),(8.5,71,.93,.65)]
    for j in (0,20,40,60):
        s.line('spark',j,motif,.58,shift=-12 if j==20 else 0,echo=.33,wet=.85)
        if j in [0,40]:
            s.line('pno',j+10,[(0,65,2),(2.5,64,1.9),(6.5,59,2.8)],.65,echo=.32)
        else:
            s.line('gl',j+10,[(0,79,1.4),(3,77,1.9),(5.5,76,1.9)],.27,echo=.29)
    return s

def rescue():
    # Two three-beat piano phrases leave a pocket for the real double knock.
    s=Song('mercy',66,3,16,3.5)
    for i,c in enumerate([C,G,Am,Em,F,C,G,Am,F,C,D,Am,F,C,G,G]):
        t=i*3;r,f,a,b=c
        if 5<=i<=6:continue
        s.play('pno',t,r+12,2.8,.56)
        s.play('pno',t+1,f+12,1.8,.38)
        s.play('pno',t+1.53,a+12,1.4,.26)
        if i>=7:s.chords(t,[r+12,a,b],2.96,.21)
        if i>=10:s.play('mist',t,f+12,2.9,.12)
    s.line('pno',0,[(.21,76,1.34),(1.87,79,.96),(3,74,2),(5.5,72,.4),(6,76,1.68),(8,72,.7),(9,71,2.3),(12,69,2.23)],.82,echo=.17)
    s.line('vc',20,[(1,52,2.4),(4,53,2.6),(7,55,1.4),(8.5,60,1.35),(10,62,2),(13,60,2.6)],.38)
    s.line('pno',24,[(0,69,.88),(1,72,.88),(2,76,1),(3,79,2.4),(5.51,76,.4),(6,77,2.1),(8,76,.71),(9,72,2.62),(12,69,1.55),(14,67,1.6),(16,64,1.38),(18,62,3),(22,67,1.41)],.75,echo=.2)
    return s

def shrine():
    s=Song('shrine',64,4,16,4.6)
    # The leading grace notes answer the opening piano in D minor pentatonic.
    lead=[(.38,69,1.1),(1.78,72,.18,.62),(2,74,1.74),(4.5,77,1.05),(6,74,.64),(7,72,1.58),(10,69,2.13)]
    for i,r in enumerate([38,38,36,33,31,38,41,36,38,41,43,38,36,33,31,33]):
        t=i*4
        s.play('mist',t,r+12,4.1,.35,-.27,.87)
        s.play('vc',t,r+7,3.96,.17,.27,.8)
        if i in (0,6,8,14):
            s.play('mallet',t,62 if i!=6 else 65,3.7,.36,.19,.92,echo=.2)
            s.play('gl',t+.02,86 if i!=6 else 89,3.8,.13,.2,.99)
        if i%4 in (0,2):
            for j,n in enumerate([r+12,r+19,[65,65,67,65][i//4],74]):
                s.play('hp',t+j*(.13 if i%4==0 else .47),n,3.51,.54-.05*j,.22,.69,echo=.16)
        if i%4 in (1,3):
            s.play('hp',t,r+12,2.5,.46,.1,.84)
            s.play('hp',t+2.51,72 if i%4==1 else 69,1.68,.43,.36,.82)
        if i in (3,7,11,15):s.play('wash',t,60,3.5,.098,.21,.75)
    s.line('fl',0,lead,.42,wet=.82,echo=.12)
    s.line('hp',11,[(0,62,1.3),(1.5,65,.64),(2,67,1.6),(3.17,69,.84),(4,72,1.7)],.69,echo=.19)
    s.line('fl',16,[(0,67,2.05),(2.71,69,.19),(3,72,1),(4,69,2.02),(7.02,65,2.5),(11,67,1.39),(13.53,72,1.57)],.4,wet=.85)
    s.line('fl',32,[(.49,74,1.25),(2.24,77,.69),(3.01,79,1.5),(5.54,77,.8),(6.5,74,1.8),(9,72,1.04),(10.34,74,2.93)],.45,wet=.78)
    s.line('hp',47.4,lead,.74,shift=-12,echo=.31)
    s.line('fl',52,[(0,69,1.4),(2.2,67,1.51),(5.15,65,1.82),(7.5,62,2.94)],.4,wet=.79)
    return s

def palms():
    s=Song('practice',96,3,24,2.75)
    scale=[[50,57,62,65,69],[48,55,60,62,67],[43,50,55,62,65],[45,52,57,60,67]]
    for i,k in enumerate([0,0,1,1,2,0,1,3,0,1,2,3,0,0,2,1,2,1,0,3,2,0,1,3]):
        t=i*3;notes=scale[k]
        s.play('vc',t,notes[0],2.8,.23)
        if 8<=i<20:
            s.play('skin',t,41,1,.51)
            s.play('skin',t+2.5,48,.4,.26)
            s.play('mist',t,notes[-1],3,.2)
        s.play('wood',t+.01,59,1,.31,pan=-.31)
        if i%4!=3:s.play('stick',t+1.5,63,.42,.15,pan=.33)
        for j,u in enumerate(([0,1,3,2,4,3],[0,None,2,3,None,4],[0,2,1,3,4,None])[i%3]):
            if u is not None:s.play('hp',t+j*.5,notes[u],1.51,.55 if j==0 else .36,echo=.11)
    for i in (0,24,48):
        s.line('mallet',i,[(.25,69,1.1),(1.75,74,1.22),(4,72,1.82),(6,67,1.68),(9.5,65,1.46),(11,62,1.5)],.52,echo=.24)
    s.line('fl',12,[(0,67,1.75),(2,69,.63),(3,74,2.47),(6,72,2.24),(9,69,2.6)],.29)
    s.line('fl',36,[(.31,74,1.51),(2,77,.82),(3,79,2.37),(6.33,77,1.5),(8,74,1),(9,72,2)],.3)
    s.line('hp',60,[(0,67,2),(2,69,1.42),(4,74,1.78),(6,72,2),(9,69,2.8)],.66)
    return s

def night_run():
    s=Song('seals',112,4,24,2.8)
    for i,c in enumerate([D,D,Bb,C,D,D,Bb,A,Gm,Bb,D,C,Gm,Am,Bb,A,D,F,Bb,C,D,C,Gm,A]):
        t=i*4;r,f,a,b=c
        bed(s,t,c,4,.53,8<=i<20)
        for j,x in enumerate((0,.75,1.5,2.5,3,3.5)):
            n=(r,f,r,f,r+12,f)[j]
            s.play('pulse',t+x,n+12,.65,.57 if j%2==0 else .37,pan=-.16,echo=.19)
            if i%4!=3 or j<4:s.play('sp',t+x,n+12,.5,.53 if j%2==0 else .31)
        for k in range(8):
            if i>=4:s.play('dust',t+k*.5,60,.31,.18 if k%2 else .086,-.34)
        for x in ([0,1.5,2.75] if i%2==0 else [0,2.5]):
            s.play('kick',t+x,r,.82,.93)
        s.play('stick',t+2,56,1,.4,.36)
        if i in [0,8,16]:down(s,t,.72)
        if i in (7,15,23):rise(s,t+4,2.66,.75)
        if i%8<4:
            s.line('vs',t,[(.5,b,.51),(1.5,a+12,.61),(2,b,.51),(3.49,f+12,.47)],.41)
    for j in (0,32,64):
        s.line('pno',j,[(.22,69,1.23),(1.5,74,1.48),(3,76,.42),(3.5,77,2.17),(6,74,1.3),(8,69,2),(11,67,1),(12,64,2.25)],.86,echo=.27)
        s.line('hn' if j==32 else 'spark',j+16,[(0,62,2.6),(3,65,1.2),(5,64,2.1),(8,62,2.84),(11,57,1.42),(13,61,2.33)],.44,wet=.71)
    return s

def crimson():
    s=Song('crimson',146,6,24,2.6)
    roots=[28,28,29,28,31,29,28,35,28,29,28,31,33,29,26,35,28,28,29,28,24,26,29,35]
    for i,r in enumerate(roots):
        t=i*6
        s.play('sub',t,r,5.8,.64)
        s.play('tr',t,r+12,5.9,.34 if i<16 else .24)
        for j in range(6):
            accent=1 if j in (0,3) else .57
            if i%4==3 and j>3:continue
            s.play('sp',t+j,r+[12,19,12,24,19,12][j],.74,.64*accent)
            if 4<=i<20:s.play('vs',t+j,r+[31,36,31,31,36,31][j],.69,.51*accent)
        for j in [0,.6,3,5.02]:
            s.play('skin',t+j,38 if j in [0,3] else 45,1,.88 if j==0 else .44,-.14 if j<3 else .14)
        if i%2==0:s.play('boom',t,61,3,.79)
        if i%4==3:
            s.play('iron',t+2,53,2,.26,.33,.78)
            rise(s,t+6,3,.61)
        if i%4==0:
            s.play('vn',t,76,4.9,.26,-.34,.86)
            s.play('vn',t+2.1,77,2.27,.15,.41,.83)
    for j in (0,48,96):
        s.line('gl',j,[(.32,88,1.36),(1.45,89,1,.63),(3,83,2.41),(9,79,1.7),(10,83,1.64)],.41,echo=.23)
        s.line('pno',j+12,[(0,65,1.8),(3,71,1.89),(6,64,2.2),(10,59,1.41)],.89,echo=.19)
        s.line('vc',j+24,[(0,59,4.61),(6,60,3.2),(9,57,2.09),(12,55,5.7),(18,54,4.39)],.47)
    return s

def avenue():
    s=Song('avenue',104,4,24,2.9)
    for i,c in enumerate([Bm,Bm,G,D,Em,Em,G,Fs,Bm,D,G,A,Bm,D,Em,Fs,G,G,Am,Bm,D,Em,G,Fs]):
        t=i*4;r,f,a,b=c
        bed(s,t,c,4,.44,i%8>=4)
        for j,k in enumerate([0,.75,1.5,2.25,3,3.5]):
            s.play('pulse',t+k,[r+12,f+12,a,b,f+12,a][j],.69,.52 if j in (0,3) else .32,pan=.3 if j%2 else -.3,echo=.24)
        if i>=3 and i not in [15,16,17]:
            s.play('kick',t,r,.8,.89)
            s.play('kick',t+2.5,r,.67,.64)
            s.play('snare',t+2,58,.78,.39,-.18,.37)
            for k in [0,1,2,3]:
                s.play('dust',t+k+.5,60,.29,.23,-.38)
        if i%8==7:rise(s,t+4,3,.66)
        if i in [0,8,18]:s.play('low',t,62,3.57,.77)
    for i in (0,32,64):
        s.line('mallet',i,[(.49,66,.82),(1.51,71,2.12),(4.5,69,.84),(6,66,.72),(7,62,1.31),(9,67,2.16),(12,66,1.49),(14,62,1)],.8,echo=.31)
        s.line('hn' if i!=32 else 'vc',i+16,[(0,52,2.83),(3,55,1.65),(5,59,2.75),(8,55,2.56),(11,52,1.38),(12.56,54,2.85)],.4)
    return s

def crowd():
    s=Song('horde',132,4,32,2.14)
    for i,c in enumerate([Bm,Bm,G,A,Bm,Bm,Em,Fs,Bm,D,G,A,Em,Em,G,Fs]*2):
        t=i*4;r,f,a,b=c
        accent=i%4==0
        s.play('sub',t,r,3.83,.77)
        for k in range(8):
            if i%8==7 and k>=4:break
            p=[r,r,f,r,r,f,r+12,f][k]
            v=.82 if k in (0,3,6) else .39
            s.play('sp',t+k/2,p+12,.51,v)
            if i%16>3:
                s.play('vs',t+k/2,[a,b,b][k%3]+(12 if k%3==0 else 0),.51,v*.58)
            if not 16<=i<20:
                s.play('dust',t+k/2+.25,60,.22,.12 if k%2 else .19,.29)
        for u in ([0,1.5,3] if i%2==0 else [0,.75,2.5,3.5]):
            s.play('kick',t+u,34,1,.92 if u==0 else .68)
            s.play('pulse',t+u,r+12,.61,.48,pan=.06)
        if accent:down(s,t,.84)
        if i%8<7:
            for k in [1,3]:
                s.play('snare',t+k,60,.84,.52)
                s.play('skin',t+k,41,.71,.43)
        else:
            rise(s,t+4,2.71,.76)
            for k in range(5):s.play('skin',t+2.5+.25*k,48-k*2,.71,.44+k*.07,.44-.22*k)
        if i>=16:s.chords(t,[r+12,a,b],3.94,.3)
    for t in (0,32,64,96):
        s.line('hn',t,[(0,47,2.21),(3,54,1.02),(4.5,59,2.1),(8,55,3),(12,52,2.4),(15,49,1)],.48,wet=.64)
        s.line('pno',t+16,[(0,71,1.2),(1.51,69,.89),(3,66,1.6),(6,62,1.55),(8,64,2.02),(11,67,1),(12,66,2.5)],.81,echo=.21)
    return s

def tower():
    s=Song('tower',92,4,24,3.45)
    bars=[D,Eb,D,(33,40,52,58),D,F,Eb,A,Gm,Bb,Eb,D,Gm,Bb,Am,A,D,D,Bb,C,Gm,Eb,A,A]
    for i,c in enumerate(bars):
        t=i*4;r,f,a,b=c
        bed(s,t,c,4,.61)
        if i in (0,4,8,12,16,20):down(s,t,1.04)
        for j in ([0,2.5] if i%2==0 else [1.5,2.5,3.25]):
            s.play('skin',t+j,38,1.4,.79 if j==0 else .57)
            s.play('wood',t+j,54,1,.47,.3)
        if i>2:
            for k,n in enumerate((r,f,r+12,f,r,f,r+12,f)):
                s.play('sp',t+k*.5,n+12,.55,.54 if k in [0,3,6] else .29)
        if i%4==3:rise(s,t+4,3.71,.69)
    for t in (0,32,64):
        s.line('hn',t,[(0,50,1.91),(2,57,1.63),(4,58,3.76),(8,57,2.25),(10.45,53,1.4),(12,52,3.92)],.55,wet=.7)
        s.line('gl',t,[(1.5,81,1.7),(5,82,2.5),(8,81,2.8)],.28,wet=.93,echo=.22)
        s.line('vn',t+16,[(0,69,1.19),(1.5,74,1.45),(3.2,76,.76),(4,77,3.37),(8,75 if t!=32 else 72,2.8),(11,70,1.33),(13,73,2.53)],.34,wet=.78)
    return s

def duel():
    s=Song('duel',120,4,32,2.63)
    for i,c in enumerate([D,D,Eb,A,D,D,Bb,A,Gm,D,Eb,F,Gm,Bb,A,A,D,Eb,D,A,D,Eb,Bb,A,Bb,C,D,F,Gm,Eb,A,A]):
        t=i*4;r,f,a,b=c
        s.play('sub',t,r,3.91,.77)
        s.play('tr',t,r+12,4.1,.29 if i<8 else .46)
        # The teacher speaks over the first eight bars. Massed strings enter on the reveal.
        if i<8:
            s.play('pno',t,r+12,3.6,.72,wet=.8)
            if i%2==0:s.play('iron',t+.53,42,3.56,.27,.33,1)
            if i>=4:s.play('vn',t,a+12,3.71,.19)
        else:
            for j,n in enumerate([r,f,r,r+12,f,r,r,f]):
                level=.86 if j in (0,3,6) else .42
                s.play('sp',t+.5*j,n+12,.5,level)
                s.play('vs',t+.5*j,[a+12,b,f+12,b][j%4],.48,level*.81)
            if i>=16:s.chords(t,[a,b],3.85,.38)
            for j in (0,1.5,3):
                s.play('skin',t+j,38 if j==0 else 45,1.1,.9,-.34 if j==1.5 else .32)
                s.play('kick',t+j,31,.82,.82)
            for j in ([.75,1.25,2.5,3.5] if i%4==3 else [.75,2.5]):
                s.play('skin',t+j,51,.63,.52,-.26)
        if i%2==0:down(s,t,.97)
        if i%4==3:rise(s,t+4,3,.86)
    s.line('mallet',0,[(1,69,2),(6,70,2.8),(9,69,1.27),(12,61,3),(18,62,2.51),(24,65,3.22),(29,64,2.7)],.56,echo=.24)
    for t in (32,64,96):
        s.line('hn',t,[(0,50,1.52),(1.5,50,.85),(3,57,2.36),(6,53,1.85),(8,51,3),(12,52,2.95),(16,55,2.9),(20,58,2.6),(23,57,4.14),(29,49,2.11)],.55)
        s.line('vn',t+16,[(0,74,2.58),(3,77,1.52),(5,79,2.6),(8,76,2.55),(11,73,3.5)],.42)
    return s

def flight():
    s=Song('flight',84,4,12,3.91)
    for i,c in enumerate([D,Bb,F,C,Gm,Bb,C,D,Bb,C,Am,A]):
        t=i*4;r,f,a,b=c
        bed(s,t,c,4,.49 if i<9 else .28)
        for j,n in enumerate([r+12,f+12,a+12,b,f+12,b]):
            if i<9:s.play('hp',t+j*.5,n,1.6,.43 if j%3==0 else .27)
        if i in (0,2,4,6,8):s.play('low',t,55,3,.69)
        if i in (2,6):rise(s,t+4,3,.52)
    s.line('vc',0,[(0,50,2.03),(2.5,57,1.55),(4,58,3.83),(8,60,2.55),(11,57,1.1),(12,55,3.7)],.46)
    s.line('hn',16,[(0,55,3.4),(4,58,3.5),(8,60,2.78),(12,62,3.61)],.41)
    s.line('vn',24,[(.28,67,1.5),(2,72,1.18),(3.12,76,.81),(4,77,3.33),(8,74,2.62),(11,72,3.72)],.35)
    s.line('pno',36,[(0,64,2.6),(5,60,.88),(7,57,3.5)],.59,echo=.37,wet=.92)
    return s

if __name__=='__main__':
    bank(Path(sys.argv[1]))
    for fn in [shibuya,night_run,train,crimson,rescue,avenue,crowd,tower,duel,flight,shrine,palms]:
        if len(sys.argv)==2 or fn.__name__ in sys.argv[2:]:
            fn().write()
