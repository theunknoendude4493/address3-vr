// ===== Player, held items, cooking and cleaning stations =====
const SET={sens:1,tsens:1,vol:.8,vhs:1,bright:1.1,flicker:false,res:240,invert:false,eye:1.05,arm:1.2,turn:30,lefty:false};
const P={pos:V3(0,0,15),eyeY:1.62,yaw:0,pitch:0,vx:0,vz:0,bob:0,st:0,crouch:false,locked:false,hidden:null,held:null,vm:null,flash:false,
  inv:{flash:false,bat:100,cells:0,key:false,fuses:[],cards:[],notes:[],master:false},
  eye(){return V3(this.pos.x,this.eyeY,this.pos.z)},dir(){const c=Math.cos(this.pitch);return V3(-Math.sin(this.yaw)*c,Math.sin(this.pitch),-Math.cos(this.yaw)*c)},
  spawn(x,z,yaw=0){this.pos.set(x,0,z);this.yaw=yaw;this.pitch=0;this.hidden=null;this.vx=this.vz=0},
  look(dx,dy){if(this.locked)return;this.yaw-=dx;this.pitch=clamp(this.pitch-(SET.invert?-dy:dy),-1.45,1.45);if(this.hidden)this.yaw=this.hidden.yaw+clamp(angDiff(this.yaw,this.hidden.yaw),-1.1,1.1)},
  enterHide(h){if(this.held){G.toast('Hands full. Drop it first.');return}this.hidden=h;this.yaw=h.yaw;this.pitch=0;this.flashWas=this.flash;this.flash=false;AU.sfx('cloth');G.noise(h.x,h.z,2.5);PT.onHide(h)},
  exitHide(){const h=this.hidden;if(!h)return;this.hidden=null;const c=nav.near(h.x,h.z);this.pos.set(nav.x0+(c%nav.w+.5)*nav.c,0,nav.z0+((c/nav.w|0)+.5)*nav.c);AU.sfx('cloth');G.noise(h.x,h.z,2.5)},
  update(dt){
    const I=IN;let mx=I.mx,mz=I.mz;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
    if(this.locked||this.hidden){mx=mz=0}
    const run=(I.run||(I.joy&&l>.96))&&!this.crouch&&this.held?.type!=='chair',sp=this.crouch?1.25:run?3.9:2.35;
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw),tx=(mx*c+mz*s)*sp,tz=(-mx*s+mz*c)*sp;this.vx+=(tx-this.vx)*Math.min(1,dt*11);this.vz+=(tz-this.vz)*Math.min(1,dt*11);
    const ox=this.pos.x,oz=this.pos.z;if(!this.hidden){this.pos.x+=this.vx*dt;this.pos.z+=this.vz*dt;collide(this.pos,.26,this.crouch?1:1.6)}
    const mv=dist2(ox,oz,this.pos.x,this.pos.z);this.moving=mv>dt*.4;this.running=run&&this.moving;this.st+=mv;this.bob+=mv;
    if(this.st>(this.crouch?.95:run?1.05:.82)){this.st=0;AU.sfx(this.pos.z>10.1||(this.pos.z<-12.1&&W.g.alley.visible)?'gravel':'step',null,0,0,this.crouch?.12:run?.75:.42);G.noise(this.pos.x,this.pos.z,this.crouch?.9:run?10:3.6)}
    const T=this.hidden?this.hidden.cy:this.crouch?.95:1.62;this.eyeY+=(T-this.eyeY)*Math.min(1,dt*9);
    const cam=R.cam;if(this.hidden)cam.position.set(this.hidden.cx,this.eyeY,this.hidden.cz);else cam.position.set(this.pos.x,this.eyeY+Math.sin(this.bob*7.4)*.022,this.pos.z);
    cam.rotation.set(this.pitch,this.yaw,Math.sin(this.bob*3.7)*.004);
    this.light(dt,cam.position);
    if(this.vm){const v=this.vm,w=Math.sin(this.bob*7.4)*.012,o=v.off;v.position.set(o[0]+Math.sin(this.bob*3.7)*.012,o[1]+w-(this.sway||0)*.05,o[2]);this.sway=Math.max(0,(this.sway||0)-dt*4)}
  },
  aimO(){return this.eye()},aimD(){return this.dir()},   // VR points these at the tracked hand
  light(dt,from,dir){
    if(this.flash){this.inv.bat-=dt*(G.act>=5?.62:.25);if(this.inv.bat<=0){this.inv.bat=0;this.flash=false;AU.sfx('switch');G.toast(this.inv.cells?'The flashlight died. Batteries are in your inventory.':'The flashlight died.')}}
    else if(this.inv.bat<9)this.inv.bat+=dt*.35;
    const b=this.inv.bat,k=this.flash?(b<18&&!SET.flicker&&Math.sin(U.time.value*37)*Math.sin(U.time.value*13)>.45?.25:1)*(.55+Math.min(b,40)/90):0;U.flash.value+=(k-U.flash.value)*Math.min(1,dt*22);
    U.fp.value.copy(from);U.fd.value.copy(dir||this.dir());
  },
  toggleFlash(){if(!this.inv.flash){G.toast(G.act<2?'You don\'t have a flashlight.':'You need a flashlight.');return}if(this.hidden)return;if(!this.flash&&this.inv.bat<4){AU.sfx('switch');G.toast(this.inv.cells?'Dead. Load batteries from the inventory.':'Dead battery.');return}this.flash=!this.flash;AU.sfx('switch');G.noise(this.pos.x,this.pos.z,1.5)},
  setHeld(it){if(this.vm){R.vm.remove(this.vm);this.vm=null}this.held=it;if(it){const m=itemMesh(it);const o={broom:[.34,-1.05,-.62],mop:[.34,-1.05,-.62],chair:[.25,-.85,-.95],box:[.0,-.52,-.62],trash:[.26,-.72,-.6],tray:[.05,-.33,-.6]}[it.type]||[.23,-.27,-.52];m.off=o;m.rotation.set(it.type==='broom'||it.type==='mop'?-.25:.1,it.type==='chair'?2.6:-.25,0);R.vm.add(m);this.vm=m;this.sway=1}UI.held()}
};

