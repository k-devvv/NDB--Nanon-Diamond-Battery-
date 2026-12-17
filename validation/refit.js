require('../src/transport.js');require('../src/device.js');require('../src/sim.js');const {ETR,DEV,SIM}=globalThis;const q=1.602e-19;
const E=[5,10,15,20],Qm=[0.25,0.73,0.95,0.93],Fm={10:0.864,15:0.848,20:0.824};
const base={type:'pn',T:300,dt:'n',t0:0.05,t2:2.4,N2:1e16,comp2:0.13,t3:2.1,N3:3e19,mue:2000,muh:1800,tau2:1,tau3:0.3,tauQN:22,Sf:1e4,Sb:1e7,Rsh:1e15,area:4.5e-4,squares:0.5};
const rate=1e-9/q/base.area;let best=null;
for(const au of [0.008,0.012,0.018]){const metal=[{mat:'titanium',t_um:0.01},{mat:'molybdenum',t_um:0.01},{mat:'gold',t_um:au}];
 const G={};for(const e of E){const c=SIM.beamCfg(e,base,metal,20);const A=new SIM.Accum(c);A.step(12000);G[e]={g:A.gen([c.dev],rate),eta:A.nBack/A.N};}
 const lg=(a,b,n)=>Array.from({length:n},(_,i)=>Math.pow(10,a+(b-a)*i/(n-1)));
 for(const tq of lg(-1,3,17))for(const sf of lg(2,7,16))for(const t0 of [0.02,0.05,0.08]){const s={...base,tauQN:tq,Sf:sf,t0};const o=DEV.setup(s);
  const r=E.map((e,i)=>G[e].g.Edep_keV*DEV.collectedFraction(o,G[e].g,0)/(e*(1-G[e].eta))-Qm[i]);const sse=r.reduce((a,b)=>a+b*b,0);if(!best||sse<best.sse)best={sse,s,au,G,metal,r};}}
console.log('Q fit: Au',best.au,'tauQN',best.s.tauQN.toFixed(2),'Sf',best.s.Sf.toExponential(1),'t0',best.s.t0,'rms',Math.sqrt(best.sse/4).toFixed(3),'resid',best.r.map(x=>(x*100).toFixed(1)).join('/'));
const G=best.G;
function jfit(nx){let lo=-80,hi=0;for(let i=0;i<70;i++){const m=(lo+hi)/2;const r=DEV.iv(DEV.setup({...best.s,J0x:Math.pow(10,m),nx}),G[15].g);if(r.Voc>4.26)lo=m;else hi=m;}return Math.pow(10,(lo+hi)/2);}
let bn=null;for(let nx=1.5;nx<=8;nx+=0.25){const J0x=jfit(nx);const o=DEV.setup({...best.s,J0x,nx});let e=0;for(const k of [10,15,20]){const r=DEV.iv(o,G[k].g);e+=(r.FF-Fm[k])**2;}if(!bn||e<bn.e)bn={e,nx,J0x};}
console.log('ideality fit nx',bn.nx,'J0x',bn.J0x.toExponential(3),'rmsFF',Math.sqrt(bn.e/3).toFixed(3));
const F={...best.s,J0x:bn.J0x,nx:bn.nx};const o=DEV.setup(F);console.log('Vbi',o.Vbi.toFixed(3));
for(const e of E){const r=DEV.iv(o,G[e].g);console.log(e,'Voc',r.Voc.toFixed(3),'FF',r.FF.toFixed(3),'Pout/Pbeam',(r.Pm/(rate*e*1e3*q)*100).toFixed(1));}
for(const T of [80,100,125,150,200,250,300]){const r=DEV.iv(DEV.setup({...F,T}),G[15].g);console.log('T',T,'eff',(r.Pm/(rate*15e3*q)*100).toFixed(1),'Voc',r.Voc.toFixed(2),'Rs',r.Rs.toExponential(1));}
// Ni-63 sandwich prediction, and sensitivity to assumed beam current (refit J0x at 0.1 and 10 nA)
const cfg=SIM.isoCfg({iso:'ni63',ts:2,dev:F,metal:best.metal,backing:0,sandwich:true});const A=new SIM.Accum(cfg);A.step(20000);
const act=SIM.activity('ni63',2,0.2),gi=A.gen(cfg.dev,act,cfg.mirror),Pdec=act*17.43e3*q;
for(const Ib of [1e-10,1e-9,1e-8]){const r15={...G[15].g,rate:Ib/q/base.area};let lo=-80,hi=0;for(let i=0;i<70;i++){const m=(lo+hi)/2;const r=DEV.iv(DEV.setup({...F,J0x:Math.pow(10,m)}),r15);if(r.Voc>4.26)lo=m;else hi=m;}
 const J0=Math.pow(10,(lo+hi)/2);const r=DEV.iv(DEV.setup({...F,J0x:J0,area:4.5e-4}),gi);console.log('beam',Ib,'J0x',J0.toExponential(2),'Ni63 CCEmpp',(r.cceOp*100).toFixed(1),'Voc',r.Voc.toFixed(2),'FF',r.FF.toFixed(3),'eta',(r.Pm*2/Pdec*100).toFixed(2));}
console.log(JSON.stringify({metal:best.metal,s:F}));
