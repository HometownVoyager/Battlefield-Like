// ─────────────────────────────────────────────────────────────────────────────
// dev/verify-stairsink-20261208.js —— 楼梯"下滑 / 上楼梯必须跳"批 验证
//   批次: 2026-12-08 楼梯踏步被误判为天花板 (headClearance 半径 0.42 与踏步进深同量级)
//        + standHeightSafe lvl3 退回本帧已吃重力的 oldY ⇒ 0.22m/s 匀速下沉
//   用法: node dev/verify-stairsink-20261208.js [--neg]
//     --neg: 负向对照 —— 把两处判据还原成旧写 (stair 豁免关 / lvl3 回 oldY / 半径回 0.42), 期望翻红
// ─────────────────────────────────────────────────────────────────────────────
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const SRC=f=>fs.readFileSync(path.join(root,f),'utf8');
const NEG=process.argv.includes('--neg');
const patchStyle=(el)=>{ if(el&&el.style&&typeof el.style.setProperty!=='function') el.style.setProperty=function(k,v){ this[k]=v; }; return el; };
const _stub=require('./_bootstub.js');
{
const document=_stub.document;
const g=document.getElementById.bind(document), c=document.createElement.bind(document), q=document.querySelector.bind(document);
document.getElementById=(id)=>patchStyle(g(id));
document.createElement=(t)=>patchStyle(c(t));
document.querySelector=(s)=>patchStyle(q(s));
}
function loadRealTHREE(){
const m={exports:{}};
const s={console,Math,JSON,Date,module:m,exports:m.exports,self:null,globalThis:null,
 window:{addEventListener(){},removeEventListener(){},devicePixelRatio:1},
 document:{createElementNS:()=>({style:{}}),createElement:()=>({getContext:()=>null})},
 navigator:{userAgent:'node'},requestAnimationFrame:()=>0,cancelAnimationFrame(){},performance:{now:()=>Date.now()},
 setTimeout:()=>0,clearTimeout(){},URL:{createObjectURL(){return ''},revokeObjectURL(){}},Blob:function(){},Image:function(){},
};
s.self=s; s.globalThis=s;
vm.createContext(s);
vm.runInContext(fs.readFileSync(path.join(root,'dev/vendor/three.min.js'),'utf8'),s,{filename:'dev/vendor/three.min.js'});
return m.exports;
}
const html=SRC('index.html');
const FILES=[...html.matchAll(/src="(js\/[^"?]+)/g)].map(m=>m[1]);
function boot(campIdx){
const T=loadRealTHREE();
T.WebGLRenderer=class{ constructor(){ this.domElement=Object.assign(document.createElement('canvas'),{width:0,height:0}); this.shadowMap={enabled:false,type:0,autoUpdate:true};
 this.setSize=()=>{}; this.setPixelRatio=()=>{}; this.render=()=>{}; this.clear=()=>{}; this.clearDepth=()=>{};
 this.outputColorSpace=''; this.setClearColor=()=>{}; this.setAnimationLoop=()=>{}; } };
const sandbox=_stub.sandbox,document=_stub.document,window=_stub.window;
sandbox.THREE=T; sandbox.window.THREE=T;
const V3c=T.Vector3;
if(!V3c.prototype.addScalar) V3c.prototype.addScalar=function(s){ this.x+=s; this.y+=s; this.z+=s; return this; };
if(!V3c.prototype.divideScalar) V3c.prototype.divideScalar=function(s){ s=s||1; this.x/=s; this.y/=s; this.z/=s; return this; };
T.Object3D.prototype.clear=function(){ this.children.length=0; return this; };
const AP=()=>({value:0,setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}});
class ACStub{
createOscillator(){ return {frequency:AP(),detune:AP(),type:'',start(){},stop(){},connect(){},onended:null}; }
createGain(){ return {gain:AP(),connect(){},disconnect(){}}; }
createBuffer(){ return {getChannelData:()=>new Float32Array(16),duration:1,numberOfChannels:1}; }
createBufferSource(){ return {buffer:null,loop:false,playbackRate:AP(),start(){},stop(){},connect(){},onended:null}; }
createBiquadFilter(){ return {type:'',frequency:AP(),detune:AP(),Q:AP(),connect(){}}; }
createDynamicsCompressor(){ return {threshold:AP(),ratio:AP(),attack:AP(),release:AP(),connect(){}}; }
createStereoPanner(){ return {pan:AP(),connect(){}}; }
resume(){ return Promise.resolve(); } get state(){ return 'running'; } get destination(){ return {}; }
get currentTime(){ return 0; } get sampleRate(){ return 44100; }
}
sandbox.AudioContext=ACStub; sandbox.window.AudioContext=ACStub; sandbox.window.webkitAudioContext=ACStub;
delete sandbox.window.CANNON;
const byId={};
const ctx=vm.createContext(Object.assign({},sandbox));
ctx.document=Object.assign({},document,{getElementById:id=>{ if(!byId[id]){ byId[id]=document.createElement('div'); byId[id].id=id; } return byId[id]; }});
const listeners={};
const addL=(t,f)=>{ (listeners[t]=listeners[t]||[]).push(f); };
ctx.addEventListener=addL; ctx.removeEventListener=()=>{};
ctx.document.addEventListener=addL; ctx.document.removeEventListener=()=>{};
ctx.window=Object.assign({},window,{addEventListener:addL,removeEventListener(){}});
ctx.dispatchEvent=ev=>{ if(!ev.preventDefault) ev.preventDefault=()=>{}; if(!ev.stopPropagation) ev.stopPropagation=()=>{}; for(const f of (listeners[ev.type]||[]).slice()) f(ev); return true; };
ctx.KeyboardEvent=class{ constructor(t,o){ o=o||{}; this.type=t; this.code=o.code; this.repeat=!!o.repeat; } };
ctx.MouseEvent=class{ constructor(t,o){ o=o||{}; this.type=t; this.button=o.button; } };
ctx.globalThis=ctx;
ctx.setTimeout=(f)=>{ try{ f(); }catch(e){ console.log('  [异步桩] '+String(e&&e.stack||e).split('\n').slice(0,2).join(' | ')); } return 0; };
ctx.clearTimeout=()=>{};
ctx.localStorage={_s:{sf_campaign:String(campIdx),sf_exp:'1',sf_pseed:'424242'},getItem(k){return this._s[k]??null;},setItem(k,v){this._s[k]=String(v);},removeItem(k){delete this._s[k];}};
for(const f of FILES){ vm.runInContext(SRC(f),ctx,{filename:f}); }
ctx.G=(s)=>vm.runInContext(s,ctx,{timeout:300000});
ctx.G("document.getElementById('startBtn').onclick();");
ctx.G("player.team=0; player.cls=0; player.spectator=false; player.alive=true; player.deployed=true; player.hp=100; for(let i=0;i<120;i++) updatePlayer(1/60);");
return ctx;
}
const OK=[],BAD=[];
function assert(name,cond,extra){ if(cond){ OK.push(name); console.log(`  ✓ ${name}${extra?'  '+extra:''}`); } else { BAD.push(name); console.log(`  ✗ ${name}${extra?'  '+extra:''}`); } }
// ★负向对照专用: 把 04-collision 的两处旧写整体还原成沙箱里的等价实现 ——
//   ① headClearance 半径 0.42 且**不豁免 stair 盒**(踏步当天花板) ② lvl3 退回本帧已吃重力的 oldY。
//   正向跑新码, --neg 跑这套旧码; 期望 E1/E2 与 C1 翻红 = 探针抓得住用户实报的现象。
const OLD_SAFE=`
standHeightSafe=function(x,z,newY,oldY){
 const cc=(yy,stanceH)=>{
  const head=yy+(stanceH||1.7), lo=yy+0.25, hi=head+1.2;
  let min=Infinity;
  for(const b of BOXES){
   if(b.dead) continue;
   if(b.minY<=lo||b.minY>hi) continue;
   const cx=clamp(x,b.minX,b.maxX), cz=clamp(z,b.minZ,b.maxZ);
   const dx=x-cx, dz=z-cz;
   if(dx*dx+dz*dz<0.42*0.42&&b.minY<min) min=b.minY;
  }
  for(const c of CYLS){
   if(c.y0<=lo||c.y0>hi) continue;
   const dx=x-c.x, dz=z-c.z, rr=c.r+0.42;
   if(dx*dx+dz*dz<rr*rr&&c.y0<min) min=c.y0;
  }
  return min===Infinity?Infinity:min-head;
 };
 const lv=(yy)=>{ if(cc(yy,1.7)>=0) return 0; if(cc(yy,1.25)>=0) return 1; if(cc(yy,0.6)>=0) return 2; return 3; };
 const nL=lv(newY), oL=newY!==oldY?lv(oldY):nL, L=Math.max(nL,oL);
 const out={y:newY,crouch:false,prone:false};
 if(L===3) out.y=oldY;
 else if(L===2) out.prone=true;
 else if(L===1) out.crouch=true;
 return out;
};
`;

