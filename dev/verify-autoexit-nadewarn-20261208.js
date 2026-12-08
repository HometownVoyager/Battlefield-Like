// ─────────────────────────────────────────────────────────────
// dev/verify-autoexit-nadewarn-20261208.js —— 2026-12-08 批验收
//   ① 自动脱离载具真能活: 车毁弹出落点逐环外推 (≥6.4m, 推出残骸火源 3.7m 灼烧圈 / 燃烧草地圈),
//     同一次炮弹的 7m 溅射 + 残骸火源 + 点燃的草地圈在 AUTO_EXIT_GUARD 窗内一律不吃 ⇒ 站桩 12s 满血;
//     窗过期后敌方伤害/点燃照常, 自伤不受保护 (不是无敌帧)
//   ② 手雷预警按真实威胁: 落点 (nadeStep 预演) + 归属 (exploFriendlyImmune 单源) + 在座 (seatShielded)
//     + 爆径/伤害 (NADE_BLAST 单源) + 遮挡 (explosionCoverMul) + 门槛 2 点
//   ③ 源码防回退
// 用法: node dev/verify-autoexit-nadewarn-20261208.js [--neg]
//   --neg 阴性对照: N1 逃生保护摘除 (bailProtT=0) / N2 落点半径压回旧 3.4m / N3 预警退回旧"敌方+7m" /
//   N4 爆点退回弹体当前位置 (不预演). 恢复类断言 (默认关照旧车毁人亡) 在 NEG 下仍绿.
// 口径: 与 verify-vehburn-20261109 同款 boot (真 three + index.html 全脚本链 + startBtn 开局)。
// ─────────────────────────────────────────────────────────────
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const NEG=process.argv.includes('--neg');
const OK=[],BAD=[];
function assert(name,cond,detail){ (cond?OK:BAD).push(name); console.log(`  ${cond?'✓':'✗'} ${name}${detail?'  '+detail:''}`); }
function section(t){ console.log('\n══ '+t+' ══'); }
const LC=require('./_loadcache.js');
const SRC=f=>LC.src(root,f);
const patchStyle=(el)=>{ if(el&&el.style&&typeof el.style.setProperty!=='function') el.style.setProperty=function(k,v){ this[k]=v; }; return el; };
const _stub=require('./_bootstub.js');
{
const document=_stub.document;
const g=document.getElementById.bind(document), c=document.createElement.bind(document), q=document.querySelector.bind(document);
document.getElementById=(id)=>patchStyle(g(id));
document.createElement=(t)=>patchStyle(c(t));
document.querySelector=(s)=>patchStyle(q(s));
}

// ── 阴性对照 (一律单行锚) ──
const PATCHES=[
 // N1 病灶还原: 逃生保护摘除 (车毁窗内照吃溅射/火烧)
 ['js/20-player.js','p.bailProtT=nowT+AUTO_EXIT_GUARD;','p.bailProtT=0; // NEG N1'],
 // N2 病灶还原: 落点半径压回旧 3.4m (一落地就站在自己车的火里)
 ['js/00-config.js','const AUTO_EXIT_PROBE_R=[7.4,6.4,5.4,4.6,3.4];','const AUTO_EXIT_PROBE_R=[3.4,3.4,3.4,3.4,3.4]; // NEG N2'],
 // N3 病灶还原: 预警退回旧"敌方 + 7m" (不看落点/在座/归属/伤害)
 ['js/13-combat.js','function nadeThreatToPlayer(n){\nif(!player||!player.alive||player.spectator||!n) return 0;',
  'function nadeThreatToPlayer(n){ return (n.team!==player.team&&n.pos.distanceTo(player.pos)<7)?1:0;\nif(!player||!player.alive||player.spectator||!n) return 0;'],
 // N4 病灶还原: 爆点退回弹体当前位置 (不预演)
 ['js/13-combat.js','const bp=nadeBlastPoint(n);','const bp={x:n.pos.x,y:n.pos.y,z:n.pos.z,fizzle:false}; // NEG N4'],
];
const PATCH_MAP={};
if(NEG) for(const [f,from,to] of PATCHES){
 const s=PATCH_MAP[f]!==undefined?PATCH_MAP[f]:SRC(f);
 if(s.indexOf(from)<0) throw new Error('阴性对照锚点未找到: '+f+' :: '+from.slice(0,80));
 PATCH_MAP[f]=s.split(from).join(to);
}
const srcOf=f=>(PATCH_MAP[f]!==undefined?PATCH_MAP[f]:SRC(f));

