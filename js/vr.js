// ===== VR: WebXR session, arm-swing locomotion, tracked hands, in-world panels =====
// You have no legs. Slap or push any surface and your body goes the other way; let go while moving and you fly.
Object.assign(VR,{eye:V3(0,1.05,15),yaw:0,vel:V3(),len:1.05,h0:0,hl:V3(),hq:new THREE.Quaternion(),hy:0,hp:0,ground:true,tall:false,tk:0,fresh:true,cy:null,blink:0,hist:[],
  hands:['left','right'].map(side=>({side,ok:false,g:V3(),r:V3(),gq:new THREE.Quaternion(),rq:new THREE.Quaternion(),pos:V3(),last:V3(),n:V3(0,1,0),hit:false,cd:0,b:[],pb:[],ax:0,pax:0,v:V3(),src:null})),
  main(){return this.hands[SET.lefty?0:1]},off(){return this.hands[SET.lefty?1:0]}});
const HR=.05,BR=.2,STEP=.3,TOP=2.95,_y=V3(0,1,0),yq=new THREE.Quaternion();
const rotY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a),x=v.x;v.x=x*c+v.z*s;v.z=-x*s+v.z*c;return v};
const indoors=(x,z)=>!['lot','alley','out'].includes(roomAt(x,z));

// Swept sphere against every collider, the floor and the ceiling. Starting inside a surface only blocks movement further in.
function sweep(p,d){
  let best=1,hit=false;const n=V3(),K=['x','y','z'];
  if(d.y<0){const t=p.y<=HR?0:(HR-p.y)/d.y;if(t>=0&&t<best){best=t;hit=true;n.set(0,1,0)}}
  if(d.y>0&&indoors(p.x,p.z)){const y=H-HR,t=p.y>=y?0:(y-p.y)/d.y;if(t<best){best=t;hit=true;n.set(0,-1,0)}}
  for(const c of W.col){if(!c.on)continue;let t0=-1e9,t1=1e9,ax=null,sg=0,miss=false;
    for(const k of K){const lo=c[k+'0']-HR,hi=c[k+'1']+HR,D=d[k];if(Math.abs(D)<1e-9){if(p[k]<=lo||p[k]>=hi){miss=true;break}continue}
      let a=(lo-p[k])/D,b=(hi-p[k])/D,s=-1;if(a>b){[a,b]=[b,a];s=1}if(a>t0){t0=a;ax=k;sg=s}if(b<t1)t1=b;if(t0>=t1||t1<=0||t0>=best){miss=true;break}}
    if(miss||!ax)continue;
    if(t0<0){let m=1e9;for(const k of K){const a=p[k]-c[k+'0']+HR,b=c[k+'1']+HR-p[k];if(a<m){m=a;ax=k;sg=-1}if(b<m){m=b;ax=k;sg=1}}if(d[ax]*sg>=0)continue;t0=0}
    best=t0;hit=true;n.set(0,0,0);n[ax]=sg}
  return{t:best,hit,n}}

// The body is a column from the eyes down. It pushes out of furniture sideways and rests on whatever is under it.
function bodyMove(m,dt){const l=m.length(),N=Math.max(1,Math.ceil(l/.1)),e=VR.eye;VR.ground=false;
  for(let i=0;i<N;i++){e.addScaledVector(m,1/N);if(e.y>TOP){e.y=TOP;if(VR.vel.y>0)VR.vel.y=0}
    let g=0;for(let k=0;k<2;k++)for(const c of W.col){if(!c.on)continue;const feet=e.y-VR.len,top=c.y1>1.9?99:c.y1;if(c.y0>=e.y+.12)continue;
      const nx=clamp(e.x,c.x0,c.x1),nz=clamp(e.z,c.z0,c.z1),dx=e.x-nx,dz=e.z-nz,d=dx*dx+dz*dz;
      if(top<=feet+STEP){if(d<.0144)g=Math.max(g,top);continue}
      if(d>=BR*BR)continue;
      if(d>1e-8){const q=Math.sqrt(d);e.x=nx+dx/q*BR;e.z=nz+dz/q*BR}else{const a=[e.x-c.x0,c.x1-e.x,e.z-c.z0,c.z1-e.z],j=a.indexOf(Math.min(...a));if(j===0)e.x=c.x0-BR;else if(j===1)e.x=c.x1+BR;else if(j===2)e.z=c.z0-BR;else e.z=c.z1+BR}}
    const f=e.y-VR.len;if(f<=g+.001){e.y=g>0&&g-f>.02?Math.min(g+VR.len,e.y+3*dt/N+Math.max(0,-m.y/N)):g+VR.len;if(VR.vel.y<0)VR.vel.y=0;VR.ground=true}}}