// ----- items -----
const NAME={bun:'bun',bread:'bread',lettuce:'lettuce',tomato:'tomato',cheese:'cheese',ham:'ham',patty:'patty',rawfries:'cut fries',fries:'fries',plate:'plate',dirty:'dirty dishes',cup:'cup',rag:'rag',broom:'broom',mop:'mop',box:'box',trash:'trash bag',chair:'chair',tray:'tray'};
const ING=['bun','bread','lettuce','tomato','cheese','ham','patty','fries'];
const COL={bun:[.78,.5,.24],bread:[.85,.72,.5],lettuce:[.35,.62,.22],tomato:[.75,.17,.11],cheese:[.95,.68,.18],ham:[.82,.48,.45],fries:[.93,.72,.28],rawfries:[.88,.84,.62],cola:[.2,.07,.04],coffee:[.17,.09,.05],water:[.45,.6,.68]};
const pattyState=p=>p.a>3.2||p.b>3.2?'burnt':p.a>=1&&p.b>=1?'done':(p.side?p.b:p.a)>=1?'flip':'raw';
const pattyCol=p=>({raw:p.side?[.42,.24,.17]:p.a>.5?[.6,.32,.26]:[.72,.33,.3],flip:[.55,.3,.22],done:[.36,.2,.12],burnt:[.07,.06,.05]})[pattyState(p)];
function layer(b,t,y,big){const c=COL[t];if(t==='bun'){b.cyl('white',0,y,0,.075,.08,.026,8,{c});return .026}if(t==='bread'){b.box('white',0,y,0,.15,.02,.14,{c});return .02}
  if(t==='patty'){b.cyl('white',0,y,0,.074,.072,.022,8,{c:big||[.36,.2,.12]});return .022}if(t==='lettuce'){b.cyl('white',0,y,0,.09,.084,.01,6,{c});return .01}if(t==='tomato'){b.cyl('white',0,y,0,.062,.062,.012,8,{c});return .012}
  if(t==='cheese'){b.box('white',0,y,0,.135,.008,.135,{c,ry:.6});return .008}if(t==='ham'){b.cyl('white',0,y,0,.082,.078,.01,7,{c});return .01}return 0}
