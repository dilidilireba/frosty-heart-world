const $=s=>document.querySelector(s), el=$('canvas'),g=el.getContext('2d'),buttons=[...document.querySelectorAll('nav button')],N=500,C=N/2,P=N*N,T=Math.PI*2,{sin,cos,exp,sqrt,min,max,abs,hypot,pow}=Math
const Z=new Float32Array(P),base=new Float32Array(P),color=new Int32Array(P),paint=new Int32Array(P),pic=g.createImageData(N,N)
const themes=[
 ['#ded4ff','#533768','#885bc5','Blueberry Brownie','往外拉长，松手炸泡',0xb198ec,0x7444a7],
 ['#f1c6a7','#622f24','#a75b34','Molten Chocolate','按住挤出流心，向外拉长',0x853c24,0xc06d36],
 ['#ffccb3','#852b1b','#ec5426','Chili Crunch','滑动捏脆皮，拉长再松手',0xe65119,0xffab37]]
let mode=0,parts=[],dust=[],hands=[],count=0,seed=5,muted=false,ac,buf,vol,last=0,ran=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),queue=false
const data=fetch('press.mp3').then(x=>x.arrayBuffer()).catch(()=>null)
function wake(){
 if(!window.AudioContext&&!window.webkitAudioContext)return
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();extra.then(b=>b&&ac.decodeAudioData(b)).then(s=>samples=s).catch(()=>{});vol=ac.createGain();vol.connect(ac.createDynamicsCompressor()).connect(ac.destination);vol.gain.value=muted?0:1.05;data.then(b=>b&&ac.decodeAudioData(b)).then(b=>{buf=b;if(b&&hands.length)sfx(mode===2?2:0,.84)}).catch(()=>{})}
 if(ac.state!='running')ac.resume()
}
function sfx(k,level=1,rate=1,delay=0){
 if(!ac||muted)return
 let t=ac.currentTime+delay,a=ac.createGain(),o=buf?ac.createBufferSource():ac.createOscillator(),len=[.36,.31,.24,.16][k],v=level*(buf?1:.065)
 if(buf){o.buffer=buf;o.playbackRate.value=rate*(.87+Math.random()*.24-(mode==1?.14:0))}
 else{o.frequency.setValueAtTime(158,t);o.frequency.exponentialRampToValueAtTime(55,t+.09);len=.09}
 a.gain.value=.0001;a.gain.linearRampToValueAtTime(v,t+.009);a.gain.setValueAtTime(v,t+len*.55);a.gain.linearRampToValueAtTime(0,t+len);o.connect(a);a.connect(vol)
 if(buf)o.start(t,[.15+Math.random()*2.65,4.25+Math.random()*2.3,Math.random()<.55?8.2+Math.random()*.75:10.4+Math.random()*1.03,1.06+Math.random()*.47][k]);else o.start()
 o.stop(t+len)
}
function tint(a,b,t){let q=1-t;return ((q*(a>>16)+t*(b>>16))<<16)|((q*(a>>8&255)+t*(b>>8&255))<<8)|(q*(a&255)+t*(b&255))}
const surface=new Float32Array(P),backup=new Int32Array(P),tile=new Uint16Array(P),seam=new Uint8Array(P),groups=[],edges=[],depth=new Uint8Array(1280)
let layers=0,pour=0,wet=0,crackTime=0
function waxGrid(){
 const bins=Array.from({length:256},()=>[]),dots=[]
 groups.length=0
 for(let m=0;m<256;m++){
  let x=(m%16+.17+Math.random()*.66)*32,y=((m>>4)+.17+Math.random()*.66)*32
  let n=Math.random()<.47?1:2+Math.floor(Math.random()*4)
  for(let i=0;i<n;i++){
   let angle=T*(i+Math.random()*.5)/n,r=i?4+Math.random()*11:0
   bins[m].push(dots.length);dots.push([x+cos(angle)*r,y+sin(angle)*r]);groups.push([])
  }
 }
 const near=bins.map((_,m)=>bins.flatMap((ids,k)=>abs((k>>4)-(m>>4))<=2&&abs(k%16-m%16)<=2?ids:[]))
 for(let j=0;j<P;j++)if(base[j]){
 let x=j%N,y=Math.floor(j/N),a=1e6,b=a,id=0
 for(let k of near[(x>>5)+(y>>5)*16]){let p=dots[k],d=(x-p[0])**2+(y-p[1])**2;if(d<a){b=a;a=d;id=k}else if(d<b)b=d}
 tile[j]=id;groups[id].push(j);seam[j]=(sqrt(b)-sqrt(a))<1.45?1:0
 }}
