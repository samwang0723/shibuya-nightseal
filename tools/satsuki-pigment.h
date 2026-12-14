// Common complexion for the close face chart and the surrounding scan.
// Landmarks are in the 1254-unit portrait coordinate system.
inline float pigmentSatsuki(float value,float x,float y,int channel){
 auto bell=[](float u,float a){return expf(-(u*u)/(a*a));};
 float u=x-635,d=y-455;
 float e=abs(u)-181;
 float arch=d+84+.135*e+11*bell(e-33,49);
 float eye=bell(e,104)*bell(d-10,51);
 float rim=bell(d-35+e*.095f+e*e*.002,11)*bell(e,102);
 float cheek=bell(e-29,97)*bell(d-132,106);
 float mouth=bell(u,135)*bell(y-868-u*u*.00041,54);
 float tem=bell(abs(u)-295,61)*bell(d-111,214);
 float lit=bell(u,38)*bell(y-611,104)+.48*bell(u,112)*bell(y-993,60);
 float c=(value-85)*(1.22+.25*eye+.16*mouth)+100;
 c+=lit*8-12*tem-15*bell(e,117)*bell(arch,17)-8*rim;
 c+=channel==0?7*cheek+5*mouth+2*eye: -4*cheek-10*mouth-5*eye;
 // Narrow catchlight on the wet lower lid. Dark limbus with a clear pupil.
 c+=10*bell(e,69)*bell(d-25+e*.06+e*e*.0014,2.3);
 c+=58*bell(e+(u<0?10:-10),4)*bell(d+7,3.4);
 return c;
}
