// ===== Input, HUD, menus, main loop =====
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const IN={mx:0,mz:0,run:false,joy:false,use:false,press:false,keys:{},lock:false,noLock:false,drag:false};
const PAUSING=['pause','settings','controls','inv','read'];
const UI={touch:matchMedia('(pointer:coarse)').matches,modal:null,screen:'boot',back:null,
  show(id,v){$(id).hidden=!v},
  hud(v){this.show('hud',v);if(!v){this.show('notify',false);this.show('title',false);$('sub').innerHTML='';$('toast').className=''}},
  setTouch(){this.touch=true;document.body.classList.add('t');this.show('touch',true)},
  open(id,back){if(this.modal)this.show(this.modal,false);this.modal=id;this.back=back||null;this.show(id,true);IN.use=IN.press=false;releaseHold();ungrab();if(!this.touch)$(id).querySelector('button,input')?.focus({preventScroll:true})},
  close(){const m=this.modal;if(!m)return;this.show(m,false);this.modal=null;if(this.back){const b=this.back;this.back=null;if(b!=='menu')this.open(b);return}
    if(m==='choose'&&this.onChoose){const f=this.onChoose;this.onChoose=null;f(-1)}if(m==='read'&&this.onRead){const f=this.onRead;this.onRead=null;f()}if(G.play)grab()},
  closeAll(){this.back=null;if(this.modal){this.show(this.modal,false);this.modal=null}this.onChoose=null;if(R.cctv)G.closeCCTV()},
  // HUD
  obj(t){if(t!==undefined||!G.objs.length)this.ot=t;$('act').textContent=this.ot||'';$('objl').innerHTML=G.objs.filter(o=>!o.hid).map(o=>`<li class="${o.k>=o.n?'d':''}">${esc(o.t)}${o.n>1?` ${o.k}/${o.n}`:''}</li>`).join('')},
  clock(){const m=Math.floor(G.min)%1440,h=Math.floor(m/60);$('time').textContent=G.act>=4?'8:30 PM':`${(h+11)%12+1}:${String(m%60).padStart(2,'0')} ${h<12?'AM':'PM'}`},
  tickets(){$('tickets').innerHTML=G.orders.map(o=>`<div class="tk ${o.void?'v':''}"><b>Table ${o.t}${o.void?' (void)':''}</b>${o.items.map(i=>`<span class="${i.ok?'ok':''}">${RC[i.k].n}</span>${i.ok||!RC[i.k].c||i.k==='fries'?'':`<em>${RC[i.k].c.join(', ')}</em>`}`).join('')}</div>`).join('')},
  held(){const h=P.held;$('heldn').textContent=!h?'':h.type==='plate'?(h.c.length?'Plate: '+h.c.join(', '):'Empty plate'):h.type==='cup'?(h.kind?`${h.kind} ${Math.round(h.fill*100)}%`:'Empty cup'):h.type==='dirty'?`Dirty dishes x${h.n}`:h.type==='box'?'Box: '+h.label:h.type==='patty'?({raw:'Raw patty',flip:'Half-cooked patty',done:'Cooked patty',burnt:'Burnt patty'})[pattyState(h)]:h.type==='tray'?`Tray: ${h.n} plates`:NAME[h.type][0].toUpperCase()+NAME[h.type].slice(1)},
  sub(n,t,d){$('sub').innerHTML=(n?`<b>${esc(n)}</b>`:'')+esc(t);clearTimeout(this.st);this.st=setTimeout(()=>$('sub').innerHTML='',d*1000)},
  toast(t){const e=$('toast');e.textContent=t;e.className='on';clearTimeout(this.tt);this.tt=setTimeout(()=>e.className='',2600)},
  notify(a,b){const e=$('notify');e.children[0].textContent=a;e.children[1].textContent=b;e.hidden=false;AU.sfx('low',null,0,0,.4);clearTimeout(this.nt);this.nt=setTimeout(()=>e.hidden=true,4200)},
  title(a,b){const e=$('title');e.hidden=true;void e.offsetWidth;e.children[0].textContent=a;e.children[1].textContent=b;e.hidden=false;clearTimeout(this.xt);this.xt=setTimeout(()=>e.hidden=true,4600)},
  help(h,l){const e=$('help');e.innerHTML=`<b>${esc(h)}</b><ol>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;e.hidden=false;clearTimeout(this.ht);this.ht=setTimeout(()=>e.hidden=true,24000)},
  saved(){const e=$('save');e.className='on';clearTimeout(this.vt);this.vt=setTimeout(()=>e.className='',1300)},
  cctv(v){this.show('cctv',v);this.show('hud',!v&&G.play);if(v){const c=CAMS[G.cctv];$('camn').textContent=`CAM ${G.cctv+1}  ${c.n}`;$('camt').textContent=(G.act>=4?'--:--':$('time').textContent)+'  REC'}},
  // panels
  read(n,t){const e=$('read');e.children[0].textContent=n;e.children[1].textContent=t;this.open('read',this.modal==='inv'?'inv':null);if(this.back)this.inv(true)},
  inv(only){const I=P.inv,a=[];if(I.flash)a.push(`<div class="it"><span>Flashlight, ${Math.round(I.bat)}%</span><button data-i="flash">${P.flash?'Turn off':'Turn on'}</button></div>`);
    if(I.cells)a.push(`<div class="it"><span>Batteries x${I.cells}</span><button data-i="cell">Load</button></div>`);if(I.key)a.push('<div class="it"><span>Staff room key</span></div>');I.fuses.forEach(f=>a.push(`<div class="it"><span>${f} amp fuse</span></div>`));if(I.master)a.push('<div class="it"><span>Marlowe\'s keys. None of them fit anything.</span></div>');
    I.cards.forEach(c=>a.push(`<div class="it"><span>${esc(CARDS[c].n)}</span><button data-c="${c}">Read</button></div>`));I.notes.forEach(c=>a.push(`<div class="it"><span>${esc(NOTES[c].n)}</span><button data-n="${c}">Read</button></div>`));
    $('invl').innerHTML=(a.join('')||'<p class="dim">Lint. A bus ticket.</p>')+`<p class="dim">Tips tonight: $${G.tips.toFixed(2)}</p>`;if(!only)this.open('inv')},
  choose(t,o,cb){$('choose').children[0].textContent=t;$('choose').children[1].innerHTML=o.map((x,i)=>`<button data-o="${i}">${esc(x)}</button>`).join('');this.onChoose=cb;this.open('choose')},
  keypad(cb){let s='';const d=()=>$('kp').textContent=[0,1,2,3].map(i=>s[i]||'_').join(' ');d();$('keys').innerHTML=[1,2,3,4,5,6,7,8,9,'C',0].map(k=>`<button data-k="${k}">${k}</button>`).join('');
    this.kp=k=>{if(k==='C')s='';else if(s.length<4)s+=k;AU.sfx('beep',null,0,0,.5);d();if(s.length===4){const ok=cb(s);if(ok)this.close();else{s='';$('kp').textContent='ERROR';}}};this.open('keypad')},
  fuses(cb){const L=['Sign','Dining','Freezer'],sl=[0,0,0];let sel=0;const d=()=>{$('slots').innerHTML=L.map((n,i)=>`<button data-s="${i}">${n}<b>${sl[i]?sl[i]+'A':'--'}</b></button>`).join('');const f=P.inv.fuses.filter(v=>!sl.includes(v));$('fz').innerHTML=f.map(v=>`<button data-f="${v}" class="${v===sel?'sel':''}">${v} amp</button>`).join('')||`<span class="dim">${P.inv.fuses.length<3?'You have '+P.inv.fuses.length+' of 3 fuses.':''}</span>`;$('fgo').disabled=sl.includes(0)};d();
    $('slots').onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const i=+b.dataset.s;AU.sfx('switch',null,0,0,.5);sl[i]=sel||0;sel=0;d()};$('fz').onclick=e=>{const b=e.target.closest('[data-f]');if(b){sel=+b.dataset.f;d()}};$('fgo').onclick=()=>{if(cb(sl))this.close();else{sl.fill(0);d()}};this.open('fuse')},
  cards(cb){const o=[...P.inv.cards].sort((a,b)=>(a*7+3)%5-(b*7+3)%5),got=[],n=$('cards').querySelector('nav');n.innerHTML=o.map(c=>`<button data-c="${c}">${esc(CARDS[c].n.slice(11))}</button>`).join('');n.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;got.push(+b.dataset.c);b.classList.add('sel');b.disabled=true;AU.sfx('punch',null,0,0,.6);if(got.length===o.length){const ok=got.every((c,i)=>!i||CARDS[c].y>CARDS[got[i-1]].y);this.close();cb(ok)}};this.open('cards')},
  over(){this.hud(false);this.show('over',true);$('ohint').textContent=pick(['It only moves when nobody is watching it.','Running can be heard three rooms away.','If it sees you climb into a locker, it knows which locker.','A broken plate in another room buys you time.','Crouching makes you very hard to hear.']);ungrab()},
  ending(n){const E={1:['ENDING ONE','Clock Out','You got out. You never punched your card.'],2:['ENDING TWO','Employee of the Month','They start at 8:30. You show them where the apron hangs.'],3:['ENDING THREE','The Empty Restaurant','Five cards, punched in order. He is still at Table 6. There is nobody left to serve him.']}[n];const e=$('end');[0,1,2].forEach(i=>e.children[i].textContent=E[i]);this.hud(false);this.screen='end';setTimeout(()=>{e.hidden=false;ungrab()},1400)},
  menu(){for(const s of['over','end','off','boot'])this.show(s,false);this.closeAll();this.hud(false);G.play=false;G.cine=null;this.screen='menu';G.load({stage:'arrive',menu:1});this.show('menu',true);let e=[];try{e=JSON.parse(localStorage.getItem('address3.ends')||'[]')}catch(x){}$('ends').textContent=e.length?`Endings found: ${e.length} of 3`:'';$('mCont').disabled=!G.read();
    AU.music(false);AU.hush(.25);bgm(true);R.fade=0;G.mt=0;U.flash.value=0}
};
function bgm(on){const b=$('bgm');b.volume=clamp(SET.vol,0,1);if(on){const p=b.play();p&&p.catch(()=>{})}else b.pause()}
const CAMS=[{n:'DINING',p:[8.5,2.85,.6],l:[-1.5,.4,7]},{n:'KITCHEN',p:[2.6,2.85,-.5],l:[-5,.5,-5]},{n:'BACK HALL',p:[4.7,2.85,-.4],l:[3.95,.6,-9]},{n:'STORAGE',p:[-1.5,2.75,-7.5],l:[-6.6,.7,-10.4]},{n:'STAFF ROOM',p:[8.5,2.85,-8.4],l:[7,1.5,-11.6]}];

// ----- input -----
const canvas=$('view');
function grab(){if(VR.on||UI.touch||IN.noLock||!G.play)return;try{const p=canvas.requestPointerLock();p&&p.catch&&p.catch(()=>{IN.noLock=true})}catch(e){IN.noLock=true}}
document.addEventListener('pointerlockerror',()=>IN.noLock=true);
const ungrab=()=>{if(document.pointerLockElement){IN.exp=true;document.exitPointerLock()}};
document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===canvas,ours=!l&&IN.exp;if(!l)IN.exp=false;if(IN.lock&&!l&&!ours&&G.play&&!UI.modal&&!R.cctv&&!G.cine)UI.open('pause');IN.lock=l});
addEventListener('mousemove',e=>{if(!G.play||UI.modal||R.cctv||UI.touch)return;if(IN.lock||IN.drag){const k=.0023*SET.sens;P.look(clamp(e.movementX,-180,180)*k,clamp(e.movementY,-180,180)*k)}});
canvas.addEventListener('mousedown',e=>{if(UI.touch||!G.play)return;if(R.cctv){G.camSwitch(1);return}if(!IN.lock&&!IN.noLock){grab();return}if(IN.lock&&e.button===0){IN.use=IN.press=true}else if(!IN.lock)IN.drag=true});
addEventListener('mouseup',()=>{if(IN.lock)IN.use=false;IN.drag=false});
addEventListener('contextmenu',e=>e.preventDefault());
const mv=()=>{const k=IN.keys;if(IN.joy)return;IN.mx=(k.KeyD?1:0)-(k.KeyA?1:0);IN.mz=(k.KeyS?1:0)-(k.KeyW?1:0);IN.run=!!(k.ShiftLeft||k.ShiftRight)};
addEventListener('keydown',e=>{const c=e.code;if(UI.screen==='boot'){startBoot();return}if(c==='Tab'||(G.play&&!UI.modal&&/^(Arrow|Space)/.test(c)))e.preventDefault();
  if(UI.modal==='keypad'&&/^(Digit|Numpad)\d$/.test(c)){UI.kp(c.slice(-1));return}
  if(c==='Escape'||(c==='KeyP'&&G.play)){if(e.repeat)return;if(R.cctv)G.closeCCTV();else if(UI.modal)UI.close();else if(G.play&&!G.cine)UI.open('pause');return}
  if(UI.modal){if(!e.repeat&&((c==='Tab'&&UI.modal==='inv')||(c==='KeyE'&&(UI.modal==='read'||UI.modal==='inv')))){e.preventDefault();UI.close()}return}
  if(!G.play||e.repeat)return;IN.keys[c]=true;mv();
  if(R.cctv){if(c==='KeyA'||c==='ArrowLeft')G.camSwitch(-1);else if(c==='KeyD'||c==='ArrowRight')G.camSwitch(1);else if(c==='KeyE')G.closeCCTV();return}
  if(c==='KeyE'){IN.use=IN.press=true}else if(c==='KeyF')P.toggleFlash();else if(c==='KeyC')P.crouch=!P.crouch;else if(c==='KeyG'||c==='KeyQ')G.drop();else if(c==='Tab')UI.inv()});
addEventListener('keyup',e=>{IN.keys[e.code]=false;mv();if(e.code==='KeyE')IN.use=false});
addEventListener('blur',()=>{IN.keys={};mv();IN.use=false;if(G.play&&!UI.modal&&!G.cine&&!R.cctv&&!window.__test&&!VR.on)UI.open('pause')});
// touch: left side moves (the stick re-centres under your thumb), right side looks
const TS={move:null,look:null};
addEventListener('touchstart',e=>{if(!UI.touch)UI.setTouch()},{passive:true});
canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||!G.play||UI.modal||R.cctv)return;if(!UI.touch)UI.setTouch();e.preventDefault();canvas.setPointerCapture?.(e.pointerId);
  if(e.clientX<innerWidth*.42&&TS.move===null){TS.move=e.pointerId;TS.x=e.clientX;TS.y=e.clientY;IN.joy=true;const s=$('stick').style;s.left=e.clientX-64+'px';s.bottom='auto';s.top=e.clientY-64+'px'}else if(TS.look===null){TS.look=e.pointerId;TS.lx=e.clientX;TS.ly=e.clientY}});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===TS.move){let x=(e.clientX-TS.x)/54,y=(e.clientY-TS.y)/54;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}IN.mx=l<.14?0:x;IN.mz=l<.14?0:y;$('stick').firstElementChild.style.transform=`translate(${x*46}px,${y*46}px)`}
  else if(e.pointerId===TS.look){const k=.0062*SET.tsens;P.look((e.clientX-TS.lx)*k,(e.clientY-TS.ly)*k);TS.lx=e.clientX;TS.ly=e.clientY}});
const tend=e=>{if(e.pointerId===TS.move){TS.move=null;IN.joy=false;IN.mx=IN.mz=0;$('stick').removeAttribute('style');$('stick').firstElementChild.style.transform=''}else if(e.pointerId===TS.look)TS.look=null};
canvas.addEventListener('pointerup',tend);canvas.addEventListener('pointercancel',tend);
const tb=(id,dn,up)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(UI.modal||!G.play)return;b.classList.add('on');dn()});for(const n of['pointerup','pointercancel','pointerleave'])b.addEventListener(n,()=>{b.classList.remove('on');up&&up()})};
tb('bUse',()=>{IN.use=IN.press=true},()=>IN.use=false);tb('bPick',()=>{if(TG&&!TG.hold)IN.press=true;else if(!TG)UI.toast('Nothing to pick up here.')});tb('bDrop',()=>G.drop());tb('bCr',()=>P.crouch=!P.crouch);tb('bFl',()=>P.toggleFlash());tb('bInv',()=>UI.inv());tb('bPause',()=>UI.open('pause'));
$('camL').onclick=()=>G.camSwitch(-1);$('camR').onclick=()=>G.camSwitch(1);$('camX').onclick=()=>G.closeCCTV();
document.addEventListener('gesturestart',e=>e.preventDefault());

// ----- full screen (iPhone browsers have no page full screen, so the buttons say so) -----
const fsOn=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const fsLabel=t=>document.querySelectorAll('[data-a=full]').forEach(b=>b.textContent=t||(fsOn()?'Exit full screen':'Full screen'));
async function toggleFull(){const e=document.documentElement;try{if(fsOn()){await(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
  await(e.requestFullscreen||e.webkitRequestFullscreen).call(e,{navigationUI:'hide'});if(UI.touch)screen.orientation?.lock?.('landscape')?.catch(()=>{})}catch(x){fsLabel('Full screen not available here');setTimeout(()=>fsLabel(),2600)}}
for(const n of['fullscreenchange','webkitfullscreenchange'])document.addEventListener(n,()=>{fsLabel();resizeR()});

// ----- menus -----
const retry=()=>{const d=G.read();UI.show('over',false);UI.closeAll();if(d){G.load(d);grab()}else UI.menu()};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;AU.sfx('click',null,0,0,.5);const D=b.dataset,A=D.a;
  if(A==='full')toggleFull();else if(A==='resume'||A==='back')UI.close();else if(A==='settings')UI.open('settings','pause');else if(A==='controls')UI.open('controls','pause');else if(A==='retry')retry();else if(A==='quit')UI.menu();
  if(D.o!==undefined&&UI.modal==='choose'){const f=UI.onChoose;UI.onChoose=null;UI.close();f(+D.o)}if(D.k!==undefined)UI.kp(D.k);
  if(D.i==='flash'){P.toggleFlash();UI.inv(true)}if(D.i==='cell'){P.inv.cells--;P.inv.bat=100;AU.sfx('switch');UI.inv(true)}if(D.c!==undefined&&UI.modal==='inv')UI.read(CARDS[D.c].n,CARDS[D.c].t);else if(D.n!==undefined)UI.read(NOTES[D.n].n,NOTES[D.n].t)});
const begin=f=>{UI.show('menu',false);UI.screen='game';bgm(false);AU.init();f();grab()};
$('mNew').onclick=()=>{if(G.read()&&!$('mNew').dataset.sure){$('mNew').dataset.sure=1;$('mNew').textContent='Erase checkpoint and start over?';setTimeout(()=>{delete $('mNew').dataset.sure;$('mNew').textContent='New Game'},3500);return}delete $('mNew').dataset.sure;$('mNew').textContent='New Game';begin(()=>G.newGame())};
$('mCont').onclick=()=>{const d=G.read();if(d)begin(()=>G.load(d))};$('mSet').onclick=()=>UI.open('settings','menu');$('mQuit').onclick=()=>{UI.show('menu',false);bgm(false);AU.hush(0);UI.screen='off';UI.show('off',true)};$('oBack').onclick=()=>UI.menu();
$('oRetry').onclick=retry;$('oMenu').onclick=$('eMenu').onclick=()=>UI.menu();
// settings
try{Object.assign(SET,matchMedia('(prefers-reduced-motion:reduce)').matches?{flicker:true,vhs:.4}:{},JSON.parse(localStorage.getItem(SKEY)||'{}'))}catch(e){}
const applySet=()=>{AU.setVol(SET.vol);$('bgm').volume=clamp(SET.vol,0,1);R.bright=SET.bright;R.vhsScale=SET.vhs*(SET.flicker?.5:1);if(R.h!==+SET.res){R.h=+SET.res;resizeR()}};
for(const[i,k]of[['sSens','sens'],['sTsens','tsens'],['sVol','vol'],['sBright','bright'],['sVhs','vhs'],['sRes','res'],['sEye','eye'],['sArm','arm'],['sTurn','turn']]){$(i).value=SET[k];$(i).oninput=()=>{SET[k]=+$(i).value;applySet();try{localStorage.setItem(SKEY,JSON.stringify(SET))}catch(e){}}}
for(const[i,k]of[['sFlicker','flicker'],['sInvert','invert'],['sLefty','lefty']]){$(i).checked=SET[k];$(i).onchange=()=>{SET[k]=$(i).checked;applySet();try{localStorage.setItem(SKEY,JSON.stringify(SET))}catch(e){}}}

// ----- aiming and using -----
let TG=null,HOLD=null;
function releaseHold(){if(!HOLD)return;const h=HOLD;HOLD=null;h.L&&h.L.set(0);h.cancel&&h.cancel();h.end&&h.end();$('ring').className=''}
function aim(){
  let best=null,bs=9;const e=P.aimO(),d=P.aimD(),wt=rayWorld(e,d,3).t;
  if(!P.hidden&&!P.locked)for(const i of W.ia){if(!i.on)continue;const dx=i.p.x-e.x,dz=i.p.z-e.z;if(dx*dx+dz*dz>9)continue;const m=(i.small?.035:.02)+(UI.touch?.05:0),a={x0:i.p.x-i.s[0]/2-m,x1:i.p.x+i.s[0]/2+m,y0:i.p.y-i.s[1]/2-m,y1:i.p.y+i.s[1]/2+m,z0:i.p.z-i.s[2]/2-m,z1:i.p.z+i.s[2]/2+m};
    const t=rayBox(e,d,a,2.5);if(t<0||t>wt+.22)continue;const sc=t+(i.low===1?.7:i.low||0)-(i.small?.25:0);if(sc>=bs)continue;const l=i.label();if(!l)continue;bs=sc+(l[0]==='!'?.12:0);best={i,l}}
  if(P.hidden)best={i:{use:()=>P.exitHide()},l:'Climb out'};
  if(!best||best.l[0]==='!'){const s=!P.locked&&!P.hidden&&G.placeSpot();if(s&&!best)best={l:'Set down '+NAME[P.held.type],i:{use(){const h=P.held;P.setHeld(null);spawnItem(h,s[0],s[1]+.002,s[2],P.yaw);AU.sfx(h.type==='plate'?'plate':'place')}}}}
  TG=best?{...best.i,use:best.i.use&&(()=>best.i.use()),i:best.i,l:best.l,hold:best.i.hold}:null;
  const p=$('prompt');if(!best){p.hidden=true}else{const info=best.l[0]==='!';p.hidden=false;p.className=info?'i':'';const h=info?esc(best.l.slice(1)):(UI.touch?'':'<kbd>E</kbd>')+esc(best.l);if(p._h!==h){p._h=h;$('ptext').innerHTML=h}}
  if(IN.press){IN.press=false;if(TG&&TG.l[0]!=='!'){const h=TG.hold&&TG.i.hold();if(h){HOLD={...h,i:TG.i,q:0};if(h.loop){HOLD.L=AU.loop(h.loop);HOLD.L.set(.35)}$('ring').className='on'}else if(TG.i.use)TG.i.use()}}
}
function holdTick(dt){const h=HOLD;if(!h)return;if(!IN.use||TG?.i!==h.i){releaseHold();return}h.q+=dt;const k=h.k?h.k():Math.min(1,h.q/h.t);$('ring').style.setProperty('--k',k*100+'%');h.tick&&h.tick(dt,k);
  if(h.t&&h.q>=h.t){HOLD=null;h.L&&h.L.set(0);$('ring').className='';h.fin();const n=IN.use&&TG?.i===h.i&&W.ia.includes(h.i)&&h.i.hold?.();if(n){HOLD={...n,i:h.i,q:0};if(n.loop){HOLD.L=AU.loop(n.loop);HOLD.L.set(.35)}$('ring').className='on'}}else if(!h.t&&k>=1)releaseHold()}

// ----- loop -----
let last=0,monT=0;const CC=new THREE.PerspectiveCamera(76,1.33,.1,50);
function camView(i,target){const c=CAMS[i];CC.position.set(...c.p);CC.up.set(0,1,0);CC.lookAt(...c.l);CC.aspect=target?1.33:R.cam.aspect;CC.updateProjectionMatrix();const ghost=G.camOnly!==null&&!PT.g.visible;if(ghost)PT.g.visible=true;if(W.codeM)W.codeM.visible=i===4;const a=U.amb.value,s=a.clone();a.addScalar(.07);
  if(target){U.cp.value.copy(CC.position);U.snap.value.set(64,48);R.gl.setRenderTarget(R.mon);R.gl.setClearColor(0,1);R.gl.clear();W.monS.visible=false;R.gl.render(R.scene,CC);W.monS.visible=true;R.gl.setRenderTarget(null)}else renderFrame(CC,false);
  a.copy(s);if(ghost)PT.g.visible=false;if(W.codeM)W.codeM.visible=false}
function step(dt){
  U.time.value+=dt;const paused=PAUSING.includes(UI.modal);
  if(G.play&&!paused){
    if(IN.keys.ArrowLeft)P.look(-dt*1.9,0);if(IN.keys.ArrowRight)P.look(dt*1.9,0);if(IN.keys.ArrowUp)P.look(0,-dt*1.4);if(IN.keys.ArrowDown)P.look(0,dt*1.4);
    if(UI.modal||R.cctv){IN.mx=IN.mz=0}
    if(G.cine)G.cine(R.cam,dt);else P.update(dt);
    R.cam.updateMatrixWorld();
    if(G.play){G.update(dt);updateDoors(dt);updateDrawers(dt);updateLoose(dt);updateStations(dt);if(!UI.modal&&!R.cctv&&!G.cine){aim();holdTick(dt)}else{releaseHold();TG=null;IN.press=false;$('prompt').hidden=true}}
    $('bat').hidden=!P.flash;if(P.flash){$('bat').firstElementChild.style.width=P.inv.bat+'%';$('bat').className=P.inv.bat<20?'lo':''}
    AU.listen(R.cam.position,P.yaw);
  }else if(UI.screen==='menu'){G.mt+=dt;const t=G.mt,c=R.cam;R.fade=clamp(t/2,0,1);G.face(c,2.4+Math.sin(t*.07)*2.2,1.55+Math.sin(t*.11)*.12,18.3-Math.sin(t*.05)*1.2,-8.6+Math.sin(t*.07)*1.1,2.6,9);for(const k of G.cust)k.p.update(dt);G.boss?.update(dt);
    const w=t%19;if(w>11&&w<16.5){if(!PT.g.visible){PT.show([-4.2,4.2,-7.4][Math.floor(t/19)%3],11.2,0);PT.watch=true;LT[14].fl=.4}PT.apply(dt)}else if(PT.g.visible){PT.hide();LT[14].fl=.5}R.vhsT=w>11&&w<16.5?.5:.12;updateDoors(dt)}
  G.blk=Math.max(0,(G.blk||0)-dt);U.dim.value+=((G.blk>0?0:1)-U.dim.value)*Math.min(1,dt*(G.blk>0?30:7));
  updateLights(dt);AU.tick();R.vhs+=((R.vhsT||0)-R.vhs)*Math.min(1,dt*3);if(!G.dead)R.glitch=Math.max(0,R.glitch-dt*1.4)}
function draw(dt){if(UI.screen==='boot'||UI.screen==='off')return;monT-=dt;if(R.cctv)camView(G.cctv,false);else{if(G.play&&!G.f.dark&&monT<0&&P.pos.z<7&&P.pos.z>-.5&&P.pos.x<3){monT=.2;camView(G.camOnly??(G.cctv||0),true)}renderFrame(R.cam,G.play&&!G.cine&&!P.hidden)}}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(window.__test||VR.on)return;step(dt);draw(dt)}
document.addEventListener('visibilitychange',()=>{if(VR.on)return;if(document.hidden){if(G.play&&!UI.modal&&!G.cine)UI.open('pause');$('bgm').pause();AU.ctx?.suspend?.()}else{AU.ctx?.resume?.();if(UI.screen==='menu')bgm(true)}});

function logo(){const c=$('logo'),g=c.getContext('2d');const f='"IM Fell English SC",Georgia,serif';g.clearRect(0,0,360,120);g.textBaseline='alphabetic';const D=(t,s,x,y,col)=>{g.font=s+'px '+f;g.fillStyle='#000';g.fillText(t,x+2,y+2);g.fillStyle=col;g.fillText(t,x,y)};g.font='62px '+f;const S=Math.min(62,Math.floor(62*350/g.measureText('ADDRESS III').width));D('ADDRESS III',S,2,56,'#ece3c8');D('The Last Order',33,4,97,'#ff5a48');
  const d=g.getImageData(0,0,360,120);for(let i=3;i<d.data.length;i+=4)d.data[i]=d.data[i]>110?255:0;for(let y=0;y<120;y++)if(Math.random()<.1){const s=Math.random()<.5?1:-1;for(let x=1;x<359;x++){const a=(y*360+(s>0?359-x:x))*4,b=a-s*4;for(let k=0;k<4;k++)d.data[a+k]=d.data[b+k]}}g.putImageData(d,0,0)}
let ready=false;
function startBoot(){if(!ready)return;AU.init();UI.menu()}
$('boot').addEventListener('click',startBoot);
(async()=>{try{await Promise.race([Promise.all([document.fonts.load('20px VT323'),document.fonts.load('46px Yellowtail'),document.fonts.load('60px "IM Fell English SC"')]),new Promise(r=>setTimeout(r,3500))])}catch(e){}
  try{makeTextures();initRenderer(canvas)}catch(e){$('bmsg').textContent='This game needs WebGL.';$('bnote').textContent='Your browser could not start 3D graphics. Try another browser, or turn on hardware acceleration.';console.error(e);return}
  if(UI.touch)UI.setTouch();applySet();logo();ready=true;$('bmsg').textContent=UI.touch?'Tap to enter':'Click to enter';$('boot').classList.add('go');requestAnimationFrame(loop)})();