function readout(){
 $('output').textContent=layers?layers+' 层 · '+['','薄脆','轻脆','酥脆','硬脆','厚脆'][layers]:'裸泥 · 软糯'
 $('#wax').disabled=layers>=5;$('#hint span').textContent=layers?'按碎蜡壳，露出软泥再拉丝':themes[mode][4]
}
function clearWax(){layers=wet=0;depth.fill(0);readout();tick()}
$('#clear').onclick=()=>{wake();clearWax();sfx(3)}
$('#wax').onclick=()=>{
 if(layers>=5)return
 wake();if(!layers)waxGrid();layers++;for(let i=0;i<groups.length;i++)if(groups[i].length)depth[i]++
 wet=1;pour=performance.now();readout();sfx(1);tick()
}
function crack(h){
 let id=tile[at(h.x,h.y)],d=depth[id]
 if(!d||!base[at(h.x,h.y)])return false
 if(h.broken.has(id))return true
 let r=60-d*6
 for(let i=0;i<groups.length;i++){
 let a=groups[i];if(!a.length||!depth[i]||h.broken.has(i))continue
 let j=a[a.length>>1],x=j%N,y=Math.floor(j/N)
 if(i!==id&&hypot(x-h.x,y-h.y)>r*(.78+ran()*.38))continue
 h.broken.add(i);depth[i]--
 const size=min(22,max(4,sqrt(a.length)*.52))
 for(let k=0;k<(size>10?4:2);k++){
  const r=k?1+ran()*3.8:size,angle=ran()*T,speed=(90+ran()*210)/(1+r*.085)
  const poly=[],n=4+Math.floor(ran()*4)
  for(let j=0;j<n;j++){
   let t=(j+ran()*.42)*T/n,len=.63+ran()*.5
   poly.push([cos(t)*len,sin(t)*len*.79])
  }
  dust.push({x,y,u:cos(angle)*speed,v:sin(angle)*speed*.55-speed,r,poly,
   spin:(ran()-.5)*24,angle,age:0,life:.42+r*.021,thick:1+d*.45,
   c:ran()<.23?'#fff5df':['#e6caff','#ffc697','#ffb758'][mode]})
 }
 
 }
 let now=performance.now()
 if(now-crackTime>64){crackTime=now;for(let k=0;k<1+Math.floor(d/2);k++)sfx(2,.86/(1+k*.32),1.4-.16*d,k*.052)}
 layers=depth.reduce((a,b)=>max(a,b),0);readout();return true
}
function glaze(){
 let fade=wet?min(1,(performance.now()-pour)/490):1
 if(fade>=1)wet=0
 for(let y=80;y<420;y++)for(let j=N*y+55;j<N*y+445;j++){
 if(!base[j])continue
 let id=tile[j],n=depth[id];if(!n)continue
 let a=n-(wet?min(1,max(0,(y-78+sin(j%500*.05)*10-400*fade)/46)):0)
 if(!a)continue
 let shell=[0xefd5ff,0xffc086,0xffaf49][mode],edge=seam[j]&&(n<layers||depth[tile[j-2]]!==n||depth[tile[j+2]]!==n||depth[tile[j-1000]]!==n||depth[tile[j+1000]]!==n)
 Z[j]+=a*3.5-(edge?3:0)
 paint[j]=edge?0x5c2933:tint(paint[j],shell,.145*a)
 }}
