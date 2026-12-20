"use strict";
const $=id=>document.getElementById(id);
const cv=$('space'),ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true}),reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let width,height,dpr,fit,cx,cy,portrait,scale,ca,sa,tilt,zTilt;
let camera={x:0,y:0,z:1,a:-.22,f:.52},focusId=null,zoomGoal=1,anchor=null,selection=null,hovered=null,observing=false;
let flags={labels:true,paths:true,belt:true,trails:true,arrows:false,bloom:true,lens:true};
let maps={},textures={},discs=new Map(),effects=[],sparks=[],names=[],startAt=performance.now(),lastMapUpdate=0;
const orange='#ff682e',ivory='#f9f7ef';
function sheet(w,h=w){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rngSky(){
 let random=randomStream(2455);
 return Array.from({length:4300},()=>[random()*TAU,4.17+(random()+random()+random()-1.5)*.42,(random()-.5)*.25,random()**3])
}
const belt=rngSky();
// Cache stationary flecks in orbital coordinates and rotate the whole belt.
const beltImage=sheet(1760);
{
 let brush=beltImage.getContext('2d');
 brush.fillStyle='#e9d7b6';
 for(let [a,d,z,v] of belt){
   let x=880+176*d*Math.cos(a),y=880+176*(d*Math.sin(a)+z*1.7),r=1.12+v*3.46;
   brush.globalAlpha=.20+.54*v;
   brush.fillRect(x,y,r,r*1.35)
 }
}
function loadArt(i){
 return new Promise(resolve=>{
 let img=new Image();img.onload=()=>{
   maps[i]=img;
   if(i>0){
     let c=sheet(img.width,img.height).getContext('2d');
     c.drawImage(img,0,0);
     try{textures[i]=c.getImageData(0,0,img.width,img.height)}catch{}
   }
   resolve()
 };img.onerror=resolve;img.src='assets/plate'+i+'.webp'
 })
}
const artLoaded=Promise.all(Array.from({length:11},(_,i)=>loadArt(i-1)));
function resize(){
 width=innerWidth;height=innerHeight;dpr=Math.min(devicePixelRatio||1,2);
 cv.width=Math.floor(width*dpr);cv.height=Math.floor(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
 portrait=height>width*1.08;
 let mobile=width<=700 && height>510;
 cx=width*(portrait?.534:.5);cy=(height-(mobile?76:0))*.48+8;
 fit=portrait?Math.min(width/8.65,(height-142)/15.25):Math.min(width/15.45,(height-(height>510?123:82))/8.05);
 project()
}
function project(){
 let a=camera.a-(portrait?PI*.5:0);
 ca=Math.cos(a);sa=Math.sin(a);tilt=camera.f;zTilt=Math.sqrt(1-tilt*tilt);scale=fit*camera.z
}
function screen(x,y){
 x-=camera.x;y=(y-camera.y)*tilt;
 return {x:cx+(x*ca-y*sa)*scale,y:cy+(x*sa+y*ca)*scale}
}
function world(x,y){
 x=(x-cx)/scale;y=(y-cy)/scale;
 return {x:camera.x+x*ca+y*sa,y:camera.y+(y*ca-x*sa)/tilt}
}
function pivot(x,y,p){
 let q=world(x,y);camera.x+=p.x-q.x;camera.y+=p.y-q.y
}
function recenter(){
 focusId=null;anchor=null;zoomGoal=1;
 camera={x:0,y:0,a:-.22,f:.52,z:1};project()
}
function zoomAt(x,y,n){
 focusId=null;anchor={x,y,p:world(x,y)};zoomGoal=clamp(n,.09,28)
}
function halo(x,y,r,rgb,strength,c=ctx){
 if(r<=0)return;
 let g=c.createRadialGradient(x,y,0,x,y,r);
 for(let [d,int] of [[0,1],[.19,.7],[.36,.31],[.59,.103],[1,0]])g.addColorStop(d,'rgba('+rgb+','+int*strength+')');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
let background,starSize;
function sky(){
 let bg=maps[-1];ctx.fillStyle='#050609';ctx.fillRect(0,0,width,height);
 if(!bg)return;
 let s=Math.max(width/bg.width,height/bg.height)*(1.066+.024*Math.log(camera.z)),w=bg.width*s,h=bg.height*s;
 let size=width+' '+height+' '+dpr;
 if(!background||size!==starSize){
   let f=Math.min(1.03*Math.max(width/bg.width,height/bg.height)*dpr,1);
   background=sheet(Math.round(bg.width*f),Math.round(bg.height*f));starSize=size;
   background.getContext('2d').drawImage(bg,0,0,background.width,background.height)
 }
 let bx=(width-w)*.5,by=(height-h)*.5;
 ctx.drawImage(background,bx-Math.min(20,-bx)*Math.tanh(camera.x/3),by-Math.min(20,-by)*Math.tanh(camera.y/3),w,h)
}
function rings(c,r,front){
 c.save();c.rotate(-.33);c.scale(1,.29);
 for(let i=0;i<58;i++){
   let w=1.18+i*.017;if(i===43||i===44||i===45||i===53)continue;
   let a=i<12?.22:i<43?.87:.59;
   c.strokeStyle='rgba(232,211,178,'+a*(.63+.34*Math.sin(i*213))+')';c.lineWidth=Math.max(r*.019,.48);
   c.beginPath();c.arc(0,0,r*w,front?0:PI,front?PI:TAU);c.stroke()
 }
 c.restore()
}
function globe(c,b,r,lx,ly,lz){
 let t=textures[b.map],d=Math.floor(clamp(Math.ceil(2*r*dpr/32)*32,64,640)),turn=Math.floor(sim.time*(b.map===5?6:3))%1024;
 let key=[b.map,d,turn,Math.round(lx*45),Math.round(ly*45),Math.round(lz*45),Math.round(b.t)].join('_');
 let cached=discs.get(b.id);
 if(t&&cached?.key!==key){
   let can=cached?.can?.width===d?cached.can:sheet(d),q=can.getContext('2d'),data=q.createImageData(d,d),pixels=data.data,src=t.data;
   let atm=b.map===3||b.map>=7&&b.map<=8,heat=clamp((b.t-800)/2200,0,1);
   for(let i=0;i<d;i++){
     let y=(2*i+1)/d-1,v=Math.floor((.5+Math.asin(y)/PI)*t.height)*t.width;
     for(let j=0;j<d;j++){
       let x=(2*j+1)/d-1,z=1-x*x-y*y;if(z<0)continue;z=Math.sqrt(z);
       let u=Math.floor((.5+Math.atan2(x,z)/TAU)*t.width+turn)%t.width,k=(v+u)*4;
       let dot=x*lx+y*ly+z*lz,light=Math.sqrt(Math.max(0,dot)),edge=(1-z)**2;
       let mul=.105+.15*z+.99*light-.10*edge;
       let rim=edge*(28+Math.max(0,dot)*122)*(atm?1.38:.7),p=(i*d+j)*4;
       pixels[p]=src[k]*mul*1.05+rim*(atm?.38:1)+heat*180;
       pixels[p+1]=src[k+1]*mul+rim*(atm?.7:.91)+heat*50;
       pixels[p+2]=src[k+2]*mul+rim*(atm?1.2:.72)+heat*8;
       pixels[p+3]=Math.min(255,z*z*d*100)
     }
   }
   q.putImageData(data,0,0);cached={key,can};discs.set(b.id,cached)
 }
 c.save();c.rotate(b.map===6?-.33:b.map===3?.17:-.09);
 if(cached)c.drawImage(cached.can,-r,-r,r*2,r*2);
 else{
   c.beginPath();c.arc(0,0,r,0,TAU);c.clip();c.fillStyle='#888';c.fillRect(-r,-r,2*r,2*r);
   let m=maps[b.map];if(m)c.drawImage(m,-r,-r,r*2,r*2);
   let g=c.createRadialGradient(r*lx*.8,r*ly*.8,0,r*lx*.8,r*ly*.8,2*r);
   g.addColorStop(0,'#fff2');g.addColorStop(.35,'#0001');g.addColorStop(.78,'#000d');
   c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2)
 }
 c.restore()
}
function sun(c,r,b){
 c.save();c.rotate(sim.time*.013);
 if(b.t>7200)c.filter='hue-rotate(175deg) saturate(0.55) brightness(1.4)';
 if(b.t<4200)c.filter='hue-rotate(-21deg)';
 if(maps[0])c.drawImage(maps[0],-r*1.68,-r*1.68,3.36*r,3.36*r);
 else{c.fillStyle=orange;c.beginPath();c.arc(0,0,r,0,TAU);c.fill()}
 c.restore();
 c.fillStyle='#ffdf99';
 for(let k=0;k<66;k++){
   let phase=(k*.648+sim.time*.108)%1,a=k*385+phase*.17,d=r*(1+phase*.48),w=r*.015*(1-phase);
   c.globalAlpha=.8-phase*.8;c.fillRect(Math.cos(a)*d,Math.sin(a)*d,w,w)
 }
 c.globalAlpha=1
}
const lensCanvas=sheet(384),lensCtx=lensCanvas.getContext('2d');
function blackhole(c,r,x,y){
 if(c===ctx&&flags.lens&&r>7){
   lensCtx.clearRect(0,0,384,384);
   lensCtx.drawImage(cv,(x-2*r)*dpr,(y-2*r)*dpr,4*r*dpr,4*r*dpr,0,0,384,384);
   for(let i=15;i>=1;i--){
     let a=1+i/15,w=2*r/(1-.44*(2-a)**2);c.save();c.beginPath();c.arc(0,0,r*a,0,TAU);c.clip();c.drawImage(lensCanvas,-w,-w,2*w,2*w);c.restore()
   }
 }
 c.save();c.rotate(-.28);
 if(flags.bloom)halo(0,0,3.85*r,'255,97,19',.85,c);
 for(let i=0;i<45;i++){
   let w=i/45;
   c.strokeStyle='rgba(255,'+Math.round(240-w*130)+',97,'+(.82-w*.78)*(.72+.28*Math.sin(15*i+sim.time*3))+')';
   c.lineWidth=r*.061;c.beginPath();c.ellipse(0,0,(1.03+w*1.38)*r,(1.03-.8*w)*r,0,PI,TAU);c.stroke()
 }
 c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle='#010101';c.fill();c.strokeStyle='#fff2c8';c.lineWidth=.035*r;c.stroke();
 for(let i=0;i<40;i++){
   let f=i/40;c.lineWidth=.028*r;c.strokeStyle='rgba(255,'+(230-110*f)+','+(196-126*f)+','+(.92-f*.88)+')';
   c.beginPath();c.ellipse(0,0,r*(1.22+f*1.48),r*(.105+f*.43),0,0,PI);c.stroke()
 }
 c.restore()
}
function renderBody(c,b,p,r,light){
 c.save();c.translate(p.x,p.y);
 if(b.kind==='Star'){
   c.globalCompositeOperation='lighter';sun(c,r,b)
 }else if(b.kind==='Black hole')blackhole(c,r,p.x,p.y);
 else{
   if(b.map===6)rings(c,r,false);
   let dx=light?.x-b.x||-1e-5,dy=light?.y-b.y||0,z=-dy*zTilt,dist=Math.hypot(dx,dy);
   let a=Math.atan2(dy*tilt,dx)+camera.a-(portrait?PI/2:0)+(b.map===6?.33:b.map===3?-.17:.09);
   let lz=light?clamp(.28+z/dist*.71,-.32,.82):.38,L=Math.sqrt(1-lz*lz);
   if(!light)a=-2.54;
   globe(c,b,r,Math.cos(a)*L,Math.sin(a)*L,lz);
   if(b.map===6)rings(c,r,true)
 }
 c.restore()
}
function orbitPath(b,c,lit=false){
 if(!c||b.chip)return;
 let mu=G*(c.m+b.m),x=b.x-c.x,y=b.y-c.y,u=b.vx-c.vx,v=b.vy-c.vy,r=Math.hypot(x,y),h=x*v-y*u;
 if(r<.01||Math.abs(h)<.00001)return;
 let p=h*h/mu,ex=v*h/mu-x/r,ey=-u*h/mu-y/r,a=Math.atan2(y,x);
 ctx.lineWidth=lit?1.5:.95;ctx.strokeStyle=lit?'#ff813dab':'#eee8d55e';ctx.beginPath();
 let move=true;
 for(let i=0;i<=240;i++){
   let t=a+i*TAU/240,C=Math.cos(t),S=Math.sin(t),d=p/(1+ex*C+ey*S);
   if(d<0||d>500){move=true;continue}
   let q=screen(c.x+C*d,c.y+S*d);if(move)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y);move=false
 }
 ctx.stroke()
}
function trails(b){
 let q=tracks.get(b.id);if(!q)return;
 ctx.lineCap='round';ctx.lineWidth=1.6;
 for(let i=1;i<q.length;i++){
   let start=screen(q[i-1].x,q[i-1].y),end=screen(q[i].x,q[i].y);
   ctx.strokeStyle='rgba(255,190,119,'+(i/q.length)**2*.82+')';ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);ctx.stroke()
 }
}
function arrow(a,b,color){
 let t=Math.atan2(b.y-a.y,b.x-a.x);ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
 for(let s of [-1,1]){ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-8*Math.cos(t+s*.51),b.y-8*Math.sin(t+s*.51))}
 ctx.stroke()
}
function grains(){
 if(flags.belt&&sim.scene===0&&find(1)){
   let s=find(1),p=screen(s.x,s.y);
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(sa,ca));ctx.scale(1,tilt);ctx.rotate(sim.time*.0094);
   ctx.drawImage(beltImage,-5*scale,-5*scale,10*scale,10*scale);
   ctx.restore()
 }
 if(dust){
   for(let i=0;i<dust.length;i+=4){
     let p=screen(dust[i],dust[i+1]);
     if(i===0||i===dust.length/2)ctx.fillStyle=i?'#fbb177ca':'#a2d3ffca';
     let r=clamp(scale*.019,.8,4)*(1+(i%7)*.1);ctx.fillRect(p.x,p.y,r,r)
   }
 }
}
function mark(b,p,r,lit){
 ctx.strokeStyle=orange;ctx.lineWidth=1.5;
 for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(p.x,p.y,r+6,i*PI/2+.34,i*PI/2+1.23);ctx.stroke()}
 if(!flags.arrows||!lit)return;
 let {ax,ay}=pull(b);
 for(let [x,y,k,col] of [[b.vx,b.vy,23,'#88ccff'],[ax,ay,1120,orange]]){
   let t=Math.atan2(y*tilt,x)+camera.a-(portrait?PI*.5:0);
   let l=clamp(Math.hypot(x,y)*k*scale,27,126);
   if(Math.abs(x)+Math.abs(y)>1e-7)arrow({x:p.x+r*Math.cos(t),y:p.y+r*Math.sin(t)},{x:p.x+(r+l)*Math.cos(t),y:p.y+(r+l)*Math.sin(t)},col)
 }
}
function labels(objects){
 let mobile=width<700,font=mobile?9:clamp(width/120,11,14);
 ctx.font=font+'px Mono, monospace';ctx.textBaseline='middle';ctx.letterSpacing=mobile?'.6px':'1.4px';
 names=[];let taken=[];
 for(let {p,r,b} of objects){
   let hot=b.id===hovered||b.id===selection;
   if(!hot&&(!flags.labels||b.chip||b.kind==='Asteroid'&&objects.length>17))continue;
   let txt=b.name.toUpperCase(),w=ctx.measureText(txt).width;
   let sx=(p.x>width*.78||b.map===6||b.map===4||b.map===1)?-1:1,sy=b.map===3||b.map===7||b.map===0||b.map===1?-1:1;
   for(let [dx,dy] of [[sx,sy],[-sx,sy],[sx,-sy],[-sx,-sy],[0,sy],[0,-sy]]){
     let x=p.x+dx*(r*.78+(mobile?11:21)),y=p.y+dy*(r*.79+(mobile?12:23));
     if(!dx)y+=dy*(r*.21+3);
     let left=x+(dx===1?6:dx===-1?-w-6:-w/2),right=left+w;
     if(left<6||right>width-6||y<(mobile?60:84)||y>height-(mobile&&height>510?135:85)||left<(mobile?47:89)&&Math.abs(y-height*.5)<160)continue;
     if(!hot&&taken.some(v=>left<v.right+9&&right>v.left-9&&Math.abs(y-v.y)<19))continue;
     if(objects.some(o=>o.b!==b&&Math.hypot(clamp(o.p.x,left,right)-o.p.x,y-o.p.y)<o.r+7))continue;
     let color=hot?orange:'#f3f1e9';
     if(dx){
       ctx.strokeStyle=hot?orange:'#e9e5da85';ctx.lineWidth=.8;ctx.beginPath();
       let ax=p.x+dx*(r+3)*.707,ay=p.y+dy*(r+3)*.707;
       ctx.moveTo(ax,ay);ctx.lineTo(x-dx*4,y);ctx.lineTo(x,y);ctx.stroke();
       ctx.beginPath();ctx.arc(ax,ay,1.53,0,TAU);ctx.fillStyle=color;ctx.fill()
     }
     ctx.shadowBlur=5;ctx.shadowColor='black';ctx.fillStyle=color;ctx.fillText(txt,left,y);
     if(b.id===selection&&!mobile){
       ctx.save();ctx.font='10px Mono,monospace';ctx.fillStyle='#ffd4ba';
       ctx.letterSpacing='.45px';ctx.fillText(num(b.m)+' M⊕',left,y+15);ctx.restore()
     }
     ctx.shadowBlur=0;
     taken.push({left,right,y});names.push({id:b.id,left,right,y});break
   }
 }
 ctx.letterSpacing='0px'
}
function flare(b,kind,small){
 let power=kind==='nova'?4:kind==='absorb'?1:1.5;
 if(effects.length<32)effects.push({x:b.x,y:b.y,age:0,power,kind});
 if(small&&selection===small.id)selection=b.id;
 if(small&&focusId===small.id)focusId=b.id;
 for(let k=0;k<80*power&&sparks.length<1800;k++){
   let a=Math.random()*TAU,u=power*(.12+Math.random()**2*1.1);
   sparks.push({x:b.x,y:b.y,dx:Math.cos(a)*u,dy:Math.sin(a)*u,age:0,duration:1+Math.random()*.92})
 }
}
function showFlare(delta){
 ctx.save();ctx.globalCompositeOperation='lighter';
 effects=effects.filter(f=>{
   f.age+=delta*.69;
   let p=screen(f.x,f.y),r=scale*f.power,a=f.age;
   if(a>1)return false;
   halo(p.x,p.y,r*(.3+1.7*a),'255,109,48',1-a);
   ctx.lineWidth=3*(1-a);ctx.strokeStyle='rgba(255,206,141,'+(1-a)+')';
   ctx.beginPath();ctx.arc(p.x,p.y,r*(f.kind==='absorb'?1-a:a),0,TAU);ctx.stroke();return true
 });
 ctx.fillStyle='#ffbe7e';sparks=sparks.filter(f=>{
   f.age+=delta;let p=screen(f.x+f.age*f.dx,f.y+f.age*f.dy);
   if(f.age>f.duration)return false;
   ctx.globalAlpha=1-f.age/f.duration;ctx.fillRect(p.x,p.y,2,1.6);return true
 });ctx.restore()
}
function draw(delta,now){
 if(focusId){let b=find(focusId);if(b){camera.x=b.x;camera.y=b.y}}
 camera.z+=(zoomGoal-camera.z)*(reduceMotion?1:1-Math.exp(-delta*12));
 if(Math.abs(camera.z-zoomGoal)<.0003)camera.z=zoomGoal;
 project();
 if(anchor){pivot(anchor.x,anchor.y,anchor.p);if(camera.z===zoomGoal)anchor=null}
 sky();
 let obj=sim.bodies.map(b=>({p:screen(b.x,b.y),r:Math.max(1.75,b.r*scale),b})).sort((a,b)=>a.b.y-b.b.y);
 let lights=obj.filter(o=>o.b.kind==='Star');
 for(let b of sim.bodies){
   if(flags.paths&&(!dust||b.id===selection))orbitPath(b,primary(b),b.id===selection);
   if(flags.trails)trails(b)
 }
 grains();
 if(flags.bloom){
   ctx.globalCompositeOperation='lighter';
   for(let {b,p,r} of lights)halo(p.x,p.y,r*5.6,b.t>7200?'87,155,253':'255,96,12',.51);
   ctx.globalCompositeOperation='source-over'
 }
 for(let {p,r,b} of obj){
   if(p.x+r*3<0||p.y+r*3<0||p.x-r*3>width||p.y-r*3>height)continue;
   let source=lights.length<2?lights[0]:lights.reduce((l,s)=>lengthOf(b,l.b)<lengthOf(b,s.b)?l:s);
   renderBody(ctx,b,p,r,source?.b);
   if(!observing&&(b.id===selection||b.id===hovered))mark(b,p,r,b.id===selection)
 }
 showFlare(delta);
 if(!observing)labels(obj);
 else names=[];
 if(!obj.length&&!observing&&!effects.length){
   ctx.fillStyle='#d3d3d3';ctx.textAlign='center';ctx.font='14px Mono,monospace';ctx.fillText('Hold to form a planet',cx,cy);ctx.textAlign='start'
 }
 if(!reduceMotion&&now-startAt<950){
   let age=clamp((now-startAt)/950,0,1),radius=Math.max(4,Math.hypot(width,height)*(.035+age**1.5));
   let g=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
   g.addColorStop(.32,'#04040500');g.addColorStop(1,'#040405');ctx.fillStyle=g;ctx.globalAlpha=1-age**3;ctx.fillRect(0,0,width,height);ctx.globalAlpha=1
 }
 if(discs.size>100)discs.clear()
}