function friesAt(b,x,y,z,c){for(let i=0;i<14;i++)b.box('white',x+Math.sin(i*2.4)*.035,y+(i%4)*.011,z+Math.cos(i*1.7)*.03,.012,.012,.085,{c:c.map(v=>v*(.85+i%3*.1)),ry:i*1.3})}
function itemMesh(it){const g=mk(b=>{const t=it.type;
  if(t==='plate'){b.cyl('white',0,0,0,.09,.145,.018,12,{c:[.86,.85,.8]});const C=it.c||[],F=C.includes('fries'),M=C.filter(x=>x!=='fries'),base=M.find(x=>x==='bun'||x==='bread');const B2=new Batch();let y=.02;const X=F&&M.length?-.045:0;
    const o=['ham','patty','cheese','tomato','lettuce'].filter(x=>M.includes(x));if(base)y+=layer(B2,base,y);for(const q of o)y+=layer(B2,q,y);if(base){if(base==='bun')B2.cyl('white',0,y,0,.08,.045,.045,8,{c:COL.bun,topC:[.85,.58,.3]});else layer(B2,'bread',y)}
    for(const k in B2.t){const q=B2.t[k];for(let i=0;i<q.p.length;i+=3)q.p[i]+=X;const D=b._b(k),st=D.p.length/3;D.p.push(...q.p);D.n.push(...q.n);D.u.push(...q.u);D.c.push(...q.c);D.i.push(...q.i.map(i=>i+st))}
    if(F)friesAt(b,M.length?.075:0,.02,0,COL.fries)}
  else if(t==='dirty')for(let i=0;i<(it.n||1);i++){b.cyl('white',(i%2)*.012,i*.022,0,.09,.145,.018,10,{c:[.74,.7,.6]});b.box('white',.02,i*.022+.0185,.01,.09,.003,.07,{c:[.36,.2,.1],ry:i})}
  else if(t==='cup'){b.cyl('white',0,0,0,.036,.048,.13,9,{c:[.84,.83,.79],topC:it.fill>.1?(COL[it.kind]||COL.water).map(v=>v*1.2):[.4,.4,.38]})}
  else if(t==='rawfries'||t==='fries')friesAt(b,0,0,0,it.burnt?[.12,.08,.05]:COL[t]);
  else if(t==='patty')layer(b,'patty',0,pattyCol(it));
  else if(ING.includes(t)){layer(b,t,0);if(t==='bun')b.cyl('white',0,.026,0,.08,.045,.045,8,{c:COL.bun})}
  else if(t==='rag'){b.box('lam',0,0,0,.2,.03,.16,{c:[.75,.78,.82]});b.box('lam',.03,.03,.01,.14,.02,.12,{c:[.6,.63,.7],ry:.5})}
  else if(t==='broom'){b.cyl('wood',0,.15,0,.014,.014,1.25,5);b.box('white',0,0,0,.34,.17,.06,{c:[.75,.6,.25]})}
  else if(t==='mop'){b.cyl('wood',0,.12,0,.014,.014,1.28,5);b.cyl('white',0,0,0,.13,.05,.15,7,{c:[.62,.6,.54]})}
  else if(t==='box'){b.box('cardb',0,0,0,.42,.32,.36,{fit:1})}
  else if(t==='trash'){b.cyl('rubber',0,0,0,.19,.21,.32,8,{c:[.8,.8,.8]});b.cyl('rubber',0,.32,0,.21,.03,.16,8,{c:[.8,.8,.8]})}
  else if(t==='chair'){b.box('vinyl',0,.43,0,.42,.05,.42);b.box('vinyl',0,.55,-.2,.4,.42,.04);for(const a of[-1,1])for(const e of[-1,1])b.box('metal',a*.18,0,e*.18,.035,e<0?.95:.43,.035,{c:[.6,.6,.6]})}
  else if(t==='tray'){b.box('metal',0,0,0,.5,.015,.34,{c:[.5,.5,.5]});for(let i=0;i<(it.n||0);i++)b.cyl('white',-.15+i*.15,.016,(i%2)*.06,.05,.075,.015,9,{c:[.85,.84,.8]}).box('white',-.15+i*.15,.03,(i%2)*.06,.06,.03,.06,{c:[.2,.13,.1]})}
 });R.scene.remove(g);
 if(it.type==='box'){for(const[z,r]of[[.182,0],[-.182,Math.PI]]){const p=plane(sign(64,32,null,[[it.label,it.label.length>7?18:23,32,17,'#2a1a10']]),.36,.18,{transparent:true});p.position.set(0,.16,z);p.rotation.y=r;g.add(p)}}
 return g}
const loose=[];
function spawnItem(it,x,y,z,ry=0){const m=itemMesh(it);m.position.set(x,y,z);m.rotation.y=ry;R.scene.add(m);const s={box:[.46,.36,.42],trash:[.42,.5,.42],chair:[.45,1,.45],broom:[.4,1.2,.3],mop:[.4,1.2,.3],plate:[.3,.12,.3],dirty:[.3,.12,.3],cup:[.12,.16,.12],tray:[.5,.1,.36]}[it.type]||[.2,.1,.2];
  const L={it,m,v:null,ia:null};L.ia=interact({p:V3(x,y+s[1]/2,z),s,small:1,pick:1,label:()=>G.looseLabel(L),use:()=>G.useLoose(L)});loose.push(L);return L}
