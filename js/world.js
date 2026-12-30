// ===== The diner: floor plan, props, colliders, doors, drawers, lights, navigation =====
// +x east, +z south (street side). Units are metres.
const H=3.1;
const W={col:[],ia:[],doors:{},drawers:[],hides:[],clocks:[],chairs:[],g:{},windows:[],rooms:[
  {n:'dining',x0:-9,x1:9,z0:0,z1:10},{n:'kitchen',x0:-9,x1:3,z0:-7,z1:0},{n:'hall',x0:3,x1:5,z0:-12,z1:0},
  {n:'bath',x0:5,x1:9,z0:-4,z1:0},{n:'office',x0:5,x1:9,z0:-8,z1:-4},{n:'staff',x0:5,x1:9,z0:-12,z1:-8},
  {n:'storage',x0:-9,x1:-1,z0:-12,z1:-7},{n:'freezer',x0:-1,x1:3,z0:-12,z1:-7},{n:'lot',x0:-22,x1:22,z0:10,z1:28},
  {n:'alley',x0:-1,x1:9,z0:-19,z1:-12},{n:'corridor',x0:-25,x1:-9,z0:-5.8,z1:-4.6},{n:'other',x0:-41,x1:-25,z0:-10,z1:0}]};
const roomAt=(x,z)=>{if(z<-12&&x>3&&x<5&&W.g.longhall.visible)return'hall';for(const r of W.rooms)if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1)return r.n;return'out'};
const TABLES={1:{x:-7.4,z:9.05,booth:1},2:{x:-4.2,z:9.05,booth:1},3:{x:4.2,z:9.05,booth:1},4:{x:7.4,z:9.05,booth:1},5:{x:-5.5,z:5.2},6:{x:5.5,z:5.2}};
const SEATS={};
for(const k in TABLES){const t=TABLES[k];SEATS[k]=[-1,1].map(s=>({x:t.x+s*.82,z:t.z,ry:-s*Math.PI/2,sx:t.x+s*(t.booth?.8:1.25),sz:t.booth?7.85:t.z+.55,y:.47}))}
SEATS.c=[-3,-1.5,0,1.5,3].map(x=>({x,z:3.45,ry:Math.PI,sx:x,sz:4.1,y:.72}));