function init(i){
 mode=i;items=[];pop=null;shiftX=shiftY=echo=0;hands=[];count=0;parts=[];dust=[];seed=86
 const a=themes[i];['--bg','--ink','--pop'].forEach((v,j)=>document.body.style.setProperty(v,a[j]))
 $('small').textContent='✦  '+a[3]+'  ✦';$('h1').textContent=buttons[i].textContent;$('#hint span').textContent=a[4];buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j==i))
 base.fill(0)
 for(let y=-165;y<166;y++)for(let x=-190;x<=190;x++){
 let u=x/174,v=y/140,r=sqrt(u*u+v*v),ang=Math.atan2(v,u),j=C+x+(C+y)*N
 r+=.021*sin(5*ang+1)*r+.014*sin(8*ang)*r+.008*sin(12*ang+r*7)*r
 if(r>=1)continue
 let swirl=ang+23*r+1.2*sin(ang*3+r*5)*r,fold=sin(swirl),p=min(1,r*6,(1-r)*10),bump=pow(abs(cos(swirl*.5)),.68)
 base[j]=4+80*pow(1-r*r,.48)-y*.12+p*(16*bump+3*fold)+1.6*sin(x*.086+y*.11)*p+ran()*(i===2?2:.18)
 color[j]=tint(a[5],a[6],.07+p*(.18+.15*fold+.43*pow(max(0,cos(ang*3+r*16)),6)))
 }
 function add(x,y,r,k,col){parts.push({x:x+C,y:y+C,r,k,col,a:ran()*T,crush:0})}
 for(let j=0;j<(i===2?360:240);j++){
 let a=T*ran(),r=.96*sqrt(ran()),x=166*r*cos(a),y=133*r*sin(a)
 if(i===2)add(x,y,3+ran()*10,2,[0xf98720,0xed4011,0xffc948,0xca270e,0xffae21][j%5])
 else add(x,y,1.1+ran()**3*3.8,j%4?0:3,[0xffedcd,i?0x452019:0x482353,i?0xe49851:0xf89cca,0xfff9ee][j%4])
 }
 if(!i)for(let [x,y,r]of [[-95,-61,23],[-54,-80,19],[84,49,22],[113,17,17],[-25,64,19],[35,-41,23],[-123,19,14]])add(x,y,r,1,0x35336c)
 if(i<2)for(let [x,y,r]of [[-85,28,17],[80,-57,17],[29,80,14],[-105,66,10],[7,-88,12],[129,-15,9]])add(x,y,r*(i?1.37:1),4,i?0x673021:0x542827)
 if(i===2)for(let n=0;n<50;n++)add((ran()-.5)*215,(ran()-.5)*168,3,3,0xffedb6)
 waxGrid();clearWax();statusText();render()
}
function statusText(){$('#num').textContent=mode===2?parts.filter(p=>p.crush).length+' 碎':count+' 捏'}
function at(x,y){return max(0,min(P-1,Math.round(x)+N*Math.round(y)))}
function bead(X,Y,z,r,k,col,a){
 let ca=cos(a),sa=sin(a),s=r*1.45,j0=max(1,Math.floor(X-s)),j1=min(N-2,X+s)
 for(let y=max(1,Math.floor(Y-s));y<min(N-2,Y+s);y++)for(let x=j0;x<j1;x++){
 let u=((x-X)*ca+(y-Y)*sa)/r,v=((y-Y)*ca-(x-X)*sa)/r,d=u*u+v*v,h,c=col,j=y*N+x
 if(k===4||k===2){v*=1.22;d=k===4?u**8+v**8:max(abs(u)*1.25-v*.55,v*1.17)
 if(d>=1)continue
 h=k===4?r*(.32+.7*pow(1-d,.23)+.13*u+.12*v)+(mode?0:(j%13)*.14):r*(.5+.24*u-.22*v)+(j%7)*.2
 if(k===4&&mode&&abs(d-.45)<.05)h-=1
 }else{
 if(k===3)d=u*u+v*v*6
 if(d>=1)continue
 h=r*sqrt(1-d)*(k===3?.45:1)
 if(k===1){let w=u+.14,t=v+.25,l=sqrt(w*w+t*t)
 if(l<.31+.048*cos(5*Math.atan2(t,w))){c=0x211736;h+=r*(l-.32)*1.2}
 else c=tint(c,0x7379b1,.25+.07*sin(23*l)+(j%13)*.01)}
 }
 if(h+z>Z[j]){Z[j]=h+z;paint[j]=c}
 }}