function removeLoose(L){R.scene.remove(L.m);const i=W.ia.indexOf(L.ia);if(i>=0)W.ia.splice(i,1);const j=loose.indexOf(L);if(j>=0)loose.splice(j,1)}
function refreshLoose(L){R.scene.remove(L.m);const p=L.m.position,r=L.m.rotation.y;L.m=itemMesh(L.it);L.m.position.copy(p);L.m.rotation.y=r;R.scene.add(L.m)}
function updateLoose(dt){for(const L of[...loose]){if(!L.v)continue;const p=L.m.position,v=L.v;v.y-=9.8*dt;const o=p.clone();o.y+=.06;const l=v.length()*dt,d=v.clone().normalize();const h=rayWorld(o,d,l+.12,c=>!c.door||c.on);
    if(h.c&&!(h.c.y1<=o.y+.03)){const q=clamp(p.x,h.c.x0,h.c.x1),w=clamp(p.z,h.c.z0,h.c.z1);if(Math.abs(p.x-q)>Math.abs(p.z-w))v.x*=-.3;else v.z*=-.3;v.x*=.5;v.z*=.5}
    p.addScaledVector(v,dt);let fl=0;for(const c of W.col)if(c.on&&c.y1<1.6&&p.x>c.x0&&p.x<c.x1&&p.z>c.z0&&p.z<c.z1&&o.y>=c.y1-.02)fl=Math.max(fl,c.y1);
    if(p.y<=fl+.003){p.y=fl+.003;const sp=-v.y,t=L.it.type;L.v=null;
      if((t==='plate'||t==='dirty'||t==='cup')&&sp>3.4){AU.sfx(t==='cup'?'splash':'smash',p.x,p.y,p.z,.9);G.noise(p.x,p.z,13);removeLoose(L);G.broke(t);continue}
      AU.sfx(t==='chair'||t==='broom'||t==='mop'||t==='tray'?'thud':'place',p.x,p.y,p.z,.6);G.noise(p.x,p.z,{chair:12,tray:13,broom:9,mop:8,box:7}[t]||3)}
    L.ia.p.set(p.x,p.y+L.ia.s[1]/2,p.z);if(p.y<-3)removeLoose(L)}}

// ----- recipes / orders -----
const RC={plain:{n:'PLAIN HAMBURGER',c:['bun','patty']},cheese:{n:'CHEESEBURGER',c:['bun','patty','cheese']},deluxe:{n:'DELUXE BURGER',c:['bun','patty','cheese','lettuce','tomato']},ham:{n:'HAM & CHEESE',c:['bread','ham','cheese']},club:{n:'CLUB SANDWICH',c:['bread','ham','lettuce','tomato']},fries:{n:'FRIES',c:['fries']},cola:{n:'COLA',d:'cola'},coffee:{n:'COFFEE',d:'coffee'},water:{n:'WATER',d:'water'}};
function matchOrder(o,it){ // returns the order lines this item satisfies, or null
  if(it.type==='cup'){const l=o.items.find(i=>!i.ok&&RC[i.k].d&&RC[i.k].d===it.kind);return l&&it.fill>=.75?[l]:null}
  if(it.type!=='plate'||!it.c.length)return null;let rest=[...it.c],got=[];for(const i of o.items){const c=RC[i.k].c;if(i.ok||!c||!c.every(x=>rest.includes(x)))continue;rest=rest.filter(x=>!c.includes(x));got.push(i)}
  return got.length&&!rest.length?got:null}