function solid(x,z,w,d,y0=0,y1=H,o={}){const c={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0,y1,on:true,...o};W.col.push(c);return c}
function interact(e){e.on=e.on??true;W.ia.push(e);return e}
const mk=(fn,parent,x=0,y=0,z=0,ry=0,o)=>{const b=new Batch();fn(b);const g=b.build(new THREE.Group(),o);g.position.set(x,y,z);g.rotation.y=ry;(parent||R.scene).add(g);return g};
function put(m,parent,x,y,z,ry=0,rx=0){m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');(parent||R.scene).add(m);return m}

const LT=[ // position, room box, colour, intensity
  {p:[-5,2.9,5.5],b:[-9,0,9,10],c:0xffd9a0,i:.95},{p:[5,2.9,5.5],b:[-9,0,9,10],c:0xffd9a0,i:.95},{p:[0,2.8,1.6],b:[-9,0,9,10],c:0xffe6bb,i:.7},
  {p:[-6,2.95,-3.5],b:[-9,-7,3,0],c:0xe2f2dd,i:.95},{p:[0,2.95,-3.5],b:[-9,-7,3,0],c:0xe2f2dd,i:.95},
  {p:[4,2.95,-2.6],b:[3,-12,5,0],c:0xd6e6c4,i:.7},{p:[4,2.95,-9],b:[3,-12,5,0],c:0xd6e6c4,i:.62},
  {p:[7,2.95,-2],b:[5,-4,9,0],c:0xc8e6dc,i:.85},{p:[-5,2.95,-9.5],b:[-9,-12,-1,-7],c:0xf0d8a0,i:.72},{p:[1,2.95,-9.5],b:[-1,-12,3,-7],c:0xbcd8f0,i:.85},
  {p:[7,2.6,-6],b:[5,-8,9,-4],c:0xffcf8a,i:.75},{p:[7,2.95,-10],b:[5,-12,9,-8],c:0xd2e4c8,i:.6},
  {p:[-9,5,16],b:[-30,10,30,40],c:0xffb872,i:1.7},{p:[2,3.4,-13],b:[-1,-19,9,-12],c:0xffbf80,i:1.1},
  {p:[0,4,11.5],b:[-14,10,14,22],c:0xff4a3c,i:1.0},{p:[-33,2.6,-5],b:[-41,-10,-9,0],c:0xb8803c,i:.75}];
LT.forEach((l,i)=>{l.v=l.t=1;l.fl=0;l.rgb=hex(l.c);U.lp.value[i].set(...l.p);U.l0.value[i].set(l.b[0],-2,l.b[1]);U.l1.value[i].set(l.b[2],9,l.b[3])});
const ROOM_L={dining:[0,1,2],kitchen:[3,4],hall:[5,6],bath:[7],storage:[8],freezer:[9],office:[10],staff:[11],lot:[12],alley:[13],neon:[14],other:[15]};
function setLight(room,v,instant){for(const r of room==='all'?Object.keys(ROOM_L):[].concat(room))for(const i of ROOM_L[r]){LT[i].t=v;if(instant)LT[i].v=v}}
function updateLights(dt){const calm=SET.flicker;LT.forEach((l,i)=>{l.v+=(l.t-l.v)*Math.min(1,dt*6);let k=l.v;
  if(l.fl>0){l.fl-=dt;k*=calm?.6:(Math.sin(U.time.value*61+i)*Math.sin(U.time.value*23+i*3)>0?.12:1)}else if(!calm&&Math.random()<.0012)l.fl=.09;
  k*=l.i;U.lc.value[i].set(l.rgb[0]*k,l.rgb[1]*k,l.rgb[2]*k)})}
const flicker=(t,room='all')=>{for(const r of room==='all'?Object.keys(ROOM_L):[].concat(room))for(const i of ROOM_L[r])LT[i].fl=Math.max(LT[i].fl,t)};

function buildWorld(){
  for(const n of['base','lot','alley','longhall','other','extra','westplug','westopen'])R.scene.add(W.g[n]=new THREE.Group());
  const B={};for(const n in W.g)B[n]=new Batch();let b=B.base,grp=null;
  const col=(...a)=>{const c=solid(...a);c.grp=grp;return c};
  const floor=(k,x0,x1,z0,z1,s=.5,y=0,c)=>b.quad(k,[x0,y,z1],[x1-x0,0,0],[0,0,z0-z1],[0,1,0],{s,c,u0:x0*s,v0:-z1*s});
  const ceil=(x0,x1,z0,z1,c)=>b.quad('ceil',[x0,H,z0],[x1-x0,0,0],[0,0,z1-z0],[0,-1,0],{s:1,c});
  // wall('x',z,a,b,texSouth,texNorth,openings) / wall('z',x,a,b,texEast,texWest,openings); opening: [a,b,top,sill,frame]
  function wall(ax,f,a,e,tP,tN,ops=[]){
    const t=.08,seg=(p,q,y0,y1)=>{if(q-p<.01||y1-y0<.01)return;const v0=y0/H,v1=y1/H;
      if(ax==='x'){if(tP)b.quad(tP,[p,y0,f+t],[q-p,0,0],[0,y1-y0,0],[0,0,1],{uv:[p*.5,v0,q*.5,v1]});if(tN)b.quad(tN,[q,y0,f-t],[p-q,0,0],[0,y1-y0,0],[0,0,-1],{uv:[-q*.5,v0,-p*.5,v1]});col((p+q)/2,f,q-p,t*2,y0,y1)}
      else{if(tP)b.quad(tP,[f+t,y0,q],[0,0,p-q],[0,y1-y0,0],[1,0,0],{uv:[-q*.5,v0,-p*.5,v1]});if(tN)b.quad(tN,[f-t,y0,p],[0,0,q-p],[0,y1-y0,0],[-1,0,0],{uv:[p*.5,v0,q*.5,v1]});col(f,(p+q)/2,t*2,q-p,y0,y1)}};
    let c=a;for(const o of[...ops].sort((m,n)=>m[0]-n[0])){const[p,q,top,sill=0,fr='wood']=o;seg(c,p,0,H);seg(p,q,top,H);if(sill)seg(p,q,0,sill);
      const m=(p+q)/2,w=q-p,F=.07;
      if(ax==='x'){b.box(fr,p+F/2,sill,f,F,top-sill,.22,{skip:'b'});b.box(fr,q-F/2,sill,f,F,top-sill,.22,{skip:'b'});b.box(fr,m,top-F,f,w,F,.22);if(sill)b.box(fr,m,sill,f,w,.05,.26)}
      else{b.box(fr,f,sill,p+F/2,.22,top-sill,F,{skip:'b'});b.box(fr,f,sill,q-F/2,.22,top-sill,F,{skip:'b'});b.box(fr,f,top-F,m,.22,F,w)}
      c=q}
    seg(c,e,0,H)}

  // --- floors & ceilings
  floor('checker',-9,9,0,10,1);ceil(-9,9,0,10);floor('ktile',-9,3,-7,0,1);ceil(-9,3,-7,0,[.9,.95,.9]);
  floor('ktile',3,5,-12,0,1,0,[.75,.8,.8]);ceil(3,5,-12,0);floor('btile',5,9,-4,0,1,0,[.8,.8,.8]);ceil(5,9,-4,0);
  floor('wood',5,9,-8,-4,.7,0,[.7,.65,.6]);ceil(5,9,-8,-4);floor('concrete',5,9,-12,-8);ceil(5,9,-12,-8);
  floor('concrete',-9,-1,-12,-7);ceil(-9,-1,-12,-7,[.75,.72,.65]);floor('frost',-1,3,-12,-7,.5,0,[.8,.85,.9]);ceil(-1,3,-12,-7,[.85,.95,1.1]);
  // --- walls
  wall('x',10,-9,9,'brick','dwall',[[-8.7,-6.1,2.5,.95,'metal'],[-5.5,-2.9,2.5,.95,'metal'],[-.75,.75,2.35,0,'metal'],[2.9,5.5,2.5,.95,'metal'],[6.1,8.7,2.5,.95,'metal']]);
  wall('z',-9,0,10,'dwall','brick');wall('z',9,0,10,'brick','dwall');
  wall('x',0,-9,9,'dwall',null,[[-6.6,-5.4,2.25],[-3,1,2.05,1.1,'metal'],[3.5,4.5,2.25]]);
  for(const[p,q,t]of[[-9,3,'kwall'],[3,5,'hwall'],[5,9,'btile']]){ // north face of that wall, per room
    const ops={'-9':[[-6.6,-5.4,2.25,0],[-3,1,2.05,1.1]],3:[[3.5,4.5,2.25,0]],5:[]}[p];let c=p;
    const Q=(a,e,y0,y1)=>e>a&&b.quad(t,[e,y0,-.08],[a-e,0,0],[0,y1-y0,0],[0,0,-1],{uv:[-e*.5,y0/H,-a*.5,y1/H]});
    for(const[a,e,top,sill]of ops){Q(c,a,0,H);Q(a,e,top,H);if(sill)Q(a,e,0,sill);c=e}Q(c,q,0,H)}
  wall('z',-9,-7,-5.8,'kwall',null);wall('z',-9,-4.6,0,'kwall',null);
  wall('x',-7,-9,-1,'kwall','concrete',[[-5.5,-4.5,2.2,0,'metal']]);wall('x',-7,-1,3,'kwall','frost',[[.5,1.5,2.2,0,'metal']]);
  wall('z',3,-7,0,'hwall','kwall',[[-3.6,-2.4,2.25]]);wall('z',3,-12,-7,'hwall','frost');
  wall('z',5,-4,0,'btile','hwall',[[-2.5,-1.5,2.2]]);wall('z',5,-8,-4,'dwall','hwall',[[-6.5,-5.5,2.2]]);wall('z',5,-12,-8,'hwall','hwall',[[-10.5,-9.5,2.2]]);
  wall('x',-4,5,9,'btile','dwall');wall('x',-8,5,9,'dwall','hwall');wall('z',9,-4,0,null,'btile');wall('z',9,-8,-4,null,'dwall');wall('z',9,-12,-8,null,'hwall');
  wall('z',-1,-12,-7,'frost','concrete');wall('x',-12,-9,-1,'concrete',null);wall('x',-12,-1,3,'frost','brick');wall('x',-12,5,9,'hwall','brick');wall('z',-9,-12,-7,'concrete',null);

  // --- dining furniture
  const table=(x,z,booth,bb=b)=>{const w=booth?.8:.95,d=booth?1.35:.95;bb.box('lam',x,.72,z,w,.05,d,{c:[.95,.9,.85]});bb.box('metal',x,.7,z,w+.03,.035,d+.03);bb.cyl('metal',x,0,z,.05,.05,.7,6);bb.cyl('metal',x,0,z,.27,.2,.04,8,{c:[.5,.5,.5]});
    bb.box('white',x+.0,.77,z+(booth?.5:-.0)+(booth?0:.3),.11,.13,.05,{c:[.75,.75,.78]});bb.cyl('white',x+.14,.77,z+(booth?.52:.32),.03,.025,.15,6,{c:[.6,.1,.06]});col(x,z,w,d,0,.77,{surf:1})};
  for(const k in TABLES){const t=TABLES[k];table(t.x,t.z,t.booth);
    if(t.booth)for(const s of[-1,1]){b.box('vinyl',t.x+s*.86,0,9.1,.5,.45,1.5,{s:2});b.box('vinyl',t.x+s*1.16,0,9.1,.14,1.15,1.55,{s:2});col(t.x+s*.95,9.1,.6,1.5,0,.6);col(t.x+s*1.16,9.1,.14,1.55,0,1.15)}}
  put(plane(sign(64,32,'#d9cfae',[['RESERVED',19,32,17,'#5a1c18']]),.2,.1,{emis:.05,double:true}),W.g.base,5.5,.83,5.02,0,-.2);
  // counter, stools, back bar
  b.box('wood',0,0,2.55,8,1,.62,{s:1,c:[.75,.6,.55]});b.box('lam',0,1,2.55,8.15,.07,.85);b.box('metal',0,.98,2.98,8.15,.06,.02);b.box('metal',0,.12,2.88,8,.05,.04);col(0,2.55,8.1,.8,0,1.07,{surf:1});
  for(const s of SEATS.c){b.cyl('metal',s.x,0,3.45,.05,.05,.66,6);b.cyl('metal',s.x,0,3.45,.2,.16,.04,8);b.cyl('vinyl',s.x,.66,3.45,.19,.19,.08,9,{s:1});col(s.x,3.45,.34,.34,0,.74)}
  b.box('metal',-4.2,0,.42,1.5,.95,.62,{c:[.75,.75,.75]});b.box('lam',-4.2,.95,.42,1.55,.05,.66);col(-4.2,.42,1.5,.64,0,1,{surf:1});
  b.box('metal',2.3,0,.42,1.9,.95,.62,{c:[.75,.75,.75]});b.box('lam',2.3,.95,.42,1.95,.05,.66);col(2.3,.42,1.9,.64,0,1,{surf:1});
  // register, pies, napkins
  b.box('white',-3.1,1.07,2.45,.4,.18,.36,{c:[.32,.3,.27]});b.box('white',-3.1,1.25,2.55,.36,.16,.12,{c:[.25,.4,.3]});
  b.cyl('white',2.9,1.07,2.55,.17,.17,.02,10,{c:[.8,.8,.85]});b.cyl('white',2.9,1.09,2.55,.13,.12,.05,10,{c:[.65,.4,.18]});
  for(const x of[-1.2,1.2])b.box('metal',x,1.07,2.7,.13,.13,.09);
  // drink machine
  b.box('metal',2.45,1,.3,1.2,.75,.36,{c:[.8,.78,.75]});b.box('white',2.45,1.75,.3,1.22,.16,.4,{c:[.55,.1,.09]});b.box('rubber',2.45,1,.6,1.2,.02,.26);
  [['COLA','#5a1a12',2.05],['COFFEE','#3b2413',2.45],['WATER','#2b5670',2.85]].forEach(([t,c,x])=>{put(plane(sign(64,24,c,[[t,20,32,13,'#eee2c0']]),.3,.11,{emis:.35}),W.g.base,x,1.62,.485);b.cyl('metal',x,1.36,.53,.018,.025,.1,6)});
  b.box('white',1.62,1,.42,.2,.02,.2,{c:[.4,.4,.4]});for(let i=0;i<3;i++)b.cyl('white',1.62,1.02+i*.1,.42,.042,.055,.12,8,{c:[.88,.86,.8]});
  // jukebox, coat rack, plants, posters, lamps
  b.box('wood',-8.55,0,3.2,.7,.75,.95,{c:[.9,.6,.5]});b.box('white',-8.55,.75,3.2,.62,.7,.85,{c:[.8,.35,.2]});b.box('white',-8.22,.85,3.2,.02,.45,.65,{c:[1.4,1.15,.6]});col(-8.55,3.2,.74,1,0,1.5);
  for(const[x,z]of[[-8.6,.5],[8.6,7.2]]){b.cyl('brick',x,0,z,.16,.22,.36,8);for(let i=0;i<6;i++){const a=i*1.05;b.box('white',x+Math.cos(a)*.14,.36,z+Math.sin(a)*.14,.09,.75+i%3*.2,.02,{c:[.13,.26,.12],ry:-a})}col(x,z,.4,.4,0,1.1)}
  for(const[x,z]of[[-5,5.5],[5,5.5]]){b.box('lightp',x,H-.06,z,1.5,.06,.5,{fit:1,c:[1.7,1.7,1.5]})}
  for(const x of[-3,0,3]){b.cyl('white',x,2.35,2.3,.17,.06,.2,8,{c:[1.5,.45,.25]});b.cyl('metal',x,2.55,2.3,.01,.01,.55,4)}
  for(const[x,z]of[[-6,-3.5],[0,-3.5],[4,-2.6],[4,-9],[7,-2],[-5,-9.5],[1,-9.5],[7,-10]])b.box('lightp',x,H-.06,z,z===-2.6||z===-9?.4:1.3,.06,z===-2.6||z===-9?1.3:.4,{fit:1,c:[1.6,1.7,1.5]});
  b.cyl('white',7,2.45,-6,.2,.05,.2,8,{c:[1.3,1,.6]});b.cyl('metal',7,2.65,-6,.01,.01,.45,4);
  const poster=(t,x,y,z,ry,w,h,par=W.g.base)=>put(plane(t,w,h,{emis:.04}),par,x,y,z,ry);
  poster(sign(64,80,'#c9b88a',[['PIE',34,32,26,'#7a2119'],['EVERY',16,32,48,'#3a2a1a'],['NIGHT',16,32,62,'#3a2a1a']]),-8.9,1.95,5.2,Math.PI/2,.7,.9);
  poster(sign(64,80,'#8fa39a',[['LAKE',24,32,18,'#20302c'],['ORRIN',24,32,38,'#20302c'],['1962',18,32,64,'#7a2119']]),8.9,1.95,3,-Math.PI/2,.7,.9);
  poster(sign(128,64,'#1f2a24',[['BURGER 3.25  FRIES 1.10',14,64,12,'#e8dfc0'],['CLUB 3.75  CHEESE +.25',14,64,27,'#e8dfc0'],['COFFEE .60  COLA .75',14,64,42,'#e8dfc0'],['ASK ABOUT TABLE 6',13,64,56,'#c98a6a']]),-1,2.58,.1,0,2.4,.85);
  poster(sign(80,24,'#5a1c18',[['EMPLOYEES ONLY',14,40,13,'#e8dfc0']]),4,2.45,.1,0,.9,.26);
  poster(sign(80,32,'#d8d8cc',[['WASH HANDS',17,40,11,'#1c3a5a'],['EVERY SHIFT',14,40,24,'#1c3a5a']]),-8.9,1.95,-2.2,Math.PI/2,.8,.32);

  // --- kitchen
  b.box('metal',-1,0,-.5,6,.9,.66,{c:[.72,.74,.74]});b.box('metal',-1,.9,-.5,6.05,.04,.7);col(-1,-.5,6,.7,0,.94,{surf:1});
  b.box('metal',-1,1.1,0,3.95,.05,.5);W.pass=col(-1,0,4,.5,1.05,1.15,{surf:1});
  b.box('metal',-2,0,-3.5,5,.9,1,{c:[.72,.74,.74]});b.box('metal',-2,.9,-3.5,5.05,.04,1.05);col(-2,-3.5,5,1.05,0,.94,{surf:1});
  for(const x of[-3.1,-2.2,-1.3])b.box('wood',x,.94,-3.2,.62,.025,.42,{c:[1.4,1.3,1.1]});
  b.box('metal',-2.75,0,-6.55,1.7,.86,.75,{c:[.55,.57,.57]});b.box('metal',-2.75,.86,-6.55,1.7,.05,.72,{c:[.28,.28,.29]});b.box('metal',-2.75,.9,-6.88,1.7,.35,.05);col(-2.75,-6.55,1.7,.8,0,.92);
  b.box('metal',-1,0,-6.55,1.3,.86,.75,{c:[.6,.62,.62]});b.box('white',-1,.861,-6.5,1.1,.02,.5,{c:[.3,.2,.07]});b.box('metal',-1,.86,-6.88,1.3,.4,.05);col(-1,-6.55,1.3,.8,0,.92);
  b.box('metal',-1.9,2.15,-6.6,3.4,.5,.8,{c:[.6,.6,.6]});b.box('metal',-1.9,2.65,-6.75,.7,.45,.4,{c:[.5,.5,.5]});
  b.box('metal',-8.6,0,-2.4,.72,.85,2,{c:[.8,.82,.82]});b.box('metal',-8.93,.85,-2.4,.06,.35,2);b.box('white',-8.58,.851,-2.4,.5,.01,.9,{c:[.18,.2,.2]});b.cyl('metal',-8.85,.85,-2.4,.02,.02,.4,6);b.box('metal',-8.73,1.23,-2.4,.26,.035,.035);col(-8.6,-2.4,.74,2,0,.9,{surf:1});
  b.box('metal',-8.6,0,-.65,.7,.85,1.1,{c:[.6,.62,.62]});col(-8.6,-.65,.7,1.1,0,.9,{surf:1});for(let i=0;i<8;i++)b.box('metal',-8.6,.85,-1.1+i*.12,.5,.13,.012);
  b.box('metal',2.6,0,-1.6,.75,2,1,{c:[.85,.87,.87]});b.box('metal',2.21,.95,-1.95,.03,.5,.03,{c:[.4,.4,.4]});col(2.6,-1.6,.75,1,0,2);
  for(const y of[.15,.7,1.25,1.8])b.box('shelf',2.68,y,-5.4,.55,.04,2.2);for(const z of[-6.5,-4.3])for(const x of[2.42,2.94])b.box('shelf',x,0,z,.04,2,.04);col(2.68,-5.4,.55,2.2,0,2);
  for(let i=0;i<7;i++)b.box('cardb',2.7,[.19,.74,1.84][i%3],-6.25+i*.27+(i%3)*.1,.34,.28,.3,{fit:1,c:pick([[1,1,1],[.9,.85,.8],[1.05,1,.9]])});
  b.cyl('rubber',-7.8,0,-6.45,.24,.3,.75,9);col(-7.8,-6.45,.55,.55,0,.75);
  // storage
  for(const[x,z,w,d]of[[-5,-11.7,7.4,.5],[-1.35,-9.2,.5,2.6]]){for(const y of[.2,.85,1.5,2.1])b.box('shelf',x,y,z,w,.04,d);for(const sx of[-1,1])for(const sz of[-1,1])b.box('shelf',x+sx*(w/2-.03),0,z+sz*(d/2-.03),.05,2.3,.05);col(x,z,w,d,0,2.2)}
  for(let i=0;i<22;i++){const y=[.24,.89,2.14][i%3];b.box('cardb',-8.4+(i%11)*.6+rnd(.1),y,-11.7,rnd(.3,.46),rnd(.26,.44),.36,{fit:1,c:arr(3,()=>rnd(.75,1.05))})}
  for(let i=0;i<7;i++)b.cyl('white',-1.35,[.24,.89,2.14][i%3],-10.2+i*.33,.11,.11,.24,8,{c:pick([[.6,.2,.15],[.75,.7,.55],[.3,.4,.35]])});
  b.box('cardb',-8.5,0,-9.6,.75,.7,.8,{fit:1});b.box('cardb',-8.45,.7,-9.65,.55,.5,.55,{fit:1,c:[.85,.8,.75],ry:.2});col(-8.5,-9.6,.8,.85,0,1.2);
  // freezer
  for(const x of[-.65,2.65]){for(const y of[.2,.85,1.5])b.box('shelf',x,y,-9.9,.5,.04,3.6,{c:[1,1.1,1.2]});col(x,-9.9,.5,3.6,0,1.8);for(const z of[-11.6,-8.2])b.box('shelf',x,0,z,.4,1.9,.04)}
  for(let i=0;i<12;i++)if(i!==3&&i!==8)b.box('cardb',i%2?-.65:2.65,[.24,.89,1.54][i%3],-11.4+(i>>1)*.55,.36,.3,.42,{fit:1,c:[.75,.85,.95]});
  // hallway
  b.box('white',3.14,1.25,-1.15,.14,.42,.3,{c:[.35,.37,.36]});b.box('white',3.12,1.15,-1.62,.08,.6,.34,{c:[.42,.3,.2]});for(let i=0;i<5;i++)b.box('white',3.17,1.22+i*.1,-1.62,.02,.07,.26,{c:[.85,.8,.65]});
  b.box('wood',3.12,1.65,-4.6,.05,.1,1);b.box('wood',3.12,1.65,-5.9,.05,.1,.9);
  b.box('metal',3.16,1.05,-8.5,.16,.8,.6,{c:[.55,.58,.56]});
  // bathroom
  b.box('white',8.6,0,-1,.55,.4,.4,{c:[.85,.85,.8]});b.box('white',8.85,.4,-1,.2,.4,.45,{c:[.85,.85,.8]});b.cyl('white',8.45,.4,-1,.2,.2,.05,9,{c:[.75,.75,.7]});col(8.6,-1,.6,.5,0,.8);
  b.box('white',8.65,.75,-2.9,.5,.12,.6,{c:[.85,.85,.82]});b.cyl('white',8.7,0,-2.9,.07,.07,.75,6,{c:[.7,.7,.7]});b.box('metal',8.82,.87,-2.9,.06,.14,.04);col(8.65,-2.9,.5,.6,0,.88);
  b.box('locker',8.2,.15,-1.75,1.6,1.85,.04,{fit:1,c:[.75,.7,.65]});col(8.2,-1.75,1.6,.06,.1,2);
  // office
  b.box('wood',7.2,0,-4.75,1.8,.76,.8,{c:[.8,.7,.65]});col(7.2,-4.75,1.8,.8,0,.77,{surf:1});b.box('metal',8.65,0,-7,.55,1.35,.55,{c:[.55,.6,.52]});b.box('metal',8.65,0,-6.4,.55,1.35,.55,{c:[.55,.6,.52]});col(8.65,-6.7,.55,1.2,0,1.35);
  b.box('white',6.7,.76,-4.6,.42,.02,.3,{c:[.8,.78,.65]});b.box('white',7.6,.76,-4.7,.36,.3,.32,{c:[.2,.2,.2]});
  // staff room
  for(let i=0;i<4;i++)b.box('locker',5.6+i*.52+.6,0,-11.66,.5,1.95,.5,{fit:1,c:i%2?[1,1,1]:[.85,.9,.85]});col(7,-11.66,2.1,.5,0,1.95);
  b.box('vinyl',8.55,0,-9.6,.75,.42,1.9,{c:[.6,.75,.6]});b.box('vinyl',8.85,.42,-9.6,.18,.45,1.9,{c:[.6,.75,.6]});col(8.6,-9.6,.8,1.9,0,.7);
  b.box('wood',6.6,0,-8.5,.9,.7,.7);col(6.6,-8.5,.9,.7,0,.72,{surf:1});
  // Employee-of-the-month wall
  const years=['1979','1986','1991','1994','1997'];
  years.forEach((y,i)=>{const t=sign(32,44,'#c8b88c',[[y,12,16,38,'#3a2416']],(g)=>{g.fillStyle='#23201c';g.fillRect(4,4,24,27);if(i<4){g.fillStyle=['#a5846a','#8e6c55','#b0937c','#7c5a45'][i];g.fillRect(11,9,10,13);g.fillStyle='#3c3f48';g.fillRect(8,22,16,9);g.fillStyle='#15110f';g.fillRect(13,14,2,2);g.fillRect(18,14,2,2);g.fillRect(12,18,8,1);g.fillStyle='#0b0b0b';g.fillRect(25-i,5,3,24)}});
    poster(t,4.9,1.75,-3.1-i*.45,-Math.PI/2,.32,.44)});
  poster(sign(96,24,'#c8b88c',[['EMPLOYEE OF THE MONTH',12,48,13,'#3a2416']]),4.9,2.13,-3.98,-Math.PI/2,1.4,.22);

  // --- outside (street)
  b=B.lot;grp='lot';floor('asphalt',-24,24,10,34,.5,-.02);b.quad('concrete',[-24,0,11.4],[48,0,0],[0,0,-1.4],[0,1,0],{s:.5});
  for(let i=-3;i<=3;i++)if(i)b.box('white',i*2.8,-.015,15,.1,.01,3.2,{c:[.7,.7,.62]});b.box('white',0,-.012,24,48,.01,.14,{c:[.7,.6,.25]});
  const car=(x,z,c,r)=>{const P=(dx,dz)=>[x+dx*Math.cos(r)+dz*Math.sin(r),z-dx*Math.sin(r)+dz*Math.cos(r)];b.box('car',x,.3,z,1.7,.55,4.1,{fit:1,c,ry:r});b.box('car',x,.85,z,1.45,.5,2.1,{fit:1,c:c.map(v=>v*.4),ry:r});for(const s of[-1,1])for(const e of[-1,1]){const q=P(s*.75,e*1.3);b.box('rubber',q[0],0,q[1],.22,.58,.58,{ry:r})}for(const s of[-1,1]){const q=P(s*.6,2.06);b.box('white',q[0],.55,q[1],.25,.12,.03,{ry:r,c:[.9,.25,.2]})}col(x,z,1.9,4.2,0,1.4)};
  car(-7,15.2,[.35,.45,.42],0);car(7,15.4,[.5,.42,.3],.05);car(9.8,15,[.3,.15,.14],0);
  b.cyl('metal',-9,0,17.5,.09,.06,5.2,6,{c:[.4,.4,.4]});b.box('metal',-9,5.1,17,.2,.1,1.2,{c:[.4,.4,.4]});b.box('white',-9,5.04,16.5,.25,.07,.5,{c:[2.2,1.6,1]});
  b.cyl('wood',12,0,20,.14,.1,8,6,{c:[.5,.5,.5]});b.box('wood',12,7.2,20,2.2,.12,.12,{c:[.5,.5,.5]});
  for(let i=0;i<26;i++){const x=-24+i*1.95+rnd(.8),h=rnd(4,8);b.cyl('white',x,0,rnd(29,33),rnd(1,1.6),0,h,5,{c:[.05,.08,.07]})}
  b.box('brick',0,H,10,18.3,1.1,.24,{s:.5});b.box('white',0,3.06,10.35,18.4,.12,.75,{c:[.55,.13,.1]});
  W.neon=plane(sign(256,64,null,[["Marlowe's",44,84,30,'#ff5a48','"Yellowtail",cursive'],['DINER',34,212,34,'#9fe8d8']]),6,1.5,{emis:1.6,transparent:true,nofog:.6});put(W.neon,W.g.lot,0,3.85,10.2);
  col(0,18.6,48,.3,0,3,{glass:1});for(const s of[-1,1]){col(s*11.5,14,.3,9,0,3,{glass:1});col(s*10.3,9.95,2.7,.2,0,3,{glass:1})}
  // --- alley
  b=B.alley;grp='alley';floor('asphalt',-1,9,-19,-12,.5,-.02);for(const[x,z,w,d]of[[4,-19,10,.2],[-1,-15.5,.2,7],[9,-15.5,.2,7]]){b.box('brick',x,0,z,w,3.4,d,{s:.5});col(x,z,w,d)}
  b.box('metal',7,0,-17.9,2.3,1.25,1.2,{c:[.25,.4,.3]});b.box('rubber',7,1.25,-18.1,2.35,.05,.85);col(7,-17.9,2.3,1.2,0,1.3);b.box('cardb',.2,0,-18.3,.8,.6,.7,{fit:1});col(.2,-18.3,.8,.7,0,.6);b.box('white',2,3.3,-12.2,.4,.12,.25,{c:[2,1.5,.9]});
  // --- the longer hallway (Act 4 on)
  b=B.longhall;grp='longhall';floor('ktile',3,5,-40,-12,1,0,[.6,.62,.62]);ceil(3,5,-40,-12);wall('z',3,-40,-12,'hwall',null);wall('z',5,-40,-12,null,'hwall');for(let i=0;i<5;i++)b.box('lightp',4,H-.06,-15-i*5,.4,.06,1.3,{fit:1});
  // --- the rooms west of the kitchen that were never built
  b=B.westplug;grp='westplug';wall('z',-9,-5.8,-4.6,'kwall',null);
  b=B.westopen;grp='westopen';b.box('wood',-9,2.2,-5.2,.2,H-2.2,1.2);
  b=B.other;grp='other';floor('ktile',-25,-9,-5.8,-4.6,1,0,[.6,.6,.6]);ceil(-25,-9,-5.8,-4.6);wall('x',-5.8,-25,-9,'hwall',null);wall('x',-4.6,-25,-9,null,'hwall');
  floor('checker',-41,-25,-10,0,.5,0,[.7,.65,.6]);ceil(-41,-25,-10,0,[.6,.55,.5]);wall('x',-10,-41,-25,'dwall',null);wall('x',0,-41,-25,null,'dwall');wall('z',-41,-10,0,'dwall',null);wall('z',-25,-10,0,null,'dwall',[[-5.8,-4.6,2.25]]);
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){const x=-37.5+i*4.4,z=-7.4+j*4.9;table(x,z,0);b.cyl('white',x-.1,.77,z,.13,.13,.015,10,{c:[.8,.78,.7]});b.box('wood',x+.85,.43,z,.42,.04,.42);b.box('wood',x+1.04,.47,z,.04,.5,.42);for(const s of[-1,1])for(const e of[-1,1])b.box('wood',x+.85+s*.18,0,z+e*.18,.04,.43,.04);col(x+.85,z,.42,.42,0,.6)}
  poster(sign(128,64,'#241512',[['YOU ARE HOME',22,64,20,'#c9a37a'],['PLEASE WAIT TO BE SEATED',12,64,46,'#8a6a50']]),-33,2,-9.9,0,2.6,1.2,W.g.other);
  // --- tables that were not there before
  b=B.extra;grp='extra';for(const[x,z]of[[0,6.6],[-2.6,5.6],[2.7,6.3],[-8,5.4],[8.1,5],[-3,7.3]].slice(0,5)){table(x,z,0);W.extra=(W.extra||[]);W.extra.push({x,z})}
  for(const n in B)B[n].build(W.g[n]);
  setGroup('longhall',false);setGroup('other',false);setGroup('westopen',false);setGroup('extra',false);

  // --- windows: glass, and frosted panes for later
  const FT=sign(64,48,null,[],(g,w,h)=>{g.drawImage(TX.fros.image,0,0,64,64);g.fillStyle='rgba(12,13,14,.82)';for(const x of[14,33,50]){const y=16+rnd(8);g.beginPath();g.ellipse(x,y,5,7,0,0,7);g.fill();g.fillRect(x-9,y+7,18,40)}g.globalAlpha=.35;g.drawImage(TX.fros.image,0,0,64,64)});
  for(const x of[-7.4,-4.2,4.2,7.4]){const g=put(plane(TX.glass,2.5,1.5,{transparent:true,opacity:.28,double:true}),0,x,1.72,10);const f=put(plane(FT,2.5,1.5,{emis:.28,double:true}),0,x,1.72,9.97,Math.PI);f.visible=false;W.windows.push({x,g,f});solid(x,10,2.5,.06,.95,2.5,{glass:1})}
  W.open=plane(sign(64,32,'#120808',[['OPEN',28,32,17,'#ff5038']]),.9,.42,{emis:1.5,double:true,nofog:.5});put(W.open,0,2.9+.62,2.15,10.06);
  // --- end of the hall: wall + employee exit, movable
  const EC=W.endcap=new THREE.Group();EC.position.set(0,0,-12);R.scene.add(EC);
  {const q=new Batch();b=q;const save=W.col.length;grp=null;wall('x',0,3,5,'hwall','brick',[[3.45,4.55,2.25,0,'metal']]);q.build(EC);W.endcols=W.col.splice(save);W.endcols.forEach(c=>{c.r0=c.z0;c.r1=c.z1;c.z0-=12;c.z1-=12;W.col.push(c)})
   EC.add(plane(sign(64,24,'#1a2a1c',[['EXIT',22,32,13,'#8fe08a']]),.55,.2,{emis:.8}));EC.children.at(-1).position.set(4,2.5,.1)}

  // --- doors
  door('front',{ax:'x',x:-.7,z:10,w:1.4,h:2.3,t:'gdoor',swing:1,name:'front door',glass:1,double:1});
  door('hall',{ax:'x',x:3.55,z:0,w:.9,h:2.2,t:'door',swing:1,name:'door'});
  door('storage',{ax:'x',x:-5.45,z:-7,w:.9,h:2.15,t:'mdoor',swing:1,name:'storage room'});
  door('freezer',{ax:'x',x:.55,z:-7,w:.9,h:2.15,t:'mdoor',swing:1,name:'freezer'});
  door('bath',{ax:'z',x:5,z:-1.55,w:.9,h:2.15,t:'door',swing:-1,name:'restroom'});
  door('office',{ax:'z',x:5,z:-5.55,w:.9,h:2.15,t:'mdoor',swing:-1,name:'office',locked:'keypad'});
  door('staff',{ax:'z',x:5,z:-9.55,w:.9,h:2.15,t:'mdoor',swing:-1,name:'staff room',locked:'key'});
  door('exit',{ax:'x',x:3.5,z:0,w:1,h:2.2,t:'exitdoor',swing:1,name:'employee exit',parent:EC});
  door('west',{ax:'z',x:-9,z:-4.65,w:1.1,h:2.2,t:'door',swing:1,name:'door'});W.doors.west.g.visible=false;
  put(plane(sign(24,32,'#24282a',[['* * *',11,12,5,'#8fe08a'],['123',11,12,14,'#ddd'],['456',11,12,21,'#ddd'],['789',11,12,28,'#ddd']]),.16,.22,{emis:.25}),W.g.base,4.89,1.3,-5.3,-Math.PI/2);
  for(const[t,z]of[['RESTROOM',-2],['OFFICE',-6],['STAFF',-10]])poster(sign(64,20,'#d5ccb0',[[t,16,32,11,'#2a2018']]),4.9,2.32,z,-Math.PI/2,.6,.18);
  poster(sign(64,20,'#d5ccb0',[['STORAGE',16,32,11,'#2a2018']]),-5,2.35,-6.9,0,.6,.18);poster(sign(64,20,'#cfe0ea',[['FREEZER',16,32,11,'#1c3a5a']]),1,2.35,-6.9,0,.6,.18);

  // --- drawers & cabinets
  const dr=(x,y,z,ry,w,h,d,name,kind='drawer',t)=>drawer({x,y,z,ry,w,h,d,name,kind,t});
  W.dr={k1:dr(1.0,.58,-.83,Math.PI,.7,.24,.5,'drawer'),k2:dr(0,.58,-.83,Math.PI,.7,.24,.5,'drawer'),k3:dr(-1,.58,-.83,Math.PI,.7,.24,.5,'drawer'),
    c1:dr(-3.85,.58,.73,0,.6,.24,.5,'drawer'),c2:dr(-4.55,.58,.73,0,.6,.24,.5,'drawer'),
    b1:dr(8.88,1.3,-2.9,-Math.PI/2,.55,.6,.12,'mirror cabinet','cab','mirror'),
    s1:dr(-8.88,.1,-8.2,Math.PI/2,.85,1.5,.4,'supply cabinet','cab','locker'),
    o1:dr(7.75,.42,-5.16,Math.PI,.5,.24,.5,'desk drawer'),o2:dr(8.37,.95,-6.4,-Math.PI/2,.5,.3,.5,'file drawer'),
    l1:dr(5.95,.0,-11.4,0,.48,1.9,.1,'locker','cab','locker'),l2:dr(6.47+.52,0,-11.4,0,.48,1.9,.1,'locker','cab','locker'),
    p1:dr(0,.2,-.83,Math.PI,.7,.34,.4,'cupboard','cab')};
  // --- chairs that can move
  for(const[t,s]of[[5,-1],[5,1],[6,-1],[6,1]])chair(TABLES[t].x+s*.82,TABLES[t].z,-s*Math.PI/2,t);
  W.extra.forEach(p=>{for(const s of[-1,1])chair(p.x+s*.8,p.z,-s*Math.PI/2,'x')});W.chairs.filter(c=>c.t==='x').forEach(c=>showChair(c,false));
  // --- clocks
  clock(2.6,2.45,.1,0);clock(-7.6,2.35,-.1,Math.PI);clock(3.1,2.3,-2,Math.PI/2);clock(8.9,2.3,-9,-Math.PI/2);clock(7,2.35,-7.9,0);
  // --- live screens
  W.order=tex(cv(128,80,()=>{}));put(plane(W.order,1.5,.9,{emis:.75}),0,-1,2.5,-.14,Math.PI);
  W.order2=put(plane(W.order,.9,.55,{emis:.75}),0,-4.6,1.75,.12);
  W.mon=mk(q=>{q.box('white',0,0,0,.62,.5,.46,{c:[.2,.2,.19]})},0,-4.25,1,.34);W.monS=plane(R.mon.texture,.5,.38,{emis:.6});W.monS.position.set(0,.26,.235);W.mon.add(W.monS);
  W.phone=mk(q=>{q.box('white',0,0,0,.2,.3,.08,{c:[.5,.09,.07]});q.box('white',-.05,.02,.07,.06,.26,.05,{c:[.36,.06,.05]});q.box('white',.05,.1,.045,.07,.1,.01,{c:[.8,.78,.7]})},0,6.6,1.25,.13);
  W.radio=mk(q=>{q.box('wood',0,0,0,.36,.2,.16);q.box('white',-.08,.03,-.082,.15,.13,.01,{c:[.12,.1,.08]});q.box('white',.09,.11,-.082,.12,.05,.01,{c:[1.4,1.1,.5]});q.box('metal',.16,.2,0,.01,.35,.01)},0,1.65,.94,-.5);
  // --- hiding places
  const hide=(name,x,y,z,cx,cy,cz,yaw)=>{const h={name,x,z,cx,cy,cz,yaw};W.hides.push(h);h.ia=interact({p:V3(x,y,z),s:[.55,1.1,.55],label:()=>G.act>=4?'Hide '+name:null,use:()=>P.enterHide(h),low:1})};
  mk(q=>{q.box('locker',0,0,0,.55,2,.5,{fit:1})},0,3.38,0,-10.9,Math.PI/2);solid(3.38,-10.9,.5,.56,0,2);hide('in the broom locker',3.4,1.1,-10.9,3.42,1.55,-10.9,-Math.PI/2);
  hide('in the staff locker',7.76,1,-11.45,7.76,1.55,-11.5,Math.PI);hide('in the stall',8.2,1,-1.5,8.35,1.1,-1.15,Math.PI/2+.5);
  hide('under the desk',6.7,.4,-4.95,6.9,.55,-4.75,Math.PI);hide('behind the crates',-7.9,.7,-10.3,-8.55,.75,-10.45,-Math.PI/2-.35);
  hide('under the prep table',-4.6,.4,-3.5,-4.2,.5,-3.5,Math.PI/2);hide('in the booth',-6.55,.4,8.35,-6.55,.62,9.4,0);
  mk(q=>q.box('white',-4.505,0,-3.5,.02,.85,.8,{c:[.05,.05,.05]}));
  nav.build();
}
function setGroup(n,on){W.g[n].visible=on;for(const c of W.col)if(c.grp===n)c.on=on}