// Where a controller is in the world, measured from the eyes so that turning and arm length stay simple.
const handOff=(h,out=V3())=>rotY(out.copy(h.g).sub(VR.hl).multiplyScalar(SET.arm),VR.yaw);
const resetHands=()=>{for(const h of VR.hands){const o=handOff(h),s=sweep(VR.eye,o);h.last.copy(VR.eye).addScaledVector(o,Math.max(0,s.t-.01));h.pos.copy(h.last);h.hit=false}VR.hist.length=0};
VR.place=function(x,z,yaw,y=0){this.eye.set(x,y+this.len,z);this.yaw=yaw-this.hy;this.vel.set(0,0,0);this.sx=x;this.sz=z;resetHands()};

function locomote(dt,dh){const e0=VR.eye.clone(),v=VR.vel;v.y-=9.8*dt;
  const base=e0.clone().add(dh).addScaledVector(v,dt),disp=V3();let n=0;
  for(const h of VR.hands){h.cd-=dt;if(!h.ok){h.hit=false;continue}
    const tg=base.clone().add(handOff(h)),d=tg.clone().sub(h.last);if(h.hit)d.addScaledVector(h.n,-.004);
    const s=sweep(h.last,d);h.was=h.hit;h.hit=s.hit;if(!s.hit)continue;
    h.n.copy(s.n);if(!h.was){h.last.addScaledVector(d,Math.max(0,s.t-.001));slap(h,(d.length()*.4+Math.abs(d.dot(s.n))*.6)/dt)}
    disp.add(h.last).sub(tg);n++}
  if(n)disp.divideScalar(n);
  bodyMove(base.sub(e0).add(disp),dt);
  for(const h of VR.hands){if(!h.ok)continue;const tg=VR.eye.clone().add(handOff(h));
    if(h.hit){const r=tg.clone().sub(h.last),t=r.clone().addScaledVector(h.n,-r.dot(h.n));if(t.length()>.02){t.multiplyScalar(.5);const s=sweep(h.last,t);h.last.addScaledVector(t,Math.max(0,s.t-.001))}
      if(tg.distanceTo(h.last)>.55){const o=tg.clone().sub(VR.eye);if(!sweep(VR.eye,o).hit){h.last.copy(tg);h.hit=false}}}
    else{const d=tg.clone().sub(h.last),s=sweep(h.last,d);h.last.addScaledVector(d,s.hit?Math.max(0,s.t-.001):1);if(s.hit){h.hit=true;h.n.copy(s.n);slap(h,(d.length()*.4+Math.abs(d.dot(s.n))*.6)/dt)}else if(tg.distanceTo(h.last)>.55)h.last.copy(tg)}
    h.pos.copy(h.last)}
  // launch speed is how fast your hands have been throwing you, not how fast your real head moves
  VR.hist.push(VR.eye.clone().sub(e0).sub(dh).divideScalar(dt));if(VR.hist.length>7)VR.hist.shift();
  if(n){const a=V3();VR.hist.forEach(q=>a.add(q));a.divideScalar(7);const l=a.length();if(l>.4)v.copy(a).multiplyScalar(Math.min(1.15,5.4/l));else v.set(0,0,0)}
  else if(VR.ground){const f=Math.exp(-5*dt);v.x*=f;v.z*=f}
}
function slap(h,sp){if(h.cd>0)return;h.cd=.13;sp=clamp(sp,0,7);if(sp<.25)return;const out=!indoors(h.last.x,h.last.z);
  AU.sfx(out&&h.n.y>.5?'gravel':'step',h.last.x,h.last.y,h.last.z,clamp(sp*.2,.08,.9));if(G.play)G.noise(h.last.x,h.last.z,clamp(sp*2.1,.6,10));buzz(h,clamp(sp*.16,.1,.9),40)}
const buzz=(h,k,ms)=>{try{h.src?.gamepad?.hapticActuators?.[0]?.pulse?.(k,ms)?.catch?.(()=>{})}catch(e){}};

// ----- tracking -----
const _e=new THREE.Euler(0,0,0,'YXZ');
function readPose(frame){const rs=R.gl.xr.getReferenceSpace(),vp=rs&&frame.getViewerPose(rs);if(!vp)return null;
  const p=vp.transform.position,o=vp.transform.orientation,old=VR.hl.clone();VR.hl.set(p.x,p.y,p.z);VR.hq.set(o.x,o.y,o.z,o.w);_e.setFromQuaternion(VR.hq);VR.hy=_e.y;VR.hp=_e.x;
  for(const h of VR.hands){h.ok=false;h.pb=h.b;h.b=[];h.pax=h.ax;h.ax=0}
  for(const s of frame.session.inputSources){const h=VR.hands.find(q=>q.side===s.handedness);if(!h||!s.gripSpace)continue;const g=frame.getPose(s.gripSpace,rs),r=frame.getPose(s.targetRaySpace,rs);if(!g||!r)continue;
    const a=g.transform,b=r.transform;h.g.copy(a.position);h.gq.copy(a.orientation);h.r.copy(b.position);h.rq.copy(b.orientation);h.ok=true;h.src=s;
    const gp=s.gamepad;if(gp){h.b=gp.buttons.map(q=>q.pressed||q.value>.55);h.ax=gp.axes[2]??gp.axes[0]??0}}
  if(VR.fresh){VR.h0=VR.hl.y;old.copy(VR.hl);VR.fresh=false}
  const d=VR.hl.clone().sub(old);if(d.length()>.6)d.set(0,0,0);return rotY(d,VR.yaw)}
