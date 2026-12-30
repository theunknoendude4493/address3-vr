// ===== Game state, tasks, orders, dialogue, interactions and The Patron's behaviour =====
const KEY='address3.save',SKEY='address3.settings';
const G={act:1,stage:null,st:0,min:1230,f:{},tips:0,objs:[],orders:[],said:[],cust:[],timers:[],events:[],tabM:{},ringing:false,play:false,
  after(t,fn){this.timers.push({t,fn})},
  toast(t){UI.toast(t)},
  noise(x,z,r){if(this.act>=5)PT.hear(x,z,r)},
  inView(p,pad=1.02){const q=p.clone().applyMatrix4(R.cam.matrixWorldInverse);if(q.z>-.1)return false;q.applyMatrix4(R.cam.projectionMatrix);return Math.abs(q.x)<pad&&Math.abs(q.y)<pad+.15&&los(P.eye(),p)},
  // --- dialogue
  q:[],
  talk(lines,cb){lines.forEach((l,i)=>this.q.push({n:l[0],t:l[1],o:l[2]||{},cb:i===lines.length-1?cb:null}));if(!this.cur)this.nextLine()},
  say(n,t,o,cb){this.talk([[n,t,o]],cb)},
  sayMe(t){UI.sub('',t,Math.max(2.4,t.length*.062));this.cur=this.cur||null},
  nextLine(){const l=this.cur=this.q.shift();if(!l)return;const o=l.o,d=Math.max(1.7,l.t.length*.062)+(o.pad||.35);if(o.v!==0&&l.n!=='')AU.voice(l.t,{pitch:o.pitch||120,rough:o.rough,rate:o.rate,x:o.x,y:o.y||1.5,z:o.z,v:o.v});UI.sub(l.n,l.t,d);this.lineT=d;if(o.keep)this.said.push(l.t)},
  // --- objectives
  setObj(a,title){this.objs=a.map(o=>({k:0,n:1,...o}));UI.obj(title)},
  want(id){return this.objs.some(o=>o.id===id&&o.k<o.n)},
  prog(id,n=1){const o=this.objs.find(o=>o.id===id&&o.k<o.n);if(!o)return;o.k=Math.min(o.n,o.k+n);if(o.k>=o.n)AU.sfx('good',null,0,0,.5);UI.obj();this.check()},
  setProg(id,k){const o=this.objs.find(o=>o.id===id);if(!o||o.k===k)return;o.k=k;if(k>=o.n)AU.sfx('good',null,0,0,.5);UI.obj();this.check()},
  check(){if(this.objs.length&&!this.adv&&this.objs.every(o=>o.k>=o.n)){this.adv=true;const s=this.stage;this.after(STAGES[s].wait??1.2,()=>this.stage===s&&this.next())}},
  next(){const n=Object.keys(STAGES);this.go(n[n.indexOf(this.stage)+1])},
  go(name){this.stage=name;this.adv=false;this.st=0;this.timers=[];this.events=[];this.hook=null;this.onWash=null;this.objs=[];UI.obj();const S=STAGES[name];this.act=S.act;if(S.min)this.min=Math.max(this.min,S.min);this.save();S.enter.call(this)},
  save(){try{localStorage.setItem(KEY,JSON.stringify({stage:this.stage,f:this.f,inv:P.inv,tips:this.tips,min:this.min,said:this.said.slice(-24)}))}catch(e){}UI.saved()},
  read(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}},
  // --- stock interactions
  addTo(pl,t){if(pl.c.includes(t)){this.toast('That is already on the plate.');return false}pl.c.push(t);AU.sfx('place');return true},
  broke(t){if(this.act<3){const c=this.boss&&!this.boss.dead;if(t!=='cup'){this.tips=Math.max(0,this.tips-.5);if(c)this.say('MARLOWE','That comes out of your pay.',{pitch:92})}}},
  looseLabel(L){const h=P.held,t=L.it.type;if(!h)return t==='plate'&&L.it.c.length?'Pick up plate':t==='box'?'Pick up box: '+L.it.label:t==='dirty'?'Collect dirty '+(L.it.n>1?'dishes':'dish'):'Pick up '+NAME[t];
    if(h.type==='dirty'&&t==='dirty')return h.n<4?'Stack dirty dish':'!You can\'t carry any more';if(t==='plate'){if(ING.includes(h.type)&&!(h.type==='patty'&&pattyState(h)!=='done')&&!h.burnt)return L.it.c.includes(h.type)?'!Already on the plate':'Add '+NAME[h.type]+' to plate';if(h.type==='patty')return pattyState(h)==='burnt'?'!Burnt. Bin it.':'!That patty is raw'}return null},
  useLoose(L){const h=P.held;if(!h){P.setHeld(L.it);removeLoose(L);AU.sfx(L.it.type==='plate'||L.it.type==='dirty'?'plate':'pickup');L.onTake&&L.onTake()}else if(h.type==='dirty'){h.n+=L.it.n||1;removeLoose(L);P.setHeld(h);AU.sfx('plate')}else if(L.it.type==='plate'){if(this.addTo(L.it,h.type)){P.setHeld(null);refreshLoose(L)}}},
  drop(){const h=P.held;if(!h||P.hidden||P.locked)return;P.setHeld(null);const e=P.eye(),d=P.dir(),q=rayWorld(e,d,.6);const s=Math.min(.45,q.t*.6),L=spawnItem(h,e.x+d.x*s,e.y-.35,e.z+d.z*s,P.yaw);const big=h.type==='chair'||h.type==='box'||h.type==='trash',v=big?1.2:4;L.v=V3(d.x*v,Math.max(.4,d.y*v+1.3),d.z*v);AU.sfx('cloth',null,0,0,.4)},
  placeSpot(){const h=P.held;if(!h||['broom','mop','trash','chair'].includes(h.type))return null;const e=P.aimO(),d=P.aimD(),r=rayWorld(e,d,2.4);if(!r.c?.surf)return null;const y=e.y+d.y*r.t;if(Math.abs(y-r.c.y1)>.03)return null;return[e.x+d.x*r.t,r.c.y1,e.z+d.z*r.t]},
  onSwitch(n,on){if(this.stage==='closing')this.setProg('equip',[ST.grillOn,ST.fryOn,ST.drinkOn].filter(v=>!v).length)},
  // --- doors
  doorLabel(d){if(d.id==='west')return W.doors.west.g.visible?(d.open?null:'Open door'):null;if(d.id==='front'){if(this.want('lock'))return'Lock the front entrance';if(this.f.locked&&!this.f.unlocked)return'!Locked';return d.open?null:'Open front door'}
    if(d.id==='exit'){if(this.stage==='final'&&!this.f.secret)return'!The bar won\'t move';return d.open?(this.act>=4&&!this.f.secret?null:'Close door'):'Push open '+d.name}
    if(d.locked==='keypad'&&!this.f.officeOpen)return this.act>=5&&!this.f.dark?'Use keypad':'!Locked. Keypad.';if(d.locked==='key'&&!this.f.staffOpen)return P.inv.key?'Unlock '+d.name:'!Locked. STAFF KEY ONLY.';return(d.open?'Close ':'Open ')+d.name},
  useDoor(d){if(d.id==='front'){if(this.want('lock')){swingDoor(d,false,true);this.f.locked=1;d.locked='shut';AU.sfx('unlock',0,1.2,10);this.prog('lock');return}swingDoor(d,true);d.auto=2.5;AU.sfx('chime',0,2.3,9.8,.6);return}
    if(d.id==='exit'&&this.act>=4&&!this.f.secret){this.loopExit();return}
    if(d.locked==='keypad'&&!this.f.officeOpen){UI.keypad(c=>{if(c===this.f.code){this.f.officeOpen=1;d.locked=null;nav.build();AU.sfx('unlock',5,1.2,-6);swingDoor(d,true);this.prog('code');return true}AU.sfx('bad',5,1.2,-5.3);this.noise(5,-6,8);return false});return}
    if(d.locked==='key'&&!this.f.staffOpen){if(P.inv.key){this.f.staffOpen=1;d.locked=null;nav.build();AU.sfx('unlock',5,1.2,-10);swingDoor(d,true)}return}
    if(d.locked){AU.sfx('locked',d.cx,1.2,d.cz);return}
    swingDoor(d,!d.open);this.noise(d.cx,d.cz,4.5)},
  loopExit(){ // the employee exit opens onto the front of the dining room
    const d=W.doors.exit;AU.sfx('door',4,1.2,d.cz);R.glitch=1;P.spawn(0,9.2,0);P.vz=-1;AU.sfx('chime',0,2.3,9.8,.6);this.f.loops=(this.f.loops||0)+1;if(PT.mode==='hunt')PT.reposition(9);this.hallEnd=-12;this.prog('leave');
    if(this.f.loops===1)this.after(1.2,()=>this.sayMe('That was the back door. This is the front.'))},
  // --- tables and orders
  order(t,items,o={}){const r={t,items:items.map(k=>({k})),...o,at:this.st};this.orders.push(r);AU.sfx('order',null,0,0,.6);this.drawOrders();return r},
  drawOrders(){const g=W.order.image.getContext('2d');g.fillStyle=this.act>=4?'#120606':'#08120c';g.fillRect(0,0,128,80);g.fillStyle=this.act>=3?'#ff7a5a':'#7dff9a';g.textBaseline='top';g.font='14px "VT323",monospace';const m=this.screenMsg;
    if(m){g.textAlign='center';m.forEach((l,i)=>g.fillText(l,64,40-m.length*8+i*16));g.textAlign='left'}else if(!this.orders.length)g.fillText(this.f.clocked?'NO OPEN ORDERS':'MARLOWE\'S  POS 2.1',6,6);else{let y=3;for(const o of this.orders){g.fillText('TABLE '+o.t+(o.void?'  -- VOID --':''),4,y);y+=12;for(const i of o.items){g.fillText((i.ok?'*':'-')+' '+RC[i.k].n,10,y);y+=11}y+=3}}
    W.order.needsUpdate=true;UI.tickets()},
  tableLabel(t){const h=this.hook?.(t);if(h)return h.label||null;const o=this.orders.find(o=>o.t===t&&!o.void),it=P.held;if(!o)return null;if(it&&(it.type==='plate'||it.type==='cup'))return'Serve Table '+t;return it?null:'!Table '+t+': '+o.items.filter(i=>!i.ok).map(i=>RC[i.k].n.toLowerCase()).join(', ')},
  useTable(t){const h=this.hook?.(t);if(h){h.use&&h.use();return}const o=this.orders.find(o=>o.t===t&&!o.void);if(!o)return;const c=this.cust.find(c=>c.t===t&&!c.p.dead)?.p,V=c?{x:c.x,z:c.z,pitch:c.o.pitch||130}:{};const got=matchOrder(o,P.held);
    if(!got){AU.sfx('bad',null,0,0,.5);this.say('TABLE '+t,P.held.type==='cup'&&P.held.fill<.75?'This cup is half empty.':pick(['That\'s not what I ordered.','Wrong table, maybe?','I think this is somebody else\'s.']),V);return}
    got.forEach(i=>i.ok=1);this.putOn(t,P.held);P.setHeld(null);AU.sfx('plate',TABLES[t].x,.8,TABLES[t].z);this.drawOrders();
    if(o.items.every(i=>i.ok)){const q=Math.max(.5,2.5-(this.st-o.at)/90);this.tips+=q;this.orders.splice(this.orders.indexOf(o),1);this.drawOrders();this.toast('Table '+t+' served.  Tip $'+q.toFixed(2));this.cust.filter(c=>c.t===t).forEach(c=>c.p.eating=true);if(c&&!o.quiet)this.say('TABLE '+t,o.thanks||pick(['Thanks, hon.','Looks great.','That was quick.','Smells good.']),V);this.prog('serve');o.done&&o.done()}},
  putOn(t,it,n){const T=TABLES[t],a=this.tabM[t]=this.tabM[t]||[],i=n??a.length,m=itemMesh(it);m.position.set(T.x+[-.18,.2,-.05,.22][i%4],.772,T.z+[-.12,-.2,.14,.12][i%4]);R.scene.add(m);a.push(m);return m},
  clearT(t){(this.tabM[t]||[]).forEach(m=>R.scene.remove(m));this.tabM[t]=[]},
  addCust(t,i,o={}){const s=SEATS[t][i],p=new Person(o),c={t,i,p};if(o.walk){p.at(o.fx??rnd(-1,1),14.5,Math.PI);p.sitAt(s,o.cb)}else p.sit(s);p.eating=o.eat;this.cust.push(c);
    const V=()=>({x:p.x,z:p.z,pitch:o.pitch||[96,118,175,140,205][p.seed%5]});p.o.pitch=V().pitch;
    c.ia=interact({p:V3(0,1.1,0),s:[.45,.6,.45],low:.4,label:()=>P.held||p.state==='walk'||p.mute?null:'Talk',use:()=>{if(this.cur)return;p.look(P.eye());this.after(3.5,()=>p.lk=null);const L=o.line||CHAT[this.f.chat=((this.f.chat??-1)+1)%CHAT.length];this.say(t==='c'?'CUSTOMER':'TABLE '+t,L,{...V(),keep:1})}});return c},
  custLeave(t){for(const c of this.cust.filter(c=>c.t===t)){c.p.eating=false;c.p.leave()}const n=(this.tabM[t]||[]).length;this.clearT(t);if(n)spawnItem({type:'dirty',n:1},TABLES[t].x,.772,TABLES[t].z)},
  // --- CCTV
  openCCTV(){if(this.f.dark)return;this.cctv=this.cctv??0;P.locked=true;R.cctv=1;AU.sfx('static');UI.cctv(true)},
  closeCCTV(){R.cctv=0;P.locked=false;AU.sfx('switch');UI.cctv(false);this.onCam=null;this.camSeen=0},
  camSwitch(d){const n=this.act>=5?5:4;this.cctv=(this.cctv+d+n)%n;AU.sfx('static',null,0,0,.5);UI.cctv(true)},
  // --- phone, radio, time clock, fuse box
  usePhone(){if(this.ringing){this.ringing=false;AU.sfx('pick',6.6,1.4,.1);const f=this.onRing;this.onRing=null;f&&f();return}
    AU.sfx('pick',6.6,1.4,.1);const l=AU.loop('line',6.6,1.4,.1);l.set(.35);UI.choose('PHONE',['Marlowe','Home','911','Hang up'],i=>{l.set(0);if(i===3||i<0){AU.sfx('pick',6.6,1.4,.1);return}this.f.phoneBusy=1;for(let k=0;k<3;k++)this.after(.2+k*.16,()=>AU.sfx('beep',null,0,0,.4));
      const A=this.act,L=[[['MARLOWE','I\'m standing right behind the counter. Turn around.']],[['HOME','You\'re early. Is everything okay? ...Eat something.']],[['','Your thumb hovers over the 9. Nothing has actually happened.']]],M=[[['','It rings in the office. Behind the locked door. Nobody picks up.']],[['HOME','Who is this? They already came home. They\'re asleep.',{rough:31}]],[['OPERATOR','Marlowe\'s Diner, what is your order?',{rough:47}]]];
      this.after(1.1,()=>this.talk((A<2?L:M)[i].map(x=>[x[0],x[1],{pitch:150,...x[2]}]),()=>{this.f.phoneBusy=0;AU.sfx('pick',6.6,1.4,.1)}))})},
  ring(fn){this.ringing=true;this.ringT=0;this.onRing=fn},
  useRadio(){AU.sfx('switch',1.65,1,-.5);if(this.act>=4){this.replay();return}this.say('RADIO',pick(['...fog advisory for Lake Orrin and Hollow Road until morning...','...and that was number one, seventeen years ago tonight...','...caller, you\'re on the air. Caller?...','...still no word on the missing diner employee. In other news...']),{x:1.65,z:-.5,pitch:135,rough:90,v:.4})},
  replay(){const s=this.said.length?pick(this.said):'Order up.';this.say('RADIO',s,{x:1.65,z:-.5,pitch:78,rough:23,v:.55,rate:.15})},
  clockLabel(){if(!this.f.clocked)return'Clock in';if(this.stage==='final'&&!this.f.secret&&P.inv.cards.length)return'Punch time cards';if(this.act>=4)return P.inv.cards.length?'!It hums. The shift isn\'t over yet.':'!Every card in the rack says 8:30 PM';return'!Clocked in, 8:30 PM'},
  useTimeClock(){if(!this.f.clocked){this.f.clocked=1;AU.sfx('punch',3.2,1.4,-1.2);this.drawOrders();this.prog('clock');return}
    if(P.inv.cards.length<4){this.sayMe('Four empty slots in the rack. '+P.inv.cards.length+' of their cards. It wants all of them.');return}
    UI.cards(ok=>{if(ok)this.secret();else{AU.sfx('spark',3.2,1.4,-1.2);flicker(1,'hall');this.toast('The clock spits the cards back out.')}})},
  useFuseBox(){if(this.act<5){this.sayMe('Three old screw-in fuses: SIGN, DINING, FREEZER. All fine.');return}if(!this.f.dark){this.sayMe('All three hold. For now.');return}
    UI.fuses(sl=>{if(sl[0]===10&&sl[1]===20&&sl[2]===30){this.f.dark=0;AU.sfx('powerup',3.2,1.4,-8.5);this.prog('fix');return true}AU.sfx('spark',3.2,1.4,-8.5);this.noise(3.2,-8.5,16);R.glitch=.6;return false})},
    // --- pickups that go to the inventory
  invItem(kind,v,id){const I=P.inv,D={flash:['flashlight',b=>{b.cyl('metal',0,.03,-.08,.025,.025,.01,6);b.box('white',0,.01,0,.05,.05,.2,{c:[.15,.15,.16]});b.box('white',0,.0,.11,.07,.07,.04,{c:[.7,.65,.3]})}],cell:['batteries',b=>{for(const s of[-1,1]){b.cyl('white',s*.03,0,0,.022,.022,.09,7,{c:[.75,.5,.12]});b.cyl('white',s*.03,.09,0,.01,.01,.01,5)}}],key:['staff key',b=>{b.box('white',0,.01,0,.03,.01,.13,{c:[.85,.7,.3]});b.box('white',0,.01,.07,.07,.012,.06,{c:[.6,.12,.1]})}],
      fuse:[v+' amp fuse',b=>{b.cyl('white',0,0,0,.035,.035,.05,8,{c:[.8,.7,.35]});b.cyl('white',0,.05,0,.03,.03,.03,8,{c:v===10?[.2,.4,.9]:v===20?[.9,.2,.15]:[.2,.7,.3]})}],card:['time card',b=>b.box('white',0,.01,0,.11,.006,.24,{c:[.93,.88,.68]})],note:['note',b=>b.box('white',0,.01,0,.2,.006,.26,{c:[.88,.85,.74]})]}[kind];
    return{name:D[0],mesh:()=>{const g=mk(D[1]);R.scene.remove(g);return g},take:()=>{if(id)this.got(id);AU.sfx(kind==='note'||kind==='card'?'paper':'pickup');
      if(kind==='flash'){I.flash=true;this.toast('Flashlight. '+(UI.touch?'Use the light button.':'Press F.'))}else if(kind==='cell'){I.cells++;this.toast('Batteries. Load them from the inventory.')}else if(kind==='key'){I.key=true;this.toast('Key. The tag says STAFF.')}else if(kind==='fuse'){I.fuses.push(v);this.toast(v+' amp fuse.');this.prog('fuses')}else if(kind==='card'){I.cards.push(v);UI.read(CARDS[v].n,CARDS[v].t)}else if(kind==='note'){if(!I.notes.includes(v))I.notes.push(v);UI.read(NOTES[v].n,NOTES[v].t)}
      if(this.act>=4)this.save()}}},
  got(id){(this.f.got=this.f.got||{})[id]=1},
  ground(id,kind,v,x,y,z,ry=0){if(this.f.got?.[id])return;const it=this.invItem(kind,v,id),m=it.mesh();m.position.set(x,y,z);m.rotation.y=ry;R.scene.add(m);const e=interact({p:V3(x,y+.05,z),s:[.3,.18,.3],small:1,pick:1,label:()=>(kind==='note'?'Read ':'Take ')+it.name,use(){R.scene.remove(m);W.ia.splice(W.ia.indexOf(e),1);it.take()}})},
  fill(d,id,kind,v){if(!this.f.got?.[id])W.dr[d].setItem(this.invItem(kind,v,id))},

  // --- set pieces
  blackout(t,fn){this.blk=t;AU.sfx('switch',null,0,0,.6);fn&&this.after(t*.5,fn);this.after(t,()=>flicker(.35))},
  mood(m){const A=U.amb.value,F=U.fogC.value;this.moodN=m;const L=(d,k,h,o)=>{setLight('dining',d);setLight('kitchen',k);setLight(['hall','bath','storage','office','staff'],h);setLight('freezer',h);setLight(['lot','alley'],o);setLight('neon',o)};
    ({evening(){A.set(.2,.18,.16);F.set(.022,.024,.04);U.fogD.value=.026;L(1,1,1,1)},closing(){A.set(.15,.145,.15);F.set(.015,.017,.03);U.fogD.value=.036;L(.68,.85,.85,.85)},wrong(){A.set(.125,.13,.145);F.set(.008,.01,.012);U.fogD.value=.046;L(.58,.66,.58,0);setLight('other',.9)},
      dark(){A.set(.062,.068,.09);F.set(.002,.003,.005);U.fogD.value=.058;L(0,0,0,0);setLight('other',.75)},emerg(){A.set(.08,.07,.078);F.set(.006,.003,.004);U.fogD.value=.054;L(.2,.25,.24,0);setLight('other',.75);setLight('office',.5)},final(){A.set(.1,.088,.09);F.set(.008,.006,.007);U.fogD.value=.05;L(.45,.42,.42,.6)},gone(){A.set(.03,.035,.05);F.set(.002,.003,.006);U.fogD.value=.055;L(0,0,.05,.4);LT[1].t=.42}})[m]()},
  warp(){ // the building in Act 4 and later
    setGroup('lot',false);setGroup('alley',false);setGroup('longhall',true);setGroup('extra',true);W.chairs.filter(c=>c.t==='x').forEach(c=>showChair(c,true));W.clocks.forEach((c,i)=>{c.off=[143,-377,61,512,-88][i];c.sp=[1,-9,0,30,-2][i]});W.neon.visible=false;W.open.visible=false;this.hallEnd=-12;nav.build()},
  openWest(quiet){setGroup('westplug',false);setGroup('westopen',true);setGroup('other',true);W.doors.west.g.visible=true;W.doors.west.col.on=true;nav.build();if(!quiet)AU.sfx('thud',-9,1,-5.2,1)},
  frost(on){for(const w of W.windows){w.f.visible=on}},
  hallUpdate(dt){if(this.act<4||this.f.secret){this.setEnd(-12);return}if(this.hallEnd===undefined)this.hallEnd=-12;const inH=P.pos.x>3&&P.pos.x<5&&P.pos.z<0;if(inH){const w=Math.max(-38,P.pos.z-8.5);if(P.pos.z<-6&&w<this.hallEnd)this.hallEnd=Math.max(w,this.hallEnd-dt*7)}else if(P.pos.z>1&&this.hallEnd<-12)this.hallEnd=-12;this.setEnd(this.hallEnd)},
  setEnd(z){if(this._ez===z)return;this._ez=z;W.endcap.position.z=z;for(const c of W.endcols){c.z0=c.r0+z;c.z1=c.r1+z}},

  caught(){if(this.dead)return;this.dead=true;P.locked=true;UI.closeAll();if(P.hidden)P.exitHide();AU.sfx('low');AU.sfx('gasp');U.flash.value=0;const e=P.eye(),dd=Math.max(.01,dist2(PT.x,PT.z,e.x,e.z));if(dd<1.45){PT.x=e.x+(PT.x-e.x)/dd*1.45;PT.z=e.z+(PT.z-e.z)/dd*1.45}PT.pose='stand';PT.mode='off';PT.watch=true;PT.frozen=false;const a=P.yaw,tx=PT.x-e.x,tz=PT.z-e.z,ty=Math.atan2(-tx,-tz);let t=0;R.vhs=1;
    this.cine=(cam,dt)=>{t+=dt;P.yaw=a+angDiff(ty,a)*clamp(t/.55,0,1);P.pitch=lerp(P.pitch,.5,Math.min(1,dt*5));cam.position.set(P.pos.x,P.eyeY,P.pos.z);cam.rotation.set(P.pitch,P.yaw,0);PT.lean=clamp((t-.8)*.5,0,.38);PT.ry=Math.atan2(-tx,-tz);U.amb.value.set(.12,.1,.1);R.glitch=clamp(t-1.6,0,1);R.fade=1-clamp((t-2.2)/.5,0,1);if(t>2.9){this.cine=null;PT.lean=0;this.play=false;UI.over()}}},

  update(dt){
    this.st+=dt;for(const t of[...this.timers]){t.t-=dt;if(t.t<=0){const i=this.timers.indexOf(t);if(i>=0){this.timers.splice(i,1);t.fn()}}}
    for(const e of[...this.events])if(this.st>(e.t||0)&&(!e.when||e.when())){const i=this.events.indexOf(e);if(i>=0)this.events.splice(i,1);e.run()}
    if(this.cur){this.lineT-=dt;if(this.lineT<=0){const c=this.cur;this.cur=null;c.cb&&c.cb();if(!this.cur)this.nextLine()}}
    const S=STAGES[this.stage];if(!S)return;if(S.cap&&this.min<S.cap)this.min=Math.min(S.cap,this.min+dt/4);S.update&&S.update.call(this,dt);
    const M=Math.floor(this.min);if(this.act>=4||M!==this._m){this._ct=(this._ct||0)-dt;if(this._ct<=0||M!==this._m){this._m=M;this._ct=.25;if(this.act>=4)W.clocks.forEach(c=>c.off+=c.sp*.25);drawClocks(M);UI.clock()}}
    if(this.ringing){this.ringT-=dt;if(this.ringT<=0){this.ringT=3.2;AU.sfx('ring',6.6,1.5,.1,1)}}
    for(const c of[...this.cust]){c.p.update(dt);if(c.p.dead){W.ia.splice(W.ia.indexOf(c.ia),1);this.cust.splice(this.cust.indexOf(c),1)}else{c.ia.p.set(c.p.x,c.p.state==='sit'?c.p.seat.y+.7:1.35,c.p.z)}}
    if(this.boss&&!this.boss.dead)this.boss.update(dt);
    for(const k in W.doors){const d=W.doors[k];if(d.auto>0){d.auto-=dt;if(d.auto<=0&&dist2(P.pos.x,P.pos.z,d.cx,d.cz)>1)swingDoor(d,false);else if(d.auto<=0)d.auto=.5}}
    this.hallUpdate(dt);
    // ambience
    const n=this.cust.filter(c=>!c.p.dead&&c.p.state==='sit').length,out=P.pos.z>10?1:0;const q=this.quiet?0:1;
    AU.loop('crowd',0,1.2,6).set(q*Math.min(.65,n*.13)*(out?.3:1));AU.loop('hum',0,2.8,-3.5).set(q*(this.f.dark?0:.3));AU.loop('fridge',1,1,-9.5).set(q*(this.f.dark?0:.3));AU.loop('wind').set(q*(out?.4:this.act>=4?.12:.05));AU.loop('drone').set(q*(this.act>=5?.34:this.act===4?.26:this.act===3?.17:this.act===2?.08:0));
    if(R.cctv&&this.onCam)this.onCam(dt);
    PT.update(dt)}
};