function chair(x,z,ry,t){const g=mk(q=>{q.box('vinyl',0,.43,0,.42,.05,.42);q.box('vinyl',0,.55,-.2,.4,.42,.04);for(const a of[-1,1])for(const e of[-1,1])q.box('metal',a*.18,0,e*.18,.035,e<0?.95:.43,.035,{c:[.6,.6,.6]})},0,x,0,z,ry);
  const c={g,t,c:solid(x,z,.4,.4,0,.6)};W.chairs.push(c);return c}
function moveChair(c,x,z,ry){c.g.position.set(x,0,z);if(ry!==undefined)c.g.rotation.y=ry;Object.assign(c.c,{x0:x-.2,x1:x+.2,z0:z-.2,z1:z+.2})}
function showChair(c,v){c.g.visible=v;c.c.on=v}

function door(id,o){
  const piv=new THREE.Group();piv.position.set(o.x,0,o.z);piv.rotation.y=o.ax==='x'?0:Math.PI/2;(o.parent||R.scene).add(piv);
  const leaf=mk(q=>{if(o.glass){q.box('gdoor',o.w/2,0,0,o.w,o.h,.05,{fit:1})}else q.box(o.t,o.w/2,0,0,o.w,o.h,.05,{fit:1,s:1})},piv,0,0,0,0);
  if(o.glass){const p=plane(TX.glass,o.w-.2,o.h-.3,{transparent:true,opacity:.25,double:true});p.position.set(o.w/2,o.h/2,0);leaf.add(p)}
  const horiz=o.ax==='x',cx=horiz?o.x+o.w/2:o.x,cz=horiz?o.z:o.z-o.w/2;
  const d=W.doors[id]={id,g:piv,leaf,...o,cx,cz,base:piv.rotation.y,ang:0,open:false,col:solid(cx,cz,horiz?o.w:.12,horiz?.12:o.w,0,o.h,{door:id,glass:o.glass})};
  d.ia=interact({p:V3(cx,1.1,cz),s:[horiz?o.w*.9:.2,2,horiz?.2:o.w*.9],label:()=>G.doorLabel(d),use:()=>G.useDoor(d)});return d}
