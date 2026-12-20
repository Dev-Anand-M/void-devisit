"use strict";
const PI=Math.PI, TAU=PI*2, G=1.966e-8, limit=64;
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max)), lengthOf=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function randomStream(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const classes={
 Planet:[1,5.51,288,3,.26],Moon:[.0123,3.34,220,9,.105],Star:[332946,1.41,5772,0,.77],
 'Black hole':[875000,1e6,0,-2,.39],Asteroid:[.0005,2,153,1,.069],'Gas giant':[318,1.33,165,5,.57]
};
const scenes=['Solar System','Binary Stars','Galaxy Collision','Three-Body Chaos','Empty Space'];
function body(kind,x,y,props={}){
 let [m,d,t,map,r]=classes[kind];
 let b={id:++sim.seq,name:kind+' '+sim.seq,kind,x,y,vx:0,vy:0,m,d,t,map,r,...props};
 b.vol=b.r**3*b.d/b.m; sim.bodies.push(b);return b
}
function resizeBody(b){b.r=clamp(Math.cbrt(b.vol*b.m/b.d),.027,2.2)}
function orbit(b,c,d,a,s=1){
 let v=Math.sqrt(G*(b.m+c.m)/d)*s;
 b.x=c.x+d*Math.cos(a);b.y=c.y+d*Math.sin(a);b.vx=c.vx-v*Math.sin(a);b.vy=c.vy+v*Math.cos(a);return b
}
let sim, past=[], future=[], tracks=new Map(), dust=null;
const find=id=>sim.bodies.find(b=>b.id===id);
function sample(){
 return {scene:sim.scene,seq:sim.seq,time:sim.time,bodies:sim.bodies.map(b=>({...b})),dust:dust?.slice()||null}
}
function restore(s){
 let {dust:data,...state}=s; sim={...state,bodies:s.bodies.map(b=>({...b}))};dust=data?.slice()||null
}
function remember(){
 past.push(sample());if(past.length>(dust?180:500))past.shift();future=[];
}
function stepBack(){
 if(!past.length)return false;
 future.push(sample());restore(past.pop());tracks.clear();return true
}
function stepAhead(){
 if(!future.length)return false;
 past.push(sample());restore(future.pop());return true
}
function build(scene){
 sim={time:0,scene,bodies:[],seq:0};dust=null;past=[];future=[];tracks.clear();
 if(scene===0){
   let sun=body('Star',0,0,{name:'Sun'});
   [['Mercury',1.61,3.24,.125,.055,5.43,440],['Venus',2.14,1.27,.212,.815,5.24,737],
    ['Earth',2.78,4.97,.277,1,5.51,288],['Mars',3.53,3.97,.166,.107,3.93,210],
    ['Jupiter',5.06,-.095,.56,317.8,1.33,165],['Saturn',6.21,2.64,.44,95.16,.69,134],
    ['Uranus',7.31,5.66,.286,14.54,1.27,76],['Neptune',8.32,.88,.299,17.15,1.64,72]]
    .forEach(([name,distance,a,r,m,d,t],i)=>orbit(body(i>=4?'Gas giant':'Planet',0,0,{name,r,m,d,t,map:i+1}),sun,distance,a));
   for(let b of sim.bodies.slice(1)){sun.vx-=b.m*b.vx/sun.m;sun.vy-=b.m*b.vy/sun.m}
 }else if(scene===1){
   for(let s of [-1,1])body('Star',s*1.2,0,{name:s<0?'Aster A':'Aster B',t:s<0?9300:4500,m:420000,vy:s*Math.sqrt(G*420000/4.8),r:.64});
   let center={x:0,y:0,vx:0,vy:0,m:840000};
   orbit(body('Planet',0,0,{name:'Tide'}),center,5.1,2.32);
   orbit(body('Gas giant',0,0,{name:'Kepler',map:6,r:.42}),center,7.2,5.85)
 }else if(scene===2){
   let roll=randomStream(75);dust=new Float32Array(2800*4);
   for(let s of [-1,1]){
     let b=body('Black hole',s*3.38,s*.46,{m:1850000,name:s===1?'Core B':'Core A',vx:-s*.054,vy:s*.014,r:.21});
     for(let k=0;k<1400;k++){
       let a=roll()*TAU,r=.52+roll()**1.4*2.96,v=Math.sqrt(G*b.m/r),i=(k+(s===1?1400:0))*4;
       a=a*.22+Math.floor(roll()*4)*PI*.5+r*1.9;
       dust.set([b.x+r*Math.cos(a),b.y+r*Math.sin(a),b.vx-v*Math.sin(a),b.vy+v*Math.cos(a)],i)
     }
   }
 }else if(scene===3){
   for(let i=0;i<3;i++){
     let a=i*TAU/3-.4;
     body('Star',3*Math.cos(a),3*Math.sin(a),{name:['Alpha','Beta','Gamma'][i],t:[8000,4800,3100][i],m:780000+i*90000,vx:-.047*Math.sin(a),vy:(i===1?.017:.049)*Math.cos(a),r:.52})
   }
 }
}
function pull(b,all=sim.bodies){
 let ax=0,ay=0;
 for(let c of all){
  if(c.id===b.id)continue;
  let x=c.x-b.x,y=c.y-b.y,k=G*c.m/Math.pow(x*x+y*y+.0004,1.5);ax+=k*x;ay+=k*y
 }
 return {ax,ay}
}
function kicks(dt){
 let a=sim.bodies;
 for(let i=0;i<a.length;i++){
   let b=a[i];
   for(let j=i+1;j<a.length;j++){
     let c=a[j],x=c.x-b.x,y=c.y-b.y,d=x*x+y*y+.0004,k=G*dt/(d*Math.sqrt(d)),dx=k*x,dy=k*y;
     b.vx+=dx*c.m;b.vy+=dy*c.m;c.vx-=dx*b.m;c.vy-=dy*b.m
   }
 }
}
function fragments(b,mass,n,speed){
 let step=TAU/n;
 for(let i=0;i<n;i++){
   let a=i*step+sim.time*5,x=Math.cos(a),y=Math.sin(a),d=b.r+.19;
   body('Asteroid',b.x+d*x,b.y+d*y,{m:mass/n,vx:b.vx+x*speed,vy:b.vy+y*speed,r:clamp(b.r*.22,.035,.105),t:1500,name:'Debris '+(sim.seq+1),chip:true})
 }
}
function contacts(fx){
 let a=sim.bodies;
 for(let i=a.length-1;i>=0;i--){
   let b=a[i];if(!b)continue;
   for(let j=0;j<i;j++){
     let c=a[j],r=b.r+c.r;
     if((b.x-c.x)**2+(b.y-c.y)**2>=r*r)continue;
     let [big,small]=(b.kind==='Black hole' || (c.kind!=='Black hole' && b.m>c.m))?[b,c]:[c,b];
     let m=c.m+b.m,v=Math.hypot(b.vx-c.vx,b.vy-c.vy);
     for(let key of ['x','y','vx','vy'])big[key]=(big[key]*big.m+small[key]*small.m)/m;
     let hole=big.kind==='Black hole';
     let shatter=!hole && big.kind!=='Star' && !big.chip && !small.chip && v>.075 && small.m/big.m>.01 && a.length<limit-5;
     big.m=shatter?m*.86:m;resizeBody(big);
     a[j]=big;a.splice(i,1);
     if(shatter)fragments(big,m*.14,6,v*.75);
     fx?.(big,hole?'absorb':'impact',small);
     break
   }
 }
}
function explode(b,fx){
 let star=b.kind==='Star',hole=b.kind==='Black hole',a=sim.bodies;
 fx?.(b,star?'nova':hole?'absorb':'impact');
 for(let c of a){
   if(c===b||hole)continue;
   let d=lengthOf(b,c),f=(star?.45:.015)/(d*(.2+d*d)+.01);c.vx+=(c.x-b.x)*f;c.vy+=(c.y-b.y)*f
 }
 a.splice(a.indexOf(b),1);
 if(!hole && !b.chip && b.kind!=='Asteroid'){
   let n=Math.min(star?16:8,limit-a.length);
   if(n>=3)fragments(b,b.m,n,star?.19:.093)
 }
}
function advance(days,fx){
 const n=Math.ceil(days/(dust?.14:.105)),dt=days/n;
 for(let k=0;k<n;k++){
   kicks(.5*dt);
   for(let b of sim.bodies){b.x+=dt*b.vx;b.y+=dt*b.vy}
   contacts(fx);kicks(.5*dt);
   if(dust){
     let centers=sim.bodies.filter(b=>b.m>1000);
     for(let i=0;i<dust.length;i+=4){
       for(let b of centers){
          let x=b.x-dust[i],y=b.y-dust[i+1],d=x*x+y*y+.025,f=G*b.m*dt/(d*Math.sqrt(d));
          dust[i+2]+=x*f;dust[i+3]+=y*f
       }
       dust[i]+=dust[i+2]*dt;dust[i+1]+=dust[i+3]*dt
     }
   }
   sim.time+=dt
 }
}
function primary(b){
 let best=null,score=-1;
 for(let c of sim.bodies){
   if(c===b||c.id===b.id||c.m<b.m*.95)continue;
   let f=c.m/(lengthOf(b,c)**2+.001);if(f>score){score=f;best=c}
 }
 return best
}
function circular(b,parent){
 if(!parent)return;
 let a=Math.atan2(b.y-parent.y,b.x-parent.x),d=Math.max(.05,lengthOf(b,parent));
 orbit(b,parent,d,a)
}
