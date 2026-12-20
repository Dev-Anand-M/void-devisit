"use strict";
const paths={
 down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',
 wave:'M2 10v4M6 6v12M10 3v18M14 8v8M18 5v14M22 9v6',
 help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9.2 9a2.8 2.8 0 1 1 4.3 2.4Q12 12.1 12 14M12 17h.01',
 sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 folder:'M2.5 5Q2.5 4 4 4H9L11.5 7H20Q22 7 22 9L21 18Q21 20 19 20H4Q2 20 2 18ZM3 10h18',
 save:'M4 3H16L21 8V21H3V3ZM8 3V10H16V3M7 21V14H17V21',
 pointer:'M4.5 3.5 20.8 11 14 13.4 11 20.8Z',hand:'M7 12V6a1.65 1.65 0 0 1 3.3 0V11 4a1.65 1.65 0 0 1 3.3 0V11 5a1.65 1.65 0 0 1 3.3 0v7-4a1.65 1.65 0 0 1 3.3 0v6q-.5 7-7 7Q9 21 6 17L2.8 12Q2 9 5 10L7 12Z',
 orbit:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M6 12Q0 18 4 19Q8 21 18 12T16 6M16 3v3h4',
 burst:'M12 1v6m0 10v6M1 12h6m10 0h6M4 4l5 5m6 6 5 5M4 20l5-5m6-6 5-5M12 11.5v1',
 list:'M9 5h12M9 12h12M9 19h12M3 5h.7M3 12h.7M3 19h.7',
 eye:'M1.5 12Q12-4.5 22.5 12Q12 28.5 1.5 12ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',close:'M6 6l12 12M6 18 18 6',
 focus:'M19.5 12A7.5 7.5 0 1 1 4.5 12 7.5 7.5 0 1 1 19.5 12ZM12 1v6m0 10v6M1 12h6m10 0h6',
 reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 .6 6',
 back:'M11 5 2 12 11 19ZM22 5 13 12 22 19Z',fast:'M2 5 11 12 2 19ZM13 5 22 12 13 19Z',
 play:'M6 3 21 12 6 21Z',pause:'M5.5 4H10.5V20H5.5ZM14 4H19V20H14Z',check:'M4 12l5 5L21 5'
};
function icon(k){
 const fill=['pause','play','back','fast'].includes(k),size=['up','down'].includes(k)?16:21;
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(fill?.1:1.68)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
}
const all=q=>[...document.querySelectorAll(q)];
all('[data-i]').forEach(b=>b.innerHTML=icon(b.dataset.i));
all('button[title]').forEach(b=>{
 b.setAttribute('aria-label',b.title);b.removeAttribute('title');
 b.onmouseenter=()=>{
   if(!matchMedia('(hover:hover)').matches||b.disabled||b.hidden)return;
   let t=$('tip'),p=b.getBoundingClientRect();t.textContent=b.getAttribute('aria-label');t.hidden=false;
   t.style.top=(p.y<90?p.bottom+6:p.y-40)+'px';t.style.left=clamp(p.x,10,width-t.offsetWidth-10)+'px';
   if(b.closest('nav')){t.style.top=p.y+3+'px';t.style.left=p.right+15+'px'}
 };b.onmouseleave=()=>{$('tip').hidden=true};b.addEventListener('pointerdown',b.onmouseleave)
});
let paused=reduceMotion,rate=1,rev=false,tool='select',kind='',panel='',audio,drag=null,points=new Map(),pinch=null,lastHint,quietTimer,toastTimer;
function note(msg){
 let t=$('toast');t.hidden=false;t.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,2200)
}
function hint(msg){$('hint').hidden=!msg;$('hint').textContent=msg||''}
function setTool(k){
 tool=k;kind='';
 all('[data-tool]').forEach(b=>{b.classList.toggle('on',b.dataset.tool===k);b.setAttribute('aria-pressed',b.dataset.tool===k)});
 cv.style.cursor=k==='pan'?'grab':k==='rotate'?'move':k==='select'?'default':'crosshair';
 hint(({blast:'Choose a body to detonate  ·  Esc to exit',rotate:'Drag to tilt and turn',pan:'Drag to move the view'})[k])
}
function dismiss(){
 $('sheet').classList.remove('leftSide');
 for(let id of ['presets','wheel','timeMenu','sheet','tip'])$(id).hidden=true;
 $('scene').setAttribute('aria-expanded','false');$('dial').setAttribute('aria-expanded','false');
 panel='';selection=null
}
function pop(id){
 let closed=$(id).hidden;dismiss();$(id).hidden=!closed;
 if(id==='presets')$('scene').setAttribute('aria-expanded',String(closed));
 if(id==='timeMenu')$('dial').setAttribute('aria-expanded',String(closed));
 return closed
}
function pause(on){
 repaint=true;paused=on;$('play').innerHTML=icon(paused?'play':'pause');$('play').setAttribute('aria-label',(paused?'Play':'Pause')+' (Space)')
}
function sceneUI(){
 $('sceneName').textContent=scenes[sim.scene];
 $('choices').innerHTML=scenes.map((s,i)=>'<button class="row '+(i===sim.scene?'on':'')+'" data-scene="'+i+'"><span>0'+(i+1)+'</span>'+s+(i===sim.scene?'<b>'+icon('check')+'</b>':'')+'</button>').join('')
}
function reset(i){
 dismiss();setTool('select');drag=null;effects=[];sparks=[];build(i);sceneUI();recenter();
 setSpeed(i===2||i===3?4:1);pause(reduceMotion);discs.clear()
}
function observe(){
 dismiss();setTool('select');observing=!observing;
 document.body.classList.toggle('observe',observing);$('reveal').hidden=!observing;cv.focus();reveal()
}
function reveal(){
 $('reveal').classList.remove('quiet');clearTimeout(quietTimer);
 if(observing)quietTimer=setTimeout(()=>$('reveal').classList.add('quiet'),3000)
}
function sound(){
 try{
  if(!audio){
    let ac=new AudioContext(),v=ac.createGain();v.gain.value=0;v.connect(ac.destination);
    for(let f of [55,82.47,110.25,164.9]){
      let osc=ac.createOscillator();osc.frequency.value=f;osc.connect(v);osc.start()
    }
    audio={ac,v,on:false}
  }
  let {ac,v}=audio;ac.resume();audio.on=!audio.on;
  v.gain.setTargetAtTime(audio.on?.027:0,ac.currentTime,.4);
  $('sound').setAttribute('aria-pressed',String(audio.on));note('Ambient sound '+(audio.on?'on':'off'))
 }catch{note('Audio unavailable in this browser')}
}
const speeds=[.1,.25,.5,1,2,4,8,16,32];
function dialGraphic(big){
 let idx=speeds.indexOf(rate),a=-138+276*idx/8,s='';
 for(let i=0;i<=48;i++){
   let theta=-138+276*i/48,major=i%6===0,active=Math.abs(theta-a)<.1;
   s+='<path transform="rotate('+theta+' 100 100)" d="M100 9V'+(major?28:19)+'" stroke="'+(active?orange:big?'#8c8c8c':ivory)+'" stroke-width="'+(big?(major?2:1):4)+'"/>';
   if(big&&major&&!active)s+='<text x="'+(100+62*Math.sin(theta*PI/180))+'" y="'+(104-62*Math.cos(theta*PI/180))+'" font-size="10" font-family="Mono" fill="'+(active?orange:ivory)+'" text-anchor="middle">'+speeds[i/6]+'</text>'
 }
 return '<g transform="scale('+(big?1:.2)+')">'+s+'<g transform="rotate('+a+' 100 100)"><circle cx="100" cy="100" r="'+(big?40:11)+'" fill="'+(big?'#26272b':orange)+'"/><path d="M100 '+(big?69:100)+'V13" stroke="'+orange+'" stroke-width="'+(big?3:9)+'" stroke-linecap="round"/></g>'+(big?'<text x="100" y="106" fill="#fff" text-anchor="middle" font-family="DM" font-size="18">'+rate+'×</text>':'')+'</g>'
}
function setSpeed(v){
 rate=v;$('gauge').innerHTML=dialGraphic(false);$('knob').innerHTML=dialGraphic(true);$('rate').textContent=v+'×';
 $('knob').setAttribute('aria-valuenow',v)
}
function turn(e){
 let p=$('knob').getBoundingClientRect(),x=e.clientX-p.x-p.width/2,y=e.clientY-p.y-p.height/2;
 if(Math.hypot(x,y)<21)return;
 let index=clamp(Math.round(Math.atan2(x,-y)*180/PI/34.5)+4,0,8);setSpeed(speeds[index])
}
function bump(n){setSpeed(speeds[clamp(speeds.indexOf(rate)+n,0,8)])}
$('knob').onpointerdown=e=>{$('knob').setPointerCapture(e.pointerId);turn(e)};
$('knob').onpointermove=e=>{if($('knob').hasPointerCapture(e.pointerId))turn(e)};
$('knob').onkeydown=e=>{if(e.key.startsWith('Arrow'))bump(['ArrowUp','ArrowRight'].includes(e.key)?1:-1)};
$('dial').onclick=()=>pop('timeMenu');
$('play').onclick=()=>pause(!paused);
$('fast').onclick=()=>{if(paused){if(!stepAhead()){remember();advance(.25,flare)}else if(panel==="inspect"&&find(selection))inspect(find(selection))}else{if(rate===32)setSpeed(1);else bump(1)}};
function rewind(){
 effects=[];sparks=[];
 repaint=true;if(!stepBack()){rev=false;note('Start of recorded time')}
}
function startBack(){if(panel==="inspect")dismiss();pause(true);rev=true;rewind()}
$('back').addEventListener('pointerdown',e=>{$('back').setPointerCapture(e.pointerId);startBack()});
$('back').onlostpointercapture=()=>rev=false;
$('back').onclick=e=>{if(e.detail===0){pause(true);rewind()}};
$('scene').onclick=()=>pop('presets');
$('choices').onclick=e=>{let el=e.target.closest('button');if(el)reset(+el.dataset.scene)};
$('reset').onclick=()=>reset(sim.scene);
$('observer').onclick=$('reveal').onclick=observe;
$('home').onclick=recenter;
$('magnification').onclick=()=>zoomAt(cx,cy,1);
$('out').onclick=()=>zoomAt(cx,cy,zoomGoal/1.36);
$('in').onclick=()=>zoomAt(cx,cy,zoomGoal*1.36);
$('sound').onclick=sound;
$('close').onclick=$('wheelClose').onclick=dismiss;
all('[data-tool]').forEach(b=>b.onclick=()=>{dismiss();setTool(tool===b.dataset.tool?'select':b.dataset.tool)});
function wheel(x,y){
 if(!pop('wheel'))return;
 setTool('select');
 $('wheel').style.left=clamp(x,Math.min(165,width/2),width-165)+'px';$('wheel').style.top=clamp(y,Math.min(165,height/2),height-165)+'px';
 $('spokes').replaceChildren();
 Object.keys(classes).forEach((k,i)=>{
   let a=i*TAU/6,btn=document.createElement('button'),img=sheet(110);
   btn.style.left=50+Math.sin(a)*31+'%';btn.style.top=50-Math.cos(a)*31+'%';
   let [m,d,t,map]=classes[k];renderBody(img.getContext('2d'),{id:-(i+1),kind:k,map,t},{x:55,y:55},k==='Black hole'?19:k==='Star'?32:k==='Asteroid'?23:39,null);
   btn.append(img,document.createTextNode(k));$('spokes').append(btn);btn.onclick=()=>{
     dismiss();setTool('create');kind=k;hint(k+'  ·  Tap to place or drag to launch')
   }
 })
}
$('create').onclick=e=>wheel(width<700?width/2:e.clientX||184,height<600?height/2:e.clientY||height-170);
cv.oncontextmenu=e=>e.preventDefault()
const libraryKey='devisit.void.worlds.3';
function readLibrary(){
 try{return JSON.parse(localStorage.getItem(libraryKey)||'[]')}catch{return []}
}
function writeLibrary(items){
 try{localStorage.setItem(libraryKey,JSON.stringify(items));return true}
 catch{note('Storage unavailable or full. Try another browser or remove a save.');return false}
}
function save(name){
 let s=sample();if(s.dust)s.dust=[...s.dust];
 let items=readLibrary();
 items.unshift({name:name.trim()||scenes[sim.scene],s,camera:{...camera},rate,flags:{...flags},at:Date.now()});
 if(writeLibrary(items)){dismiss();note('Universe saved on this device')}
}
function load(i){
 let entry=readLibrary()[i];if(!entry)return;
 reset(entry.s.scene);restore({...entry.s,dust:entry.s.dust&&new Float32Array(entry.s.dust)});
 camera={...entry.camera};zoomGoal=camera.z;flags={...flags,...entry.flags};setSpeed(entry.rate);pause(true);project();note('Universe loaded · Paused')
}
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=n=>n===0?'0':Math.abs(n)<.0001?n.toExponential(2):String(+n.toPrecision(6));
const inputs=[['m','Mass · Earths',.000001,5000000],['d','Density · g/cm³',.01,10000000],['vx','Vx · units/day',-5,5],['vy','Vy · units/day',-5,5],['t','Surface · K',0,50000]];
function readings(b){
 if(!b||!$('readings'))return;
 if($('edit')&&!$('edit').contains(document.activeElement)){
   for(let [key] of inputs){
     let input=$('edit').elements[key];
     if(input.value===input.defaultValue)input.value=input.defaultValue=num(b[key])
   }
 }
 let {ax,ay}=pull(b),acc=Math.hypot(ax,ay);
 $('readings').innerHTML=[['Speed',num(Math.hypot(b.vx,b.vy))+' u/d'],['Gravity',num(acc)+' u/d²'],['Net force',num(b.m*acc)+' M⊕·u/d²']].map(([k,v])=>'<div class="line"><small>'+k+'</small><code>'+v+'</code></div>').join('')
}
function inspect(b){
 if(!b)return;
 openSheet('inspect',b.kind+' / '+String(b.id).padStart(2,'0'));selection=b.id;
 if(width>870&&screen(b.x,b.y).x>width-395)$('sheet').classList.add('leftSide');
 $('content').innerHTML='<h2>'+escapeText(b.name)+'</h2><div id="readings"></div><div class="pair"><button class="secondary" id="follow">'+(focusId===b.id?'Unfollow':'Follow')+'</button><button class="secondary" id="circle">Circular orbit</button></div><label class="line">Velocity & gravity vectors<input id="vector" type="checkbox" '+(flags.arrows?'checked':'')+'></label><p id="legend" '+(flags.arrows?'':'hidden')+'><small style="color:#88ccff">Blue · velocity</small> &nbsp; <small style="color:#ff8250">Orange · gravity</small></p><h3>Edit body</h3><form id="edit"><label>Name<input name="name" maxlength="22" required value="'+escapeText(b.name)+'"></label><div class="fields">'+inputs.map(([k,label,min,max])=>'<label>'+label+'<input type="number" step="any" required min="'+min+'" max="'+max+'" name="'+k+'" value="'+num(b[k])+'"></label>').join('')+'</div><button class="primary">Apply changes</button></form><div class="pair"><button id="destroy" class="secondary danger">'+(b.kind==='Star'?'Supernova':b.kind==='Black hole'?'Collapse':'Detonate')+'</button><button class="secondary" id="remove">Remove</button></div>';
 $("edit").dataset.id=b.id;readings(b);
 $('vector').onchange=e=>{flags.arrows=e.target.checked;$('legend').hidden=!flags.arrows};
 $('follow').onclick=()=>{if(focusId===b.id){focusId=null;zoomGoal=1}else{focusId=b.id;anchor=null;zoomGoal=clamp(1.6/b.r,2,12)}dismiss()};
 $('circle').disabled=!primary(b);
 $('circle').onclick=()=>{let obj=find(b.id),parent=primary(obj);if(!parent)return;remember();circular(obj,parent);tracks.delete(b.id);inspect(obj);note('Orbiting '+parent.name)};
 $('edit').onsubmit=e=>{
   e.preventDefault();let data=new FormData(e.target),obj=find(b.id);if(!obj)return;
   remember();obj.name=data.get('name').trim()||b.name;
   for(let [k] of inputs){if(data.get(k)!==e.target.elements[k].defaultValue)obj[k]=Number(data.get(k))}
   resizeBody(obj);tracks.delete(b.id);inspect(obj);note('Body updated')
 };
 $('destroy').onclick=()=>detonate(find(b.id));
 $('remove').onclick=()=>{remember();sim.bodies=sim.bodies.filter(o=>o.id!==b.id);if(focusId===b.id)focusId=null;dismiss()}
}
function detonate(b){
 if(!b)return;
 remember();explode(b,flare);if(focusId===b.id)focusId=null;dismiss();setTool('select')
}
function listBodies(){
 $('content').innerHTML='<h2>'+sim.bodies.length+(sim.bodies.length===1?' body':' bodies')+'</h2>'+sim.bodies.map(b=>'<button class="row" data-id="'+b.id+'"><span>'+String(b.id).padStart(2,'0')+'</span>'+escapeText(b.name)+'<b>'+icon('focus')+'</b></button>').join('')+'<button id="addBody" class="secondary">Create body</button>';
 all('[data-id]').forEach(el=>el.onclick=()=>{
   let b=find(+el.dataset.id);if(!b)return;
   if(Math.abs(screen(b.x,b.y).x-cx)>width*.36||Math.abs(screen(b.x,b.y).y-cy)>height*.32){camera.x=b.x;camera.y=b.y;anchor=null;focusId=null}
   inspect(b)
 });
 $('addBody').onclick=()=>wheel(cx,cy)
}
function openSheet(type,topic){
 dismiss();panel=type;$('sheet').hidden=false;$('sheet').scrollTop=0;
 $('topic').textContent=topic||({help:'Field guide',objects:'Body index',settings:'Instruments',library:'Local archive',save:'Save universe'})[type];
 let box=$('content');
 if(type==='objects')listBodies();
 if(type==='settings'){
   box.innerHTML='<h2>Display</h2>'+Object.entries({labels:'Body names',paths:'Projected orbits',trails:'Motion trails',arrows:'Vectors on selection',belt:'Asteroid belt',bloom:'Stellar bloom',lens:'Black hole lensing'}).map(([key,title])=>'<label class="line">'+title+'<input type="checkbox" data-flag="'+key+'" '+(flags[key]?'checked':'')+'></label>').join('')+'<h3>Viewing angle</h3><input id="angle" aria-label="Viewing angle" type="range" min="18" max="100" value="'+camera.f*100+'"><button class="secondary" id="audio">Ambient sound · '+(audio?.on?'On':'Off')+'</button><button class="secondary" data-go="help">Field guide</button><button class="secondary" data-go="library">Load universe</button>';
   $('angle').oninput=e=>{camera.f=e.target.value/100};
   $('audio').onclick=()=>{sound();$('audio').textContent='Ambient sound · '+(audio?.on?'On':'Off')};
   all('[data-flag]').forEach(el=>el.onchange=()=>flags[el.dataset.flag]=el.checked)
 }
 if(type==='help'){
   box.innerHTML=`<div id="guide"><h2>Playing with gravity</h2>
   <p><strong>Hold empty space</strong> to grow a planet. Release it for a circular launch around the strongest larger body. Drag before releasing to aim instead. Use <strong>Create body</strong> or right-click for other types.</p>
   <p><strong>Grab and throw</strong> any world. A slow release brings it to rest. Tap a body or open the list to edit its properties, follow it or set off a supernova.</p>
   <p><strong>Move</strong> by dragging space. Scroll or pinch to zoom. The orbit tool tilts the plane. Press F to recenter.</p>
   <p><strong>Time</strong> runs in simulated days per second. Turn the dial to change speed. Hold rewind for recent history. While paused, fast forward steps through history. Playing or editing starts a new branch.</p>
   <p><strong>Local archive</strong> keeps snapshots in this browser. Save before you restart or switch scenes. History and transient effects stay out of saves.</p>
   <h3>Shortcuts</h3><p>Space · Play / pause<br>C · Create &nbsp; V · Select &nbsp; X · Detonate<br>P · Pan &nbsp; R · Rotate &nbsp; L · Objects<br>Z · Rewind &nbsp; S · Save &nbsp; O · Observe<br>H · Help &nbsp; Esc · Exit tool</p>
   <h3>About the model</h3>
   <p>Gravity acts in a plane with compressed distances, enlarged bodies and softened forces. One unit is a sandbox distance. Planet paths estimate two-body orbits. Blue vectors show velocity, orange shows gravity.</p>
   <p>Up to 64 massive bodies interact. Galaxy stars are tracers. The solar belt is scenery. Explosions, lensing, light and temperatures are illustrative.</p><a href="https://devisit.live" rel="noopener" target="_blank">Made by Devisit ↗</a></div>`
 }
 if(type==='save'){
   box.innerHTML='<h2>Save a snapshot</h2><p>Stored in this browser on this device.</p><form id="capture"><label>Universe name<input name="label" maxlength="42" required value="'+scenes[sim.scene]+' · Day '+Math.floor(sim.time)+'"></label><button class="primary">Save universe</button></form><button class="secondary" data-go="library">Load universe</button>';
   $('capture').onsubmit=e=>{e.preventDefault();save(new FormData(e.target).get('label'))};$('capture').elements.label.select()
 }
 if(type==='library'){
   let items=readLibrary();
   box.innerHTML='<h2>Saved universes</h2><p>'+(items.length?'Choose a snapshot to replace this scene.':'No snapshots on this device yet.')+'</p>'+items.map(({name,at},i)=>'<div class="line"><button class="entry" data-load="'+i+'">'+escapeText(name)+'<br><small>'+new Date(at).toLocaleString()+'</small></button><button class="danger" aria-label="Delete snapshot" data-delete="'+i+'">'+icon('close')+'</button></div>').join('')+'<button class="secondary" data-go="save">Save current scene</button>';
   all('[data-load]').forEach(b=>b.onclick=()=>load(+b.dataset.load));
   all('[data-delete]').forEach(b=>b.onclick=()=>{if(b.textContent!=='Delete?'){b.textContent='Delete?';return}
    items.splice(+b.dataset.delete,1);if(writeLibrary(items))openSheet('library')})
 }
 all('[data-go]').forEach(b=>b.onclick=()=>openSheet(b.dataset.go))
}
all('[data-sheet]').forEach(b=>b.onclick=()=>{setTool('select');if(b.dataset.sheet===panel)dismiss();else openSheet(b.dataset.sheet)});
function hit(x,y){
 let best,max=Infinity;
 for(let b of sim.bodies){
   let p=screen(b.x,b.y),d=Math.hypot(p.x-x,p.y-y),r=Math.max(13,b.r*scale+4);
   if(d<r&&d<max){best=b;max=d}
 }
 return best||find(names.find(n=>x>n.left-3&&x<n.right+3&&Math.abs(y-n.y)<11)?.id)
}
let mouse={x:0,y:0};
cv.onpointerdown=e=>{
 $('tip').hidden=true;
 let x=e.clientX,y=e.clientY;
 if(e.button===2){if(!observing){cancelDrag();wheel(x,y)}return}
 if(observing)reveal();
 let b=hit(x,y);
 if(panel||!$('wheel').hidden||!$('presets').hidden||!$('timeMenu').hidden){dismiss();if(!b)return}
 cv.setPointerCapture(e.pointerId);points.set(e.pointerId,{x,y});
 if(points.size>1){
   cancelDrag();let [p,q]=[...points.values()];
   pinch={dist:lengthOf(p,q),z:camera.z,p:world((p.x+q.x)/2,(p.y+q.y)/2)};focusId=null;anchor=null;return
 }
 let mode=observing||e.button===1||e.shiftKey?'pan':e.altKey?'rotate':tool;
 if(mode==='blast'){if(b)detonate(b);else note('Choose a body first');return}
 if(mode==='select')mode=b?'grab':'pending';
 if(mode==='create'&&sim.bodies.length>=limit){note('64 body limit · remove a body first');return}
 let p=world(x,y);
 drag={mode,x,y,now:performance.now(),pos:{x,y},prev:{x,y},p,b,angle:camera.a,f:camera.f,
       origin:b?{...b}:null,move:false,vx:0,vy:0,updated:performance.now(),kind:kind||'Planet'};
 if(mode==='grab')hovered=b.id;
 if(mode!=='pending'&&mode!=='create'){focusId=null;anchor=null}
};
function cancelDrag(){
 if(drag?.mode==='grab'&&drag.origin)Object.assign(drag.b,drag.origin);
 drag=null
}
cv.onpointermove=e=>{
 let x=e.clientX,y=e.clientY;
 mouse={x,y};if(observing)reveal();
 if(!points.has(e.pointerId)){
   hovered=!observing&&['select','blast'].includes(tool)?hit(x,y)?.id:null;
   if(tool==='select')cv.style.cursor=hovered?'grab':'default';
   return
 }
 points.set(e.pointerId,{x,y});
 if(pinch&&points.size>1){
   let [a,b]=[...points.values()];camera.z=zoomGoal=clamp(pinch.z*lengthOf(a,b)/Math.max(1,pinch.dist),.09,28);
   project();pivot((a.x+b.x)/2,(a.y+b.y)/2,pinch.p);return
 }
 let d=drag;if(!d)return;
 let n=performance.now();d.pos={x,y};
 if(Math.hypot(x-d.x,y-d.y)>5)d.move=true;
 if(!d.move)return;
 if(d.mode==='pending'&&n-d.now>=350){d.mode='create';d.hold=true}
 if(d.mode==='pending'){d.mode='pan';focusId=null;anchor=null}
 if(d.mode==='pan'){pivot(x,y,d.p);return}
 if(d.mode==='rotate'){camera.a=d.angle+(x-d.x)*.007;camera.f=clamp(d.f+(y-d.y)*.004,.18,1);return}
 if(d.mode==='grab'){
   let p=world(x,y),q=world(d.prev.x,d.prev.y),dt=Math.max(8,n-d.updated);
   d.vx=.4*d.vx+.6*(p.x-q.x)*7/dt;d.vy=.4*d.vy+.6*(p.y-q.y)*7/dt;
   d.prev={x,y};d.updated=n;d.b.x=d.origin.x+p.x-d.p.x;d.b.y=d.origin.y+p.y-d.p.y;cv.style.cursor='grabbing'
 }
};
function grown(d,n){return d.hold?clamp((n-d.now-350)/1600,0,1):0}
function place(d){
 if(sim.bodies.length>=limit)return note('64 body limit · remove a body first');
 remember();let b=body(d.kind,d.p.x,d.p.y),growth=grown(d,performance.now());
 b.m*=1+growth*28;resizeBody(b);
 if(d.move){
   let q=world(d.pos.x,d.pos.y);b.vx=clamp((q.x-d.p.x)/23,-1,1);b.vy=clamp((q.y-d.p.y)/23,-1,1)
 }else circular(b,primary(b));
 setTool('select');note(b.name+' formed');
 if(paused)inspect(b)
}
cv.onpointerup=e=>{
 if(!points.has(e.pointerId))return;
 points.delete(e.pointerId);if(pinch){if(!points.size)pinch=null;return}
 let d=drag;drag=null;hovered=null;if(!d)return;
 if(d.mode==='pending'&&!d.move&&performance.now()-d.now>=350){d.mode='create';d.hold=true}
 if(d.mode==='create')place(d);
 if(d.mode==='grab'){
   cv.style.cursor='grab';
   if(!d.move){inspect(d.b);return}
   let {x,y}=d.b;Object.assign(d.b,d.origin);remember();
   let launch=performance.now()-d.updated<100;
   Object.assign(d.b,{x,y,vx:launch?clamp(d.vx,-.29,.29):0,vy:launch?clamp(d.vy,-.29,.29):0});tracks.delete(d.b.id)
 }
};
cv.onpointercancel=()=>{cancelDrag();points.clear();pinch=null};
cv.onpointerleave=()=>hovered=null;
cv.onwheel=e=>{
 e.preventDefault();zoomAt(e.clientX,e.clientY,zoomGoal*Math.exp(-e.deltaY*(e.deltaMode?.05:.0015)))
};
function gesture(n){
 let d=drag;if(!d)return;
 if(d.mode==='pending'&&n-d.now>350){d.mode='create';d.hold=true}
 if(d.mode==='create'){
   let r=classes[d.kind][4]*scale*Math.cbrt(1+28*grown(d,n)),p=screen(d.p.x,d.p.y);
   ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fillStyle='#ff602655';ctx.fill();ctx.strokeStyle=orange;ctx.lineWidth=1.5;ctx.stroke();
   if(d.move)arrow(p,d.pos,orange);
   if(d.hold){ctx.fillStyle=ivory;ctx.font='13px Mono';ctx.fillText((1+28*grown(d,n)).toFixed(1)+' M⊕',p.x+r+8,p.y)}
 }else if(d.mode==='grab'&&d.move&&n-d.updated<100)arrow(screen(d.b.x,d.b.y),screen(d.b.x+clamp(d.vx,-.29,.29)*12,d.b.y+clamp(d.vy,-.29,.29)*12),orange)
}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 let k=e.key.toLowerCase();
 if(k==='escape'){cancelDrag();if(observing)observe();else{dismiss();setTool('select');cv.focus()}return}
 if(e.target.matches('input')||drag||e.repeat&&k!=='+'&&k!=='-')return;
 if(k===' '&&e.target.matches('button:focus-visible'))return;
 if(k===' '){e.preventDefault();pause(!paused);return}
 if(k==='o')return observe();
 if(observing)return;
 if(k==='z')startBack();
 if(k==='c')wheel(mouse.x||cx,mouse.y||cy);
 if(k==='s'||k==='h'||k==='l')openSheet(({s:'save',h:'help',l:'objects'})[k]);
 if('vprx'.includes(k)){dismiss();setTool(({v:'select',p:'pan',r:'rotate',x:'blast'})[k])}
 if(k==='f')recenter();if(k==='='||k==='+')$('in').click();if(k==='-')$('out').click()
});
window.addEventListener('keyup',e=>{if(e.key.toLowerCase()==='z')rev=false});
window.addEventListener('blur',()=>{rev=false;cv.onpointercancel()});
window.addEventListener('resize',resize);
let last=0,recordAt=0,rewAt=0,reportAt=0,repaint=true;
for(let event of ['pointerdown','pointermove','pointerup','click','input','keydown','resize','wheel'])window.addEventListener(event,()=>{repaint=true},true);
document.fonts.ready.then(()=>repaint=true);
function tick(n){
 let dt=last?clamp((n-last)/1000,.001,.25):.001;last=n;
 let stopped=drag&&['grab','create'].includes(drag.mode);
 if(rev&&!stopped&&n-rewAt>37){rewind();rewAt=n}
 if(!paused&&!rev&&!stopped){
   if(future.length||n-recordAt>97){
     remember();recordAt=n;
     for(let b of sim.bodies){
       if(!tracks.has(b.id))tracks.set(b.id,[]);
       let trail=tracks.get(b.id);trail.push({x:b.x,y:b.y});if(trail.length>65)trail.shift()
     }
     for(let id of tracks.keys())if(!find(id))tracks.delete(id)
   }
   advance(dt*rate,flare)
 }
 if(repaint||!paused||rev||drag||effects.length||sparks.length||camera.z!==zoomGoal||n-startAt<1100){
   draw(dt,n);gesture(n);repaint=false
 }
 if(n-reportAt>94){
   reportAt=n;$('magnification').textContent=Math.round(camera.z*100)+'%';
   $('elapsed').textContent='DAY '+String(Math.floor(sim.time)).padStart(4,'0')+'  ·  '+String(Math.floor(sim.time*24%24)).padStart(2,'0')+':'+String(Math.floor(sim.time*1440%60)).padStart(2,'0');
   if(panel==='inspect'){let obj=find(selection);if(!obj)dismiss();else if($('edit').dataset.id!==String(obj.id))inspect(obj);else readings(obj)}
   if(panel==='objects'&&all('[data-id]').length!==sim.bodies.length)listBodies()
 }
 requestAnimationFrame(tick)
}
resize();reset(0);
document.addEventListener('visibilitychange',()=>{last=0});
artLoaded.then(()=>{startAt=performance.now();requestAnimationFrame(tick)});
