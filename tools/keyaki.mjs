// Native vector art for Omote-sando. Run node tools/keyaki.mjs /path/to/Iansui.ttf
import {writeFileSync,mkdtempSync,copyFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
let seed=7113
function rand(){return (seed=Math.imul(16807,seed)>>>0)/4294967296}
const dirt=mkdtempSync(tmpdir()+'/keyaki-')
copyFileSync(process.argv[2],dirt+'/iansui.ttf')
writeFileSync(dirt+'/fonts.conf','<fontconfig><dir>/usr/share/fonts</dir><dir>'+dirt+'</dir><cachedir>'+dirt+'</cachedir></fontconfig>')
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="4096">'
const rect=(x,y,w,h,c,o=1)=>svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>'
const text=(x,y,size,c,msg)=>svg+='<text x="'+x+'" y="'+y+'" fill="'+c+'" style="font-family:Noto Sans CJK JP;font-weight:700;font-size:'+size+'px" text-anchor="middle">'+msg+'</text>'
const grad=(n,c,dir=0)=>svg+='<linearGradient id="'+n+'" '+(dir?'x2="0" y2="100%"':'')+'>'+c.map((col,i)=>'<stop offset="'+i/(c.length-1)+'" stop-color="'+col+'"/>').join('')+'</linearGradient>'
grad('window',['#322729','#9f623b','#f3bd78','#fff0bd','#ffce82','#b36a37','#634530','#372a27'])
grad('shade',['#171922','#806543','#f0c383','#845333','#462c25','#101d29'],1)
grad('pavement',['#617883','#7d8582','#536774','#708591','#516877'],1)
grad('block',['#293c4a','#142635','#47636b','#101f2a','#1d3b4a'],1)
grad('silver',['#32414c','#bcbbc3','#5e7c84','#cdcebd','#3c5361'])
rect(0,0,4096,2732,'#14232d')
// Four shop elevations, drawn from the department-store lighting study.
// The three moving window reflections are rendered by the game.
const path=(d,c,o=1)=>svg+='<path d="'+d+'" fill="'+c+'" opacity="'+o+'"/>'
const oval=(x,y,w,h,c,o=1)=>svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'" opacity="'+o+'"/>'
grad('boutique',['#23191b','#6d442c','#e19c58','#f8cf8b','#ad703b','#2c2122'],1)
grad('wood',['#170f12','#92582d','#352024','#aa6229','#472318'],1)
grad('coat',['#0e1016','#544138','#151619','#6d5a46','#292027','#110e14'])
grad('silk',['#855737','#eed393','#a0734b','#ebd49d','#fff6d7','#bb8f5d','#7f5539'])
grad('bag',['#36201c','#a2743f','#432716','#1d1315'],1)
for(let j=0;j<4;j++){
 svg+='<g transform="translate('+((j%2)*1520)+' '+(Math.floor(j/2)*670)+')">'
 rect(0,0,1520,670,'url(#boutique)')
 rect(0,0,1520,670,'url(#window)',.41)
 for(let i=0;i<380;i++)rect(i*4,12,rand()*3+1,601,i%2?'#211511':'#fff2d9',rand()*.136)
 if(j===1||j===3){
  rect(0,0,1520,666,'#251312',.61)
  const palette=['#bd8c53','#7b512e','#755447','#2e2121','#44332f','#362831','#cdaf86','#ab784d','#704938','#ae5433']
  for(let k=0;k<5;k++){
   const x=18+k*297
   for(let h=0;h<(j===1?6:3);h++){
    const y=66+(j===1?92:185)*h,ht=j===1?84:177
    rect(x,y,295,ht,'url(#boutique)',.85)
    rect(x,y,295,ht,'#1f1418',j===1?.48:.13)
    if(j===1){
     for(let off=13;off<266;){
      const wide=5+rand()*16,tall=41+rand()*39,X=x+off,Y=y+ht-tall
      rect(X,Y,wide,tall,palette[Math.floor(rand()*10)])
      rect(X,Y,1.74,tall,'#ffeaac',.79);rect(X+wide*.66,Y,wide*.35,tall,'#17131a',.34)
      for(const v of [5,9,14,31,tall-8])rect(X+2,Y+v,wide-4,1+rand(),rand()>.6?'#523a28':'#fce1a1',rand())
      off+=wide+1
     }
    }else{
     svg+='<g transform="translate('+(x+146)+' '+(y+131)+') scale('+(rand()*.39+.73)+')">'
     oval(0,7,98,9,'#271b15',.49)
     path('M-38 -45 Q-37 -125 0 -125 Q38 -125 38 -45 H30 Q31 -117 0 -117 Q-30 -117 -30 -45Z','#231d1c')
     path('M-80 0L-69 -74H69L80 0Z','url(#bag)')
     path('M-69 -74L-42 -32H42L69 -74L38 -40H-38Z','#e9af56')
     rect(-9,-42,18,13,'#ffdb87');rect(-6,-39,12,7,'#714f20')
     for(let t=-72;t<72;t+=5)rect(t,-5,2,1,'#cca252')
     svg+='</g>'
    }
    rect(x,y+ht,294,11,'url(#wood)')
    rect(x,y+ht+1,294,2,'#deb67b')
    if(j===3)rect(x+2,y,291,6,'#ffffda')
   }
   rect(x,45,12,588,'url(#silver)');rect(x+13,45,8,582,'#180f18')
  }
  if(j===1)for(let k=0;k<3;k++){
   const x=320+k*440
   rect(x,0,5,158,'#3e2215')
   path('M'+(x-62)+' 136h124l28 85h-180Z','url(#window)')
   oval(x,221,89,10,'#fff9c9')
  }
 }else{
  rect(78,259,1368,6,'url(#wood)')
  for(let i=0;i<41;i++){
   const x=86+i*33,t=410+rand()*80
   path('M'+x+' 265l12 21 12 5 14 115 -9 2 -6 -65 13 '+(t-340)+'h-46l10 -114 -6 20 -7 -3 5 -74z',i%3===0?'url(#silk)':'url(#coat)',.87)
  }
  for(let i=0;i<3;i++){
   svg+='<g transform="translate('+(367+i*393)+' '+(i===1?0:26)+') scale('+(i===1?1:.93)+')">'
   rect(-130,526,260,94,'url(#silk)')
   rect(-144,522,288,7,'#f9e8b6');oval(0,518,113,11,'#543824',.77)
   for(const d of [-1,1]){
    rect(d*32-15,313,33,191,'url(#coat)')
    oval(d*38,507,28,14,'#161619')
   }
   rect(-13,146,26,51,'url(#silk)')
   oval(0,132,24,34,'url(#silk)')
   path('M-55 189L-17 172L0 198L17 172L55 189Q72 197 78 227L103 356L83 362L48 241L39 285L'+(j===2?'67 437L-69 437':'132 513Q0 537 -132 513')+'L-39 285L-48 241L-83 362L-103 356L-78 227Q-72 197 -55 189Z',j===2?'url(#coat)':'url(#silk)')
   for(let k=-4;k<=4;k++)path('M'+(k*7)+' 285L'+(k*(j===2?13:27))+' '+(j===2?433:511)+'l9 0Z','#25151a',.44*rand())
   path('M-51 190L-17 171L0 277L-41 215L-30 208Z M51 190L17 171L0 277L41 215L30 208Z','#fce6c3',.49)
   rect(-43,275,86,9,'url(#wood)');rect(-8,274,16,13,'#deb461')
   for(let k=0;k<4;k++)oval(0,294+k*26,4,4,'#bd8e53')
   svg+='</g>'
  }
 }
 for(let i=0;i<11;i++){
  const x=68+i*139
  rect(x-18,29,36,8,'#fffce0');oval(x,38,46,23,'#ffdaa6',.16)
  path('M'+(x-12)+' 36h24l72 211h-168Z','#fff0ac',.076)
 }
 rect(0,0,1520,27,'url(#wood)');rect(0,626,1520,44,'url(#wood)')
 for(const x of [0,228,562,958,1292,1510]){
  rect(x,0,10,670,'#160f18');rect(x+2,0,2,670,'#fed392',.86)
 }
 for(let i=0;i<7;i++)rect(rand()*1460,25,rand()*60,607,'#abbfcf',.073)
 rect(15,609,1490,5,'#ffe49d')
 svg+='</g>'
}
// Doors and fascia patterns redrawn over a developed side, nose and tail.
// The car body, glass, badge, light bar, wheels and trim keep distinct volume.
grad('whitecar',['#91a1ad','#feffff','#dfe5e6','#85929f','#f5f5ed'],1)
grad('car',['#090c14','#303845','#060c14','#141821','#313342','#070911'],1)
grad('redlens',['#2a0909','#f2271c','#670508','#ff4532','#2a0c15'],1)
grad('lens',['#384350','#b2d5e2','#101622','#fefeff','#55758f'],1)
rect(2048,3012,2048,618,'url(#car)')
rect(2048,3012,2048,192,'url(#whitecar)')
rect(2048,3205,2048,6,'#798595')
rect(2048,3519,2048,9,'#424753')
for(let i=0;i<13;i++)rect(2048+i*181,3012,rand()*91,618,'#9aafe5',.044)
text(2910,3374,112,'#f0f6fa','警 視 庁')
svg+='<text x="3395" y="3370" text-anchor="middle" style="font-family:Liberation Sans;font-size:87px;letter-spacing:4px;font-weight:bold" fill="#e9eef5">POLICE</text>'
for(let j=0;j<2;j++){
 const x=2048+1024*j
 rect(x,3634,1024,462,'url(#car)');rect(x,3634,1024,j?151:117,'url(#whitecar)')
 for(let i=0;i<2;i++){
  const xx=x+i*707
  rect(xx,3718,317,96,j?'url(#redlens)':'url(#lens)')
  for(let n=0;n<25;n++)rect(xx+12*n,3722,3,81,'#fff9ef',.237)
  rect(xx+22,3956,278,55,'#080c10');rect(xx+43,3983,227,11,j?'#ff2633':'#dbf0ff')
 }
 for(let i=0;i<12;i++)rect(x+329,3759+i*22,366,5,j?'#26333f':'#aabec6')
}
// Glazed office floors
for(let i=0;i<8;i++)for(let j=0;j<7;j++){
 const x=3040+i*132,y=j*192
 rect(x+6,y,125,180,'url(#block)')
 if(rand()>.68){
  rect(x+8,y+4,121,165,rand()>.4?'#ffd796':'#acf0ff',rand()*.63)
  rect(x+14,y+15,101,8,'#fffcd8',.65)
  rect(x+12,y+121,64,49,'#354553',.73)
 }
 for(let k=0;k<16;k++)rect(x+11,y+34+k*8,113,2,'#111722',.35)
}
// Rain darkened stone and glazed ceramic. Each tile gets its own aggregate.
for(let j=0;j<8;j++)for(let i=0;i<6;i++){
 const x=i*340,y=1350+j*171
 rect(x+2,y+2,337,168,'url(#pavement)')
 rect(x+2,y+2,337,168,'#051a2a',.25*rand()+.12)
 rect(x+4,y+2,334,2,'#d4ecf0',.32)
 for(let k=0;k<310;k++)rect(x+4+rand()*325,y+4+159*rand(),1+4*rand(),1+2*rand(),k%2?'#0e171f':'#91b6ae',.42*rand())
}
rect(2048,1350,2048,281,'#ffc44d')
text(2344,1554,164,'#191c23','↑ A2')
text(3318,1537,117,'#141a23','表参道ヒルズ方面')
rect(2048,1644,2048,280,'#102337')
text(3023,1840,136,'#f3edd3','表参道交差点改札  ↑')
rect(2048,1936,2048,234,'#171c24')
text(3064,2102,115,'#ffe3a2','O M O T E S A N D O   H I L L S')
rect(2048,2184,1030,537,'#124855')
text(2560,2415,154,'#ffecc6','表 参 道')
text(2560,2601,97,'#d5f3ed','Omote-sando')
for(let k=0;k<4;k++){
 rect(3086,2184+k*135,1008,129,['#432b2a','#243042','#4a4950','#213128'][k])
 text(3586,2284+k*135,83,'#fff2cd',['Y O R U','一 期 一 会','A T E L I E R','欅　書　房'][k])
}
writeFileSync(dirt+'/plate.svg',svg+'</svg>')
execFileSync('inkscape',[dirt+'/plate.svg','--export-filename='+dirt+'/plate.png'],{env:{...process.env,FONTCONFIG_FILE:dirt+'/fonts.conf'}})
execFileSync('g++',['-O3','-ffast-math','-fopenmp','tools/avenue-brush.cpp','-o',dirt+'/brush'])
execFileSync('bash',['-o','pipefail','-c','magick plate.png -depth 8 rgb:- | ./brush | magick -size 4096x4096 -depth 8 rgb:- master.png'],{cwd:dirt})
for(const [name,options] of [['chapter03/keyaki',[]],['keyaki',['-resize','624x624!']]])
 execFileSync('magick',[dirt+'/master.png',...options,'-quality','92','docs/art/'+name+'.webp'])
rmSync(dirt,{recursive:true})
