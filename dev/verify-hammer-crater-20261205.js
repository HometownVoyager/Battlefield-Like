// ─────────────────────────────────────────────────────────────
// dev/verify-hammer-crater-20261205.js —— 2026-12-05 弹坑浮空膜 × 建造锤动画重做 批验收
//
// 用法: node dev/verify-hammer-crater-20261205.js [--neg]
//   --neg = 阴性对照: 装载前把本批五处修复按文本打歪 (五补丁并施, 一次装载), 红名单必须恰等于 NEG_RED
//          (五补丁 → 八红: A2/A3/B1/B2/B4 五条对认 + 两条 A0 源码钉随补丁同红 + B3 是 N5 肘点漂移的连带)
//
// 用户实报:
//   ① "生成爆炸坑会依据周围的地形来盖上一层黑色的膜, 这没有问题。问题是膜会在那些会被爆炸摧毁/引燃的地物上生成, 导致膜浮空"
//   ② "建造的锤子的动画有非常严重的问题, 锤子以锤头处为轴旋转, 右臂以肩部为轴旋转, 完全是错乱的"
//
// 覆盖:
//   A 弹坑支撑面 (04-collision _crTopCb / 03-terrain registerDynCollider):
//     crush · flora · dGroup · roof · dyn 五类"会消失的盒"不作膜支撑面; 同一只盒去掉标记后照旧支撑 (阳性对照, 防"全不支撑"假绿)
//   B 建造锤刚体链 (10-viewmodel vmHammerPose):
//     锤原点逐帧钉在右拳心 / 袖管断口 (=肘点) 全程定住 / 锤头走满"右上举→下缘落"大弧 /
//     2.2s 沙袋读条恰好 5 记敲击 (敲击序号跨周期整数点不重放) / 走完与 vmAbortAction 两路收尾
//
// 口径: 源码防回退 + 沙箱行为断言 (真 three, 载入清单直接解析自 index.html 的 script 标签)。
// ★量测一律在 inner 局部系里做 (worldToLocal): 根姿态有挂钟呼吸项, 量世界系会把毫秒差读成"手滑走"。
// ─────────────────────────────────────────────────────────────
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const NEG=process.argv.includes('--neg');
const STAMP='20261205a';
const OK=[],BAD=[];
function assert(name,cond,detail){ (cond?OK:BAD).push(name); console.log(`  ${cond?'✓':(NEG?'✗ [阴性] ':'✗ ')}${name}${detail?'  '+detail:''}`); }
function section(t){ console.log('\n══ '+t+' ══'); }
const SRC=f=>fs.readFileSync(path.join(root,f),'utf8');

// ── 阴性对照 (锚点 = 修后原文单行; 找不到/不唯一直接抛, 防"锚点漂移后静默通过") ──
const PATCHES=[
 ['js/04-collision.js','if(b.crush||b.flora||b.dGroup||b.roof||b.dyn) return;','if(false) return;'],   // N1 五类排除整行摘掉 → A2 红
 ['js/03-terrain.js','b.dyn=true;',''],                                                             // N2 运行期盒不打标 (与 N1 并施) → A3 红
 ['js/10-viewmodel.js','VM.hammerM.position.set(gx,gy,gz);','VM.hammerM.position.set(gx,gy+0.05,gz);'],// N3 锤原点离拳心 5cm → B1 红
 ['js/10-viewmodel.js','const ki=Math.floor(VM.stateT*2.6+0.06);','const ki=Math.floor(VM.stateT*2.6);'],// N4 敲击序号回到 floor(x) → B4 红 (跨周期整数点重放)
 ['js/10-viewmodel.js','gy=HM_ELBOW[1]+HM_ARM*F.y,','gy=HM_ELBOW[1]+HM_ARM*F.y+0.1*s,'],             // N5 肘点随摆弧漂 10cm → B2 红
];
const NEG_RED=['A0 弹坑支撑面回调跳过五类会消失的盒 (crush·flora·dGroup·roof·dyn)','A0 registerDynCollider 给运行期盒打 dyn 标',   // 源码钉随补丁同红
 'A2 五类会消失的盒不作弹坑支撑面 (同盒去标后照旧支撑)','A3 运行期动态盒 (registerDynCollider) 打 dyn 标且不作支撑面',
 'B1 锤原点全程钉在右拳心 (锤柄穿拳, 刚体)','B2 袖管断口 (=肘点) 全程定住 (前臂绕肘摆, 不是绕肩端)',
 'B3 锤头走满大弧 (inner 系: 顶 ≥+0.33 / 落 ≤−0.09 / 左摆 ≤−0.09)',   // N5 肘点漂移的连带 (锤头落点被抬高 0.15)
 'B4 沙袋读条 2.2s 恰好 5 记敲击 (序号不重放)'];