const extra=fetch('snap.mp3').then(r=>r.arrayBuffer()).catch(()=>null)
let samples,items=[],pop=null,clock=0,shiftX=0,shiftY=0,echo=0
const random=Math.random
function sample(k,amp=1,delay=0){
 if(muted||!ac)return
 if(!samples){sfx(k===3?3:k,.55);return}
 const t=ac.currentTime+delay,s=ac.createBufferSource(),v=ac.createGain(),filter=ac.createBiquadFilter()
 let p=random(),off=[4.33+p*2.4,8.35+p*2.6,12.13+p*3.1,p<.5?.10:2.63][k],len=[.24,.39,.2,.49][k]
 s.buffer=samples;s.playbackRate.value=[1.22,.64,1.03,.93][k]*(.94+.12*random())
 filter.type='lowpass';filter.frequency.value=[8800,1050,13800,11500][k]
 v.gain.value=.0001;v.gain.linearRampToValueAtTime(amp*[.64,.68,.6,1.08][k],t+.006);v.gain.setValueAtTime(amp*[.64,.68,.6,1.08][k],t+len*.48);v.gain.exponentialRampToValueAtTime(.001,t+len)
 s.connect(filter).connect(v).connect(vol);s.start(t,off);s.stop(t+len)
}
const mixes=[ [0xffe4f4,0xbcf6ff,0xffecd2,0xe8c4ff],[0xffadc3,0x9bf3db,0xffecc2,0xf7f6fa],[0xffcc37,0xff8e99,0xf6db74,0xffeba5] ]
document.querySelectorAll('#mix button').forEach((button,k)=>button.onclick=()=>{
 wake()
 if(k===3){items=[];sfx(3);tick();return}
 sample(k);let batch=[10,19,9][k]
 for(let j=0;j<batch;j++){
 let angle=random()*T,r=sqrt(.11+.76*random()),x=250+153*r*cos(angle),y=250+124*r*sin(angle)
 items.push({x,y,k,r:[9,7,11][k]*(.8+.42*random()),col:mixes[k][j%4],angle,fall:75+random()*110,squish:0,u:0,v:0})
 }
 items=items.slice(-96);tick()
})
function mixStep(dt,now){
 for(let p of items){
 p.fall=max(0,p.fall-dt*430)
 p.squish*=exp(-dt*(p.k===1?4:12))
 for(let h of hands)if(!h.up&&!depth[tile[at(h.x,h.y)]]){
 let [px,py]=carry(p.x,p.y),dx=px-h.x,dy=py-h.y,d=hypot(dx,dy)+.1
 if(d>46)continue
 if(now>(p.cool||0)&&now>(h.cool||0)){sample(p.k,.86);p.cool=now+450;h.cool=now+136}
 h.kind=p.k;h.touch=now
 let strength=[195,45,80][p.k]*(1-d/48)
 p.u=dx/d*strength;p.v=dy/d*strength;p.squish=1-d/60;p.angle+=dt*(p.k===2?7:2)
 }
 p.u*=exp(-dt*5);p.v*=exp(-dt*5)
 let x=p.x+p.u*dt,y=p.y+p.v*dt
 if(base[at(x,y)]>30){p.x=x;p.y=y}else{p.u*=-.6;p.v*=-.6}
 }}
function carry(x,y){
 let u=x+shiftX,v=y+shiftY
 for(let h of hands){
 let dx=h.x-h.ox,dy=h.y-h.oy,L=hypot(dx,dy)||1,w=((x-h.ox)*dy-(y-h.oy)*dx)/L,l=((x-h.ox)*dx+(y-h.oy)*dy)/L
 let q=.46*exp(-w*w/5200-((l-40)**2)/6700)
 if(depth[tile[at(h.ox,h.oy)]])q*=.12
 u+=q*dx;v+=q*dy
 }
 return [u,v]
}
function gems(){
 for(let p of items){
 let {x,y,k,r,col,angle:a,squish:q}=p
 ;[x,y]=carry(x,y);y-=p.fall;let z=Z[at(x,y)]||0;if(!z&&!p.fall)continue
 if(p.fall)z=137
 if(k!==2){bead(x,y,z-r*q*.7,r*(1-q*(k===1?.53:.07)),0,col,a);continue}
 let ca=cos(a),sa=sin(a)
 for(let v=-12;v<13;v++)for(let u=-12;u<13;u++){
 let b=Math.atan2(v,u)+a,l=hypot(u,v),d=l/r*(1.6-.62*cos(5*b))
 if(d>1)continue
 let j=at(x+u,y+v);Z[j]=max(Z[j]+1,z+5+u*ca*.19+v*sa*.25);paint[j]=tint(col,0xfffbe5,.45*max(0,cos(b*5)))}
 }}
