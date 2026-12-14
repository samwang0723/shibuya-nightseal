// Native phone UI art. Landscape on disk to use one streamed 4096px row.
export function paint(c){
 const {PI,sin,cos,exp}=Math
 const u=c.getContext('2d')
 c.width=4096;c.height=2160
 u.translate(4096,0);u.rotate(PI/2);u.scale(2160/430,4096/932)
 const ramp=(x,y,w,h,...colors)=>{
  const g=u.createLinearGradient(x,y,w,h)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  return g
 }
 u.fillStyle=ramp(0,0,80,932,'#040d1b','#143055','#326481','#e09e88','#1c324a','#071222')
 u.fillRect(0,0,430,932)
 let seed=62471
 const r=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 for(let i=0;i<290;i++){
  u.globalAlpha=.13+r()*.74;u.fillStyle='#ddf6ff'
  u.beginPath();u.arc(r()*430,r()*396,.19+r()*.84,0,PI*2);u.fill()
 }
 u.globalAlpha=1
 const moon=u.createRadialGradient(284,428,38,284,428,151)
 moon.addColorStop(0,'#fff0d080');moon.addColorStop(1,'#ffa36900')
 u.fillStyle=moon;u.fillRect(0,200,430,612)
 u.fillStyle='#fff3d9';u.beginPath();u.arc(284,428,42,0,2*PI);u.fill()
 // Original dusk landscape. Each ridge has its own tree line and haze.
 for(let k=0;k<7;k++){
  const h=516+39*k
  u.fillStyle=ramp(0,h-38,0,h+156,['#866272','#624d68','#3a415b','#213654','#122846','#0a1c33','#040f22'][k],k<4?'#d48975':'#172e45')
  u.beginPath();u.moveTo(-1,940)
  for(let x=-1;x<=431;x+=.125){
   const y=h+sin(x*.019+k*2.34)*35+sin(x*.0052+k)*46+cos(x*.073+k)*6+
    1.4*sin(x*.84)+.6*cos(x*1.34)-r()*(1+.22*k*k)
   u.lineTo(x,y)
  }
  u.lineTo(431,940);u.fill()
 }
 // One illuminated train in the valley, and its lights in the mist.
 for(let i=0;i<130;i++){
  const x=95+r()*309,y=594+r()*18+cos(x*.019)*7
  u.fillStyle=r()>.6?'#ffca91':'#fdaa7288';u.fillRect(x,y,.42+1.3*r(),.44+1.1*r())
 }
 const text=(str,x,y,size,w=500)=>{
  u.font=w+' '+size+'px "Liberation Sans",sans-serif';u.fillStyle='#edfbff';u.textAlign='center';u.fillText(str,x,y)
 }
 text('SOS',60,36,13,700)
 text('10 / 31',215,116,21,500)
 text('00:17',215,221,117,600)
 u.fillStyle='#fcfcfd';u.beginPath();u.roundRect(208,74,14,11,3);u.fill()
 u.strokeStyle='#fcfcfd';u.lineWidth=2.4;u.beginPath();u.arc(215,74,4.5,PI,2*PI);u.stroke()
 u.fillStyle='#030408';u.beginPath();u.roundRect(154,12,122,35,18);u.fill()
 u.fillStyle='#091b2d';u.beginPath();u.arc(258,29,6.7,0,2*PI);u.fill()
 u.fillStyle='#365681';u.beginPath();u.arc(260,27,1.46,0,2*PI);u.fill()
 u.strokeStyle='#eeffffba';u.lineWidth=1.5;u.beginPath();u.roundRect(354,25,26,12,3.6);u.stroke()
 u.fillStyle='#fe543a';u.beginPath();u.roundRect(356,27,5,8,1);u.fill()
 u.fillStyle='#edeffc';u.fillRect(382,29,1.6,4)
 for(let j=0;j<4;j++)u.fillRect(325+j*5,32-j*2.4,3.6,4+j*2.4)
 for(const x of [68,362]){
  u.fillStyle='#77859961';u.beginPath();u.arc(x,843,29,0,2*PI);u.fill()
  u.strokeStyle='#def2ff40';u.lineWidth=1;u.stroke()
 }
 u.fillStyle='#e7f5ff';u.beginPath();u.roundRect(348,834,28,19,4);u.fill()
 u.fillRect(355,831,14,4);u.fillStyle='#303f52';u.beginPath();u.arc(362,843,6,0,PI*2);u.fill()
 u.fillStyle='#d8e8f8';u.beginPath();u.roundRect(143,917,144,5,2.5);u.fill()
 u.fillStyle=ramp(0,0,430,900,'#fff0','#ffffff0a','#ffffff02','#bfb0a218','#ffffff09','#ffffff00');u.fillRect(0,0,430,932)
}