const PATCH_MAP={};
if(NEG) for(const [f,from,to] of PATCHES){
 const s=PATCH_MAP[f]!==undefined?PATCH_MAP[f]:SRC(f);
 const n=s.split(from).length-1;
 if(n!==1) throw new Error('阴性对照锚点 '+(n<1?'缺失':'不唯一 ×'+n)+': '+f+' :: '+from);
 PATCH_MAP[f]=s.split(from).join(to);
}
const srcOf=f=>(PATCH_MAP[f]!==undefined?PATCH_MAP[f]:SRC(f));

// ── ① 源码防回退 ──────────────────────────────────────────────
section('① 源码防回退 + 版本戳');
{
 const c=srcOf('js/04-collision.js'), t=srcOf('js/03-terrain.js'), v=srcOf('js/10-viewmodel.js');
 assert('A0 弹坑支撑面回调跳过五类会消失的盒 (crush·flora·dGroup·roof·dyn)',
  c.includes('function _crTopCb(b){')&&c.includes('if(b.dead||b.noTop) return;')&&c.includes('if(b.crush||b.flora||b.dGroup||b.roof||b.dyn) return;'));
 assert('A0 registerDynCollider 给运行期盒打 dyn 标', /function registerDynCollider\([\s\S]{0,400}b\.dyn=true;/.test(t));
 assert('B0 建造锤驱动单源就位 (vmHammerPose; build 分支右手位姿只从它出)',
  v.includes('function vmHammerPose(s){')&&v.includes('handROverride=vmHammerPose(hs);')&&!v.includes('handROverride=_ovR, handROverride.pos.set(0.09,'));
 assert('B0 旧写法退场 (锤子绕锤头的独立位姿字面量 / 右腕绕肩端补偿)',
  !v.includes('VM.hammerM.position.set(0.09,-0.16+swing*0.2,-0.22);')&&!v.includes('handROverride.rot.set(th,0.15,0);')&&!v.includes('const th=-0.2-swing*0.6;'));
 assert('B0 锤建模原点 = 握点 (柄跨 y −0.07..+0.26, 锤头在 +y 0.25)',
  v.includes('bx(vmMats.wood,0.028,0.33,0.028, 0,0.095,0, g);')&&v.includes('bx(vmMats.gun,0.056,0.062,0.13, 0,0.25,0, g);'));
 const sh=SRC('index.html');
 const stamps=[...sh.matchAll(/\?v=([0-9a-z]+)/g)].map(m=>m[1]);
 const uniq=[...new Set(stamps)].sort();
 assert('index.html 版本戳全量唯一 '+STAMP, stamps.length>40&&uniq.length===1&&uniq[0]===STAMP,`戳集合=${uniq.join(' / ')} ×${stamps.length}`);
}

// ── 沙箱装载 (真 three; 载入清单取自 index.html) ─────────────
const stub=require('./_bootstub.js');
const html=SRC('index.html');
const FILES=[...html.matchAll(/src="(js\/[^"?]+)/g)].map(m=>m[1]);
console.log('载入清单: 解析 index.html 得 '+FILES.length+' 个脚本');
const RENDERER_STUB=`
THREE.WebGLRenderer=class{ constructor(o){ this.domElement=(o&&o.canvas)||document.createElement('canvas');
this.shadowMap={enabled:false,type:0,autoUpdate:true}; this.info={render:{calls:0,triangles:0},memory:{}};
this.setSize=()=>{}; this.setPixelRatio=()=>{}; this.render=()=>{}; this.clear=()=>{}; this.clearDepth=()=>{}; this.dispose=()=>{}; this.setAnimationLoop=()=>{}; } };
`;
function boot(campIdx){
 for(const k in stub.byId) delete stub.byId[k];
 const ctx=vm.createContext(Object.assign({},stub.sandbox));
 ctx.document=stub.document; ctx.window=stub.window;
 ctx.localStorage={_s:{sf_campaign:String(campIdx)},getItem(k){return this._s[k]??null;},setItem(k,v){this._s[k]=String(v);},removeItem(k){delete this._s[k];}};
 vm.runInContext(fs.readFileSync(path.join(root,'dev/vendor/three.min.js'),'utf8'),ctx,{filename:'three.min.js'});
 vm.runInContext('THREE = globalThis.THREE;',ctx,{filename:'bind-three'});
 vm.runInContext(RENDERER_STUB,ctx,{filename:'stub-renderer'});
 for(const f of FILES) vm.runInContext(srcOf(f),ctx,{filename:f});
 return ctx;
}
const ctx=boot(parseInt(process.env.CAMP||'2',10));
const J=e=>JSON.parse(vm.runInContext('JSON.stringify('+e+')',ctx,{timeout:600000}));