function swingDoor(d,open,quiet,slow){if(d.open===open)return;d.open=open;d.slow=slow;if(!open)d.col.on=true;if(!quiet)AU.sfx(open?'door':'doorclose',d.cx,1.2,d.cz,slow?.5:.8)}
function updateDoors(dt){for(const k in W.doors){const d=W.doors[k],T=d.open?1.65*d.swing:0;const dd=T-d.ang;if(Math.abs(dd)>.001){const sp=(d.slow?.35:3.2)*dt;d.ang+=clamp(dd,-sp,sp);d.g.rotation.y=d.base+d.ang}
  if(d.open)d.col.on=Math.abs(d.ang)<.5;
  const zoff=d.parent?d.parent.position.z:0,a=d.g.rotation.y,x=d.x+Math.cos(a)*d.w/2,z=d.z+zoff-Math.sin(a)*d.w/2;
  d.ia.p.set(x,1.1,z);const big=Math.abs(Math.cos(a))>.7;d.ia.s[0]=big?d.w*.9:.25;d.ia.s[2]=big?.25:d.w*.9;
  if(d.parent){d.cz=zoff;d.col.z0=zoff-.06;d.col.z1=zoff+.06}}}

function drawer(o){
  const g=new THREE.Group();g.position.set(o.x,o.y,o.z);g.rotation.y=o.ry;R.scene.add(g);const m=new THREE.Group();g.add(m);const cab=o.kind==='cab';
  if(cab){m.position.x=-o.w/2;if(o.t==='mirror')mk(q=>q.box('white',o.w/2,0,0,o.w,o.h,.04,{c:[.42,.5,.52]}),m);else mk(q=>q.box(o.t||'drawer',o.w/2,0,0,o.w,o.h,.03,{fit:1}),m);
    mk(q=>q.box('white',0,.005,-.02,o.w-.02,o.h-.01,.01,{c:[.07,.07,.07]}),g)}
  else mk(q=>{q.box('drawer',0,0,0,o.w,o.h,.03,{fit:1});q.box('white',0,.02,-o.d/2,o.w-.06,.02,o.d,{c:[.25,.25,.25]});for(const s of[-1,1])q.box('metal',s*(o.w/2-.04),.02,-o.d/2,.02,o.h*.6,o.d)},m);
  const D={...o,g,m,open:false,k:0,item:null,cab};W.drawers.push(D);
  const fx=Math.sin(o.ry),fz=Math.cos(o.ry);
  D.ia=interact({p:V3(o.x+fx*.05,o.y+o.h/2,o.z+fz*.05),s:[Math.abs(fz)>.5?o.w:.18,o.h,Math.abs(fz)>.5?.18:o.w],label:()=>!D.open?'Open '+o.name:D.item?'Take '+D.item.name:'Close '+o.name,
    use(){if(!D.open){D.open=true;AU.sfx('drawer',o.x,o.y,o.z,.6);G.noise(o.x,o.z,3.2);if(!D.item&&G.act>=4)UI.sub('','Empty.',1.2)}else if(D.item){const it=D.item;D.setItem(null);it.take()}else{D.open=false;AU.sfx('drawer',o.x,o.y,o.z,.5)}}});
  D.setItem=it=>{if(D.im){g.remove(D.im);m.remove(D.im);D.im=null}D.item=it;if(it){D.im=it.mesh();if(cab){D.im.position.set(0,Math.min(o.h*.45,.9),.02);g.add(D.im)}else{D.im.position.set(0,.05,-.14);m.add(D.im)}}};
  return D}