// ----- stations -----
const ST={};
function buildStations(){
  const S=ST;S.grillOn=S.fryOn=S.drinkOn=true;S.sink=0;S.rack=0;S.grill=[];S.fry=[];const held=()=>P.held;
  // ingredient bins on the island
  [['bun',-4.15],['bread',-3.45],['lettuce',-2.75],['tomato',-2.05],['cheese',-1.35],['ham',-.65]].forEach(([t,x])=>{
    mk(b=>{b.box('metal',0,0,0,.52,.08,.34,{c:[.55,.57,.57]});b.box('white',0,.081,0,.46,.004,.28,{c:COL[t].map(v=>v*.45)})},0,x,.94,-3.8);
    for(let i=0;i<4;i++){const m=itemMesh({type:t});m.position.set(x-.13+(i%2)*.24,1.025+(i>>1)*.012,-3.86+(i>>1)*.12);m.rotation.y=i;R.scene.add(m)}
    source(t,x,1.06,-3.8,[.5,.24,.36],()=>({type:t}))});
  // fridge
  put(plane(sign(64,24,'#d8d4c4',[['PATTIES',18,32,13,'#7a2119']]),.4,.15),0,2.215,1.72,-1.5,-Math.PI/2);put(plane(sign(64,24,'#d8d4c4',[['FRIES',18,32,13,'#7a5a19']]),.4,.15),0,2.215,.72,-1.5,-Math.PI/2);
  mk(b=>b.box('white',2.215,.93,-1.6,.01,.02,.96,{c:[.2,.2,.2]}));
  source('patty',2.25,1.45,-1.6,[.2,.95,.9],()=>({type:'patty',a:0,b:0,side:0}),'raw patty');source('rawfries',2.25,.5,-1.6,[.2,.8,.9],()=>({type:'rawfries'}));
  // plates, cups
  mk(b=>{for(let i=0;i<9;i++)b.cyl('white',0,i*.02,0,.09,.145,.018,11,{c:[.86,.85,.8]})},0,-3.5,.94,-.5);source('plate',-3.5,1.05,-.5,[.34,.26,.34],()=>({type:'plate',c:[]}),'clean plate');
  source('cup',1.62,1.2,.42,[.2,.42,.2],()=>({type:'cup',fill:0,kind:null}));
  // tools
  const tool=(t,x,y,z,s,f,ry)=>{f&&mk(f,0,x,y,z,ry||0);source(t,x,y,z,s,()=>({type:t}),t,1)};
  tool('rag',-8.86,1.45,-3.75,[.2,.35,.35],b=>b.box('lam',0,-.14,0,.04,.28,.24,{c:[.75,.78,.82]}));
  S.broomM=mk(b=>{b.cyl('wood',0,.3,0,.014,.014,1.35,5);b.box('white',0,.12,0,.06,.18,.3,{c:[.75,.6,.25]})},0,3.17,0,-5.7);source('broom',3.18,1,-5.7,[.2,1.7,.3],()=>({type:'broom'}),'broom',1);
  S.mopM=mk(b=>{b.cyl('wood',0,.25,0,.014,.014,1.4,5);b.cyl('white',0,.05,0,.1,.05,.22,7,{c:[.62,.6,.54]})},0,3.17,0,-6.15);source('mop',3.18,1,-6.15,[.2,1.7,.3],()=>({type:'mop'}),'mop',1);
  // apron, time clock
  S.apron=mk(b=>{b.box('lam',0,-.75,0,.05,.75,.42,{c:[.9,.85,.72]});b.box('lam',.03,-.55,0,.02,.18,.24,{c:[.75,.7,.58]})},0,3.17,1.65,-4.6);
  interact({p:V3(3.2,1.3,-4.6),s:[.2,.9,.5],label:()=>S.apron.visible?'Put on apron':null,use(){if(!G.f.clocked){G.toast('Clock in first. Time clock is up the hall.');return}S.apron.visible=false;G.f.apron=1;AU.sfx('cloth');G.prog('apron')}});
  S.tc=put(plane(sign(48,20,'#141a12',[['8:30',22,24,11,'#d8583a']]),.24,.1,{emis:.8}),0,3.215,1.56,-1.15,Math.PI/2);
  interact({p:V3(3.2,1.4,-1.35),s:[.24,.7,.85],label:()=>G.clockLabel(),use:()=>G.useTimeClock()});
  // grill
  S.grillG=mk(b=>{for(let i=0;i<9;i++)b.box('metal',-3.4+i*.16,.905,-6.55,.03,.012,.62,{c:[.15,.15,.15]})});S.grillL=mk(b=>b.box('white',-2.75,.6,-6.17,1.5,.03,.01,{c:[3,.7,.15]}));
  for(let i=0;i<4;i++){const s={x:-3.3+i*.37,z:-6.5,p:null,m:null,vis:''};S.grill.push(s);interact({p:V3(s.x,.97,s.z),s:[.34,.16,.5],small:1,
    label(){const h=held();if(!s.p)return h?.type==='patty'&&pattyState(h)!=='done'?(S.grillOn?'Lay patty on grill':'!The grill is off'):null;const q=pattyState(s.p);if(h?.type==='plate'&&q==='done')return'Add patty to plate';if(q==='flip'&&!s.p.side)return'Flip patty';if(q==='done'||q==='burnt')return h?null:'Take '+(q==='done'?'cooked':'burnt')+' patty';return S.grillOn?'!Searing '+Math.floor((s.p.side?s.p.b:s.p.a)*100)+'%':'!The grill is off'},
    use(){const h=held();if(!s.p){s.p=h;P.setHeld(null);AU.sfx('flip',s.x,1,s.z);return}const q=pattyState(s.p);if(h?.type==='plate'&&q==='done'){if(G.addTo(h,'patty')){s.p=null;P.setHeld(h)}}else if(q==='flip'&&!s.p.side){s.p.side=1;AU.sfx('flip',s.x,1,s.z)}else if((q==='done'||q==='burnt')&&!h){P.setHeld(s.p);s.p=null;AU.sfx('pickup')}}})}
  // fryer: load, lower, wait, raise
  for(let i=0;i<2;i++){const s={x:-1.28+i*.56,z:-6.5,st:'empty',t:0,g:mk(b=>{b.box('shelf',0,0,0,.36,.12,.38,{skip:'t',c:[.8,.8,.8]});b.box('shelf',0,.02,0,.34,.01,.36,{c:[.4,.4,.4]});b.box('metal',0,.1,.3,.03,.02,.3)},0,-1.28+i*.56,.93,-6.5)};S.fry.push(s);
    interact({p:V3(s.x,1,s.z+.1),s:[.44,.3,.66],small:1,label(){const h=held();if(s.st==='empty')return h?.type==='rawfries'?'Fill fryer basket':null;if(s.st==='raw')return S.fryOn?'Lower basket':'!The fryer is off';if(s.st==='down')return'Raise basket ('+(s.t<8?Math.floor(s.t/8*100)+'%':s.t<26?'golden':'burning')+')';if(s.burnt)return h?null:'Take burnt fries';return h?.type==='plate'?'Add fries to plate':h?null:'Take fries'},
      use(){const h=held();if(s.st==='empty'){s.st='raw';s.t=0;s.burnt=false;P.setHeld(null);s.fm=itemMesh({type:'rawfries'});s.fm.scale.set(2,1.5,2);s.fm.position.y=.05;s.g.add(s.fm);AU.sfx('place',s.x,1,s.z)}else if(s.st==='raw'){s.st='down';AU.sfx('splash',s.x,1,s.z)}else if(s.st==='down'){AU.sfx('drawer',s.x,1,s.z,.5);if(s.t<8)s.st='raw';else{s.st='up';s.burnt=s.t>=26;s.g.remove(s.fm);s.fm=itemMesh({type:'fries',burnt:s.burnt});s.fm.scale.set(2,1.5,2);s.fm.position.y=.05;s.g.add(s.fm)}}
        else{if(h){if(!G.addTo(h,'fries'))return;P.setHeld(h)}else P.setHeld({type:'fries',burnt:s.burnt});s.st='empty';s.g.remove(s.fm);AU.sfx('pickup')}}})}
  // drinks: hold the cup under a nozzle
  [['cola',2.05],['coffee',2.45],['water',2.85]].forEach(([k,x])=>interact({p:V3(x,1.32,.5),s:[.34,.62,.4],label(){const h=held();if(h?.type!=='cup')return h?null:'!'+k[0].toUpperCase()+k.slice(1)+' (needs a cup)';if(!S.drinkOn)return'!The machine is off';if(h.kind&&h.kind!==k)return'!Already has '+h.kind;return h.fill>=1?'!Full':'Hold to pour '+k},
    hold(){const h=held();if(h?.type!=='cup'||!S.drinkOn||(h.kind&&h.kind!==k)||h.fill>=1)return null;return{k:()=>h.fill,loop:'pour',tick(dt){h.kind=k;h.fill=Math.min(1,h.fill+dt*.48);if(h.fill>=1){P.setHeld(h);AU.sfx('good',null,0,0,.4);G.prog('pour')}},end(){P.setHeld(h)}}}}));
  // sink
  S.sinkM=null;S.drawSink=()=>{if(S.sinkM)R.scene.remove(S.sinkM);S.sinkM=null;if(S.sink>0){S.sinkM=itemMesh({type:'dirty',n:S.sink});S.sinkM.position.set(-8.55,.862,-2.4);R.scene.add(S.sinkM)}if(S.rackM)R.scene.remove(S.rackM);S.rackM=mk(b=>{for(let i=0;i<Math.min(8,S.rack);i++)b.box('white',-8.6,.88,-1.08+i*.12,.26,.25,.02,{c:[.88,.88,.84]})})};S.drawSink();
  interact({p:V3(-8.5,1,-2.4),s:[.85,.45,1.9],label(){const h=held();if(h?.type==='dirty')return'Put '+(h.n>1?h.n+' dishes':'dish')+' in the sink';if(S.sink)return h?'!Free your hands to wash':'Hold to scrub ('+S.sink+' left)';return null},
    use(){const h=held();if(h?.type==='dirty'){S.sink+=h.n;G.prog('collect',h.n);P.setHeld(null);S.drawSink();AU.sfx('plate',-8.5,1,-2.4)}},hold(){if(held()||!S.sink)return null;return{t:2.1,loop:'water',fin(){S.sink--;S.rack++;S.drawSink();AU.sfx('plate',-8.5,1,-2.4);G.prog('wash');G.onWash?.()}}}});
  // bin, dumpster
  interact({p:V3(-7.8,.5,-6.45),s:[.6,.8,.6],label(){const h=held();if(!h)return G.want('trash')&&!G.f.bag?'Tie up the trash bag':null;if(h.type==='plate')return h.c.length?'Scrape plate':null;if(h.type==='cup')return'Throw away cup';return ING.includes(h.type)||h.type==='rawfries'?'Throw away '+NAME[h.type]:null},
    use(){const h=held();if(!h){G.f.bag=1;P.setHeld({type:'trash'});AU.sfx('cloth')}else if(h.type==='plate'){h.c=[];P.setHeld(h);AU.sfx('plate')}else{P.setHeld(null);AU.sfx('place',-7.8,.6,-6.4)}}});
  interact({p:V3(7,1,-17.3),s:[2.3,1.3,.5],label:()=>held()?.type==='trash'?'Throw bag in the dumpster':'!Dumpster',use(){P.setHeld(null);AU.sfx('thud',7,1,-17.5);G.prog('trash')}});
  // switches
  S.sw=[['grill',-3.72,.72,-6.17,'grillOn'],['fryer',-.2,.72,-6.2,'fryOn'],['drink machine',1.75,1.83,.52,'drinkOn']].map(([n,x,y,z,k])=>{const m=mk(b=>{b.box('white',0,-.06,0,.1,.13,.03,{c:[.7,.7,.65]});b.box('white',0,-.01,.02,.03,.05,.03,{c:[.7,.12,.1]})},0,x,y,z);
    interact({p:V3(x,y,z),s:[.17,.2,.14],small:1,label:()=>'Turn '+(S[k]?'off ':'on ')+n,use(){S[k]=!S[k];AU.sfx('switch',x,y,z);m.rotation.x=S[k]?0:.3;G.onSwitch(n,S[k])}});return m});
  // radio, monitor, phone, jukebox
  interact({p:V3(1.65,1.05,-.5),s:[.4,.3,.24],label:()=>'Radio',use:()=>G.useRadio()});
  interact({p:V3(-4.25,1.25,.4),s:[.66,.56,.5],label:()=>G.f.dark?'!No power':'Watch the security monitor',use:()=>G.openCCTV()});
  interact({p:V3(6.6,1.4,.18),s:[.32,.42,.24],label:()=>G.ringing?'Answer the phone':G.f.phoneBusy?null:'Use the phone',use:()=>G.usePhone()});
  interact({p:V3(-8.4,.9,3.2),s:[.6,1.5,1],label:()=>G.act<2?(AU.mus.on?'Turn off jukebox':'Play jukebox'):'!Jukebox',use(){AU.sfx('switch',-8.4,1,3.2);AU.music(!AU.mus.on,1)}});
  interact({p:V3(3.18,1.45,-8.5),s:[.24,.85,.62],label:()=>'Fuse box',use:()=>G.useFuseBox()});
  interact({p:V3(8.55,.5,-1),s:[.6,.7,.5],label:()=>G.want('bath')?null:'Flush',use(){AU.sfx('splash',8.5,.5,-1);AU.sfx('splash',8.5,.5,-1);G.noise(8.5,-1,9)}});
  interact({p:V3(4.88,1.75,-4),s:[.12,.5,2.2],label:()=>'Look at the photographs',use:()=>G.sayMe(G.act<3?'1979, 1986, 1991, 1994. The last frame is empty. It already says 1997.':'They are all smiling the same way. The same tall shape stands in every doorway behind them.')});
  // tables
  for(const k in TABLES){const t=TABLES[k];interact({p:V3(t.x,.85,t.z),s:[t.booth?.95:1.05,.4,t.booth?1.45:1.05],low:1,label:()=>G.tableLabel(+k),use:()=>G.useTable(+k)})}
}
// A tap/bin that hands out items. Tools exist once: taking one from its hook recalls the old one.
function source(t,x,y,z,s,make,label,tool){return interact({p:V3(x,y,z),s,small:1,pick:1,label(){const h=P.held;if(!h)return'Take '+(label||NAME[t]);if(h.type==='plate'&&ING.includes(t)&&t!=='patty')return h.c.includes(t)?'!Already on the plate':'Add '+NAME[t]+' to plate';if(h.type===t&&t!=='patty')return h.c?.length||h.fill?null:'Put back '+(label||NAME[t]);if(t==='patty'&&h.type==='patty'&&!h.a)return'Put back patty';return null},
  use(){const h=P.held;if(!h){if(tool)for(const L of[...loose])if(L.it.type===t)removeLoose(L);P.setHeld(make());AU.sfx(t==='plate'?'plate':'pickup')}else if(h.type==='plate'&&t!=='plate'){if(G.addTo(h,t))P.setHeld(h)}else{P.setHeld(null);AU.sfx('place')}}})}
