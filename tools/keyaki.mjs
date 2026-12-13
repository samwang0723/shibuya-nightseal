// Native vector art for Omote-sando. Run node tools/keyaki.mjs /path/to/Iansui.ttf
import {writeFileSync,mkdtempSync,copyFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
let seed=7113
function rand(){return (seed=Math.imul(16807,seed)>>>0)/4294967296}
const dirt=mkdtempSync(tmpdir()+'/keyaki-')
copyFileSync(process.argv[2],dirt+'/iansui.ttf')
writeFileSync(dirt+'/fonts.conf','<fontconfig><dir>'+dirt+'</dir><cachedir>'+dirt+'</cachedir></fontconfig>')
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="2732">'
const rect=(x,y,w,h,c,o=1)=>svg+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" opacity="'+o+'"/>'
const text=(x,y,size,c,msg)=>svg+='<text x="'+x+'" y="'+y+'" fill="'+c+'" style="font-family:Iansui;font-size:'+size+'px" text-anchor="middle">'+msg+'</text>'
const grad=(n,c,dir=0)=>svg+='<linearGradient id="'+n+'" '+(dir?'x2="0" y2="100%"':'')+'>'+c.map((col,i)=>'<stop offset="'+i/(c.length-1)+'" stop-color="'+col+'"/>').join('')+'</linearGradient>'
grad('window',['#322729','#9f623b','#f3bd78','#fff0bd','#ffce82','#b36a37','#634530','#372a27'])
grad('shade',['#171922','#806543','#f0c383','#845333','#462c25','#101d29'],1)
grad('pavement',['#617883','#7d8582','#536774','#708591','#516877'],1)
grad('block',['#293c4a','#142635','#47636b','#101f2a','#1d3b4a'],1)
grad('silver',['#32414c','#bcbbc3','#5e7c84','#cdcebd','#3c5361'])
rect(0,0,4096,2732,'#14232d')
// Four display windows. Individually shaded folds and hems, rails, recessed coves.
for(let j=0;j<4;j++){
 const x=j*760
 rect(x,0,760,1340,'url(#shade)')
 rect(x,0,760,1340,'url(#window)',.49)
 for(let k=0;k<44;k++)rect(x+17*k,0,3,1310,'#23252f',.115)
 for(let k=0;k<2;k++){
  const h=k*429+436
  rect(x+35,h,696,6,'#775837')
  for(let i=0;i<13;i++){
   const m=x+51+i*52,t=h+45+rand()*42,l=190+116*rand()
   const color=['#5e4336','#614136','#26343d','#8d6848','#485765','#f3d6a1','#d8a268','#482932','#ceba9a'][Math.floor(9*rand())]
   svg+='<path d="M'+(m+15)+' '+h+'v17l-14 12 -13 35 7 '+l+' 43 -5 -4 -'+(l+42)+' -19 -12z" fill="'+color+'"/>'
   rect(m+6,h+39,8,l+12,'#fff9b8',.21);rect(m+16,h+47,15,l-8,'#251426',.28)
  }
 }
 for(let i=0;i<4;i++){
  const m=x+93+i*185
  rect(m-32,103,64,12,'#fff5c4')
  svg+='<path d="M'+(m-28)+' 114l-62 256h180l-62 -256z" fill="#fff3cc" opacity=".17"/>'
 }
 for(let i=0;i<5;i++)rect(x+24+i*145,1250+rand()*60,128,9,'#ffeeaa',.2)
 rect(x,0,760,1340,['#8f5121','#131e28','#adc9bd','#120d19'][j],[.09,.7,.18,.18][j])
 // Each shop has a different depth and display, with street reflections on the outer pane.
 if(j===2){
  rect(x+18,303,711,991,'#251914',.78)
  const spine=['#977655','#c29869','#ba9c72','#272532','#484440','#79403c','#b2a08b','#b99a6c']
  for(let shelf=0;shelf<6;shelf++){
   const base=447+156*shelf
   rect(x+24,base,707,12,'#251e1b')
   rect(x+24,base+12,707,5,'#ffe8ad')
   for(let col=0;col<29;col++){
    const start=x+28+col*24,h=84+48*rand()
    rect(start,base-h,20,h,spine[Math.floor(rand()*8)])
    rect(start,base-h+9,20,5,'#e6c084',.72)
    rect(start+2,base-13,16,4,'#c8b28e',.71)
    rect(start+4,base-h+21,3,41,'#fffbc4',.22)
   }
  }
  rect(x+58,163,642,109,'#1e1d22')
  text(x+378,247,67,'#fdddaf','欅　書　房')
 }else if(j===0||j===3){
  rect(x+31,299,684,995,'#251920',.41)
  rect(x+135,1121,489,151,'url(#shade)')
  rect(x+129,1116,501,12,'#ffdf94')
  rect(x+154,1147,454,114,'#332923',.96)
  text(x+381,1225,50,'#f6e2c8',j?'A T E L I E R':'Y O R U')
  svg+='<g transform="translate('+x+',0)"><ellipse cx="379" cy="1107" rx="162" ry="16" fill="#271e1c" opacity=".72"/><path d="M330 744h97l24 337 -48 2 -23 -248 -16 242 -57 4z" fill="#2a2731"/><path d="M340 1065l22 7 -3 39h-95q-2 -18 39 -24l7 -26zm64 0 l47 -4 4 23q50 6 45 26h-95z" fill="#161821"/><path d="M359 385h38v96h-38z" fill="#bfb9ac"/><ellipse cx="378" cy="363" rx="43" ry="63" fill="url(#silver)"/><path d="M324 447l46 -12 11 34 18 -36 43 14q30 8 41 57l49 221 -42 13 -45 -150 22 281 -170 2 17 -282 -42 150 -40 -13 49 -231q11 -43 43 -48z" fill="'+(j?'#442633':'#e1c3a4')+'"/><path d="M327 446l48 138 -18 286 -59 -2 21 -273 -5 -131zm72 2l-14 419 61 -2 -36 -266 17 -148z" fill="#331e19" opacity=".37"/><path d="M326 450l43 -20 12 159 -42 -94 10 -9zm112 2l-37 -22 -19 159 42 -94 -11 -11z" fill="#ffe8c9" opacity=".63"/><path d="M451 459l28 48 51 215 -15 5 -49 -211z" fill="#ffe1ae" opacity=".65"/></g>'
  for(let i=0;i<4;i++)rect(x+379,595+i*55,9,9,'#8c644b')
 }
 for(let h=0;h<7;h++){
  rect(x+28,323+105*h,689,5,'#91b8cb',.18)
  for(let i=0;i<6;i++)rect(x+32+i*116,327+105*h,109,95,(i+h)%5?'#103248':'#c7e9ff',.13)
 }
 for(let i=0;i<6;i++){
  rect(x+34+i*118,284,6,987,'#91b6cd',.31)
  rect(x+37+i*118,291,7,975,'#102030',.21)
 }
 rect(x+57,0,6,1322,'#f4d484',.54)
 rect(x+67,0,3,1322,'#fff5d1',.74)
 rect(x,0,8,1340,'#101822')
 rect(x+738,0,22,1340,'url(#silver)')
 rect(x+28,0,4,1340,'#fff5d9',.48)
 rect(x,263,760,13,'#292628')
 rect(x,1322,760,12,'#ffed98')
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
for(const [name,options] of [['chapter03/keyaki',[]],['keyaki',['-resize','720x480!']]])
 execFileSync('magick',[dirt+'/plate.png',...options,'-quality','96','docs/art/'+name+'.webp'])
rmSync(dirt,{recursive:true})
