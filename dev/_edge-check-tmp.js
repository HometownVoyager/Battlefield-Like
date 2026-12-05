// 临时核账 (不入册): 三式逐帧 "刃口/刀背/平面 哪一面领先刀尖运动方向" —— 读 _diag-melee-swing-tmp 的 rows JSON
'use strict';
const fs=require('fs');
const r=JSON.parse(fs.readFileSync(__dirname+'/out/_melee-swing-rows.json','utf8'));
const rot=(e,v)=>{const [x,y,z]=e,c1=Math.cos(x),s1=Math.sin(x),c2=Math.cos(y),s2=Math.sin(y),c3=Math.cos(z),s3=Math.sin(z);
return [c2*c3*v[0]-c2*s3*v[1]+s2*v[2], (c1*s3+s1*s2*c3)*v[0]+(c1*c3-s1*s2*s3)*v[1]-s1*c2*v[2], (s1*s3-c1*s2*c3)*v[0]+(s1*c3+c1*s2*s3)*v[1]+c1*c2*v[2]];};
const pt=(o,v)=>{let p=rot(o.gr,v);p=[p[0]+o.gp[0],p[1]+o.gp[1],p[2]+o.gp[2]];p=rot(o.ir,p);p=[p[0]+o.ip[0],p[1]+o.ip[1],p[2]+o.ip[2]];p=rot(o.sr,p);p=[p[0]+o.sp[0],p[1]+o.sp[1],p[2]+o.sp[2]];p=rot(o.rr,p);return [p[0]+o.rp[0],p[1]+o.rp[1],p[2]+o.rp[2]];};
const dir=(o,v)=>rot(o.rr,rot(o.sr,rot(o.ir,rot(o.gr,v))));
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const f=x=>(x>=0?'+':'')+x.toFixed(2);
const TIP=[0,0.008,-0.64];
for(const [k,hit] of [['fpThrust',0.4],['fpSlash',0.35],['fpChop',0.5]]){
const rows=r[k].rows, n=rows.length; let line='';
for(let i=1;i<n-1;i++){
const o=rows[i], nt=i/(n-1);
const a=pt(rows[i-1],TIP), b=pt(rows[i+1],TIP), v=nrm([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
const E=dir(o,[-1,0,0]), S=dir(o,[1,0,0]), N=dir(o,[0,1,0]), N2=N.map(x=>-x), ax=dir(o,[0,0,-1]);
const cands=[['刃口(-X)',E],['刀背(+X)',S],['平面+Y',N],['平面-Y',N2]];
let best=cands[0]; for(const c of cands) if(dot(c[1],v)>dot(best[1],v)) best=c;
const mark=Math.abs(nt-hit)<0.5/(n-1)?' <== 命中帧':'';
line+=`  nt=${nt.toFixed(2)} 领先面=${best[0]} (dot ${f(dot(best[1],v))}) | 刃口朝向 视空间(${E.map(f).join(',')}) 刀轴仰角 ${f(Math.asin(-ax[1]))}${mark}\n`;
}
console.log(`== ${k} (${n} 帧) ==\n`+line);
}
const idle=r.fpChop.idle; const E=dir(idle,[-1,0,0]), S=dir(idle,[1,0,0]), N=dir(idle,[0,1,0]), ax=dir(idle,[0,0,-1]);
console.log('== 举刀位 == 刃口(-X)朝向 视空间('+E.map(f).join(',')+')  刀背(+X)('+S.map(f).join(',')+')  宽面法线+Y('+N.map(f).join(',')+')  刀轴仰角 '+f(Math.asin(-ax[1]))+'  枪件rot('+idle.gr.map(f).join(',')+') 右手('+idle.hp.map(f).join(',')+')');