// ══ A 组:  Normandy (camp 0) —— 两层小楼实楼梯 + 合成浅踏步 + 下沉/顶头探针 ══
{
const ctx=boot(0);
const G=ctx.G;
if(NEG){ G(OLD_SAFE); console.log('\n  [负向对照] 已把 standHeightSafe/headClearance 还原成 2026-12-08 之前的旧写'); }
const NBOX=G('BOXES.length');
console.log('\n══ A. 两层小楼 8 级实楼梯 (n=8, 踏步进深 0.6, 级高 0.395) ══');
const A=G(`(function(){
 // 取"梯脚落在地形上"的两层小楼标准梯 (n=8 / 级高 0.395) —— 平地上迎面就能走的日常楼梯
 let S=null;
 for(const s of STAIRS){
  if(!(s.n===8&&Math.abs(s.sr-0.395)<0.01)) continue;
  const base=s.topY-s.n*s.sr;
  if(Math.abs(base-heightAt(s.fx,s.fz))<0.35){ S=s; break; }
 }
 if(!S) return {skip:'未找到落地实楼梯'};
 const base=S.topY-S.n*S.sr;
 globalThis._chosen={n:S.n,sr:+S.sr.toFixed(3),base:+base.toFixed(2),footTerr:+heightAt(S.fx,S.fz).toFixed(2),topY:+S.topY.toFixed(2)};
 const dx=S.tx-S.fx, dz=S.tz-S.fz, dl=Math.hypot(dx,dz)||1, ux=dx/dl, uz=dz/dl;
 // 起点 = 梯脚附近最低的 stair 盒(第 1 级踏步)顶上 —— 屋内楼梯梯脚贴墙, 从"前方 1m 地面"起会直接落墙里
 let first=null;
 for(const b of BOXES){
  if(!b.stair||b.dead) continue;
  const cx=(b.minX+b.maxX)/2, cz=(b.minZ+b.maxZ)/2;
  if(Math.hypot(cx-S.fx,cz-S.fz)>2.2) continue;
  if(!first||b.maxY<first.maxY) first=b;
 }
 if(!first) return {skip:'未找到第 1 级踏步盒'};
 const sx=(first.minX+first.maxX)/2, sz=(first.minZ+first.maxZ)/2;
 player.pos.set(sx,first.maxY,sz); player.vel.set(0,0,0);
 player.yaw=Math.atan2(-ux,-uz);
 player.onGround=true; player.crouch=false; player.prone=false; player._autoCrouch=false; player._autoProne=false;
 player.stamina=1; player.hp=100; player.swim=false;
 keys.KeyW=true; keys.KeyA=false; keys.KeyS=false; keys.KeyD=false; keys.Space=false; keys.ShiftLeft=false;
 let lvl3=0, sink=0, prevY=player.pos.y, topY=-1e9;
 for(let k=0;k<420;k++){
  updatePlayer(1/60);
  if(player.pos.y<prevY-0.03&&player.onGround) sink++;
  prevY=player.pos.y; topY=Math.max(topY,player.pos.y);
 }
 keys.KeyW=false;
 return {n:S.n, sr:+S.sr.toFixed(3), topY:+S.topY.toFixed(2), endY:+player.pos.y.toFixed(2),
  best:+topY.toFixed(2), sink:sink, crouch:player.crouch, prone:player.prone};
})()`);
if(A.skip){ assert('A0 两层小楼梯定位',false,A.skip); }
else {
 console.log('  选中: '+JSON.stringify(G('_chosen')));
 assert('A1 走上去 (不靠跳): 终态到顶',A.endY>=A.topY-0.12,`顶${A.topY} 终态${A.endY}`);
 assert('A2 全程无"站在地面却往下沉"',A.sink===0,`下沉帧=${A.sink}`);
}

console.log('\n══ B. 合成浅踏步楼梯 (踏步进深 0.30 < 人体半径 0.42, 级高 0.42, 8 级) ══');
const spot=G(`(function(){
 let best=null; outer:
 for(let x=-80;x<=80;x+=4)for(let z=-80;z<=80;z+=4){
  let mn=1e9,mx=-1e9;
  for(const [dx,dz] of [[0,0],[-2,0],[2,0],[0,-2],[0,2],[0,-4],[0,-6],[0,-8],[0,2.6]]){ const h=heightAt(x+dx,z+dz); mn=Math.min(mn,h); mx=Math.max(mx,h); }
  if(mx-mn>0.25) continue;
  for(const b of BOXES){ const cx=(b.minX+b.maxX)/2, cz=(b.minZ+b.maxZ)/2; if(Math.hypot(cx-x,cz-z)<6) continue outer; }
  if(typeof waterYAt==='function'){ const wy=waterYAt(x,z); if(wy>-1e8) continue; }
  best={x:x,z:z,y:+heightAt(x,z).toFixed(2)}; break outer;
 }
 return best;
})()`);
const B=G(`(function(){
 const SP=${JSON.stringify(spot)}, gy=heightAt(SP.x,SP.z);
 globalThis._stairBoxes=[];
 for(let i=0;i<8;i++){
  const top=gy+0.42*(i+1), bot=gy+0.42*i;
  const bz=SP.z-(i+0.5)*0.30;
  const b=addBoxCollider(SP.x,(top+bot)/2,bz,1.2,top-bot,0.30);
  b.stair=1; _stairBoxes.push(b);
 }
 player.pos.set(SP.x,gy+0.02,SP.z+1.4); player.vel.set(0,0,0);
 player.yaw=0; player.pitch=0;
 player.onGround=true; player.crouch=false; player.prone=false; player._autoCrouch=false; player._autoProne=false;
 player.stamina=1; player.hp=100; player.swim=false;
 keys.KeyW=true; keys.KeyA=false; keys.KeyS=false; keys.KeyD=false; keys.Space=false; keys.ShiftLeft=false;
 let peak=-1e9;
 for(let k=0;k<300;k++){ updatePlayer(1/60); peak=Math.max(peak,player.pos.y); }
 keys.KeyW=false;
 const out={gy:+gy.toFixed(2), top:+ (gy+0.42*8).toFixed(2), peak:+peak.toFixed(2), crouch:player.crouch, prone:player.prone};
 for(const b of _stairBoxes) b.dead=true;
 return out;
})()`);
assert('B1 浅踏步楼梯可逐级走上顶',B.peak>=B.top-0.05,`脚${B.gy}→顶${B.top} 峰值${B.peak}`);

console.log('\n══ C. lvl3 不再把脚按在"本帧已吃重力"的 oldY 上 (合成: 胸高悬板, 非台阶) ══');
const C=G(`(function(){
 const SP=${JSON.stringify(spot)}, gy=heightAt(SP.x,SP.z);
 // 悬板 [脚+0.50, 脚+1.40]: 底面进膝高窗 ⇒ lvl3; 顶面 1.40 > 抬脚档 1.15 ⇒ standHeight 不认它当支撑
 const b=addBoxCollider(SP.x,gy+0.95,SP.z,1.4,0.9,1.4);
 globalThis._slab=b;
 player.pos.set(SP.x,gy,SP.z); player.vel.set(0,0,0);
 player.onGround=true; player.crouch=false; player.prone=false; player._autoCrouch=false; player._autoProne=false;
 player.stamina=1; player.hp=100; player.swim=false;
 keys.KeyW=false; keys.KeyA=false; keys.KeyS=false; keys.KeyD=false; keys.Space=false; keys.ShiftLeft=false;
 const y0=player.pos.y;
 for(let k=0;k<150;k++) updatePlayer(1/60);
 const drift=player.pos.y-y0;
 b.dead=true;
 return {y0:+y0.toFixed(3), drift:+drift.toFixed(3), og:player.onGround?1:0};
})()`);
assert('C1 顶头压不动时不下沉 (150 帧 Δy≤0.02)',Math.abs(C.drift)<=0.02,`Δy=${C.drift}`);

console.log('\n══ D. 顶头保护不回归: 真低顶 (底面=脚+1.00, 正压在身体上) 仍自动趴 ══');
const D=G(`(function(){
 const SP=${JSON.stringify(spot)}, gy=heightAt(SP.x,SP.z);
 const b=addBoxCollider(SP.x,gy+1.2,SP.z,1.6,0.4,1.6);   // [脚+1.00, 脚+1.40]
 globalThis._ceil=b;
 player.pos.set(SP.x,gy,SP.z); player.vel.set(0,0,0);
 player.onGround=true; player.crouch=false; player.prone=false; player._autoCrouch=false; player._autoProne=false;
 player.stamina=1; player.hp=100;
 keys.Space=false;
 for(let k=0;k<60;k++) updatePlayer(1/60);
 const out={prone:player.prone, crouch:player.crouch, y:+player.pos.y.toFixed(3), gy:+gy.toFixed(3)};
 b.dead=true;
 return out;
})()`);
assert('D1 低顶仍把姿态压到趴 (顶头保护在)',D.prone===true,`prone=${D.prone} crouch=${D.crouch}`);
assert('D2 低顶下不下沉',Math.abs(D.y-D.gy)<=0.02,`y=${D.y}/${D.gy}`);
assert('D3 探针卫生: 合成盒全部 dead (不再参与任何查询)',G('BOXES.slice('+NBOX+').every(b=>b.dead)')===true,`新增=${G('BOXES.length')-NBOX} 全 dead`);
}