function burstStep(now){
 if(!pop)return
 let age=(now-pop.t)/1000
 if(age>.34&&!pop.fired){
 pop.fired=true;sample(3,pop.force);sfx(3,.42,1.24,.072)
 for(let j=0;j<22;j++){
 let a=j/22*T,r=94+random()*38
 dust.push({x:250+cos(a)*r,y:250+sin(a)*r*.8,u:cos(a)*130,v:sin(a)*115-64,r:random()*4+2,c:'#fffaf3',wax:true})
 }}
 if(age>1.02)pop=null
}
function film(){
 const t=themes[mode],a=pop?(clock-pop.t)/1000:0
 let inflate=pop?(a<.34?sin(a*4.62):exp(-10*(a-.34)))*pop.force:0
 let wave=pop&&a>.34?(a-.34)*310:0
 if(!hands.length&&!pop&&!echo)return
 surface.set(Z);backup.set(paint);Z.fill(0)
 const pulls=hands.map(h=>{
 let dx=h.x-h.ox,dy=h.y-h.oy,l=hypot(dx,dy)||.01,amt=depth[tile[at(h.ox,h.oy)]]?.12:1
 return {x:h.ox,y:h.oy,dx:dx/l,dy:dy/l,l,amt}
 })
 for(let y=2;y<498;y++)for(let x=2;x<498;x++){
 let j=x+N*y,u=x-250,v=y-250,rad=sqrt(u*u+v*v*1.44)
 let scale=1-.115*inflate-.039*echo
 let xx=250+u*scale-shiftX,yy=250+v*scale-shiftY
 let strain=0
 for(let k=0;k<pulls.length;k++){
 let h=pulls[k],du=x-h.x,dv=y-h.y,s=du*h.dx+dv*h.dy,w=du*h.dy-dv*h.dx
 if(abs(w)>173||s< -180||s>h.l+143)continue
 let b=max(0,min(1,s/h.l)),width=154-b*42,side=max(0,1-w*w/(width*width))
 let force=side*side*h.amt
 let dis=s<0?max(0,1+s/180)**2*min(36,h.l*.23):s>h.l?max(0,1-(s-h.l)/143)**2*(h.l*.67+min(36,h.l*.23)):s*.67+min(36,h.l*.23)
 xx-=h.dx*dis*force;yy-=h.dy*dis*force;strain+=force*b*min(1,h.l/125)
 }
 if(xx<1||yy<1||xx>=498||yy>=498)continue
 let i=(xx|0)+N*(yy|0),p=xx%1,q=yy%1
 let z=(surface[i]*(1-p)+surface[i+1]*p)*(1-q)+(surface[i+N]*(1-p)+surface[i+N+1]*p)*q
 if(z<1)continue
 let dome=max(0,1-rad*rad/14700)
 let ripple=wave?max(0,1-abs(rad-wave)/26):0
 Z[j]=z*(1-.26*min(1,strain))+inflate*63*dome*dome+ripple*ripple*(21-wave*.075)
 paint[j]=backup[at(xx,yy)]||t[5]
 if(dome&&inflate)paint[j]=tint(paint[j],0xfff6ec,dome*inflate*.17)
 }
}
function filament(h,b){
 let dx=h.x-h.ox,dy=h.y-h.oy,L=hypot(dx,dy)
 if(L<38)return
 let n=min(520,Math.ceil(L)),c=themes[mode],w=min(1,(L-38)/75)
 for(let i=0;i<=n;i++){
 let t=i/n,s=sin(t*3.14159),off=b*(13+6*sin(t*4+b))*s*w
 let x=h.ox+t*dx-off*dy/L,y=h.oy+t*dy+off*dx/L+L*s*(.044+b*.012)
 let r=(b?1.38:4.7)*min(1,155/L)+(b?6:13)*pow(1-s,2.5)+.4*sin(12*t+b)
 let z=112+7*sin(t*5+b)+6*t-(1-w)*48-44*pow(1-s,4)
 bead(x,y,z,max(1,r),0,tint(c[5],mode===1?0xe08742:0xffefed,b?.34:.13),0)
 }}