const down=(h,i)=>h.ok&&h.b[i]&&!h.pb[i];
const aimRay=h=>({o:h.pos.clone().add(rotY(h.r.clone().sub(h.g),VR.yaw)),d:rotY(V3(0,0,-1).applyQuaternion(h.rq),VR.yaw).normalize()});
function turn(a){VR.yaw+=a;resetHands()}

// ----- what the flat game sees: a player standing where your head is -----
function toGame(){P.yaw=VR.yaw+VR.hy;P.pitch=VR.hp;P.eyeY=VR.eye.y;P.crouch=VR.len<.8;if(!P.hidden){P.pos.set(VR.eye.x,0,VR.eye.z)}VR.gx=P.pos.x;VR.gz=P.pos.z;VR.gy=P.yaw;camPose()}
function camPose(){const c=R.cam;c.position.copy(VR.eye);c.quaternion.copy(yq.setFromAxisAngle(_y,VR.yaw)).multiply(VR.hq);c.updateMatrixWorld()}
// the game moved the player (doors that lead elsewhere, checkpoints, lockers): follow it
const flatLoad=G.load;G.load=function(d){flatLoad.call(this,d);VR.moved=true};
function fromGame(){if(G.cine)return;const h=P.hidden;if(VR.moved){VR.moved=false;VR.hid=null;VR.tall=false;VR.blink=1;VR.place(P.pos.x,P.pos.z,P.yaw);toGame();return}
  if(h!==VR.hid){VR.hid=h;VR.blink=1;if(h){VR.eye.set(h.cx,h.cy,h.cz);VR.yaw=h.yaw-VR.hy;VR.vel.set(0,0,0);resetHands();toGame();return}VR.place(P.pos.x,P.pos.z,P.yaw);toGame();return}
  if(h)return;const m=Math.hypot(P.pos.x-VR.gx,P.pos.z-VR.gz)>1e-4,t=Math.abs(angDiff(P.yaw,VR.gy))>1e-4;if(m||(t&&!P.locked)){VR.blink=1;VR.place(P.pos.x,P.pos.z,P.yaw);toGame()}}
const flatUpdate=P.update;
P.update=function(dt){if(!VR.on)return flatUpdate.call(this,dt);const sp=Math.hypot(VR.vel.x,VR.vel.z);this.moving=!this.hidden&&sp>.4;this.running=this.moving&&sp>3.4;camPose();const f=VR.off(),a=aimRay(f);this.light(dt,f.ok?a.o:VR.eye,f.ok?a.d:null)};
P.aimO=()=>VR.on&&VR.main().ok?aimRay(VR.main()).o:P.eye();
P.aimD=()=>VR.on&&VR.main().ok?aimRay(VR.main()).d:P.dir();

function dropHeld(){const h=VR.main(),it=P.held;if(!it||P.locked||P.hidden)return;const v=h.v.clone(),n=loose.length;G.drop();const L=loose[loose.length-1];if(loose.length>n&&L){const s=sweep(VR.eye,h.pos.clone().sub(VR.eye));L.m.position.copy(VR.eye).lerp(h.pos,Math.max(0,s.hit?s.t-.1:1));L.ia.p.copy(L.m.position);v.clampLength(0,7);L.v=V3(v.x,v.y+.2,v.z)}buzz(h,.3,30)}
function buttons(){const m=VR.main(),o=VR.off(),any=(i)=>down(m,i)||down(o,i);
  for(const h of[m,o])if(Math.abs(h.ax)>.65&&Math.abs(h.pax)<=.65){if(R.cctv)G.camSwitch(Math.sign(h.ax));else if(!G.cine)turn(-Math.sign(h.ax)*SET.turn*Math.PI/180)}
  if(down(o,5)){VR.h0=VR.hl.y;UI.toast('Height reset.')}
  if(PN.id){if(down(m,0))PN.click();if(down(m,5)&&UI.modal)UI.close();IN.use=false;return}
  if(R.cctv){if(down(m,0))G.camSwitch(1);if(down(m,1)||down(m,5))G.closeCCTV();return}
  if(!G.play||G.cine){IN.use=false;return}
  if(down(m,0)){IN.press=true;buzz(m,.2,20)}IN.use=!!m.b[0];
  if(down(m,1))dropHeld();if(down(o,0))P.toggleFlash();if(down(o,4))VR.tall=!VR.tall;if(down(m,4))UI.inv();if(down(m,5))UI.open('pause')}

