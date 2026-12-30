// ===== People and The Patron =====
const faceTex=(skin,hair,mood,seed)=>tex(cv(32,32,g=>{g.fillStyle=skin;g.fillRect(0,0,32,32);g.fillStyle='rgba(0,0,0,.16)';g.fillRect(0,0,4,32);g.fillRect(28,0,4,32);g.fillRect(6,24,20,8);
  g.fillStyle=hair;g.fillRect(0,0,32,6+seed%3);if(seed%2)g.fillRect(0,0,4,18);g.fillStyle='#e4ddd0';g.fillRect(7,13,6,3);g.fillRect(19,13,6,3);g.fillStyle='#1a1410';g.fillRect(9,13,3,3);g.fillRect(21,13,3,3);g.fillStyle=hair;g.fillRect(6,10,7,1+seed%2);g.fillRect(19,10,7,1+seed%2);
  g.fillStyle='rgba(0,0,0,.25)';g.fillRect(14,14,2,7);g.fillRect(14,20,5,1);g.fillStyle='#6b352c';g.fillRect(11,25,10,mood?1:2);if(seed%4===3){g.fillStyle='rgba(40,25,15,.5)';g.fillRect(8,22,16,9);g.fillStyle='#6b352c';g.fillRect(12,25,8,1)}g.fillStyle='rgba(60,30,20,.3)';g.fillRect(7,17,6,1);g.fillRect(19,17,6,1)}));