// ── ① 源码防回退 ─────────────────────────────────────────────
section('① 源码防回退 (修好的写法在 / 旧写法不在)');
{
const s00=SRC('js/00-config.js'), s04=SRC('js/04b-fire.js'), s13=SRC('js/13-combat.js'),
      s18=SRC('js/18-game.js'), s20=SRC('js/20-player.js'), s23=SRC('js/23-deploy.js'),
      s15=SRC('js/15-vehicles.js'), s18b=SRC('js/00b-i18n.js'), ih=SRC('index.html');
assert('00-config: 落点半径表 + 保护时长 + 方位表单源',
 s00.includes('const AUTO_EXIT_PROBE_R=[7.4,6.4,5.4,4.6,3.4];')
 &&s00.includes('const AUTO_EXIT_GUARD=1.0;')
 &&s00.includes('const AUTO_EXIT_DIRS=[[1,0],[-1,0],[0,1],[0,-1],'));
assert('00-config: NADE_BLAST 单源表 (frag/at/mortar/bomb/incin 五档)',
 s00.includes('const NADE_BLAST={')&&s00.includes('frag:{r:NADE_BLAST_R,inMax:135,vehMax:0,vehR:0}')
 &&s00.includes('at:{r:5.5,inMax:95,vehMax:340,vehR:8}')
 &&s00.includes('mortar:{r:5.25,inMax:100,vehMax:150,vehR:7.75}')
 &&s00.includes('bomb:{r:13,inMax:210,vehMax:1350,vehR:15.5}')
 &&s00.includes('incin:{r:5.5,inMax:11}'));
assert('20-player: 逐环探位 (远→近 8 向 + 火区过滤 + 旧兜底), 旧固定 3.4 起手已摘',
 s20.includes('for(let pass=0;pass<2&&px===-999;pass++)')
 &&s20.includes('for(const d of AUTO_EXIT_DIRS){')
 &&s20.includes("typeof fireThreat==='function'&&fireThreat(tx,tz,0.8)")
 &&!s20.slice(s20.indexOf('function autoExitWreck(v,bail){'),s20.indexOf('// 准星锁定交互目标')).includes('let px=v.pos.x+3.4'));
assert('20-player: 逃生保护盖章 (两分支 = 坦克弹出/飞机跳伞)',
 s20.includes('p.bailProtT=nowT+AUTO_EXIT_GUARD;')&&s20.includes('showScorePop(\'跳伞! 自动脱离\')'));
assert('18-game: damage 逃生保护门 (外来全免 / 自伤照算) + die/deploy 清账',
 s18.includes('if(this.bailProtT&&nowT<this.bailProtT&&attacker!==this) return;')
 &&s18.includes('this.bailProtT=0;   // ★2026-12-08')
 &&s23.includes('p.bailProtT=0;'));
assert('04b-fire: 保护窗内不许点燃 (否则伤害免了、燃烧态照挂)',
 s04.includes('if(s.bailProtT&&typeof nowT!==\'undefined\'&&nowT<s.bailProtT) return;'));
assert('15/16: 车毁人亡链不吃逃生保护 (die 里 damage(999) 前清 bailProtT; verify-aircollide ⑥-5 回归抓出)',
 SRC('js/15-vehicles.js').includes('player.bailProtT=0;')&&SRC('js/16-aircraft.js').includes('player.bailProtT=0;'));
assert('13-combat: 归属/友伤判定单源 (exploTeamAfterFF + exploFriendlyImmune 两函数) 且被溅射/爆炸两处消费',
 s13.includes('function exploTeamAfterFF(team,attacker){')
 &&s13.includes('function exploFriendlyImmune(v,attacker,team,noFF){')
 &&s13.includes('team=exploTeamAfterFF(team,attacker);')
 &&s13.includes('if(exploFriendlyImmune(s,attacker,team,false)) continue;')
 &&s13.includes('if(exploFriendlyImmune(s,attacker,attacker&&attacker.team,noFF)) dmg=0;'));
assert('13-combat: 威胁判定单源 nadeThreatToPlayer + 预演爆点 + 旧 7m 口径清零',
 s13.includes('function nadeThreatToPlayer(n){')
 &&s13.includes('function nadeBlastPoint(n){')
 &&s13.includes('const bp=nadeBlastPoint(n);')
 &&s13.includes('n.threatD=d;')
 &&!s13.includes('if(nd<7&&nd<nearNadeMin)'));
assert('22-hud: 预警数字报落点距离 (新词条), 旧"手雷 {0}m"调用清零',
 SRC('js/22-hud.js').includes("t('⚠ 手雷落点 {0}m ⚠',nadeMinDist.toFixed(1))")
 &&SRC('js/00b-i18n.js').includes("'⚠ 手雷落点 {0}m ⚠':'⚠ Grenade impact {0}m ⚠'")
 &&!SRC('js/22-hud.js').includes("t('⚠ 手雷 {0}m ⚠'"));
assert('13-combat: nadeExplode 伤害实参读 NADE_BLAST 单源 (旧字面量清零)',
 s13.includes('NADE_BLAST.mortar.r,NADE_BLAST.mortar.inMax,NADE_BLAST.mortar.vehMax')
 &&s13.includes('NADE_BLAST.at.r,NADE_BLAST.at.inMax,NADE_BLAST.at.vehMax')
 &&s13.includes('NADE_BLAST.bomb.r,NADE_BLAST.bomb.inMax,NADE_BLAST.bomb.vehMax')
 &&s13.includes('explodeAt(n.pos,n.thrower,NADE_BLAST.frag.r,true,\'frag\')')
 &&!s13.includes('splashDamage(n.pos,n.thrower,-1,5.5,95,340,true'));
assert('index.html/i18n: 两项设置说明已同步新口径 (落点避开火场 + 1 秒保护 / 威胁判定)',
 ih.includes('弹出落点避开残骸火场并给 1 秒逃生保护')
 &&s18b.includes('弹出落点避开残骸火场并给 1 秒逃生保护')
 &&ih.includes('预警按真实威胁判定')
 &&s18b.includes('Warnings are threat-based'));
assert('15-vehicles: 车毁分支仍在 (autoExitWreck 接线未动)',
 s15.includes('else if(AUTO_EXIT_VEH&&player.alive&&typeof autoExitWreck===\'function\'){ autoExitWreck(this,false); }'));
const idx0=SRC('index.html'), gf=SRC('dev/_game_files.txt');
assert('版本戳 20261208b: index.html 49 处 + __sfStyleVer + _game_files 45 行 + 旧 20261208a 清零',
 [...idx0.matchAll(/20261208b/g)].length>=49&&idx0.includes("window.__sfStyleVer='20261208b';")
 &&gf.split(/\r?\n/).filter(l=>l.includes('?v=20261208b')).length===45
 &&!idx0.includes('20261208a')&&!gf.includes('20261208a'));
}