// ----- panels: the page's own menus, redrawn on canvases in the world -----
const flatMat=t=>new THREE.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
function board(w,order){const c=document.createElement('canvas');c.width=c.height=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),flatMat(new THREE.CanvasTexture(c)));m.renderOrder=order;m.visible=false;m.frustumCulled=false;
  return{m,c,g:c.getContext('2d'),w,key:null,size(W2,H2){if(c.width!==W2||c.height!==H2){c.width=W2;c.height=H2;m.material.map.dispose();m.material.map=new THREE.CanvasTexture(c);m.material.map.generateMipmaps=false;m.material.map.minFilter=THREE.LinearFilter}m.scale.set(w,w*H2/W2,1)},done(){m.material.map.needsUpdate=true}}}
const VT='"VT323",monospace',FELL='"IM Fell English SC",Georgia,serif';
function wrap(g,t,w){const out=[];for(const para of String(t).split('\n')){let l='';for(const q of para.split(' ')){if(l&&g.measureText(l+' '+q).width>w){out.push(l);l=q}else l=l?l+' '+q:q}out.push(l)}return out}
const PN={id:null,hits:[],hov:-1,
  el(){if(UI.modal)return $(UI.modal);for(const i of['over','end','off','menu'])if(!$(i).hidden)return $(i);return null},
  scan(root){const out=[],txt=e=>e.textContent.trim();const walk=(e,cols)=>{for(const n of e.children){if(n.hidden||n.dataset.flat!==undefined||n.dataset.a==="full"||n.dataset.a==="vr")continue;const T=n.tagName;
      if(T==='BUTTON')out.push({k:'b',t:n.id==='mSet'?txt(n):[...n.childNodes].map(q=>q.textContent.trim()).filter(Boolean).join('  '),el:n,dis:n.disabled,sel:n.classList.contains('sel'),cols});
      else if(T==='LABEL'){const q=n.querySelector('input,select'),v=q.type==='checkbox'?(q.checked?'ON':'OFF'):q.tagName==='SELECT'?q.options[q.selectedIndex].text:(+q.value).toFixed(2);out.push({k:'c',t:[...n.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join('').trim(),v,el:q})}
      else if(T==='CANVAS')out.push({k:'i',el:n,t:''});else if(/^H[12]$/.test(T)){if(txt(n))out.push({k:'h',t:txt(n)})}
      else if(n.className==='it'){const b=n.querySelector('button');out.push({k:b?'r':'p',t:txt(n.querySelector('span')),v:b&&txt(b),el:b})}
      else if(['P','SMALL','OUTPUT','SPAN'].includes(T)){if(txt(n))out.push({k:T==='OUTPUT'?'o':'p',t:txt(n),dim:n.classList.contains('dim')})}
      else walk(n,['keys','slots','fz'].includes(n.id)?3:1)}};walk(root,1);return out},
  update(dt){const e=this.el();if(!e){this.id=null;B1.m.visible=false;return}
    const it=e.id==='controls'?VRHELP.map(([a,b])=>({k:'p',t:a+':  '+b})).concat([{k:'b',t:'Back',el:e.querySelector('button'),cols:1}]):this.scan(e);if(e.id==='controls')it.unshift({k:'h',t:'Controls'});if(e.id==='menu'||e.id==='pause')it.push({k:'b',t:'Leave VR',el:$('vrExit'),cols:1});
    if(this.id!==e.id){this.id=e.id;this.hov=-1;const y=VR.yaw+VR.hy;B1.m.position.set(VR.eye.x-Math.sin(y)*1.25,Math.max(.75,VR.eye.y),VR.eye.z-Math.cos(y)*1.25);B1.m.rotation.set(0,y,0)}
    B1.m.visible=true;B1.m.updateMatrixWorld();
    const r=aimRay(VR.main()),inv=B1.m.matrixWorld.clone().invert(),q=r.o.clone().add(r.d).applyMatrix4(inv),o=r.o.applyMatrix4(inv);q.sub(o);let hv=-1;this.dist=0;
    if(q.z<0){const t=-o.z/q.z,x=(o.x+q.x*t+.5)*B1.c.width,yy=(.5-o.y-q.y*t)*B1.c.height;if(x>=0&&yy>=0&&x<=B1.c.width&&yy<=B1.c.height){this.dist=t;this.px=x;hv=this.hits.findIndex(h=>x>=h.x&&x<=h.x+h.w&&yy>=h.y&&yy<=h.y+h.h)}}
    if(hv!==this.hov){this.hov=hv;if(hv>=0)buzz(VR.main(),.1,10)}
    const key=e.id+JSON.stringify(it.map(i=>[i.k,i.t,i.v,i.dis,i.sel]))+hv;if(key!==B1.key){B1.key=key;this.draw(it,e.classList.contains('paper'))}},
  draw(it,paper){const W2=640,P2=34,g=B1.g,w=W2-P2*2;let H2=0;this.hits=[];
    for(const pass of[0,1]){let y=P2,col=0,rowH=0,hi=0;const flush=()=>{if(col){y+=rowH;col=0}};const tx=(t,f,c,lh,x=P2,mw=w)=>{g.font=f;for(const l of wrap(g,t,mw)){if(pass){g.fillStyle=c;g.fillText(l,x,y)}y+=lh}};
      if(pass){B1.size(W2,H2);g.fillStyle=paper?'#e3d9bb':'#0d0b0a';g.fillRect(0,0,W2,H2);if(!paper){g.fillStyle='#ff5a48';g.fillRect(0,0,W2,5)}g.textBaseline='top'}
      const ink=paper?'#241a12':'#ece3c8',box=(i,x,yy,bw,bh,t,dis,sel)=>{if(!pass)return;const n=this.hits.length;if(!dis)this.hits.push({x,y:yy,w:bw,h:bh,i});const on=!dis&&this.hov===n;g.fillStyle=on?'#ff5a48':sel?'#5a2a22':paper?'#cfc3a0':'#241d1a';g.fillRect(x,yy,bw,bh);g.fillStyle=on?'#120807':dis?'#6b6455':ink;g.font='34px '+VT;let s=t;while(s.length>3&&g.measureText(s).width>bw-24)s=s.slice(0,-1);g.fillText(s,x+12,yy+(bh-34)/2)};
      for(const i of it){if(i.k!=='b'||i.cols!==3)flush();
        if(i.k==='h'){tx(i.t,'50px '+FELL,paper?'#8a2119':'#ff5a48',54);y+=6}else if(i.k==='i'){if(pass)g.drawImage(i.el,P2,y,w,w/3);y+=w/3+10}else if(i.k==='p'){tx(i.t,'31px '+VT,i.dim?'#a2987f':ink,32);y+=10}else if(i.k==='o'){tx(i.t,'56px '+VT,'#9fe8d8',62)}
        else if(i.k==='b'){if(i.cols===3){const bw=(w-16)/3;rowH=74;box(i,P2+col*(bw+8),y,bw,66,i.t,i.dis,i.sel);if(++col===3)flush()}else{box(i,P2,y,w,54,i.t,i.dis,i.sel);y+=62}}
        else if(i.k==='c'){const rg=i.el.type==='range';if(pass){g.font='31px '+VT;g.fillStyle=ink;g.fillText(i.t,P2,y+11)}box(i,P2+w-220,y,220,50,rg?'-   '+i.v+'   +':i.v);y+=58}
        else if(i.k==='r'){if(pass){g.font='31px '+VT;g.fillStyle=ink;g.fillText(i.t,P2,y+11,w-170)}box(i,P2+w-150,y,150,50,i.v);y+=58}}
      flush();H2=Math.ceil(y+P2-10)}
    B1.done()},
  click(){const h=this.hits[this.hov];if(!h)return;const e=h.i.el;buzz(VR.main(),.5,30);if(e.type==='range'){const a=+e.min,b=+e.max,s=+e.step,j=Math.max(s,Math.round((b-a)/12/s)*s);e.value=clamp(+e.value+(this.px<h.x+h.w/2?-j:j),a,b);e.oninput()}else if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.oninput()}else e.click()}};
