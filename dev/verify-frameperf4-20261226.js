// ─────────────────────────────────────────────────────────────
// dev/verify-frameperf4-20261226.js —— 2026-12-26 卡顿快修批验收
//   B 手雷爆点预演分帧: 帧内步数预算 NADE_PRED_BUDGET=60 + 便宜门 (烟雾/自己/友军免伤) 前置, 结果与同步预演逐位相同
//   C 坦克悬挂采高按相机距离分档: 60m 内逐帧 / 60~150m 每 4 帧 / 更远每 8 帧, 采样值有限
//   E Bot 迫击炮每队上限 6: 满额退役最旧的无人 Bot 炮, 玩家自己的不计入不被退役
//   D 士兵枪模不投影 / CSS 全屏遮罩 will-change:opacity (源码钉)
// 用法: node dev/verify-frameperf4-20261226.js [--neg]
//   --neg 阴性对照: 逐补丁组隔离 boot (N1 预算摘除 / N2 便宜门退回预演之后 / N3 悬挂分档摘除 /
//        N4 迫击炮上限摘除 / N5 枪模投影恢复 / N6 will-change 摘除), 每组须 ≥1 红.
// 口径: boot 与 verify-autoexit-nadewarn-20261208 同款 (真 three + index.html 全脚本链 + startBtn 开局).
// ─────────────────────────────────────────────────────────────
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const NEG=process.argv.includes('--neg');
let OK=[],BAD=[];
function assert(name,cond,detail){ (cond?OK:BAD).push(name); if(!NEG) console.log(`  ${cond?'✓':'✗'} ${name}${detail?'  '+detail:''}`); }
function section(t){ if(!NEG) console.log('\n══ '+t+' ══'); }
const LC=require('./_loadcache.js');
const SRC=f=>LC.src(root,f);
const patchStyle=(el)=>{ if(el&&el.style&&typeof el.style.setProperty!=='function') el.style.setProperty=function(k,v){ this[k]=v; }; return el; };
const _stub=require('./_bootstub.js');
// ── 阴性对照补丁组 (每组一次隔离 boot) ──
const PATCHES=[
 [['js/13-combat.js','const k=Math.min(_nadePredInPass?NADE_PRED_BUDGET-_nadePredUsed:NADE_PRED_MAXSTEP,left);','const k=left;']],
 [['js/13-combat.js','if(n.thrower===player) return 0;',''],
  ['js/13-combat.js','if(!bp) return 0;','if(!bp) return 0;\nif(n.thrower===player) return 0;']],
 [['js/15-vehicles.js','_sk=cdsq<3600?1:(cdsq<22500?4:8);','_sk=1;']],
 [['js/06-engineering.js','if(cnt>=MORTAR_TEAM_CAP){','if(false){']],
 [['js/11-soldiers.js','g.traverse(o=>{ if(o.isMesh) o.castShadow=false; });','g.traverse(o=>{ if(o.isMesh) o.castShadow=true; });']],
 [['css/style.css','#dmgOv { position:absolute; inset:0; background:radial-gradient(ellipse at center, transparent 40%, rgba(160,0,0,.55) 100%); opacity:0; will-change:opacity; }',
   '#dmgOv { position:absolute; inset:0; background:radial-gradient(ellipse at center, transparent 40%, rgba(160,0,0,.55) 100%); opacity:0; }']],
];
const NEG_NAME=['N1 预算摘除 (一帧算到底)','N2 便宜门退回预演之后','N3 悬挂分档摘除 (逐帧采)','N4 迫击炮上限摘除','N5 枪模投影恢复','N6 will-change 摘除'];
let PATCH_MAP={};
let srcOf=f=>(PATCH_MAP[f]!==undefined?PATCH_MAP[f]:SRC(f));
function setGroup(gi){
 for(const k in PATCH_MAP) delete PATCH_MAP[k];
 if(gi<0) return;
 for(const [f,from,to] of PATCHES[gi]){
  const s=PATCH_MAP[f]!==undefined?PATCH_MAP[f]:SRC(f);
  const i=s.indexOf(from);
  if(i<0||i!==s.lastIndexOf(from)) throw new Error('阴性对照锚点缺失/不唯一: '+f+' :: '+from.slice(0,60));
  PATCH_MAP[f]=s.split(from).join(to);
 }
}
const STAMP='20261226a';