const SKIN=['#b98f74','#8d644a','#c9a187','#6d4a36','#ad7f62'],HAIR=['#2a1c14','#5b4a3a','#8d8a84','#17130f','#6b3f22'];
const css=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
class Person{
  constructor(o={}){const s=this.seed=o.seed??Math.floor(rnd(99)),sk=o.skin||SKIN[s%5],hr=o.hair||HAIR[(s*3)%5],S=css(sk),C=o.shirt||pick([[.45,.2,.16],[.24,.33,.4],[.5,.45,.3],[.27,.35,.25],[.42,.4,.42]]),L=o.pants||pick([[.16,.17,.22],[.25,.2,.15],[.2,.2,.2]]);
    const g=this.g=new THREE.Group();this.o=o;R.scene.add(g);const J=(p,x,y,z,f)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);if(f)mk(f,q);return q};
    this.hip=J(g,0,.9,0,b=>b.box('white',0,-.05,0,.32,.16,.2,{c:L}));
    this.tor=J(this.hip,0,.08,0,b=>{b.box('lam',0,0,0,.36,.3,.21,{c:C});b.box('lam',0,.3,0,.42,.24,.23,{c:C});b.box('white',0,.54,0,.11,.08,.11,{c:S});if(o.apron){b.box('white',0,-.12,.112,.3,.5,.01,{c:[.75,.7,.6]})}if(o.tie)b.box('white',0,.1,.12,.05,.4,.01,{c:[.4,.08,.07]})});
    this.head=J(this.tor,0,.6,0,b=>{b.box('white',0,0,-.005,.2,.25,.21,{c:S});b.box('white',0,.2,-.02,.215,.08,.23,{c:css(hr)});b.box('white',0,.05,-.09,.212,.18,.06,{c:css(hr)});if(o.hat)b.box('white',0,.25,.02,.23,.05,.28,{c:o.hat})});
    const f=plane(faceTex(sk,hr,s%2,s),.2,.25);f.position.set(0,.125,.103);this.head.add(f);
    this.arm=[-1,1].map(q=>{const a=J(this.tor,q*.25,.5,0,b=>b.box('white',0,-.29,0,.095,.3,.11,{c:C}));a.e=J(a,0,-.29,0,b=>{b.box('white',0,-.26,0,.075,.27,.085,{c:o.long?C:S});b.box('white',0,-.34,0,.07,.09,.09,{c:S})});return a});
    this.leg=[-1,1].map(q=>{const a=J(this.hip,q*.095,0,0,b=>b.box('white',0,-.42,0,.14,.44,.16,{c:L}));a.e=J(a,0,-.42,0,b=>{b.box('white',0,-.42,0,.12,.42,.13,{c:L});b.box('white',0,-.48,.04,.12,.08,.24,{c:[.1,.08,.07]})});return a});
    this.t=rnd(9);this.x=0;this.z=0;this.ry=0;this.state='stand';this.path=null;this.speed=1.25}
  at(x,z,ry=0){this.x=x;this.z=z;this.ry=ry;return this}
  sit(s){this.seat=s;this.state='sit';this.x=s.x;this.z=s.z;this.ry=s.ry;return this}
  walk(x,z,cb,seat){this.path=nav.path(this.x,this.z,x,z)||[{x,z}];this.path.push({x,z});this.cb=cb;this.toSeat=seat;this.state='walk';return this}
  sitAt(s,cb){return this.walk(s.sx,s.sz,()=>{this.sit(s);cb&&cb()})}
  leave(cb){if(this.state==='sit'){this.x=this.seat.sx;this.z=this.seat.sz}this.walk(rnd(-2,2),14.5,()=>{this.remove();cb&&cb()})}
  remove(){R.scene.remove(this.g);this.dead=true}
  look(p){this.lk=p}
  update(dt){if(this.dead)return;this.t+=dt;const t=Math.floor(this.t*12)/12;let walk=0;
    if(this.state==='walk'){const w=this.path[0];if(!w){this.state='stand';const c=this.cb;this.cb=null;c&&c();return}
      const dx=w.x-this.x,dz=w.z-this.z,d=Math.hypot(dx,dz);if(d<.18)this.path.shift();else{const blocked=this.solidP&&dist2(this.x,this.z,P.pos.x,P.pos.z)<.75&&(dx*(P.pos.x-this.x)+dz*(P.pos.z-this.z))>0;if(!blocked){const s=Math.min(d,this.speed*dt);this.x+=dx/d*s;this.z+=dz/d*s;walk=1;this.st=(this.st||0)+s;if(this.st>.72){this.st=0;AU.sfx('step',this.x,0,this.z,.3)}}this.ry+=angDiff(Math.atan2(dx,dz),this.ry)*Math.min(1,dt*8)}
      for(const k in W.doors){const D=W.doors[k];if(!D.open&&!D.locked&&dist2(this.x,this.z,D.cx,D.cz)<1.1){swingDoor(D,true);D.auto=1.8;if(k==='front')AU.sfx('chime',0,2.2,9.8,.5)}}}
    const g=this.g,sit=this.state==='sit';g.position.set(this.x,0,this.z);g.rotation.y=this.ry;this.hip.position.y=sit?this.seat.y+.1:.9+(walk?Math.abs(Math.sin(t*7))*.025:0);
    const sw=walk?Math.sin(t*7)*.55:0;this.leg.forEach((l,i)=>{const s=i?1:-1;l.rotation.x=sit?-1.5:s*sw;l.e.rotation.x=sit?1.45:walk?Math.max(0,-s*Math.cos(t*7))*.7:0});
    const eat=this.eating&&(t%4)<1.3;this.arm.forEach((a,i)=>{const s=i?1:-1;a.rotation.x=sit?(eat&&i?-1.1:-.62):-s*sw*.8+(this.hold&&i?-.7:0);a.rotation.z=s*(sit?.1:.07);a.e.rotation.x=sit?(eat&&i?-1.5:-.85):this.hold&&i?-.7:-.15});
    this.tor.rotation.x=sit?.06+(eat?.08:0):0;this.tor.rotation.z=Math.sin(t*.8)*.012;
    let hy=Math.sin(t*.37+this.seed)*.28,hx=eat?.2:Math.sin(t*.7+this.seed)*.05;if(this.still){hy=0;hx=0}
    if(this.lk){hy=clamp(angDiff(Math.atan2(this.lk.x-this.x,this.lk.z-this.z),this.ry),-1.3,1.3);hx=clamp(-Math.atan2(this.lk.y-(sit?1.3:1.65),dist2(this.x,this.z,this.lk.x,this.lk.z)),-.4,.5)}
    this.head.rotation.y+=(hy-this.head.rotation.y)*Math.min(1,dt*4);this.head.rotation.x+=(hx-this.head.rotation.x)*Math.min(1,dt*4)}
}
let _sil;function silhouette(s,par){ // seated black figure; shared geometry
  if(!_sil){_sil=mk(b=>{const c=[.035,.035,.04];b.box('white',0,.02,-.02,.33,.16,.22,{c});b.box('white',0,.15,0,.37,.3,.21,{c});b.box('white',0,.45,.02,.43,.24,.22,{c});b.box('white',0,.68,.04,.1,.08,.1,{c});b.cyl('white',0,.74,.05,.09,.1,.17,7,{c});b.cyl('white',0,.91,.05,.1,.05,.07,7,{c});
    for(const s of[-1,1]){b.box('white',s*.1,.03,.24,.14,.14,.5,{c});b.box('white',s*.1,-.45,.46,.12,.5,.13,{c});b.box('white',s*.25,.36,.06,.1,.3,.12,{c});b.box('white',s*.23,.3,.25,.08,.08,.36,{c})}});R.scene.remove(_sil)}
  const g=_sil.clone();g.position.set(s.x,s.y,s.z);g.rotation.y=s.ry;(par||R.scene).add(g);return g}