const vrText=t=>t.replace(/Press F\b/g,'Pull your other trigger').replace(/Use the light button/g,'Pull your other trigger').replace(/\b(Hold|hold) E\b/g,'$1 the trigger').replace(/\bpress E\b/gi,'pull the trigger');
let B1,B2,B3,B4,vs,hm=[],laser,torch;
function textBoard(dt){const L=[],a=(t,f,c,h)=>t&&L.push([vrText(t),f,c,h]);
  if(!$('title').hidden){a($('title').children[0].textContent,'34px '+VT,'#ff5a48',36);a($('title').children[1].textContent,'56px '+FELL,'#ece3c8',60)}
  if(!$('notify').hidden){a($('notify').children[0].textContent,'32px '+VT,'#ff5a48',34);a($('notify').children[1].textContent,'46px '+FELL,'#ece3c8',50)}
  if(!$('hud').hidden&&!$('prompt').hidden){const i=$('prompt').className==='i';a($('ptext').lastChild?.textContent,'40px '+VT,i?'#a2987f':'#9fe8d8',42)}
  const k=HOLD?Math.round(100*(HOLD.k?HOLD.k():Math.min(1,HOLD.q/(HOLD.t||1)))/4)*4:-1;if(k>=0)L.push(['',null,k,22]);
  a($('sub').textContent&&[...$('sub').childNodes].map(n=>n.textContent).join('  '),'38px '+VT,'#ece3c8',40);if($('toast').className==='on')a($('toast').textContent,'36px '+VT,'#ffd27a',38);
  const key=JSON.stringify(L);if(key!==B2.key){B2.key=key;B2.m.visible=!!L.length;if(L.length){const W2=900;B2.size(W2,330);const g=B2.g;g.clearRect(0,0,W2,330);g.textBaseline='top';g.textAlign='center';g.lineJoin='round';let y=4;for(const[t,f,c,h]of L){if(!f){g.fillStyle='#000';g.fillRect(300,y+2,300,16);g.fillStyle='#9fe8d8';g.fillRect(302,y+4,296*c/100,12);y+=h;continue}g.font=f;for(const l of wrap(g,t,W2-30)){g.strokeStyle='#000';g.lineWidth=8;g.strokeText(l,W2/2,y);g.fillStyle=c;g.fillText(l,W2/2,y);y+=h}y+=6}B2.done()}}
  const y=VR.yaw+VR.hy;VR.ty=VR.ty===undefined?y:VR.ty+angDiff(y,VR.ty)*Math.min(1,dt*5);B2.m.position.set(VR.eye.x-Math.sin(VR.ty)*1.4,VR.eye.y-.42,VR.eye.z-Math.cos(VR.ty)*1.4);B2.m.rotation.set(-.22,VR.ty,0,'YXZ')}
