require('../src/transport.js');require('../src/device.js');require('../src/sim.js');const {ETR,DEV,SIM}=globalThis;const q=1.602e-19;
const base={type:'schottky',t2:15,N2:1e11,mue:2000,muh:1800,tau2:30,tauQN:30,Sb:1e7,Sf:1e4,Rsh:1e15,phiB:2.28,nTE:1.1};
const metal=[{mat:'platinum',t_um:0.01}];
// CEA: fit barrier to Voc 1.85 V at 20 keV, 5.19 nA, assumed 0.01 cm2
const c=SIM.beamCfg(20,base,metal,5),A=new SIM.Accum(c);A.step(15000);const g=A.gen([c.dev],5.19e-9/q/0.01);
let lo=1,hi=3.5;for(let i=0;i<50;i++){const m=(lo+hi)/2;const r=DEV.iv(DEV.setup({...base,phiB:m}),g);if(r.Voc<1.85)lo=m;else hi=m;}const pb=(lo+hi)/2;
const r=DEV.iv(DEV.setup({...base,phiB:pb}),g);const o=DEV.setup({...base,phiB:pb}),d0=DEV.depletion(o,0),dm=DEV.depletion(o,r.Vm);
console.log('CEA phiB',pb.toFixed(3),'Isc uA',(r.Isc*0.01*1e6).toFixed(2),'FF',r.FF.toFixed(3),'CCE',(r.cce*100).toFixed(2),'W0',(d0.b*1e4).toFixed(1),'Wm',(dm.b*1e4).toFixed(1));
for(const t2 of [4,6,8]){const s={...base,t2,phiB:pb};const cfg=SIM.isoCfg({iso:'ni63',ts:2,dev:s,metal,backing:0,sandwich:true});
 for(const seed of [0]){const A2=new SIM.Accum({...cfg,seed});A2.step(20000);const act=SIM.activity('ni63',2,0.2),g2=A2.gen(cfg.dev,act,cfg.mirror),Pdec=act*17.43e3*q;
  const o2=DEV.setup(s),rr=DEV.iv(o2,g2),dm2=DEV.depletion(o2,rr.Vm);
  const yl=[];for(const area of [4.5e-4,0.01,1]){const rnd=ETR.mulberry32(5);const gn=()=>{let u=0;while(!u)u=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*rnd());};let pass=0;
   for(let i=0;i<300;i++){const qq={...s};qq.tauQN*=Math.exp(.5*gn());qq.tau2*=Math.exp(.5*gn());qq.Sf*=Math.exp(.69*gn());qq.t2*=1+.08*gn();qq.N2*=Math.exp(.18*gn());qq.phiB+=.05*gn();if(rnd()<1-Math.exp(-19*area))qq.Rsh=1e4;const x=DEV.iv(DEV.setup(qq),g2,{n:90});if(x.cceOp>=0.97&&x.Pm/rr.Pm>=0.9)pass++;}yl.push((pass/3).toFixed(1));}
  for(const tq of [1,10]){const x=DEV.iv(DEV.setup({...s,tau2:tq,tauQN:tq}),g2);yl.push('tau'+tq+':'+(x.cceOp*100).toFixed(1));}
  console.log('PIM t2',t2,'seed',seed,'CCEmpp',(rr.cceOp*100).toFixed(2),'Voc',rr.Voc.toFixed(2),'FF',rr.FF.toFixed(3),'eta',(rr.Pm*2/Pdec*100).toFixed(2),'Wm',(dm2.b*1e4).toFixed(1),'yield(0.045mm2/1mm2/1cm2)',yl.join(' '));}}