// ── ② A 弹坑支撑面: 行为 ─────────────────────────────────────
section('② A 弹坑支撑面 (沙箱直调 craterBoxTop; 逐类: 打标→跳过 / 去标→支撑)');
{
 const r=J(`(function(){
 window.RGRID_OFF=true;                       // 全量遍历路径 (与 RGRID 候选集等价, 免索引窗口干扰)
 const probe=(x,z)=>{ try{ return craterBoxTop(x,z,1e9); }catch(e){ return NaN; } };
 let pt=null;
 for(const c of [[4321.5,4321.5],[-4321.5,4321.5],[4321.5,-4321.5]]) if(probe(c[0],c[1])===-1e9){ pt=c; break; }
 if(!pt){ for(let i=0;i<60&&!pt;i++) for(let j=0;j<60&&!pt;j++){ const x=-270+i*9.1,z=-270+j*9.1; if(probe(x,z)===-1e9) pt=[x,z]; } }
 if(!pt) return {err:'no free spot'};
 const x=pt[0],z=pt[1], out={pt:pt};
 const mk=(cy,fl)=>{ const b=addBoxCollider(x,cy,z,2,0.2,2); if(fl) b[fl]=true; return b; };
 const A=mk(5.0,null); out.perm=craterBoxTop(x,z,9);
 out.skip={}; out.keep={};
 for(const f of ['crush','flora','dGroup','roof']){ const b=mk(6,f); out.skip[f]=craterBoxTop(x,z,9); b[f]=false; out.keep[f]=craterBoxTop(x,z,9); b.dead=true; }
 const d=registerDynCollider(x,8,z,2,0.2,2); out.dynFlag=!!d.dyn; out.dynTop=craterBoxTop(x,z,9); d.dyn=false; out.dynKeep=craterBoxTop(x,z,9); killDynCollider(d);
 out.perm2=craterBoxTop(x,z,9);
 A.dead=true; out.none=craterBoxTop(x,z,9);
 window.RGRID_OFF=false;
 return out; })()`);
 if(r.err){ assert('A 沙箱找到无盒空地',false,r.err); }
 else{
  const f=v=>JSON.stringify(v);
  assert('A1 无标永久盒照旧作弹坑支撑面 (阳性对照)', Math.abs(r.perm-5.1)<1e-6&&Math.abs(r.perm2-5.1)<1e-6,`perm=${r.perm} perm2=${r.perm2}`);
  const FL=['crush','flora','dGroup','roof'];
  assert('A2 五类会消失的盒不作弹坑支撑面 (同盒去标后照旧支撑)',
   FL.every(k=>r.skip[k]===5.1&&Math.abs(r.keep[k]-6.1)<1e-6),`skip=${f(r.skip)} keep=${f(r.keep)}`);
  assert('A3 运行期动态盒 (registerDynCollider) 打 dyn 标且不作支撑面', r.dynFlag===true&&r.dynTop===5.1&&Math.abs(r.dynKeep-8.1)<1e-6,`dynFlag=${r.dynFlag} dynTop=${r.dynTop} dynKeep=${r.dynKeep}`);
  assert('A4 全部摘除后无支撑面 (哨兵 -1e9)', r.none===-1e9,`none=${r.none}`);
 }
}