function loadRealTHREE(){
	const m={exports:{}};
	const s={console,Math,JSON,Date,module:m,exports:m.exports,self:null,globalThis:null,
		window:{addEventListener(){},removeEventListener(){},devicePixelRatio:1},
		document:{createElementNS:()=>({style:{}}),createElement:()=>({style:{},getContext:()=>null})},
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
const REAL_THREE=loadRealTHREE();

function bootWorld(){
function boot(campIdx){
	const T=REAL_THREE;
	T.WebGLRenderer=class{ constructor(){ this.domElement=Object.assign(document.createElement('canvas'),{width:0,height:0}); this.shadowMap={enabled:false,type:0,autoUpdate:true};
		this.setSize=()=>{}; this.setPixelRatio=()=>{}; this.render=()=>{}; this.clear=()=>{}; this.clearDepth=()=>{};
		this.outputColorSpace=''; this.setClearColor=()=>{}; this.setAnimationLoop=()=>{}; } };
	const stub=_stub;
	const sandbox=stub.sandbox,document=stub.document,window=stub.window;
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
	ctx.localStorage={_s:{sf_campaign:String(campIdx),sf_exp:'0',sf_pseed:'424242',sf_autoexit:'1'},getItem(k){return this._s[k]??null;},setItem(k,v){this._s[k]=String(v);},removeItem(k){delete this._s[k];}};
	const SCR_OF=boot._scr||(boot._scr={});
	for(const f of FILES){ let sc=SCR_OF[f]; if(!sc){ sc=new vm.Script(srcOf(f),{filename:f}); SCR_OF[f]=sc; } sc.runInContext(ctx); }
	return ctx;
}
let IDX=-1;
{
const c0=vm.createContext({console:{log(){},warn(){},error(){}},location:{search:''},localStorage:{_s:{},getItem:()=>null,setItem(){},removeItem(){}},window:{},navigator:{},Math,JSON,Object,Array,Number,String,Boolean,Date,parseInt,parseFloat});
LC.script(root,'js/00-config.js').runInContext(c0);
IDX=vm.runInContext('CAMPAIGNS.findIndex(c=>c.id==="normandy")',c0); }
boot._scr={};
const ctx=boot(IDX);
const G=s=>vm.runInContext(s,ctx,{timeout:300000});
let err=null;
try{ G("document.getElementById('startBtn').onclick();"); }catch(e){ err='start: '+String(e&&e.stack||e).split('\n').slice(0,2).join(' | '); }
if(!err) try{ G("player.team=0; player.cls=0; player.spectator=false; player.alive=true; player.deployed=true;"); }catch(e){ err='playerInit: '+String(e&&e.stack||e).split('\n').slice(0,2).join(' | '); }
assert('⓪ 前置: 开局+玩家就位',!err&&G('typeof tanks==="object"&&tanks.length>0')===true,err||'');
return {ctx,G};
}

// ── 源码钉 (不依赖 boot) ──
function sourceChecks(){
section('① 源码防回退');
const LF=String.fromCharCode(10);
const s13=srcOf('js/13-combat.js'),s15=srcOf('js/15-vehicles.js'),s06=srcOf('js/06-engineering.js'),s11=srcOf('js/11-soldiers.js'),
 css=srcOf('css/style.css'),ih=SRC('index.html'),gf=SRC('dev/_game_files.txt');
const tf=s13.slice(s13.indexOf('function nadeThreatToPlayer(n){'),s13.indexOf('function updateNades(dt,rdt){'));
const iBp=tf.indexOf('const bp=nadeBlastPoint(n);');
assert('B-源码: 预演分帧预算 60 步/帧 + 帧内标志 + 待续状态挂弹体, 旧共享暂存 _nwSt 已摘',
 s13.includes('NADE_PRED_MAXSTEP=480, NADE_PRED_BUDGET=60;')&&s13.includes('let _nadePredUsed=0, _nadePredInPass=false;')
 &&s13.includes('if(!st){')&&s13.includes('n._predSt=st;')&&s13.includes('return n._blastP||null;')&&s13.includes('if(k<=0) return null;')&&s13.includes('NADE_PRED_BUDGET-_nadePredUsed')&&!s13.split(LF).filter(l=>!l.trimStart().startsWith('//')).join(LF).includes('_nwSt'));   // 先剥行注释 (注释里解释了旧 _nwSt)
assert('B-源码: 威胁判定里 烟雾/自己/友军免伤/弹种 四门全在预演之前, 未算完按无威胁',
 iBp>0&&tf.indexOf('if(n.smokeN) return 0;')<iBp&&tf.indexOf('if(n.thrower===player) return 0;')<iBp
 &&tf.indexOf('if(exploFriendlyImmune(player,n.thrower,n.team,kind===\'frag\')) return 0;')<iBp&&tf.indexOf('if(!B) return 0;')<iBp
 &&tf.includes('if(!bp) return 0;'));
assert('B-源码: updateNades 帧首重置预算/置帧内标志, 帧尾清标志',
 s13.includes('_nadePredInPass=true; _nadePredUsed=0;')&&s13.includes('nearNadeMin=n.threatD;\n}\n_nadePredInPass=false;')
 ||s13.includes('_nadePredInPass=true; _nadePredUsed=0;')&&s13.includes('nearNadeMin=n.threatD;\n}\r\n_nadePredInPass=false;'));
assert('C-源码: 悬挂采样距离分档 60/150m = 逐帧/4帧/8帧 + 各车相位序号 + 轮采样沿用 ud.wgh',
 s15.includes('_sk=cdsq<3600?1:(cdsq<22500?4:8);')&&s15.includes('let _suspSeq=0;')&&s15.includes('this._suspF=_suspSeq++;')
 &&s15.includes('if(doS||ud.wgh===undefined){')&&s15.includes('ud.wgh=tankSurfH(wx,wz);')&&s15.includes('const wgh=ud.wgh;'));
assert('E-源码: Bot 迫击炮每队上限 6 + 退役函数 (只退 user==null 的 Bot 炮)',
 s06.includes('const MORTAR_TEAM_CAP=6;')&&s06.includes('function _retireMortar(m){')
 &&s06.includes('if(m.alive&&!m.user&&!m.owner.isPlayer&&m.owner.team===owner.team){ _retireMortar(m); break; }'));
assert('D-源码: 士兵枪模不投影 (枪模缓存构建处置 false, 在挂枪 mountGunModel 之前), isWire 平方距离',
 s11.includes('root.traverse(o=>{ if(o.isMesh){ o.castShadow=true; } });')&&s11.includes('g.traverse(o=>{ if(o.isMesh) o.castShadow=false; });')&&s11.includes('_wgCache.set(ck,g);')
 &&s06.includes('const dx=w.x-x,dz=w.z-z;if(dx*dx+dz*dz<w.r*w.r) return w;'));
assert('CSS-源码: 三张全屏遮罩 (受击/压制/低血) will-change:opacity',
 ['#dmgOv ','#lowOv ','#supOv '].every(id=>{ const i=css.indexOf(id+'{ position:absolute;'); const j=css.indexOf('\n',i); return i>=0&&css.slice(i,j).includes('will-change:opacity;'); }));
assert(`版本戳 ${STAMP}: index.html ≥49 处 + __sfStyleVer + css 链接 + _game_files 45 行 + 旧 20261208b 清零`,
 [...ih.matchAll(new RegExp(STAMP,'g'))].length>=49&&ih.includes(`window.__sfStyleVer='${STAMP}';`)&&ih.includes(`css/style.css?v=${STAMP}`)
 &&gf.split(/\r?\n/).filter(l=>l.includes('?v='+STAMP)).length===45
 &&!ih.includes('20261208b')&&!gf.includes('20261208b'));
}

// ── 行为判据 (依赖 boot) ──
function behaviorChecks(G){
section('② 手雷爆点预演: 分帧 + 结果等价 + 便宜门前置');
G("player.spectator=false; player.alive=true; player.hp=100; player.onVehicle=null; player.onNaval=null; player.bailProtT=0; player.chute=false; player.onGround=true;");
G("globalThis.TK=tanks.find(t=>t.alive&&t.team===0)||tanks[0]; player.pos.set(TK.pos.x+2.5,TK.pos.y+1.5,TK.pos.z);");
G(`
globalThis.ENB={team:1,name:'敌兵',pos:V3()};
globalThis.MKn=function(dx,dy,dz,fuse,thr){
 const n={pos:V3(player.pos.x+dx,player.pos.y+dy,player.pos.z+dz),vel:V3(0,0,0),fuse:fuse,armOnFuse:true,
  team:(thr&&thr.team!==undefined)?thr.team:1,thrower:thr,spin:V3(0,0,0),bounces:0,m:null,lock:null,
  kind:'frag',smokeN:false,incinN:false,at:false,mortar:false,bomb:false,src:'手雷'};
 return n;};
globalThis.NS=0; globalThis._ns0=nadeStep; nadeStep=function(st,dt){NS++; return _ns0(st,dt);};
EXPLO_FF=true;
`);
const A=G("NS=0; globalThis.A1=MKn(3,0.3,0,2.5,ENB); globalThis.R1=nadeThreatToPlayer(A1); [R1,NS,!!A1._blastP,A1._predSt==null];");
assert('B-1 帧外直调仍同步算到底 (一次调用出结果, 待续状态已清)',A[0]===1&&A[1]>=149&&A[1]<=153&&A[2]===true&&A[3]===true,`r=${A[0]} 步数=${A[1]}`);
const F=G(`
globalThis.B1=MKn(3,0.3,0,2.5,ENB); globalThis.FR=[]; globalThis.BF=0;
for(let f=0;f<12;f++){ _nadePredInPass=true; _nadePredUsed=0; NS=0; const r=nadeThreatToPlayer(B1); _nadePredInPass=false; FR.push([r,NS]); if(r===1){BF=f+1; break;} } _nadePredInPass=false;
[BF,FR, B1._blastP.x===A1._blastP.x&&B1._blastP.y===A1._blastP.y&&B1._blastP.z===A1._blastP.z&&B1._blastP.fizzle===A1._blastP.fizzle];`);
assert('B-2 帧内按预算分帧推进: 每帧 ≤60 步, 150 步弹第 3 帧才算完, 之前各帧按"无威胁"返回',
 F[0]===3&&F[1].every(fr=>fr[1]<=60)&&F[1].slice(0,2).every(fr=>fr[0]===0&&fr[1]===60)&&F[1][2][0]===1,
 `帧序列=${JSON.stringify(F[1])}`);
assert('B-3 分帧结果与同步预演爆点逐位相同',F[2]===true);
const M=G(`
NS=0; globalThis.C1=MKn(3,0.3,0,2.5,ENB),C2=MKn(3.5,0.3,0.5,2.5,ENB),C3=MKn(2.5,0.3,-0.5,2.5,ENB);
_nadePredInPass=true; _nadePredUsed=0;
globalThis.MR=[nadeThreatToPlayer(C1),nadeThreatToPlayer(C2),nadeThreatToPlayer(C3)]; _nadePredInPass=false;
[MR,NS,C2._predSt===undefined,C3._predSt===undefined];`);
assert('B-4 多弹同帧入圈不叠加: 一帧全库恰 60 步 (第一颗吃满, 其余本帧不预演)',M[1]===60&&M[0].every(r=>r===0)&&M[2]===true&&M[3]===true,`步数=${M[1]}`);
const G1=G("NS=0; globalThis.OWN=MKn(1,0.3,0,2.5,player); globalThis.rOwn=nadeThreatToPlayer(OWN); EXPLO_FF=false; globalThis.FRB={team:0}; globalThis.FRN=MKn(1,0.3,0,2.5,FRB); globalThis.rFr=nadeThreatToPlayer(FRN); [rOwn,rFr,NS,OWN._predSt===undefined,FRN._predSt===undefined];");
assert('B-5 便宜门前置: 自己扔的 / 友军弹(友伤关) 零预演步、无待续状态, 且仍判无威胁',G1[0]===0&&G1[1]===0&&G1[2]===0&&G1[3]===true&&G1[4]===true,`步数=${G1[2]}`);
const G2=G("NS=0; globalThis.EN2=MKn(9,0.3,0,2.5,ENB); globalThis.rEn=nadeThreatToPlayer(EN2); EXPLO_FF=true; [rEn,NS];");
assert('B-6 敌方弹照常预演并报威胁 (9m 落点在实杀伤圈内)',G2[0]===1&&G2[1]>0,`r=${G2[0]} 步数=${G2[1]}`);

section('③ 坦克悬挂采高分档');
const C=G(`
globalThis.TS=0; globalThis._ts0=tankSurfH; tankSurfH=function(x,z){TS++; return _ts0(x,z);};
TK.alive=true; TK.pos.y=heightAt(TK.pos.x,TK.pos.z)+1.0;
function _runFrames(n){ const out=[]; for(let i=0;i<n;i++){ TS=0; nowT+=1/60; TK.update(1/60); out.push(TS);} return out; }
camera.position.set(TK.pos.x+5,TK.pos.y+3,TK.pos.z); globalThis.NEAR=_runFrames(8);
camera.position.set(TK.pos.x+200,TK.pos.y+3,TK.pos.z); globalThis.FAR=_runFrames(16);
camera.position.set(TK.pos.x+5,TK.pos.y+3,TK.pos.z); globalThis.NEAR2=_runFrames(4);
globalThis.P=Math.max.apply(null,NEAR);
[P,NEAR,FAR,NEAR2,isFinite(TK._shF)&&isFinite(TK._shB)&&isFinite(TK._shL)&&isFinite(TK._shR)&&TK.wheels.every(w=>isFinite(w.userData.wgh))];`);
assert('③-1 前置: 近距逐帧采样有读数 (每帧 4 点 + 路轮数)',C[0]>4,`每帧 ${C[0]} 次`);
assert('③-2 相机 60m 内: 每帧全采样 (与旧版同量)',C[1].every(v=>v===C[0]),JSON.stringify(C[1]));
const farSampled=C[2].filter(v=>v>0).length, farSum=C[2].reduce((a,b)=>a+b,0);
assert('③-3 相机 200m 外: 16 帧里只有 2~3 帧采样, 单帧不超过全量, 总量 ≤3 帧全量',farSampled>=2&&farSampled<=3&&C[2].every(v=>v<=C[0])&&farSum<=3*C[0],
 `采样帧=${farSampled}/16 总量=${farSum} (全量/帧=${C[0]})`);
assert('③-4 回到近距: 立即恢复逐帧全采样 (无跳变等待)',C[3].every(v=>v===C[0]),JSON.stringify(C[3]));
assert('③-5 采样缓存全部有限 (无 undefined/NaN 串进姿态)',C[4]===true);

section('⑤ 士兵枪模不投影 (挂枪后实测, 防再次静默无效)');
const D=G([
'globalThis.PGS={position:{set(){}},add(g){this.g=g;}}; globalThis.PGM=mountGunModel(PGS,\'rifle\',1,\'probe\');',
'let n=0,c=0; if(PGM) PGM.traverse(o=>{ if(o.isMesh){n++; if(o.castShadow) c++;} });',
'globalThis.SG=[]; for(const ch of scene.children){ let m=0,cs=0,sp=0; ch.traverse(o=>{ if(o.isMesh){m++; if(o.castShadow) cs++;} else if(o.isSprite) sp++; }); if(sp>=2&&m>=10&&m<=40) SG.push([m,cs]); }',
'[!!PGM,n,c,SG.length,SG.every(g=>g[1]<g[0]),SG.length?Math.min.apply(null,SG.map(g=>g[1])):0,SG.map(g=>g[0]).reduce((a,b)=>a+b,0),SG.map(g=>g[1]).reduce((a,b)=>a+b,0)];'
].join(String.fromCharCode(10)));
assert('⑤-1 挂出的枪模有网格且零投影件',D[0]===true&&D[1]>0&&D[2]===0,'网格='+D[1]+' 投影='+D[2]);
assert('⑤-2 开局在场士兵 (≥2 名牌精灵的组) 人人都有不投影的枪件, 且躯干四肢仍投影',D[3]>=10&&D[4]===true&&D[5]>=10,
 '兵数='+D[3]+' 最少投影件='+D[5]+' 全体件数='+D[6]+' 投影件数='+D[7]);

section('④ Bot 迫击炮每队上限');
const E=G(`
globalThis.RET=[]; globalThis._rm0=_retireMortar; _retireMortar=function(m){RET.push(m); return _rm0(m);};
globalThis.SB=soldiers.filter(b=>b.alive&&b.team===1&&!b.isPlayer);
globalThis.SPB=SB.length?SB[0]:{team:1,alive:true,isPlayer:false,pos:V3()};
globalThis.SP=[]; { let sx=player.pos.x+9, sz=player.pos.z+9, k=0;
 while(SP.length<10&&k<500){ const ax=sx+(k%25)*2.5-30, az=sz+Math.floor(k/25)*2.5; if(Math.abs(ax)<MAP_SIZE/2-4&&Math.abs(az)<MAP_SIZE/2-4&&!occBlocked(ax,az)) SP.push([ax,az]); k++; } }
globalThis.M0=MORTARS.length; globalThis.RES=[];
function _botDeploy(i){ const b=SPB; b.alive=true; b.mortarPlaced=false; b.onMortar=false; b.mortUse=false; b.onVehicle=null; b.onMG=null; b.onAT=null; b.onAA=null;
 const r=deployMortar(b,SP[i][0],SP[i][1],0); RES.push(r); b.mortarPlaced=false; return r; }
for(let i=0;i<8;i++) _botDeploy(i);
globalThis.E_LEN=MORTARS.length-M0, E_RET=RET.length, E_OK1=RET.every(m=>m.alive===false&&MORTARS.indexOf(m)<0&&coverPoints.indexOf(m.cp)<0);
player.mortarPlaced=false; player.onMortar=false; player.mortUse=false; player.onVehicle=null; player.onMG=null; player.onAT=null; player.onAA=null;
globalThis.PR=deployMortar(player,SP[8][0],SP[8][1],0); globalThis.PM=MORTARS.find(m=>m.owner===player);
_botDeploy(8);
[SP.length,RES,E_LEN,E_RET,E_OK1,PR,MORTARS.length-M0,MORTARS.filter(m=>m.owner!==player&&m.alive).length,!!PM&&MORTARS.indexOf(PM)>=0,PM&&PM.alive,MORTARS.length-M0];`);
assert('④-1 前置: 开局迫击炮表为空 + 找到 10 个净空架设点',E[0]===10&&G('M0')===0,`点=${E[0]} M0=${G('M0')}`);
assert('④-2 同队 Bot 连架 8 门全部成功, 表内只留 6 门 (每队上限)',E[1].every(r=>r===true)&&E[2]===6,`成功=${E[1].slice(0,8).filter(r=>r===true).length}/8 表内=${E[2]}`);
assert('④-3 超额的 2 门最旧 Bot 炮被退役 (alive=false + 出表 + 掩体点出表)',E[3]===2&&E[4]===true,`退役=${E[3]}`);
assert('④-4 玩家自己的一门: 不计入上限、不被退役; 之后再超额也只退 Bot 炮',E[5]===true&&E[6]===7&&E[7]===6&&E[8]===true&&E[9]===true&&E[10]===7,
 `表内=${E[6]}→${E[10]} Bot炮=${E[7]}`);
}

// ── 主流程 ──
if(require.main!==module) module.exports={bootWorld};   // 供一次性诊断脚本复用 boot (不计断言)
else if(!NEG){
 const {G}=bootWorld();
 behaviorChecks(G);
 console.log(`\n[${OK.length}/${BAD.length}] ${BAD.length?'FAIL: '+BAD.join(' | '):'PASS'}`);
 process.exit(BAD.length?1:0);
}else{
 let bad=0;
 for(let gi=0;gi<PATCHES.length;gi++){
  OK=[];BAD=[]; setGroup(gi); bootWorld._scr={};
  sourceChecks();
  const {G}=bootWorld();
  behaviorChecks(G);
  const ok=BAD.length>0;
  if(!ok) bad++;
  console.log(`${ok?'✓':'✗'} ${NEG_NAME[gi]}: ${BAD.length} 红 / ${OK.length} 绿${BAD.length?'  ← '+BAD.map(s=>s.slice(0,26)).join(' | '):''}`);
 }
 console.log(bad?`\nNEG FAIL: ${bad} 组未翻红`:'\nNEG PASS: 6 组全部翻红');
 process.exit(bad?1:0);
}