// ===== The Patron's behaviour =====
const WP=[['dining',-7,4],['dining',0,8],['dining',7.5,2],['dining',-2,1.3],['dining',2,4.8],['dining',6.5,7.3],['kitchen',-7,-4],['kitchen',-3,-5.2],['kitchen',1.3,-4.8],['kitchen',.5,-2],['hall',4,-1],['hall',4,-6],['hall',4,-10.5],['storage',-3,-9.5],['storage',-7,-9],['freezer',1,-9],['bath',6.3,-2.8],['corridor',-16,-5.2],['other',-35,-5],['other',-28,-2]];
Object.assign(PT,{
  hear(x,z,r){if(this.mode!=='hunt'||this.cool>0)return;const d=dist2(x,z,this.x,this.z);if(d>r*1.25)return;const p=1-d/(r*1.25);if(r<4&&Math.random()>p+.15)return;this.goal={x:x+rnd(-1,1)*d*.12,z:z+rnd(-1,1)*d*.12,k:'noise'};this.path=null;this.pose='stand';this.waitT=0;if(r>7)this.aware=Math.max(this.aware,.35)},
  onHide(h){if(this.mode==='hunt'&&this.sees&&dist2(this.x,this.z,P.pos.x,P.pos.z)<6)this.knows=h;else this.knows=null},
  glimpse(o){this.show(o.x,o.z,o.ry,o.pose||'stand',o.seat);this.mode='glimpse';this.gl={seen:1,min:3.5,max:60,...o};this.seenT=0;this.gt=0},
  hunt(x,z){this.show(x,z,0);this.mode='hunt';this.aware=0;this.cool=0;this.goal=null;this.path=null;this.waitT=rnd(5,9);this.obsT=0;this.obsMax=rnd(5,8);this.knows=null;this.twitch=rnd(2,5)},
  reposition(min=8){const c=WP.filter(w=>(w[0]!=='other'&&w[0]!=='corridor'||W.g.other.visible)&&dist2(w[1],w[2],P.pos.x,P.pos.z)>min&&!G.inView(V3(w[1],2.2,w[2])));const w=pick(c.length?c:WP);this.x=w[1];this.z=w[2];this.ry=Math.atan2(P.pos.x-this.x,P.pos.z-this.z);this.path=null;this.goal=null;this.pose='stand';this.waitT=rnd(4,9)},
  choose(){ // drift: usually toward the part of the building you are in, sometimes just to sit down
    if(Math.random()<.28&&roomAt(P.pos.x,P.pos.z)!=='dining'){const k=pick([1,2,3,4,5,6]),s=pick(SEATS[k]);this.goal={x:s.sx,z:s.sz,k:'sit',seat:s};return}
    const c=WP.filter(w=>w[0]!=='other'&&w[0]!=='corridor'||W.g.other.visible).map(w=>[w,dist2(w[1],w[2],P.pos.x,P.pos.z)*(rnd(.4,1.4))]).sort((a,b)=>a[1]-b[1]);const w=c[Math.floor(Math.random()*Math.min(5,c.length))][0];this.goal={x:w[1]+rnd(-.4,.4),z:w[2]+rnd(-.4,.4),k:'drift'}},
  update(dt){if(!this.g.visible){AU.loop('near',0,1,0).set(0);return}const d=dist2(this.x,this.z,P.pos.x,P.pos.z);
    if(this.mode==='glimpse'){const o=this.gl,v=!R.cctv&&G.inView(this.headPos());this.gt+=dt;if(v){this.seenT+=dt;if(!this.stung){this.stung=1;AU.sfx('low',null,0,0,.35)}}
      R.vhsT=v?clamp(1-d/16,.15,.7):0;if(d<o.min){flicker(.5);R.glitch=.7;this.gone(o)}else if(!v&&(this.seenT>o.seen||this.gt>o.max))this.gone(o);else this.apply(dt);return}
    if(this.mode!=='hunt'){this.apply(dt);return}
    // --- hunting: only moves while you are not looking at it
    const H=this.headPos(),e=P.eye(),vis=!P.hidden&&(G.inView(H)||G.inView(V3(this.x,1.3,this.z))),beam=P.flash&&vis&&d<11,obs=vis&&(d<13||beam);
    this.cool=Math.max(0,this.cool-dt);if(this.cool>0){this.g.visible=true}
    const fx=Math.sin(this.ry),fz=Math.cos(this.ry),front=d<1.6||((P.pos.x-this.x)*fx+(P.pos.z-this.z)*fz)/Math.max(d,.01)>-.25;
    const range=9.5+(P.flash?4.5:0)-(P.crouch?4:0)+(G.f.dark?0:2);this.sees=!P.hidden&&front&&d<range&&this.cool<=0&&los(H,e);
    if(this.sees){this.aware=Math.min(1,this.aware+dt*(1/(1+d*.38))*(P.crouch?.55:1)*(P.moving?1.25:.8));this.last={x:P.pos.x,z:P.pos.z};this.lostT=0}else{this.aware=Math.max(0,this.aware-dt*(P.hidden?.11:.045));this.lostT=(this.lostT||0)+dt}
    if(this.aware>.62&&this.last&&!(P.hidden&&!this.knows)){this.goal={...this.last,k:'hunt'}}
    if(P.hidden&&this.knows)this.goal={x:this.knows.x,z:this.knows.z,k:'hunt'};
    let mv=0;
    if(obs){this.obsT+=dt;this.frozen=this.aware<.3;this.twitch-=dt;
      if(this.twitch<0&&d>2.6){this.twitch=rnd(1.6,4.5);if(this.goal||this.aware>.3){const s=.38;this.x+=(P.pos.x-this.x)/d*s;this.z+=(P.pos.z-this.z)/d*s;const q=V3(this.x,0,this.z);collide(q,.25,1.4);this.x=q.x;this.z=q.z;this.step+=1.4;AU.sfx('heavy',this.x,0,this.z,.8);if(this.pose==='sit'&&d<6){this.pose='stand';this.x=this.seat.sx;this.z=this.seat.sz}}}
      if(P.flash)P.inv.bat-=dt*.9;if(this.obsT>this.obsMax){flicker(.8);R.glitch=1;AU.sfx('static');this.obsT=0;this.obsMax=rnd(5,8.5);this.aware*=.4;this.reposition(7);this.cool=rnd(2,4)}}
    else{this.frozen=false;this.obsT=Math.max(0,this.obsT-dt*.5);
      if(this.goal){if(this.pose==='sit'){this.pose='stand';this.x=this.seat.sx;this.z=this.seat.sz}
        this.pt=(this.pt||0)-dt;if(!this.path||(this.goal.k==='hunt'&&this.pt<0)){this.path=nav.path(this.x,this.z,this.goal.x,this.goal.z);this.pt=.7;if(!this.path)this.goal=null}
        const sp=(this.goal?.k==='hunt'?2.35:this.goal?.k==='noise'?1.75:1.05)*(G.f.turned?1.08:1);let s=sp*dt;
        while(s>0&&this.path?.length){const w=this.path[0],dx=w.x-this.x,dz=w.z-this.z,l=Math.hypot(dx,dz);if(l<.06||l<=s){this.x=w.x;this.z=w.z;s-=l;this.path.shift()}else{this.x+=dx/l*s;this.z+=dz/l*s;s=0}this.ry+=angDiff(Math.atan2(dx,dz),this.ry)*Math.min(1,dt*6)}
        mv=1;this.step+=sp*dt;this.sd=(this.sd||0)+sp*dt;if(this.sd>1.15){this.sd=0;AU.sfx('heavy',this.x,0,this.z,.75)}
        for(const k in W.doors){const D=W.doors[k];if(!D.open&&!D.locked&&k!=='exit'&&k!=='front'&&D.g.visible&&dist2(this.x,this.z,D.cx,D.cz)<1)swingDoor(D,true,false,false)}
        if(this.path&&!this.path.length){const g=this.goal;this.goal=null;this.path=null;mv=0;if(g.k==='sit'){this.pose='sit';this.seat=g.seat;this.x=g.seat.x;this.z=g.seat.z;this.ry=g.seat.ry;this.waitT=rnd(9,20)}else this.waitT=g.k==='drift'?rnd(4,12):rnd(3,6);if(g.k==='hunt'&&!this.sees&&!P.hidden)this.aware*=.6}}
      else{this.waitT-=dt;if(this.waitT<0)this.choose();else if(this.pose!=='sit'&&d<9)this.ry+=angDiff(Math.atan2(P.pos.x-this.x,P.pos.z-this.z),this.ry)*Math.min(1,dt*.5)}}
    if(!G.dead&&this.cool<=0){if(!P.hidden&&d<(this.aware>.45?1.15:.7)&&los(V3(this.x,1.3,this.z),e))G.caught();else if(P.hidden&&this.knows&&dist2(this.x,this.z,this.knows.x,this.knows.z)<1.3){this.kt=(this.kt||0)+dt;if(this.kt>1.6){this.kt=0;G.caught()}}}
    const near=clamp(1-d/9,0,1);AU.loop('near',0,1,0).move(this.x,1.5,this.z);AU.loop('near').set(near*.5);R.vhsT=Math.max(near*.55,this.aware*.6,obs?.35:0);
    this.ht=(this.ht||0)-dt;if(this.ht<0&&(this.aware>.4||near>.55)){this.ht=lerp(1.25,.6,Math.max(this.aware,near));AU.sfx('heart',null,0,0,.55)}
    this.apply(dt,mv)},
  gone(o){this.hide();this.stung=0;R.vhsT=0;o.cb&&o.cb()}
});