function updateDrawers(dt){for(const D of W.drawers){const t=D.open?1:0;if(Math.abs(D.k-t)<.002)continue;D.k+=clamp(t-D.k,-dt*3.5,dt*3.5);if(D.cab)D.m.rotation.y=-D.k*1.9;else D.m.position.z=D.k*.34}}

function clock(x,y,z,ry){const c=cv(32,32,()=>{}),t=tex(c),m=put(plane(t,.42,.42,{emis:.18}),0,x,y,z,ry);W.clocks.push({c,t,m,off:0,x,z})}
function drawClocks(min){for(const k of W.clocks){const g=k.c.getContext('2d'),M=min+k.off;g.clearRect(0,0,32,32);g.fillStyle='#2a211a';g.beginPath();g.arc(16,16,16,0,7);g.fill();g.fillStyle='#d9d2ba';g.beginPath();g.arc(16,16,13.5,0,7);g.fill();g.fillStyle='#332';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillRect(15.5+Math.sin(a)*11.5,15.5-Math.cos(a)*11.5,1.4,1.4)}
  g.strokeStyle='#1a1410';for(const[a,l,w]of[[M/60/12*6.2832,6.5,2],[M/60*6.2832,10,1.2]]){g.lineWidth=w;g.beginPath();g.moveTo(16,16);g.lineTo(16+Math.sin(a)*l,16-Math.cos(a)*l);g.stroke()}k.t.needsUpdate=true}}