function wristBoard(){const h=VR.off(),to=h.pos.clone().sub(VR.eye).normalize(),f=V3(0,0,-1).applyQuaternion(R.cam.quaternion),on=G.play&&!PN.id&&!R.cctv&&!G.cine&&h.ok&&to.dot(f)>.84&&h.pos.y>VR.eye.y-.45;B3.m.visible=on;if(!on)return;
  const L=[[$('act').textContent+'   '+$('time').textContent,'#ff5a48']];for(const li of $('objl').children)L.push([(li.className==='d'?'[x] ':'[ ] ')+li.textContent,li.className==='d'?'#7d745f':'#ece3c8']);
  for(const o of G.orders)L.push(['Table '+o.t+(o.void?' (void)':'')+': '+o.items.map(i=>(i.ok?'(served) ':'')+RC[i.k].n+(!i.ok&&RC[i.k].c&&i.k!=='fries'?' ('+RC[i.k].c.join(', ')+')':'')).join('; '),'#9fe8d8']);
  if($('heldn').textContent)L.push(['Holding: '+$('heldn').textContent,'#ffd27a']);if(!$('help').hidden){L.push([$('help').children[0].textContent,'#ff5a48']);for(const l of $('help').children[1].children)L.push(['- '+l.textContent,'#ece3c8'])}
  if(P.flash)L.push(['Light '+Math.round(P.inv.bat)+'%','#a2987f']);
  const key=JSON.stringify(L);if(key!==B3.key){B3.key=key;const g=B3.g;let H2=0;for(const p of[0,1]){let y=16;if(p){B3.size(520,H2);g.fillStyle='#0d0b0aee';g.fillRect(0,0,520,H2);g.textBaseline='top'}g.font='29px '+VT;for(const[t,c]of L){for(const l of wrap(g,vrText(t),488)){if(p){g.fillStyle=c;g.fillText(l,16,y)}y+=29}y+=5}H2=y+12}B3.done()}
  B3.m.position.copy(h.pos).add(V3(0,.1+B3.m.scale.y/2,0));B3.m.quaternion.copy(R.cam.quaternion)}

// ----- drawing -----
const VRHELP=[['Move','slap, push and pull on floors, walls and counters with your hands. Two-handed pushes go further. Let go mid-push to jump'],['Turn','either stick'],['Use, hold to work','point and pull the main trigger'],['Drop or throw','main grip'],['Flashlight','other trigger'],['Stand up tall / back down','X (A if left-handed)'],['Pockets','A (X if left-handed)'],['Pause','B (Y if left-handed)'],['Reset height','Y (B if left-handed)'],['Objectives and orders','raise your other hand in front of you'],['Stay quiet','hard slaps are heard rooms away. Touch down softly']];
function build(){if(vs)return;vs=new THREE.Scene();VR.rig=new THREE.Group();VR.cam=new THREE.PerspectiveCamera(80,1,.03,90);VR.rig.add(VR.cam);
  B1=board(.95,10);B2=board(1.25,12);B3=board(.34,9);B4=board(1.6,8);B4.size(512,384);B4.m.material=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:null},time:U.time},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D t;uniform float time;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float g=dot(texture2D(t,v).rgb,vec3(.4,.45,.15))*2.2+.03;vec3 c=vec3(.72,.95,.8)*g;c*=.86+.14*step(1.,mod(v.y*192.,2.));c+=(h(floor(v*vec2(256.,192.))+floor(time*18.))-.5)*.12;gl_FragColor=vec4(c,1.);}'});
  VR.mon=new THREE.WebGLRenderTarget(512,384,{minFilter:THREE.LinearFilter,magFilter:THREE.NearestFilter});B4.m.material.uniforms.t.value=VR.mon.texture;vs.add(B1.m,B2.m,B3.m,B4.m);
  for(const s of[-1,1]){const b=new Batch(),c=[.78,.6,.48],k=[.55,.12,.1];b.box('white',0,-.018,0,.078,.034,.095,{c});for(let i=0;i<4;i++)b.box('white',-.029+i*.0195,-.014,-.07,.0165,.024,.055,{c:c.map(v=>v*.93)});b.box('white',-s*.05,-.014,-.012,.024,.024,.06,{c,ry:s*.5});b.box('white',0,-.026,.075,.07,.05,.06,{c:[.86,.84,.78]});b.box('white',0,-.03,.18,.082,.062,.16,{c:k});const g=b.build();g.quaternion.identity();vs.add(g);hm.push(g)}
  laser=new THREE.Mesh(new THREE.BoxGeometry(.004,.004,1).translate(0,0,-.5),new THREE.MeshBasicMaterial({color:0xff5a48,transparent:true,opacity:.7,toneMapped:false}));laser.frustumCulled=false;vs.add(laser);
  const t=new Batch();t.cyl('white',0,0,0,.018,.026,.15,7,{c:[.2,.2,.22]});torch=t.build();torch.children.forEach(m=>m.geometry.rotateX(-Math.PI/2));vs.add(torch)}