// ── 沙箱装载 ────────────────────────────────────────────────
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
const ctx=boot(IDX);
const G=s=>vm.runInContext(s,ctx,{timeout:300000});
let err=null;
try{ G("document.getElementById('startBtn').onclick();"); }catch(e){ err='start: '+String(e&&e.stack||e).split('\n').slice(0,2).join(' | '); }
if(!err) try{ G("player.team=0; player.cls=0; player.spectator=false; player.alive=true; player.deployed=true;"); }catch(e){ err='playerInit: '+String(e&&e.stack||e).split('\n').slice(0,2).join(' | '); }
assert('② 前置: 开局+玩家就位',!err&&G('typeof tanks==="object"&&tanks.length>0')===true,err||'');

// ── ③ 自动脱离: 真能活 ─────────────────────────────────────
section('③ 自动脱离: 落点推出火场 + 1s 逃生保护 → 同一次炮弹也炸不死, 站桩 12s 满血');
{
G("AUTO_EXIT_VEH=true; player.alive=true; player.hp=100; player.spectator=false; player.chute=false; player.onGround=true; player.burnTimer=0; player.burnTickT=0; player.bailProtT=0;");
G("globalThis.ATK=soldiers.find(b=>b.alive&&b.team===1)||{team:1,name:'敌兵',pos:V3(),alive:true};");
G("globalThis.TT=tanks.find(t=>t.alive&&t.team===0); player.onVehicle=TT; TT.playerDriven=true; TT.crewBot=null; TT.alive=true; TT.hp=TT.maxHp*0.2; TT.burning=false; player.pos.copy(TT.pos);");
G("globalThis.POPS=[]; globalThis._pop=showScorePop; showScorePop=s=>{POPS.push(s); _pop(s);};");
G("TT.takeDmg(400,ATK,true);");
const d0=G('player.pos.distanceTo(TT.pos)');
assert('③-1 车毁自动脱离: 人活着 + onVehicle 清 + 弹字',G('player.alive===true&&player.onVehicle===null&&POPS.some(s=>s.indexOf("已自动脱离")>=0)')===true);
assert('③-2 落点外推 ≥4.6m (推出残骸灼烧圈 3.7m + 身位)',d0>=4.6,`落点 ${d0.toFixed(2)}m`);
assert('③-3 落点在残骸火源灼烧圈之外 (距火源 > r+0.4+0.3)',
 G('!!TT.fireSrc&&Math.hypot(player.pos.x-TT.fireSrc.x,player.pos.z-TT.fireSrc.z)>TT.fireSrc.r+0.7')===true,
 `火源 r=${G('(TT.fireSrc&&TT.fireSrc.r)')}`);
assert('③-4 逃生保护已盖章 (bailProtT > nowT)',G('player.bailProtT>nowT')===true);
G("splashDamage(TT.pos,ATK,ATK.team,7,150,110,true,'shell');");
assert('③-5 同一次炮弹的 7m 溅射在保护窗内不掉血 (旧版实收 ~82)',G('player.hp')===100,`hp=${G('player.hp').toFixed(1)}`);
G("globalThis.FT=0; globalThis._deadsAt=-1; for(let i=0;i<720;i++){ nowT+=1/60; FT++; if(FT%24===0) fireDamageTick(); updateCreaturesBurning(1/60); if(!player.alive&&_deadsAt<0) _deadsAt=i/60; }");
assert('③-6 站桩 12s (残骸火源 + 燃烧草地 tick 全跑) 仍满血活着',G('player.alive===true&&player.hp===100')===true,
 `hp=${G('player.hp').toFixed(1)} burn=${G('player.burnTimer')}`);
G("nowT+=AUTO_EXIT_GUARD+0.2; player.damage(20,ATK,false);");
assert('③-7 保护窗过期后敌方伤害照常 (不是无敌帧)',G('player.hp')===80,`hp=${G('player.hp')}`);
G("player.hp=100; player.bailProtT=nowT+AUTO_EXIT_GUARD; player.damage(10,player,false);");
assert('③-8 保护窗内自伤照算 (attacker===self 不受保护)',G('player.hp')===90,`hp=${G('player.hp')}`);
G("player.hp=100; player.burnTimer=0; player.bailProtT=nowT+AUTO_EXIT_GUARD; igniteCreature(player,ATK,true); globalThis._b0=player.burnTimer||0;");
assert('③-9 保护窗内不被点燃 (避免伤害免了、燃烧态照挂)',G('_b0')===0,`burnTimer=${G('_b0')}`);
G("nowT+=AUTO_EXIT_GUARD+0.1; player.burnTimer=0; igniteCreature(player,ATK,true); globalThis._b1=player.burnTimer||0; player.burnTimer=0;");
assert('③-10 保护窗过期后点燃照常',G('_b1')>0,`burnTimer=${G('_b1')}`);
G("player.alive=true; player.hp=100; player.chute=false; globalThis.PP=planes.find(p=>p.alive); if(PP){ player.onVehicle=PP; PP.playerDriven=true; PP.die(ATK); }");
assert('③-11 机毁跳伞同样盖章 (chute + 保护 + 存活)',G('!!PP&&player.alive===true&&player.chute===true&&player.bailProtT>nowT')===true);
G("player.chute=false; player.onGround=true; player.alive=true; player.spectator=true;");
}