// ══ E 组: 淞沪 (camp 3) —— 用户实报现场的 9 级丝厂梯 (旧版 1.18 卡住 + 0.22m/s 下沉) ══
{
const ctx=boot(3);
const G=ctx.G;
console.log('\n══ E. 淞沪丝厂 9 级梯 (级高 0.40 / 梯脚 1.18 → 顶 4.78) ══');
const E=G(`(function(){
 let S=null;
 for(const s of STAIRS){ if(s.n>=9&&Math.abs(s.topY-4.78)<0.1){ S=s; break; } }
 if(!S) return {skip:'未找到丝厂梯'};
 const dx=S.tx-S.fx, dz=S.tz-S.fz, dl=Math.hypot(dx,dz)||1, ux=dx/dl, uz=dz/dl;
 const sx=S.fx-ux*0.9, sz=S.fz-uz*0.9;
 player.pos.set(sx,heightAt(sx,sz)+0.02,sz); player.vel.set(0,0,0);
 player.yaw=Math.atan2(-ux,-uz);
 player.onGround=true; player.crouch=false; player.prone=false; player._autoCrouch=false; player._autoProne=false;
 player.stamina=1; player.hp=100; player.swim=false;
 keys.KeyW=true; keys.KeyA=false; keys.KeyS=false; keys.KeyD=false; keys.Space=false; keys.ShiftLeft=false;
 let sink=0, prevY=player.pos.y, peak=-1e9;
 for(let k=0;k<420;k++){
  updatePlayer(1/60);
  if(player.pos.y<prevY-0.03&&player.onGround) sink++;
  prevY=player.pos.y; peak=Math.max(peak,player.pos.y);
 }
 keys.KeyW=false;
 return {n:S.n, topY:+S.topY.toFixed(2), endY:+player.pos.y.toFixed(2), peak:+peak.toFixed(2), sink:sink};
})()`);
if(E.skip){ assert('E0 丝厂梯定位',false,E.skip); }
else {
 assert('E1 走上去: 到达梯顶 4.78',E.peak>=E.topY-0.12,`峰${E.peak} 顶${E.topY}`);
 assert('E2 全程无下沉',E.sink===0,`下沉帧=${E.sink}`);
}
}

console.log(`\n  ${NEG?'NEG':'正向'} ${OK.length} 绿 / ${BAD.length} 红`);
if(BAD.length){ console.log('  红名: '+BAD.join(' · ')); process.exitCode=1; }