// ===== Sight lines and navigation =====
function rayBox(o,d,b,max){let t0=0,t1=max;for(const[k,lo,hi]of[['x',b.x0,b.x1],['y',b.y0,b.y1],['z',b.z0,b.z1]]){const D=d[k];if(Math.abs(D)<1e-6){if(o[k]<lo||o[k]>hi)return-1;continue}let a=(lo-o[k])/D,c=(hi-o[k])/D;if(a>c)[a,c]=[c,a];if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1)return-1}return t0}
function rayWorld(o,d,max,pred){let best=max,hit=null;for(const c of W.col){if(!c.on||(pred&&!pred(c)))continue;const t=rayBox(o,d,c,best);if(t>=0&&t<best&&t>.0001){best=t;hit=c}}return{t:best,c:hit}}
const _d=V3();
function los(a,b){_d.subVectors(b,a);const l=_d.length();_d.divideScalar(l);return!rayWorld(a,_d,l-.05,c=>!c.glass).c}
function collide(p,r,top=1.6,step=.32){for(let k=0;k<2;k++)for(const c of W.col){if(!c.on||c.y1<step||c.y0>top)continue;const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d=dx*dx+dz*dz;if(d>=r*r)continue;
  if(d>1e-8){const q=Math.sqrt(d);p.x=nx+dx/q*r;p.z=nz+dz/q*r}else{const a=[p.x-c.x0+r,c.x1-p.x+r,p.z-c.z0+r,c.z1-p.z+r],i=a.indexOf(Math.min(...a));if(i===0)p.x=c.x0-r;else if(i===1)p.x=c.x1+r;else if(i===2)p.z=c.z0-r;else p.z=c.z1+r}}}