const OFFS={broom:[0,-.8,-.05],mop:[0,-.8,-.05],chair:[0,-.55,-.3],box:[0,-.18,-.33],trash:[0,-.5,-.05],tray:[0,.03,-.2]};
function drawHands(){const y=yq.setFromAxisAngle(_y,VR.yaw).clone(),M=VR.main();
  VR.hands.forEach((h,i)=>{hm[i].visible=h.ok&&!G.cine;hm[i].position.copy(h.pos);hm[i].quaternion.copy(y).multiply(h.rq)});
  const o=VR.off();torch.visible=P.flash&&o.ok&&!G.cine;torch.position.copy(o.pos);torch.quaternion.copy(y).multiply(o.rq);torch.translateY(.03);
  const r=aimRay(M),dist=PN.id?PN.dist:(TG&&G.play&&!R.cctv&&!G.cine?Math.min(rayWorld(r.o,r.d,2.5).t,2.5):0);laser.visible=M.ok&&dist>0;if(laser.visible){laser.position.copy(r.o);laser.quaternion.copy(y).multiply(M.rq);laser.scale.z=dist}
  if(P.vm){const q=OFFS[P.vm.userData.t=P.held?.type]||[0,.035,-.09];P.vm.position.set(q[0],q[1]-(P.sway||0)*.04,q[2]);R.vm.position.copy(M.pos);_e.setFromQuaternion(y.multiply(M.rq));R.vm.quaternion.setFromAxisAngle(_y,_e.y)}}
function drawVR(dt){const g=R.gl,rt=g.getRenderTarget(),c=VR.cam,q=SET.flicker?.4:1,X=U.xq.value;
  VR.blink=Math.max(0,VR.blink-dt*4);const fade=(UI.screen==='menu'?1:R.fade)*(1-VR.blink);drawHands();
  // security monitors render to their own textures with the headset camera switched off
  const mon=R.cctv||(monT-=dt)<0&&G.play&&!G.f.dark&&P.pos.z<7&&P.pos.z>-.5&&P.pos.x<3;
  if(mon){monT=.25;g.xr.enabled=false;X.set(0,1,1,0);const old=R.mon;if(R.cctv)R.mon=VR.mon;camView(R.cctv?G.cctv:G.camOnly??(G.cctv||0),true);R.mon=old;g.xr.enabled=true;g.setRenderTarget(rt)}
  B4.m.visible=!!R.cctv;if(R.cctv){if(!VR.cc){VR.cc=1;const y=VR.yaw+VR.hy;B4.m.position.set(VR.eye.x-Math.sin(y)*1.5,VR.eye.y,VR.eye.z-Math.cos(y)*1.5);B4.m.rotation.set(0,y,0)}}else VR.cc=0;
  const gl=R.glitch*R.vhsScale*q;X.set(1,fade,R.bright,.014+R.vhs*R.vhsScale*.05*q+gl*.1);U.snap.value.setScalar(lerp(420,70,clamp(gl,0,1)));U.cp.value.copy(VR.eye);
  yq.setFromAxisAngle(_y,VR.yaw);VR.rig.position.copy(VR.eye).sub(VR.hl.clone().applyQuaternion(yq));VR.rig.quaternion.copy(yq);VR.rig.updateMatrixWorld(true);
  const f=U.fogC.value,k=R.bright*fade;g.setClearColor(new THREE.Color(f.x*k,f.y*k,f.z*k),1);g.clear();g.render(R.scene,c);if(P.vm&&G.play&&!G.cine)g.render(R.vm,c);g.render(vs,c);X.set(0,1,1,0)}