// ── ③ B 建造锤刚体链: 行为 ───────────────────────────────────
section('③ B 建造锤刚体链 (沙箱 60fps 逐帧推 updateViewModel; inner 局部系量测)');
{
 const r=J(`(function(){
 const d=WPN_DEFS.m1carb;
 player.curW={key:'m1carb',def:d,mag:d.mag,reserve:d.reserve};
 player.ads=false; player.sprinting=false; player.crouch=false; player.prone=false;
 player.onGround=true; player.braced=false; player.leanT=0; player.landDip=0;
 player.vel={x:0,y:0,z:0}; player.mouseDX=0; player.mouseDY=0; player.holdBreath=false;
 player.nadeHeld=false; player.bandaging=0; player.pendingBuild=null;
 vmEquip('m1carb',0);
 for(let i=0;i<40;i++) updateViewModel(1/60,player);            // draw 走完回 idle
 const R={hits:[],exec:0,maxGap:0,elbowDrift:0,headYmax:-9,headYmin:9,headXmin:9,headXmax:-9,frames:0,visFrames:0};
 const oP=vmPlayOnce, oE=engBuildExec;
 vmPlayOnce=function(id,fn){ const k=String(id); if(k.indexOf('bk')===0&&!vmSndFlags[k]) R.hits.push(k); return oP(id,fn); };   // 只记"真放音"的那一次 (同序号后续帧被 vmSndFlags 挡掉)
 engBuildExec=function(p){ R.exec++; };
 player.pendingBuild={type:'sandbag',cost:1,zp:0,tx:player.x+2,tz:player.z+2,ry:0};
 VM.state='build'; VM.stateT=0; VM.stateDur=BUILD_TIME.sandbag; vmResetSndFlags();
 const p=new THREE.Vector3(), h=new THREE.Vector3(), e=new THREE.Vector3();
 let e0=null, hid=0;
 while(VM.state==='build'&&R.frames<600){
  updateViewModel(1/60,player); R.frames++;
  if(VM.state!=='build') break;
  if(!VM.hammerM.visible) hid++;
  VM.inner.updateMatrixWorld(true);
  p.set(0,0,-VM_PALM_L); VM.arms.R.localToWorld(p); VM.inner.worldToLocal(p);       // 右拳心
  const g=VM.hammerM.position;                                                        // 锤原点 (=握点)
  R.maxGap=Math.max(R.maxGap,Math.hypot(p.x-g.x,p.y-g.y,p.z-g.z));
  e.set(0,0,0.25); VM.arms.R.localToWorld(e); VM.inner.worldToLocal(e);              // 袖管断口 = 肘点
  if(!e0) e0=e.clone();
  R.elbowDrift=Math.max(R.elbowDrift,Math.hypot(e.x-e0.x,e.y-e0.y,e.z-e0.z));
  h.set(0,0.25,0); VM.hammerM.localToWorld(h); VM.inner.worldToLocal(h);             // 锤头中心
  R.headYmax=Math.max(R.headYmax,h.y); R.headYmin=Math.min(R.headYmin,h.y);
  R.headXmin=Math.min(R.headXmin,h.x); R.headXmax=Math.max(R.headXmax,h.x);
 }
 vmPlayOnce=oP; engBuildExec=oE;
 R.hid=hid; R.endState=VM.state; R.hammerVis=VM.hammerM.visible; R.gunVis=VM.gunParts.gun.visible;
 R.hitN=R.hits.length; R.hitUnique=new Set(R.hits).size;
 // 打断路: 再开一锤, 0.3s 后 vmAbortAction
 player.pendingBuild={type:'sandbag',cost:1,zp:0,tx:player.x+2,tz:player.z+2,ry:0};
 VM.state='build'; VM.stateT=0; VM.stateDur=2.2; vmResetSndFlags();
 for(let i=0;i<18;i++) updateViewModel(1/60,player);
 R.midVis=VM.hammerM.visible; R.midState=VM.state;
 vmAbortAction();
 R.abState=VM.state; R.abHammer=VM.hammerM.visible; R.abGun=VM.gunParts.gun.visible; R.abArmL=VM.arms.L.visible;
 player.pendingBuild=null;
 return R; })()`);
 const n=v=>Number(v).toFixed(4);
 assert('B1 锤原点全程钉在右拳心 (锤柄穿拳, 刚体)', r.maxGap<1e-6,`最大间距 ${r.maxGap.toExponential(2)} m / ${r.frames} 帧`);
 assert('B2 袖管断口 (=肘点) 全程定住 (前臂绕肘摆, 不是绕肩端)', r.elbowDrift<0.005,`最大漂移 ${n(r.elbowDrift)} m`);
 assert('B3 锤头走满大弧 (inner 系: 顶 ≥+0.33 / 落 ≤−0.09 / 左摆 ≤−0.09)', r.headYmax>=0.33&&r.headYmin<=-0.09&&r.headXmin<=-0.09,
  `y ${n(r.headYmin)}..${n(r.headYmax)}  x ${n(r.headXmin)}..${n(r.headXmax)}`);
 assert('B4 沙袋读条 2.2s 恰好 5 记敲击 (序号不重放)', r.hitN===5&&r.hitUnique===5,`敲击 ${r.hitN} 记 / 去重 ${r.hitUnique}`);
 assert('B5 走完收尾: 回 idle · 锤收 · 枪回 · engBuildExec 恰一次', r.endState==='idle'&&r.hammerVis===false&&r.gunVis===true&&r.exec===1,
  `state=${r.endState} hammer=${r.hammerVis} gun=${r.gunVis} exec=${r.exec}`);
 assert('B6 打断收尾 (vmAbortAction): 回 idle · 锤收 · 枪回 · 左臂还', r.midVis===true&&r.midState==='build'&&r.abState==='idle'&&r.abHammer===false&&r.abGun===true&&r.abArmL===true,
  `mid=${r.midState}/${r.midVis} → ${r.abState}/hammer=${r.abHammer}/gun=${r.abGun}/armL=${r.abArmL}`);
 assert('B7 读条期间锤件逐帧可见 (无隐帧)', r.hid===0,`隐帧 ${r.hid}`);
}

// ── 判定 ──────────────────────────────────────────────────────
console.log(`\n${NEG?'[阴性对照] ':''}验收: ${OK.length} 通过 / ${BAD.length} 失败`);
if(NEG){
 const miss=NEG_RED.filter(n=>!BAD.includes(n)), extra=BAD.filter(n=>!NEG_RED.includes(n));
 if(miss.length||extra.length){ console.log('阴性对照对认失败: 应红未红='+JSON.stringify(miss)+' 不应红却红='+JSON.stringify(extra)); process.exit(1); }
 console.log('阴性对照成立: 红名单恰等于对认名单 ('+NEG_RED.length+' 条)');
}else if(BAD.length){ process.exit(1); }
