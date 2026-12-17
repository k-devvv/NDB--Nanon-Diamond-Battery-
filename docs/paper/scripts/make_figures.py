# Regenerates docs/paper/figures from validation/design_study_results.json (run from the repo root).
import json, math, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
d=json.load(open('validation/design_study_results.json'))
A=d['A']; B=d['B']
plt.rcParams.update({'font.size':11,'font.family':'DejaVu Sans'})
C1,C2,C3,C4='#e0115f','#2c6e7a','#7a8a96','#111'
fig,ax=plt.subplots(1,2,figsize=(10.5,4.3))
ts=[r['ts'] for r in A]
ax[0].plot(ts,[r['eta']*100 for r in A],'o-',color=C1,label='total efficiency')
ax[0].plot(ts,[r['fdia']*100 for r in A],'s--',color=C2,label='decay energy reaching diamond')
ax[0].set_xscale('log'); ax[0].set_xlabel('Ni-63 source thickness (µm)'); ax[0].set_ylabel('%'); ax[0].legend(frameon=False)
ax[0].set_title('Thin sources waste less energy')
for t2,c in [(1,C1),(2,C2),(6,C4),(15,C3)]:
    rows=[r for r in B if r['t2']==t2]
    ax[1].errorbar([r['ts'] for r in rows],[r['uW_cm3_100']*0.2 for r in rows],yerr=[r['sd']*0.2 for r in rows],fmt='o-',color=c,capsize=3,label=f'{t2} µm converters' + (' (demonstrated)' if t2==15 else ''))
ax[1].set_xscale('log'); ax[1].set_xticks([0.25,0.5,1,2,3]); ax[1].set_xticklabels(['0.25','0.5','1','2','3']); ax[1].minorticks_off(); ax[1].set_xlabel('Ni-63 source thickness (µm)'); ax[1].set_ylabel('µW per cm³ of stack (20% Ni-63)')
ax[1].set_title('Periodic stack: thick sources, thin converters'); ax[1].legend(frameon=False,fontsize=9,loc='upper right',bbox_to_anchor=(1.0,0.60))
for a in ax: a.spines['top'].set_visible(False); a.spines['right'].set_visible(False)
fig.tight_layout(); fig.savefig('docs/paper/figures/fig1_source_thickness.png',dpi=150)
lam=math.log(2)/5700; nC=1.763e23; ppb=nC*1e-9
fig,ax=plt.subplots(figsize=(6.4,4.3)); days=[10**(i/20) for i in range(-40,81)]
for e,c in [(0.001,C3),(0.01,C2),(0.1,C1)]:
    ax.plot(days,[lam*e*nC*(t/365.25)/ppb for t in days],color=c,label=f'{e*100:g}% C-14 in the converter')
ax.axhline(5,ls='--',color='#555'); ax.text(0.012,6.5,'5 ppb: growth spec of electronic-grade CVD (not a failure limit)',fontsize=8)
ax.axhline(1000,ls=':',color='#555'); ax.text(0.012,1300,'1 ppm',fontsize=9)
ax.set_xscale('log'); ax.set_yscale('log'); ax.set_xlim(0.01,1e4); ax.set_ylim(0.1,1e6); ax.set_xlabel('time (days)'); ax.set_ylabel('substitutional nitrogen created (ppb)')
ax.set_title('C-14 → N-14 inside a C-14-bearing converter'); ax.legend(frameon=False,loc='lower right',fontsize=9)
ax.spines['top'].set_visible(False); ax.spines['right'].set_visible(False)
fig.tight_layout(); fig.savefig('docs/paper/figures/fig2_transmutation.png',dpi=150); print('ok')
