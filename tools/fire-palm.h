// Left strip: palm and bent finger. Right strip: upright finger and
// opposing thumb. Paint in gesture coordinates, unwrap each digit separately.
C palm(float X,float y){
 bool left=X<0;
 float x=left?X+1220:X-205;
 float p=rand2(x*2.3f,y*2.3f),a=noise(.07*x,.09*y),b=noise(.26*x,.42*y);
 float grain=23*(p-.5)+28*(b-.5)+19*(a-.5)+13*(noise(x*.017,y*.027)-.5);
 float moisture=max(0.f,p+b-.1f*a-1.60f)*180;
 C c=C{154,101,78}+grain+moisture;
 float u=x+(b-.5)*.83f,v=y+a*2+b;
 auto line=[&](float k,float w=1.f){return -32*g(k/w)+19*g((k+1.72)/w);};
 if(left){
   float dist=y-500+.33*(x-448)-.0032*sq(x-432)+3*a;
   float t=y-505+(x-498)*1.37-.0021*sq(x-500);
   c=c+(-32*g(t/12)+17*g((t-32)/17)-14*g((t+31)/31)+line(t+2*b,2));
   c=c+(-26*g(dist/26)+line(dist,1.4)*.94+line(dist-15,1.72)*.69);
   c=c+(-27*g((x-557)/49)*g((y-432)/85));
   for(float q:{396.f,414.f,442.f,592.f,628.f,673.f,687.f,701.f,729.f})
     c=c+line(v-q+.37*(x-440)+.0009*sq(x-440)+.67*a)*(.22+.32*g((q-433)/34));
   c=c+(-36*fade(664,801,y)+15*g((u-393)/35));
 }
 if((!left&&y<370)||(left&&y<424)){
   float f=left?u-416:u-565;
   float z=v+(left?.25f:-.162f)*f+.0021*f*f;
   float d=z-(left?349:298);
   float joint=z-(left?266:251);
   float furrow=v+(left?.82f:-.19f)*f-(left?147:147);
   c=c+(.8*line(furrow,1.3)+line(joint,1.37)+line(joint+7,.85)*.66+line(joint-9,1.7)*.46);
   c=c+(12*g((joint+15)/12)-18*g(joint/10)+13*g((v-66)/58)+.0009*sq(f));
   c=c+(-53*g((d-5)/18));
   for(float r:{-8.f,0.f,8.f}){
    float k=d-r+1.3f*sinf(u*.047f)+.67f*sin(u*.2);
    float silk=sin(x*1.53+k*.68)*16+6*sin(x*3.4-k*.45);
    c=mix(c,C{88,9,19}+silk+grain*.37+28*g((k+1.7)/1.6),fade(4.6,3.3,abs(k)));
   }
   // Rim of the fingernail seen almost edge-on on the bent digit.
   if(left){
    float e=(v-89)+.7*(u-508);
    c=mix(c,C{140,86,75}+grain*.5+24*g((e+2)/3),fade(5,1,e)*g((u-509)/29));
   }
 }else if(!left){
   float dx=u-585+.126f*(v-412),dy=v-420;
   float n=powf(powf(abs(dx)/33,3.4)+powf(abs(dy)/34,3.4),1/3.4f);
   float joint=v-503-.16*dx+.0038*dx*dx;
   c=c+(24*g((v-476)/42)+22*g((v-626)/42)-28*g((v-556)/34)+line(joint,1.6)+line(joint+10,1.32)*.61+line(joint-13,1.42)*.77+line(joint-29,2)*.5);
   c=c+(-29*g((n-1)/.084)+21*g((n-1.11)/.08));
   C nail=C{151,99,86}+grain*.22+3*sin(dx*2.1)+29*g((n-.916)/.037)+21*g((dx+19)/5)+17*g((dy-33)/11);
   c=mix(c,nail,fade(1.012,.941,n));
   c=c+(-31*fade(635,756,v));
 }
 return c;
}
