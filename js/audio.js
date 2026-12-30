// ===== Synthesised audio. Only the menu track is a file (menu.mp3). =====
const AU={ctx:null,vol:.8,loops:{},
  init(){if(this.ctx){this.ctx.resume?.();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();
    const m=this.master=c.createGain();m.gain.value=this.vol;
    // 8-bit-ish waveshaper + lowpass: everything sounds like it came off a 1998 disc
    const ws=c.createWaveShaper(),N=1024,cu=new Float32Array(N);for(let i=0;i<N;i++){const x=i/(N-1)*2-1;cu[i]=Math.round(Math.tanh(x*1.3)*120)/120}ws.curve=cu;
    const lp=this.lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=8200;const cp=c.createDynamicsCompressor();m.connect(ws);ws.connect(lp);lp.connect(cp);cp.connect(c.destination);
    const nb=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    this.world=c.createGain();this.world.connect(m);this.rev=c.createConvolver();const ib=c.createBuffer(2,c.sampleRate*1.3,c.sampleRate);for(let k=0;k<2;k++){const q=ib.getChannelData(k);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3.2)}this.rev.buffer=ib;const rg=this.revG=c.createGain();rg.gain.value=.22;this.world.connect(rg);rg.connect(this.rev);this.rev.connect(m);
    this.startMusic()},
  setVol(v){this.vol=v;if(this.master)this.master.gain.setTargetAtTime(v,this.ctx.currentTime,.05)},
  hush(k){if(this.world)this.world.gain.setTargetAtTime(k,this.ctx.currentTime,.4)},
  listen(p,yaw){const c=this.ctx;if(!c)return;const l=c.listener,x=-Math.sin(yaw),z=-Math.cos(yaw);if(l.positionX){l.positionX.value=p.x;l.positionY.value=p.y;l.positionZ.value=p.z;l.forwardX.value=x;l.forwardY.value=0;l.forwardZ.value=z;l.upX.value=0;l.upY.value=1;l.upZ.value=0}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(x,0,z,0,1,0)}},
  out(x,y,z,vol=1,ref=1.6){const c=this.ctx,g=c.createGain();g.gain.value=vol;if(x===undefined||x===null){g.connect(this.world);return g}
    const p=c.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=1.3;if(p.positionX){p.positionX.value=x;p.positionY.value=y;p.positionZ.value=z}else p.setPosition(x,y,z);g.connect(p);p.connect(this.world);g.pan=p;return g},
  tone(o,f,t,dur,type='sine',v=.3,f2){const c=this.ctx,s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.012,dur*.2));g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(g);g.connect(o);s.start(t);s.stop(t+dur+.02)},
  nz(o,t,dur,f=1000,q=1,v=.3,type='bandpass',f2,att=.004){const c=this.ctx,s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+att);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(b);b.connect(g);g.connect(o);s.start(t,Math.random()*1.5);s.stop(t+dur+.02)},
  sfx(n,x,y,z,v=.8){const c=this.ctx;if(!c||c.state!=='running')return;const o=this.out(x,y,z,v),t=c.currentTime+.005,T=(...a)=>this.tone(o,...a),N=(...a)=>this.nz(o,...a);
    ({step(){const r=rnd(.85,1.15);N(t,.07,260*r,1.2,.5);N(t+.01,.05,1500*r,2,.1)},
      gravel(){N(t,.1,1800*rnd(.8,1.2),1,.22);N(t+.03,.06,900,2,.16)},
      heavy(){T(58,t,.28,'sine',.8,38);N(t,.12,190,1,.5);N(t+.05,.18,700,3,.07)},
      door(){for(let i=0;i<9;i++)T(210+i*17+rnd(30),t+i*.055+rnd(.02),.07,'sawtooth',.05+i%3*.02,170+i*20);N(t,.06,900,2,.3)},
      doorclose(){N(t+.05,.16,220,1,.9);T(95,t+.05,.18,'sine',.5,50);N(t+.1,.05,2200,4,.2)},
      creak(){for(let i=0;i<22;i++)T(130+Math.sin(i*.5)*55+rnd(25),t+i*.1+rnd(.05),.1,'sawtooth',.07,110+rnd(60))},
      locked(){for(const d of[0,.1])N(t+d,.05,1400,3,.5);T(180,t,.05,'square',.1)},unlock(){N(t,.04,2600,5,.5);T(320,t+.09,.05,'square',.15,200);N(t+.1,.06,900,2,.5)},
      chime(){T(1318,t,.8,'sine',.22);T(1046,t+.18,1,'sine',.22);T(2636,t,.3,'sine',.05)},
      pickup(){N(t,.05,1500,2,.25);T(330,t,.05,'triangle',.12,440)},place(){N(t,.06,700,2,.4);T(170,t,.07,'triangle',.3,110)},
      plate(){T(1850,t,.16,'sine',.14);T(2730,t,.11,'sine',.1);N(t,.03,3800,3,.25)},smash(){for(let i=0;i<14;i++){T(rnd(1800,5200),t+rnd(.25),.12,'sine',.12);N(t+rnd(.2),.05,rnd(2500,6000),4,.4)}N(t,.12,800,1,.8)},
      drawer(){N(t,.24,520,1.4,.4,'bandpass',900);N(t+.22,.06,300,1,.6)},cloth(){N(t,.2,900,.7,.25,'bandpass',500);N(t+.15,.18,700,.7,.2)},
      punch(){N(t,.05,400,1,.9);T(90,t,.12,'square',.3,60);T(1200,t+.16,.25,'sine',.2);N(t+.1,.08,1800,2,.4)},switch(){N(t,.02,2600,3,.7);T(240,t,.03,'square',.2)},
      ring(){for(let i=0;i<16;i++){T(i%2?1180:1420,t+i*.055,.07,'square',.12);T(i%2?2360:2840,t+i*.055,.05,'sine',.05)}},pick(){N(t,.05,900,2,.5);N(t+.08,.03,1600,2,.3)},
      beep(){T(880,t,.12,'square',.13)},beeps(){for(const d of[0,.22,.44])T(988,t+d,.12,'square',.15)},order(){T(1568,t,.4,'triangle',.3);T(2093,t+.09,.5,'triangle',.2)},good(){T(660,t,.1,'triangle',.18);T(880,t+.09,.18,'triangle',.18)},bad(){T(196,t,.14,'square',.13);T(155,t+.12,.2,'square',.13)},
      splash(){N(t,.3,1300,.8,.4,'bandpass',600)},flip(){N(t,.5,4200,.7,.5,'highpass');N(t,.05,800,2,.4)},sweep(){N(t,.32,2300,.8,.3,'bandpass',1300,.08)},wipe(){N(t,.22,1100,2,.22,'bandpass',1900,.05)},
      spark(){for(let i=0;i<9;i++)N(t+i*.03+rnd(.02),.03,rnd(2000,7000),2,.9);T(60,t,.35,'sawtooth',.5,40)},powerdown(){T(120,t,2.4,'sawtooth',.3,18);T(240,t,1.7,'square',.08,30);N(t,.1,300,1,.9)},powerup(){T(30,t,1.4,'sawtooth',.25,120);N(t+.9,.06,1800,2,.6);N(t+1.1,.04,1800,2,.5)},
      scrape(){for(let i=0;i<15;i++){N(t+i*.11,.14,430+rnd(160),5,.5);T(150+rnd(40),t+i*.11,.12,'sawtooth',.06)}},paper(){for(let i=0;i<4;i++)N(t+i*.05,.06,rnd(2500,5000),1,.2)},
      low(){T(49,t,3.4,'sawtooth',.22,41);T(52,t,3.4,'sine',.5,43);N(t,2.6,200,2,.22,'bandpass',90,.6)},sting(){for(const f of[233,247,311,466])T(f,t,1.5,'sawtooth',.07,f*.93);T(41,t,1.8,'sine',.8,30);N(t,.7,2400,.6,.3,'bandpass',300)},
      breath(){N(t,1.3,620,2.2,.34,'bandpass',1050,.55);N(t+1.5,1.5,820,2,.3,'bandpass',380,.3)},heart(){T(56,t,.14,'sine',.95,40);T(50,t+.2,.16,'sine',.7,36)},chew(){for(let i=0;i<3;i++)N(t+i*.32+rnd(.05),.12,rnd(400,1000),3,.4);T(80,t+.1,.1,'sine',.2)},
      static(){N(t,.5,3000,.5,.4)},thud(){T(70,t,.4,'sine',1,34);N(t,.14,160,1,.8)},knock(){for(const d of[0,.3,.6]){T(130,t+d,.09,'sine',.8,80);N(t+d,.04,700,2,.5)}},click(){N(t,.015,2600,2,.5)},gasp(){N(t,.35,1300,1.5,.4,'bandpass',2600,.25)}}[n]||(()=>{}))()},
  loop(n,x,y,z){const c=this.ctx;if(!c)return{set(){},move(){},stop(){}};if(this.loops[n])return this.loops[n];const o=this.out(x,y,z,0),S=[];const ns=(f,q,v,type='bandpass')=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;g.gain.value=v;s.connect(b);b.connect(g);g.connect(o);s.start(0,Math.random());S.push(s);return{b,g}},os=(f,v,type='sine')=>{const s=c.createOscillator(),g=c.createGain();s.type=type;s.frequency.value=f;g.gain.value=v;s.connect(g);g.connect(o);s.start();S.push(s);return{s,g}},lfo=(p,f,d)=>{const l=c.createOscillator(),g=c.createGain();l.frequency.value=f;g.gain.value=d;l.connect(g);g.connect(p);l.start();S.push(l)};
    ({sizzle(){const a=ns(5200,.6,.35,'highpass');lfo(a.g.gain,9,.1);ns(1800,1,.08)},fry(){const a=ns(2600,.7,.4);lfo(a.g.gain,13,.16);ns(500,2,.15)},water(){ns(1500,.6,.3);ns(3800,.8,.14)},pour(){const a=ns(900,3,.6);lfo(a.b.frequency,7,220)},
      hum(){os(60,.3);os(120,.12,'triangle');os(180,.04,'sawtooth');ns(240,1,.07)},fridge(){os(98,.25,'triangle');os(49,.3);ns(400,1,.05)},drone(){const a=os(41,.5),b=os(43.3,.4);lfo(a.g.gain,.07,.3);lfo(b.g.gain,.11,.25);const n=ns(260,5,.3);lfo(n.b.frequency,.05,120);const w=ns(900,9,.05);lfo(w.b.frequency,.09,400)},
      wind(){const n=ns(420,2,.35);lfo(n.b.frequency,.13,190);lfo(n.g.gain,.21,.15)},line(){os(350,.09);os(440,.09);ns(1800,.6,.04)},static(){const n=ns(2400,.5,.4);lfo(n.g.gain,5,.16)},near(){const a=os(37,.7);lfo(a.g.gain,5.3,.45);const n=ns(3300,8,.13);lfo(n.b.frequency,.6,900)},
      crowd(){for(let i=0;i<4;i++){const n=ns(330+i*170,4,.42);lfo(n.g.gain,2.3+i*.83,.3);lfo(n.b.frequency,1.1+i*.37,110)}}}[n]||(()=>{}))();
    return this.loops[n]={g:o,set(v){o.gain.setTargetAtTime(v,c.currentTime,.15)},move(X,Y,Z){const p=o.pan;if(p?.positionX){p.positionX.setTargetAtTime(X,c.currentTime,.1);p.positionY.value=Y;p.positionZ.setTargetAtTime(Z,c.currentTime,.1)}},stop:()=>{S.forEach(s=>{try{s.stop()}catch(e){}});delete this.loops[n]}}},
  stopLoops(){for(const k in this.loops)this.loops[k].set(0)},
  // Babble: vowel-formant syllables, one per ~2.6 letters. rough adds ring modulation for the voice on the line.
  voice(text,o={}){const c=this.ctx;if(!c||c.state!=='running')return 0;const out=this.out(o.x,o.y,o.z,(o.v??.5),2.2);let dst=out;const base=o.pitch||120,rate=o.rate||.115;
    if(o.rough){const r=c.createGain(),l=c.createOscillator(),lg=c.createGain();r.gain.value=.5;l.frequency.value=o.rough;l.type='square';lg.gain.value=.5;l.connect(lg);lg.connect(r.gain);l.start();l.stop(c.currentTime+text.length*rate/2+3);const bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=.6;r.connect(bp);bp.connect(out);dst=r}
    const F=[[730,1090],[530,1840],[390,1990],[570,840],[300,870],[640,1190]];let t=c.currentTime+.03;const n=Math.max(2,Math.round(text.length/2.6));
    for(let i=0;i<n;i++){const ch=text.charCodeAt(Math.floor(i*2.6))||60;if(/[ .,?!]/.test(text[Math.floor(i*2.6)]||'')){t+=rate*.7;continue}const f=F[ch%6],s=c.createOscillator(),d=rate*(.8+(ch%5)*.12);s.type='sawtooth';const p=base*(1+((ch%7)-3)*.035)*(i>n-3?.88:1);s.frequency.setValueAtTime(p,t);s.frequency.linearRampToValueAtTime(p*(o.rough?rnd(.7,1.15):.95),t+d);
      f.forEach((q,k)=>{const b=c.createBiquadFilter(),g=c.createGain();b.type='bandpass';b.frequency.value=q;b.Q.value=7;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(k?.5:.9,t+.02);g.gain.linearRampToValueAtTime(0,t+d);s.connect(b);b.connect(g);g.connect(dst)});if(ch%3===0)this.nz(dst,t,.04,3500,1,.18);s.start(t);s.stop(t+d+.02);t+=d*.92}
    return t-c.currentTime},
  // Jukebox: slow, slightly seasick lounge changes. warp drags the pitch down when the diner goes wrong.
  mus:{on:false,warp:1,next:0,i:0},
  startMusic(){const c=this.ctx,g=this.mg=c.createGain();g.gain.value=0;const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=950;b.Q.value=.45;const p=this.mpan=c.createPanner();p.panningModel='equalpower';p.refDistance=3;p.rolloffFactor=.7;if(p.positionX){p.positionX.value=-8.5;p.positionY.value=1.3;p.positionZ.value=3.2}else p.setPosition(-8.5,1.3,3.2);g.connect(b);b.connect(p);p.connect(this.world)},
  music(on,warp=1){this.mus.on=on;this.mus.warp=warp;if(this.mg)this.mg.gain.setTargetAtTime(on?1.9:0,this.ctx.currentTime,on?1:.25)},
  tick(){const c=this.ctx,m=this.mus;if(!c||!m.on)return;if(m.next<c.currentTime)m.next=c.currentTime+.05;
    const CH=[[0,4,7,11],[9,12,16,19],[2,5,9,12],[7,11,14,17],[4,7,11,14],[9,13,16,19],[2,5,9,14],[7,10,14,17]];
    while(m.next<c.currentTime+.5){const st=m.i%8,ch=CH[(m.i>>3)%8],b=.33/m.warp,t=m.next,f=n=>130.8*Math.pow(2,n/12)*m.warp*(1+Math.sin(t*2.1)*.004),T=(n,d,ty,v)=>this.tone(this.mg,f(n),t,d,ty,v);
      if(st===0||st===5)T(ch[0]-12,.8,'triangle',.5);if(st===0||st===3||st===6)for(const n of ch.slice(1))T(n,.7,'sine',.12);if((m.i*7+(m.i>>3)*3)%5<2)T(ch[(m.i*3)%4]+12,.9,'triangle',.16);if(st%2)this.nz(this.mg,t,.05,6000,.8,.09,'highpass');if(st%4===2)this.nz(this.mg,t,.12,1700,.7,.12);
      m.next+=m.i%2?b*.8:b*1.2;m.i++}}
};