// --- The Patron: about 2.8 m, with limbs that are a joint's length too long. Animated at 7 poses a second.
const PT={state:'gone',x:0,z:0,ry:0,t:0,aware:0,mode:'off',seenT:0,step:0,
  build(){const g=this.g=new THREE.Group();g.visible=false;R.scene.add(g);const D=[.075,.07,.07],SH=[.05,.048,.05],SK=[.2,.185,.17],J=(p,x,y,z,f)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);if(f)mk(f,q);return q};
    this.hip=J(g,0,1.42,0,b=>b.box('lam',0,-.06,0,.27,.16,.17,{c:D}));
    this.tor=J(this.hip,0,.08,0,b=>{b.box('lam',0,0,0,.25,.34,.16,{c:D})});
    this.che=J(this.tor,0,.34,0,b=>{b.box('lam',0,0,0,.34,.3,.19,{c:D});b.box('lam',.02,.26,-.01,.46,.12,.18,{c:SH});b.box('lam',0,.04,.097,.08,.3,.006,{c:[.3,.28,.25]});b.box('lam',0,.02,.101,.03,.27,.006,{c:SH})});
    this.nec=J(this.che,0,.36,0,b=>b.cyl('lam',0,0,0,.055,.05,.24,6,{c:SK}));this.head=J(this.nec,0,.2,.02);
    // ellipsoid with the photo projected flat on its front half
    const G=new THREE.SphereGeometry(1,14,12),p=G.attributes.position,uv=G.attributes.uv,c=[];for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv.setXY(i,.5+x*.485,.5+y*.485);const k=z>-.05?1:0;c.push(k,k,k);if(y<0)p.setX(i,x*(1+y*.16))}G.setAttribute('color',new THREE.Float32BufferAttribute(c,3));G.scale(.185,.255,.17);G.computeVertexNormals();
    let t=this.faceT;if(!t){const im=new Image();t=new THREE.Texture(im);t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;im.onload=()=>{t.needsUpdate=true};im.src=FACE_SRC;this.faceT=t}
    this.fm=mat(t,{emis:.5,nofog:.55});const hm=new THREE.Mesh(G,this.fm);hm.position.y=.21;this.head.add(hm);
    this.arm=[-1,1].map(s=>{const a=J(this.che,s*.25,s>0?.33:.27,0,b=>b.box('lam',0,-.68,0,.085,.7,.095,{c:D}));a.e=J(a,0,-.68,0,b=>{b.box('lam',0,-.62,0,.07,.64,.075,{c:D});b.box('lam',0,-.71,0,.05,.1,.055,{c:SK})});a.h=J(a.e,0,-.7,0,b=>{b.box('lam',0,-.11,0,.085,.12,.035,{c:SK});for(let i=0;i<4;i++)b.box('lam',-.033+i*.022,-.34-(i%2)*.03,0,.014,.25,.016,{c:SK});b.box('lam',.05,-.2,.02,.014,.14,.016,{c:SK})});return a});
    this.leg=[-1,1].map(s=>{const a=J(this.hip,s*.09,0,0,b=>b.box('lam',0,-.72,0,.12,.74,.13,{c:D}));a.e=J(a,0,-.7,0,b=>{b.box('lam',0,-.68,0,.095,.7,.1,{c:D});b.box('lam',0,-.72,.06,.1,.07,.32,{c:SH})});return a})},
  show(x,z,ry,pose='stand',seat){this.x=x;this.z=z;this.ry=ry;this.pose=pose;this.seat=seat;this.g.visible=true;this.watch=true;this.apply(0);return this},
  hide(){this.g.visible=false;this.mode='off';this.watch=false},
  headPos(){return V3(this.x,this.pose==='sit'?1.75:2.45,this.z)},
  apply(dt,mv=0){const g=this.g;if(!g.visible)return;this.t+=dt;const t=Math.floor(this.t*7)/7,sit=this.pose==='sit',j=n=>Math.sin(Math.floor(this.t*7)*12.9+n*7.7)*.012;
    let near=0;for(const k in W.doors){const D=W.doors[k];if(D.g.visible)near=Math.max(near,1-clamp((dist2(this.x,this.z,D.cx,D.cz)-.5)/.8,0,1))}
    this.stoop=lerp(this.stoop||0,sit?0:near,Math.min(1,dt*5+.02));const s=this.stoop,lean=this.lean||0;
    g.position.set(this.x,0,this.z);g.rotation.y=this.ry;this.hip.position.y=sit?(this.seat?.y||.47)+.09:1.42-s*.3-(mv?Math.abs(Math.sin(this.step*2.2))*.05:0);this.hip.position.z=sit?-.02:0;this.hip.rotation.z=sit?0:.05;
    const w=mv?Math.sin(this.step*2.2):0;this.leg.forEach((l,i)=>{const q=i?1:-1;l.rotation.x=sit?-1.42:q*w*.42-s*.55-(i?0:.06);l.rotation.z=sit?q*.16:0;l.e.rotation.x=sit?1.5+(i?.12:-.1):(mv?Math.max(0,-q*Math.cos(this.step*2.2))*.6:i?0:.1)+s*.95});
    this.tor.rotation.set((sit?.12:.09)+s*.55+lean,0,-.06+j(1));this.che.rotation.set((sit?.16:.13)+s*.35,j(2),.09+j(3));
    this.arm.forEach((a,i)=>{const q=i?1:-1;a.rotation.x=sit?(i?-.35:-.5):-q*w*.2+.02-s*.4;a.rotation.z=q*(i?.05:.1)+j(4+i);a.e.rotation.x=sit?(i?-1.1:-.95):(i?-.1:-.24);a.h.rotation.x=sit?-.1:-.12});
    // the head keeps facing you, a little late and a little too far
    let hy=0,hx=0;if(this.watch){const c=P.eye();hy=clamp(angDiff(Math.atan2(c.x-this.x,c.z-this.z),this.ry),-2.1,2.1);hx=clamp(Math.atan2((sit?1.6:2.4)-c.y,dist2(this.x,this.z,c.x,c.z)),-.3,.8)}
    const k=dt?Math.min(1,dt*(this.frozen?.15:1.6)):1;this.hy=lerp(this.hy||0,hy,k);this.nec.rotation.set(.12+s*.2,this.hy*.4,.1);this.head.rotation.set(hx*.6-.25-s*.7-lean*.6,this.hy*.6,-.17+j(6)*1.5)}
};
