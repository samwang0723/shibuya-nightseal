// Distances along the escape route, measured in metres from the sliding doors.
export const doorZ=-6.7,doorX=5.33,landing=8.1,steps=16,tread=.33,rise=.18
export const bottom=landing+steps*tread,drop=steps*rise,gate=bottom+12.8,finishX=doorX+gate+2.9
export const floorAt=x=>-drop*Math.max(0,Math.min(1,(x-doorX-landing)/(bottom-landing)))
export function routeStage(x){
 const d=x-doorX
 return d<-.3?0:d<landing-.55?1:d<bottom-.35?2:d<gate-.65?3:4
}
export function destination(x,z){
 if(x<3.8&&Math.abs(z-doorZ)>.45)return {x:3.45,z:doorZ}
 return {x:x<5.2?6.1:Math.min(finishX+1,x+4.6),z:doorZ}
}
export function corridorWidth(x){
 const d=x-doorX
 if(d<1)return .88
 if(d<landing-.6)return 1.09
 if(d<bottom+.25)return .89
 if(d<gate-1.5)return 1.5
 if(d<gate+.7)return .65
 return 1.23
}
export const span=6.55,threshold=doorX+gate+span
export const finalTime=10.6
function ease(t){
 t=Math.max(0,Math.min(1,t))
 return t*t*(3-2*t)
}
export function boarding(t){
 const open=ease((t-.58)/.99)*(1-ease((t-5.54)/1.05))
 const walk=ease((t-1.05)/4.15)
 const look=ease((t-4.75)/2.42)
 const glance=ease((t-5.84)/1.87)*(1-ease((t-8.14)/1.98))
 const x=finishX+(threshold+1.44-finishX)*walk
 const lift=ease((x-threshold+.31)/.54)
 const departure=.59*Math.max(0,Math.min(t,finalTime)-8.11)**2
 return {open,x,lift,look,walk,glance,departure}
}