function airRing(){
 if(!pop)return
 let a=(clock-pop.t)/1000
 if(a<.34)return
 let p=min(1,(a-.34)/.55)
 g.save();g.translate(250,250);g.scale(1,.78);g.globalAlpha=(1-p)*.81
 for(let i=0;i<34;i++){
 let t=i*T/34,r=40+p*(143+14*sin(i*13)),b=(3+6*(.5+.5*sin(i*23)))*(1-p*.6)
 let x=cos(t)*r,y=sin(t)*r
 g.lineWidth=1.4;g.strokeStyle='white';g.fillStyle='#ffffff38';g.beginPath();g.arc(x,y,b,0,T);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(x-b*.31,y-b*.35,b*.23,0,T);g.fill()
 }g.restore()
}
function stretch(){
 const [a,b]=hands
 if(!b)return
 let dx=b.x-a.x,dy=b.y-a.y,l=hypot(dx,dy),start=hypot(b.ox-a.ox,b.oy-a.oy)
 let gap=min(68,(l-start-12)*.35)
 if(gap<1||depth[tile[at(a.ox,a.oy)]]||depth[tile[at(b.ox,b.oy)]])return
 dx/=l;dy/=l
 let cx=(a.ox+b.ox)/2,cy=(a.oy+b.oy)/2
 surface.set(Z);backup.set(paint)
 for(let y=24;y<476;y++)for(let x=4;x<496;x++){
 let j=x+y*N,along=(x-cx)*dx+(y-cy)*dy,cross=(x-cx)*dy-(y-cy)*dx
 let w=gap*max(0,1-(cross/136)**2),d=Math.sign(along)*w
 if(abs(along)<w){Z[j]=0;continue}
 let u=x-d*dx,v=y-d*dy
 if(u<=0||u>=499||v<=0||v>=499)continue
 let k=at(u,v);Z[j]=surface[k]*min(1,.28+(abs(along)-w)*.04);paint[j]=backup[k]
 }
 for(let i=-2;i<=2;i++)filament({ox:cx-dx*(gap+25)-dy*i*22,oy:cy-dy*(gap+25)+dx*i*22,x:cx+dx*(gap+25)-dy*i*22,y:cy+dy*(gap+25)+dx*i*22},i*.3)
}
function render(){
 Z.set(base);paint.set(color)
 let t=themes[mode]
 for(let h of hands){
 let a=h.p/(1+depth[tile[at(h.x,h.y)]]*1.6),b=h.x,d=h.y
 for(let y=max(0,Math.floor(d-99));y<min(N,d+99);y++)for(let x=max(0,Math.floor(b-105));x<min(N,b+105);x++){
 let j=x+y*N;if(!base[j])continue
 let q=((x-b)**2+1.2*(y-d)**2)/1600
 Z[j]=max(1,Z[j]+a*(24*exp(-q*.42)-84*exp(-q*1.3)))
 if(q<1.65)paint[j]=tint(paint[j],mode==1?0x482014:t[6],max(0,a)*.9*min(1,1.65-q))
 }}
 film();stretch();surface.set(Z);for(let p of parts){
 let [x,y]=carry(p.x,p.y),j=at(x,y),z=surface[j],r=p.r*(1-p.crush*.89)
 if(r<1||z<1)continue
 bead(x,y,z-.6,r,p.k,p.col,p.a)}
 gems();if(layers)glaze()
 for(let h of hands){
 if(depth[tile[at(h.ox,h.oy)]])continue
 let l=hypot(h.x-h.ox,h.y-h.oy)
 if(l>38)for(let b=-2;b<=2;b++)filament(h,b)
 if(mode===1&&h.p>.1){for(let k=0;k<16;k++)bead(h.x+12*sin(k*.14),h.y+2.8*k*h.p,69-k,13*h.p+2*cos(k*.45),0,0xb05524,0)}
 }
 let a=pic.data;a.fill(0)
 for(let y=1;y<N-1;y++)for(let j=y*N+1;j<(y+1)*N-1;j++){
 let z=Z[j];if(!z)continue
 let x=(Z[j-1]-Z[j+1])*.5,b=(Z[j-N]-Z[j+N])*.5,iv=1/sqrt(x*x+b*b+1),q=paint[j]
 let dif=max(0,(.67-.43*x-.61*b)*iv),hl=max(0,(.924-.23*x-.305*b)*iv),rim=max(0,(.7+.68*x-.2*b)*iv)
 let ao=max(.54,1-.009*max(0,(Z[j-5]+Z[j+5]+(Z[j-2500]||0)+(Z[j+2500]||0))*.25-z))
 let light=(.59+.54*dif+.10*iv)*ao
 let glint=((hl>.83?pow(hl,mode===1?85:55):0)*(mode===1?178:108)+(rim>.85?pow(rim,80)*98:0)+(hl>.54?pow(hl,11)*28:0)+20*(1-iv))*ao
 let o=j*4;a[o]=(q>>16)*light+glint;a[o+1]=(q>>8&255)*light+glint*.94;a[o+2]=(q&255)*light+glint*.97;a[o+3]=255
 }
 g.putImageData(pic,0,0);g.save();g.globalCompositeOperation='destination-over';g.translate(252,275);g.scale(1,.77)
 let sh=g.createRadialGradient(0,0,105,0,0,205);sh.addColorStop(0,'#34152794');sh.addColorStop(1,'#4b274000');g.fillStyle=sh;g.fillRect(-209,-210,420,430);g.restore()
 g.save();g.translate(250+shiftX,267+shiftY);if(hands.length>1&&hypot(hands[0].x-hands[1].x,hands[0].y-hands[1].y)>hypot(hands[0].ox-hands[1].ox,hands[0].oy-hands[1].oy)+28)g.globalAlpha=0
 let blink=hands.reduce((v,h)=>max(v,h.p),0)
 for(let i of [-1,1]){
 g.fillStyle='#ff839aaa';g.beginPath();g.ellipse(53*i,7,13,6,0,0,T);g.fill()
 g.fillStyle='#341827';g.strokeStyle='#341827';g.lineCap='round';g.lineWidth=5;g.beginPath()
 if(blink>.35){g.moveTo(i*41,-9);g.lineTo(i*30,-3);g.lineTo(i*41,2);g.stroke()}else{g.ellipse(i*36,-4,8,10,0,0,T);g.fill();g.fillStyle='white';g.beginPath();g.arc(36*i-2,-8,3,0,T);g.fill()}
 }
 g.fillStyle='#ee7b83';g.beginPath();g.arc(0,1,9,0,Math.PI);g.closePath();g.fill();g.lineWidth=3;g.stroke();g.restore()
 airRing();for(let f of dust){g.fillStyle=f.c;if(f.poly){
 g.save();g.translate(f.x,f.y);g.rotate(f.angle)
 g.globalAlpha=min(1,(f.life-f.age)*6)
 const face=()=>{g.beginPath();for(const [x,y] of f.poly)g.lineTo(x*f.r,y*f.r*(.22+.78*abs(cos(f.age*9+f.spin))));g.closePath()}
 g.translate(0,f.thick);face();g.fillStyle=['#a77bc1','#c58158','#d56728'][mode];g.fill()
 g.translate(0,-f.thick);face();g.fillStyle=f.c;g.fill();g.strokeStyle='#fffbeaaf';g.lineWidth=.85;g.stroke();g.restore()
 }else if(f.wax){g.beginPath();g.moveTo(f.x,f.y-f.r);g.lineTo(f.x+f.r,f.y+f.r*.55);g.lineTo(f.x-f.r,f.y);g.fill()}else g.fillRect(f.x,f.y,f.r,f.r)}
}