const nav={c:.4,x0:-42,z0:-41,w:132,h:152,
  build(){const N=this;N.g=new Uint8Array(N.w*N.h).fill(1);const r=.2;
    for(const c of W.col){if(!c.on&&!c.door)continue;if(c.y1<.32||c.y0>1.4)continue;if(c.door&&!W.doors[c.door]?.locked&&!(c.door==='west'))continue;if(c.door==='west')continue;
      const a=Math.max(0,Math.ceil((c.x0-r-N.x0)/N.c-.5)),b=Math.min(N.w-1,Math.floor((c.x1+r-N.x0)/N.c-.5)),d=Math.max(0,Math.ceil((c.z0-r-N.z0)/N.c-.5)),e=Math.min(N.h-1,Math.floor((c.z1+r-N.z0)/N.c-.5));
      for(let z=d;z<=e;z++)for(let x=a;x<=b;x++)N.g[z*N.w+x]=0}},
  cell(x,z){return[clamp(Math.floor((x-this.x0)/this.c),0,this.w-1),clamp(Math.floor((z-this.z0)/this.c),0,this.h-1)]},
  near(x,z){const[a,b]=this.cell(x,z);for(let r=0;r<6;r++){let best=-1,bd=99;for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const X=a+i,Z=b+j;if(X<0||Z<0||X>=this.w||Z>=this.h||!this.g[Z*this.w+X])continue;const d=i*i+j*j;if(d<bd){bd=d;best=Z*this.w+X}}if(best>=0)return best}return-1},
  path(x,z,tx,tz){const N=this,s=N.near(x,z),e=N.near(tx,tz);if(s<0||e<0)return null;const w=N.w,ex=e%w,ez=e/w|0,gs=new Float32Array(N.g.length).fill(1e9),fr=new Int32Array(N.g.length).fill(-1),hp=[];
    const push=(i,f)=>{hp.push([f,i]);let k=hp.length-1;while(k){const q=(k-1)>>1;if(hp[q][0]<=hp[k][0])break;[hp[q],hp[k]]=[hp[k],hp[q]];k=q}},pop=()=>{const r=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let k=0;for(;;){let m=k;const a=k*2+1,b=a+1;if(a<hp.length&&hp[a][0]<hp[m][0])m=a;if(b<hp.length&&hp[b][0]<hp[m][0])m=b;if(m===k)break;[hp[m],hp[k]]=[hp[k],hp[m]];k=m}}return r[1]};
    gs[s]=0;push(s,0);let n=0;while(hp.length&&n++<20000){const c=pop();if(c===e)break;const cx=c%w,cz=c/w|0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(!i&&!j)continue;const X=cx+i,Z=cz+j;if(X<0||Z<0||X>=w||Z>=N.h)continue;const q=Z*w+X;if(!N.g[q]||(i&&j&&(!N.g[cz*w+X]||!N.g[Z*w+cx])))continue;const g=gs[c]+(i&&j?1.414:1);if(g<gs[q]){gs[q]=g;fr[q]=c;push(q,g+Math.hypot(X-ex,Z-ez))}}}
    if(fr[e]<0&&e!==s)return null;const out=[];for(let c=e;c>=0&&c!==s;c=fr[c])out.push({x:N.x0+(c%w+.5)*N.c,z:N.z0+((c/w|0)+.5)*N.c});return out.reverse()}
};
