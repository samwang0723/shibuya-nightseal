// Seconds in each shot, measured on the game clock so pause also holds cuts.
export const summons=[
 [0,'masterCall',4.33],[4.4,'masterPhone',4.94],[9.44,'masterWhisper',2.04],
 [11.61,'masterTrap',3.12],[14.99,'masterReveal',3.14]
]
export const duelAt=18.37
export const flight=[
 [0,'airlift',2.85],[8.91,'odaAsk',3.13],[12.24,'heroReply',2.38],
 [14.96,'odaRadio',3.53],[23.99,'radioEcho',2.42]
]
export const cabin=8.22,departure=18.72,skyCut=21.84,finishAt=28.54
export function flightTime(t){
 return t<cabin?t:cabin+Math.max(0,t-departure)
}