function loop(now){
 clock=now;queue=false;let dt=max(.001,min(.04,(now-last)/1000));last=now
 burstStep(now);mixStep(dt,now);let sx=0,sy=0
 for(let h of hands){
 let drag=1-exp(-dt*(h.up?(mode===1?7:11):now-h.touch<175?[38,17,29][h.kind]:30))
 h.x+=((h.up?h.ox:h.tx)-h.x)*drag;h.y+=((h.up?h.oy:h.ty)-h.y)*drag
 let pull=hypot(h.x-h.ox,h.y-h.oy)
 let elastic=depth[tile[at(h.ox,h.oy)]]?.03:.105
 sx+=(h.x-h.ox)*elastic;sy+=(h.y-h.oy)*elastic
 h.v+=((h.up?0:1)-h.p)*dt*240;h.v*=exp(-dt*13);h.p+=h.v*dt
 if(!h.up||h.fresh){
 h.fresh=false;if(layers&&crack(h))continue
 let broke=0
 for(let p of parts)if(!p.crush&&hypot(h.x-p.x,h.y-p.y)<39+p.r&&(mode===2||mode===0&&p.k===1)){
 p.crush=1;broke++
 for(let i=0;i<4;i++)dust.push({x:p.x,y:p.y,u:ran()*280-140,v:-ran()*205,r:ran()*5+1,c:mode===2?'#ffae31':'#73368e'})
 }
 if(broke){sfx(mode===2?2:3);statusText()}
 if(h.path>22&&now-h.last>145){sfx(mode==2?2:1,.39);h.path=0;h.last=now}
 }}
 shiftX=sx;shiftY=sy;echo*=exp(-dt*2.8);if(echo<.01)echo=0
 for(let f of dust){f.x+=dt*f.u;f.y+=dt*f.v;f.v+=540*dt;if(f.poly){f.age+=dt;f.angle+=dt*f.spin;if(f.age>=f.life)f.r=0}else f.r-=dt*7}
 dust=dust.filter(f=>f.r>.2)
 hands=hands.filter(h=>!h.up||abs(h.p)>.012||abs(h.v)>.09||hypot(h.x-h.ox,h.y-h.oy)>.6)
 render()
 if(hands.length||dust.length||wet||pop||echo||items.some(p=>p.fall||p.squish>.01||abs(p.u)+abs(p.v)>1))tick()
}
function tick(){if(!queue){queue=true;requestAnimationFrame(loop)}}
function point(e){let b=el.getBoundingClientRect();return [e.clientX-b.x,e.clientY-b.y].map(q=>min(474,max(26,q*500/b.width)))}
el.onpointerdown=e=>{
 if(hands.filter(h=>!h.up).length>=2)return
 let [x,y]=point(e);if(!base[at(x,y)]&&!Z[at(x,y)])return
 el.setPointerCapture(e.pointerId);wake();if(!depth[tile[at(x,y)]])sfx(mode===2?2:0)
 hands.push({id:e.pointerId,x,y,tx:x,ty:y,ox:x,oy:y,p:.18,v:1,path:0,last:0,fresh:true,broken:new Set()});if(layers)crack(hands.at(-1));count++;statusText();tick()
}
el.onpointermove=e=>{let h=hands.find(h=>h.id===e.pointerId&&!h.up);if(!h)return
 let [x,y]=point(e);h.path+=hypot(h.tx-x,h.ty-y);h.tx=x;h.ty=y}
el.onlostpointercapture=el.onpointerup=el.onpointercancel=e=>{let h=hands.find(h=>h.id===e.pointerId&&!h.up);if(!h)return
 let pull=hypot(h.tx-h.ox,h.ty-h.oy)
 if(pull>68&&!depth[tile[at(h.ox,h.oy)]]){pop={t:performance.now(),force:min(1.14,.56+pull/300),fired:false};echo=1}
 h.up=true;h.p=max(.55,h.p);h.x=h.tx;h.y=h.ty;h.v=-.3;sfx(3,.35);tick()}
buttons.forEach((b,i)=>b.onclick=()=>{wake();init(i);sfx(i,.66)})
$('#sound').onclick=()=>{wake();muted=!muted;if(vol)vol.gain.value=muted?0:1.05;$('#wave').setAttribute('d',muted?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 5Q26 12 19 19');sfx(0)}
$('#reset').onclick=()=>{init(mode);wake();sfx(3)}
init(0)

