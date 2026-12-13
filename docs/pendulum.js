// Angular springs driven by changes in the pose. Bound the integration step
// rather than tuning the damping for one particular display refresh rate.
export function pendulum(frequency,damping,limit){
 let previous,value=0,speed=0
 return (angle,dt)=>{
  if(previous===undefined||dt>.2){
   previous=angle;value=speed=0
  }
  if(dt<=0)return value
  speed-=(angle-previous)*frequency
  previous=angle
  const n=Math.ceil(dt*120),h=dt/n
  for(let i=0;i<n;i++){
   speed-=h*frequency*(frequency*value+2*damping*speed)
   value+=h*speed
   if(Math.abs(value)>limit){value=Math.sign(value)*limit;speed=0}
  }
  return value
 }
}