function updateStations(dt){const S=ST;let siz=0;for(const s of S.grill){if(s.p&&S.grillOn){siz++;const r=dt/6.5;if(s.p.side)s.p.b+=r*(s.p.b>1?.35:1);else s.p.a+=r*(s.p.a>1?.35:1)}const v=s.p?pattyState(s.p)+s.p.side:'';if(v!==s.vis){if(s.p&&(v[0]==='f'||v[0]==='d'||v[0]==='b'))AU.sfx('beep',s.x,1,s.z,.35);s.vis=v;if(s.m)R.scene.remove(s.m);s.m=null;if(s.p){s.m=itemMesh(s.p);s.m.position.set(s.x,.92,s.z);R.scene.add(s.m)}}}
  let fr=0;for(const s of S.fry){if(s.st==='down'&&S.fryOn){const o=s.t;s.t+=dt;fr++;if(o<8&&s.t>=8)AU.sfx('beeps',s.x,1,s.z,.5)}const y=s.st==='down'?.8:.93;s.g.position.y+=(y-s.g.position.y)*Math.min(1,dt*8)}
  S.grillL.visible=S.grillOn;AU.loop('sizzle',-2.75,1,-6.5).set(siz?.25+siz*.1:0);AU.loop('fry',-1,1,-6.5).set(fr?.45:0)}