// ── ④ 手雷预警威胁判定 ─────────────────────────────────────
section('④ 手雷预警: 有威胁才报 (落点/归属/在座/爆径/遮挡/伤害门槛全与伤害链同源)');
{
G("player.spectator=false; player.alive=true; player.hp=100; player.onVehicle=null; player.onNaval=null; player.bailProtT=0; player.chute=false; player.onGround=true;");
G("globalThis.TK=tanks.find(t=>t.alive&&t.team===0); player.pos.set(TK.pos.x+2.5,standHeight(TK.pos.x+2.5,TK.pos.z,TK.pos.y+2),TK.pos.z);");
G("globalThis.ENB={team:1,name:'敌兵',pos:V3()}; globalThis.FRB={team:0,name:'友兵',pos:V3()};");
G(`globalThis.MKn=function(kind,dx,dz,thr,opt){
 opt=opt||{};
 const n={pos:V3(player.pos.x+dx,player.pos.y+0.25,player.pos.z+dz),vel:V3(0,0,0),fuse:0,armOnFuse:true,
  team:(thr&&thr.team!==undefined)?thr.team:1,thrower:thr,spin:V3(0,0,0),bounces:0,m:null,lock:null,
  kind:kind,smokeN:kind==='smoke',incinN:kind==='incin',at:kind==='at',
  mortar:!!opt.mortar,bomb:!!opt.bomb,src:'手雷'};
 return n;};`);
// MKb: 迫击炮弹/航弹只有 flag, 没有 kind (与真实建表点同形)
G(`globalThis.MKb=function(flag,dx,dz,thr){
 const n={pos:V3(player.pos.x+dx,player.pos.y+0.25,player.pos.z+dz),vel:V3(0,0,0),fuse:0,armOnFuse:false,
  team:(thr&&thr.team!==undefined)?thr.team:1,thrower:thr,spin:V3(0,0,0),bounces:0,m:null,lock:null,
  smokeN:false,incinN:false,at:false,mortar:flag==='mortar',bomb:flag==='bomb',src:'手雷'};
 return n;};`);
assert('④-1 敌方手雷落 9.0m → 预警 (旧 7m 口径漏报, 实杀伤半径 10m)',G("nadeThreatToPlayer(MKn('frag',9.0,0,ENB))")===1);
assert('④-2 敌方手雷落 12m → 不报 (超出爆炸圈)',G("nadeThreatToPlayer(MKn('frag',12.0,0,ENB))")===0);
assert('④-3 烟雾弹 → 不报 (零伤害)',G("nadeThreatToPlayer(MKn('smoke',2,0,ENB))")===0);
assert('④-4 自己扔的 → 不报',G("nadeThreatToPlayer(MKn('frag',2,0,player))")===0);
G("EXPLO_FF=true;");
assert('④-5 友军手雷 + 友伤开 → 报 (友雷真能炸死你)',G("nadeThreatToPlayer(MKn('frag',3,0,FRB))")===1);
assert('④-6 友军手雷 + 友伤关 → 不报 (同队免伤, 与开关同源)',G("EXPLO_FF=false; nadeThreatToPlayer(MKn('frag',3,0,FRB))")===0);
assert('④-7 敌方手雷 + 友伤关 → 照报 (开关只管友军)',G("nadeThreatToPlayer(MKn('frag',3,0,ENB))")===1);
G("EXPLO_FF=true;");
assert('④-8 友军燃烧弹 + 友伤开 → 不报 (云对同队永久免伤)',G("nadeThreatToPlayer(MKn('incin',3,0,FRB))")===0);
assert('④-9 敌方燃烧弹 3m → 报 (云内灼烧 + 着火)',G("nadeThreatToPlayer(MKn('incin',3,0,ENB))")===1);
assert('④-10 敌方燃烧弹 8m (云圈 6m 外) → 不报',G("nadeThreatToPlayer(MKn('incin',8,0,ENB))")===0);
G("globalThis.TK2=TK; player.onVehicle=TK; player.pos.copy(TK.pos);");
assert('④-11 在坦克里被普通手雷贴脸 → 不报 (步兵圈全免, frag 无载具圈)',G("nadeThreatToPlayer(MKn('frag',3,0,ENB))")===0);
assert('④-12 在坦克里被 AT 炸药贴脸 → 报 (破甲全额, 真能打穿车体)',G("nadeThreatToPlayer(MKn('at',3,0,ENB))")===1);
assert('④-13 在坦克里被敌方 AT 落在 9m (载具圈 8m 外) → 不报',G("nadeThreatToPlayer(MKn('at',9,0,ENB))")===0);
G("player.onVehicle=null; player.onNaval=null; player.pos.set(TK.pos.x+2.5,standHeight(TK.pos.x+2.5,TK.pos.z,TK.pos.y+2),TK.pos.z);");
G("globalThis.NB=MKb('bomb',6,0,ENB);"); // 航弹 6m (半空爆点由下面预演算)
G("globalThis.NB2=MKb('bomb',20,0,ENB);");
assert('④-14 敌方航弹落 6m → 报 (主伤圈 13m)',G("nadeThreatToPlayer(NB)")===1);
assert('④-15 敌方航弹落 20m → 不报',G("nadeThreatToPlayer(NB2)")===0);
assert('④-16 敌方迫击炮弹落 4m → 报',G("nadeThreatToPlayer(MKb('mortar',4,0,ENB))")===1);
assert('④-17 敌方迫击炮弹落 7m (圈外) → 不报',G("nadeThreatToPlayer(MKb('mortar',7,0,ENB))")===0);
// 预演: 20m 高空垂直下落的敌方手雷 (弹体当下在 20m 外, 落点=玩家脚下) —— 旧"现状距离 7m"报不出来
G("nades.length=0; globalThis.NH=MKb('frag',0,0,ENB); NH.pos.y=player.pos.y+20; NH.vel.set(0,0,0); NH.fuse=3.0; NH.armOnFuse=true; NH.m=new THREE.Object3D(); nades.push(NH); globalThis.ND0=NH.pos.distanceTo(player.pos);");
for(let i=0;i<3;i++) G("nowT+=1/60; updateNades(1/60,1/60);");
assert('④-18 预警按落点预演 (弹在 20m 高空, 落点是脚下 → 报, 且 HUD 报落点距离而非弹体距离)',
 G('nadeWarnT')>0&&G('nadeMinDist')<10&&G('ND0')>15,
 `nadeWarnT=${G('nadeWarnT')} 落点=${(G('nadeMinDist')||0).toFixed(1)}m 弹体=${(G('ND0')||0).toFixed(1)}m`);
G("nades.length=0;");
}
// ── ④b 预警与伤害同源: 同一条 9m 手雷真会掉血 ────────────────
section('④b 预警=真威胁: 9m 手雷真炸得掉血 (预警与伤害同源)');
{
G("player.spectator=false; player.alive=true; player.hp=100; player.onVehicle=null; player.onNaval=null; player.bailProtT=0; nades.length=0;");
G("globalThis.NE=MKb('frag',9,0,ENB); NE.m=new THREE.Object3D(); nades.push(NE); nadeExplode(NE); nades.length=0;");
assert('④b-1 9m 敌方手雷引爆 → 掉血 >2 (与预警门槛同源)',G('player.hp')<98,`hp=${G('player.hp').toFixed(1)}`);
G("player.hp=100; player.damage(999,ENB,false); player.alive=true; player.hp=100; player.spectator=true;");
}

// ── ⑤ 汇总 ──
section('⑤ 汇总');
console.log(`  ${NEG?'NEG':'正向'} ${OK.length} 绿 / ${BAD.length} 红`);
if(BAD.length){ console.log('  红名: '+BAD.join(' · ')); process.exit(1); }
console.log('  verify-autoexit-nadewarn-20261208 全绿');