// ----- frame -----
// you are eye level with his ribs, so he picks you up to show you his face
function lift(dt){VR.up??=VR.len;return VR.up+=(2-VR.up)*Math.min(1,dt*3.2)}
let vt=0;
function vrFrame(t,frame){if(!VR.on||!frame)return;const dt=clamp((t-vt)/1000||.014,.002,.05);vt=t;const dh=readPose(frame);if(!dh)return;
  if(UI.screen==='menu'&&VR.scr!=='menu')VR.place(1.2,15.4,.12);VR.scr=UI.screen;
  // body height follows how far you really duck, and X stands you up to reach the counters
  VR.tk+=((VR.tall?1:0)-VR.tk)*Math.min(1,dt*7);const L=clamp(lerp(SET.eye,1.6,VR.tk)+Math.min(.25,VR.hl.y-VR.h0),.42,1.75);dh.y=L-VR.len;VR.len=L;
  buttons();
  if(G.play)fromGame();
  const free=!UI.modal&&!R.cctv&&!G.cine&&(G.play?!P.locked&&!P.hidden:UI.screen==='menu');const pv=VR.hands.map(h=>h.pos.clone());
  if(free)locomote(dt,dh);else{VR.vel.set(0,0,0);VR.hist.length=0;if(P.hidden&&G.play){const n=VR.eye.clone().add(dh);if(Math.hypot(n.x-P.hidden.cx,n.z-P.hidden.cz)<.22)VR.eye.copy(n)}else if(!G.cine)bodyMove(dh,dt);for(const h of VR.hands){h.pos.copy(VR.eye).add(handOff(h));h.last.copy(h.pos);h.hit=false}}
  VR.hands.forEach((h,i)=>h.v.lerp(h.pos.clone().sub(pv[i]).divideScalar(dt),.4));
  if(G.play&&!G.cine){toGame()}else camPose();
  const wasCine=G.cine;step(dt);
  if(G.cine){const c=R.cam;c.rotation.order='YXZ';_e.setFromQuaternion(c.quaternion);const y=_e.y;if(!wasCine||VR.cy===null){VR.cy=y;VR.yaw=y-VR.hy;VR.blink=1}else if(Math.abs(angDiff(y,VR.cy))>.5){VR.yaw+=angDiff(y,VR.cy);VR.cy=y;VR.blink=.7}VR.eye.copy(c.position);if(G.dead)VR.eye.y=lift(dt);for(const h of VR.hands)h.pos.copy(VR.eye).add(handOff(h));camPose()}
  else{VR.cy=null;if(G.play&&P.locked&&G.stage==='turn'&&G.f.turned&&PT.g.visible)VR.eye.y=lift(dt);else VR.up=null;if(G.play)fromGame();else camPose()}
  PN.update(dt);textBoard(dt);wristBoard();drawVR(dt)}

async function enterVR(){const b=$('mVR'),say=t=>{for(const q of document.querySelectorAll('[data-a=vr]'))q.textContent=t;setTimeout(()=>document.querySelectorAll('[data-a=vr]').forEach(q=>q.textContent='Play in VR'),4000)};
  if(VR.on)return;if(!navigator.xr)return say('No VR support in this browser');
  let s;try{s=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor']})}catch(e){console.warn(e);return say(e.name==='NotSupportedError'?'No VR headset found':'VR was refused. Try again')}
  try{build();const x=R.gl.xr;x.enabled=true;x.setReferenceSpaceType('local-floor');x.setFramebufferScaleFactor({180:.5,240:.7,360:1}[SET.res]||.7);VR.on=true;VR.moved=false;VR.fresh=true;VR.scr=null;VR.hid=P.hidden;VR.gx=NaN;releaseHold();if(document.pointerLockElement)document.exitPointerLock();
    s.addEventListener('end',leaveVR);s.addEventListener('visibilitychange',()=>{if(s.visibilityState==='visible'){AU.ctx?.resume?.();if(UI.screen==='menu')bgm(true)}else{if(G.play&&!UI.modal&&!G.cine&&!R.cctv)UI.open('pause');$('bgm').pause();AU.ctx?.suspend?.()}});
    await x.setSession(s);x.getReferenceSpace().addEventListener?.('reset',()=>VR.fresh=true);
    if(G.play&&!P.hidden){VR.eye.set(P.pos.x,VR.len,P.pos.z);VR.gx=P.pos.x;VR.gz=P.pos.z;VR.start=P.yaw}
    R.cam.fov=95;R.cam.aspect=1;R.cam.updateProjectionMatrix();VR.first=true;VR.s=s;
    R.gl.setAnimationLoop((t,f)=>{if(VR.first&&f){if(readPose(f)){VR.first=false;if(G.play)VR.place(P.pos.x,P.pos.z,VR.start??P.yaw)}else return}vrFrame(t,f)});
    if(UI.modal==='pause')UI.close()}
  catch(e){console.error(e);VR.on=false;try{await s.end()}catch(x){}say('VR could not start')}}
function leaveVR(){VR.on=false;VR.s=null;R.gl.setAnimationLoop(null);R.gl.xr.enabled=false;U.xq.value.set(0,1,1,0);R.vm.quaternion.identity();VR.tall=false;P.crouch=false;IN.use=IN.press=false;R.cam.rotation.order='YXZ';setTimeout(()=>{resizeR();if(G.play&&!UI.modal&&!G.cine&&!R.cctv)UI.open('pause')},0)}
document.addEventListener('click',e=>{if(e.target.closest?.('[data-a=vr]'))enterVR()});$('vrExit').onclick=()=>VR.s?.end();