// decals that need a tool: sweep, mop, wipe
function spot(id,tool,tx,x,y,z,o={}){const m=plane(TX[tx],o.s||.8,o.s||.8,{transparent:true,double:true});put(m,0,x,y,z,o.ry??rnd(6),o.wall?0:-Math.PI/2);if(o.wall)m.rotation.z=rnd(6);const W0=o.s||.8,verb={rag:'Hold to wipe',broom:'Hold to sweep',mop:'Hold to mop'}[tool];
  const e=interact({p:V3(x,y+(o.wall?0:.06),z),s:o.box||(o.wall?[.3,W0,W0]:[W0,.22,W0]),small:1,spot:id,label:()=>P.held?.type===tool?verb:P.held?.type==='dirty'||P.held?.type==='plate'||P.held?.type==='cup'?null:'!Needs a '+tool,
    hold(){if(P.held?.type!==tool)return null;let q=0;return{t:o.t||1.5,tick(dt,k){m.material.uniforms.opacity.value=1-k*.8;q-=dt;if(q<0){q=.36;AU.sfx(tool==='rag'?'wipe':'sweep',x,y,z,.7);P.sway=1}},cancel(){m.material.uniforms.opacity.value=1},fin(){rm();G.prog(id);o.fin&&o.fin()}}}});
  const rm=()=>{R.scene.remove(m);const i=W.ia.indexOf(e);if(i>=0)W.ia.splice(i,1)};e.rm=rm;e.m=m;return e}
// a place that wants a labelled box
function dest(id,labels,x,y,z,s,slots,name){let n=0;return interact({p:V3(x,y,z),s,label:()=>P.held?.type==='box'?(labels.includes(P.held.label)?'Stack box on '+name:'!'+P.held.label+' doesn\'t go here'):null,use(){const it=P.held;P.setHeld(null);const q=slots[n++%slots.length],m=itemMesh(it);m.position.set(q[0],q[1],q[2]);m.rotation.y=q[3]||0;R.scene.add(m);AU.sfx('thud',x,y,z,.4);G.prog(id)}})}
