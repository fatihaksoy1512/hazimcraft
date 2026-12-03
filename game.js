import * as THREE from './4-three.module.min.js';

// ---------- i18n ----------
const T = {
 ar:{play:'العب',cont:'كمّل اللعب',newg:'لعبة جديدة',install:'ثبّت اللعبة',score:'النقاط',gems:'الجواهر',best:'أعلى نقاط',dist:'م',
  help:'اجمع كل الجواهر الزرقاء المخبّأة في العالم، وابنِ أي حاجة تحبها بالمكعبات. كسر مكعب = نقطة، جوهرة = 25 نقطة.',
  helpT:'الحركة: العصا على الشمال. النظر: اسحب بإصبعك على اليمين. ⛏ كسر، ■ وضع مكعب، ▲ قفز.',
  helpD:'الحركة: WASD. النظر: الماوس. كليك يسار كسر، يمين وضع، مسافة قفز، 1-8 اختيار المكعب.',
  gem:'جوهرة! +25',win:'🎉 برافو يا حازم! جمعت كل الجواهر!',again:'العب تاني',finalS:'النقاط',confirm:'تبدأ لعبة جديدة وتمسح اللعبة الحالية؟',newbest:'رقم قياسي جديد!',
  blocks:['عشب','تراب','حجر','رمل','خشب','أوراق','ألواح','طوب']},
 en:{play:'PLAY',cont:'CONTINUE',newg:'New game',install:'Install game',score:'Score',gems:'Gems',best:'Best score',dist:'m',
  help:'Find all the blue gems hidden in the world and build anything you like with blocks. Breaking a block = 1 point, a gem = 25 points.',
  helpT:'Move: stick on the left. Look: drag on the right. ⛏ break, ■ place, ▲ jump.',
  helpD:'Move: WASD. Look: mouse. Left click break, right click place, Space jump, 1-8 pick a block.',
  gem:'Gem! +25',win:'🎉 Well done Hazim! You found all the gems!',again:'Play again',finalS:'Score',confirm:'Start a new game and erase the current one?',newbest:'New best score!',
  blocks:['Grass','Dirt','Stone','Sand','Wood','Leaves','Planks','Brick']},
 tr:{play:'OYNA',cont:'DEVAM ET',newg:'Yeni oyun',install:'Oyunu yükle',score:'Puan',gems:'Mücevher',best:'En yüksek puan',dist:'m',
  help:'Dünyaya gizlenmiş tüm mavi mücevherleri bul ve bloklarla istediğini inşa et. Blok kırmak = 1 puan, mücevher = 25 puan.',
  helpT:'Hareket: soldaki çubuk. Bakış: sağ tarafı sürükle. ⛏ kır, ■ koy, ▲ zıpla.',
  helpD:'Hareket: WASD. Bakış: fare. Sol tık kır, sağ tık koy, Boşluk zıpla, 1-8 blok seç.',
  gem:'Mücevher! +25',win:'🎉 Aferin Hazim! Tüm mücevherleri buldun!',again:'Tekrar oyna',finalS:'Puan',confirm:'Yeni oyun başlasın mı? Mevcut oyun silinecek.',newbest:'Yeni rekor!',
  blocks:['Çimen','Toprak','Taş','Kum','Odun','Yaprak','Tahta','Tuğla']}
};
let lang = localStorage.getItem('hc_lang') || 'ar';
const $ = id => document.getElementById(id);
const touchDevice = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (!touchDevice) document.body.classList.add('desktop');

// ---------- world ----------
const W=64, D=64, H=32, CH=16, GEMS=15;
const world = new Uint8Array(W*D*H);
const idx=(x,y,z)=>(y*D+z)*W+x;
const AIR=0,GRASS=1,DIRT=2,STONE=3,SAND=4,WOOD=5,LEAVES=6,PLANKS=7,BRICK=8,GEM=9,BED=10;
const HOT=[GRASS,DIRT,STONE,SAND,WOOD,LEAVES,PLANKS,BRICK];
// tiles: top,side,bottom
const TILES={[GRASS]:[0,1,2],[DIRT]:[2,2,2],[STONE]:[3,3,3],[SAND]:[4,4,4],[WOOD]:[6,5,6],[LEAVES]:[7,7,7],[PLANKS]:[8,8,8],[BRICK]:[9,9,9],[GEM]:[10,10,10],[BED]:[11,11,11]};
const getB=(x,y,z)=>{ if(y<0) return BED; if(y>=H) return AIR; if(x<0||z<0||x>=W||z>=D) return -1; return world[idx(x,y,z)]; };
const solid=(x,y,z)=>{const b=getB(x,y,z);return b!==AIR;};

function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,2147483647);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
 const a=hash2(xi,yi,s),b=hash2(xi+1,yi,s),c=hash2(xi,yi+1,s),d=hash2(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y,s){return vnoise(x/24,y/24,s)*.6+vnoise(x/11,y/11,s+1)*.3+vnoise(x/5,y/5,s+2)*.1}

const gemList=[]; // {x,y,z}
const heightMap=new Int16Array(W*D);
function generate(){
  world.fill(0);
  const r=rng(20261203);
  for(let x=0;x<W;x++)for(let z=0;z<D;z++){
    const h=Math.max(4,Math.min(H-8,Math.floor(6+fbm(x,z,7)*14)));
    heightMap[z*W+x]=h;
    for(let y=0;y<=h;y++){
      let b;
      if(y===0)b=BED; else if(y<h-3)b=STONE; else if(y<h)b=(h<=8?SAND:DIRT); else b=(h<=8?SAND:GRASS);
      world[idx(x,y,z)]=b;
    }
  }
  // trees
  for(let i=0;i<260;i++){
    const x=3+Math.floor(r()*(W-6)),z=3+Math.floor(r()*(D-6)),h=heightMap[z*W+x];
    if(world[idx(x,h,z)]!==GRASS||h>H-9) continue;
    if(Math.abs(x-W/2)<4&&Math.abs(z-D/2)<4) continue;
    const th=4+Math.floor(r()*2);
    for(let y=1;y<=th;y++)world[idx(x,h+y,z)]=WOOD;
    for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=th-1;dy<=th+1;dy++){
      if(Math.abs(dx)+Math.abs(dz)+Math.max(0,dy-th)*1.5>3.2)continue;
      const X=x+dx,Y=h+dy,Z=z+dz; if(world[idx(X,Y,Z)]===AIR)world[idx(X,Y,Z)]=LEAVES;
    }
    world[idx(x,h+th+1,z)]=LEAVES;
  }
  // gems
  gemList.length=0;
  let tries=0;
  while(gemList.length<GEMS&&tries++<5000){
    const x=2+Math.floor(r()*(W-4)),z=2+Math.floor(r()*(D-4));
    if(Math.hypot(x-W/2,z-D/2)<9)continue;
    if(gemList.length&&gemList.some(g=>Math.hypot(g.x-x,g.z-z)<8))continue;
    const h=heightMap[z*W+x]; if(world[idx(x,h+1,z)]!==AIR)continue;
    // surface gem: sits on top
    gemList.push({x,y:h+1,z}); world[idx(x,h+1,z)]=GEM;
  }
}

// ---------- state / save ----------
let mods={}, score=0, gemsFound=0, best=+localStorage.getItem('hc_best')||0, blocksBroken=0;
let player={x:W/2+.5,y:30,z:D/2+.5,vx:0,vy:0,vz:0,yaw:0,pitch:0,ground:false};
let sel=0;
function save(){
  try{localStorage.setItem('hc_save',JSON.stringify({mods,score,gemsFound,blocksBroken,p:[player.x,player.y,player.z,player.yaw,player.pitch],sel}));}catch(e){}
}
function load(){
  try{const s=JSON.parse(localStorage.getItem('hc_save')||'null');if(!s)return false;
    mods=s.mods||{};score=s.score||0;gemsFound=s.gemsFound||0;blocksBroken=s.blocksBroken||0;sel=s.sel||0;
    for(const k in mods){const[x,y,z]=k.split(',').map(Number);if(x>=0&&x<W&&z>=0&&z<D&&y>=0&&y<H)world[idx(x,y,z)]=mods[k];}
    if(s.p){[player.x,player.y,player.z,player.yaw,player.pitch]=s.p;}
    return true;}catch(e){return false}
}
function spawn(){
  const x=Math.floor(W/2),z=Math.floor(D/2);let y=H-1;while(y>0&&!solid(x,y,z))y--;
  player.x=x+.5;player.z=z+.5;player.y=y+1.01;player.vx=player.vy=player.vz=0;player.yaw=0;player.pitch=0;
}

// ---------- textures ----------
function makeAtlas(){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const R=rng(99);
  function fill(t,base,vari,fn){
    const ox=(t%4)*16,oy=Math.floor(t/4)*16;
    for(let y=0;y<16;y++)for(let x=0;x<16;x++){
      let col=base.slice();const n=(R()-.5)*vari;col=col.map(v=>Math.max(0,Math.min(255,v+n)));
      if(fn){const o=fn(x,y,col);if(o)col=o}
      g.fillStyle=`rgb(${col[0]|0},${col[1]|0},${col[2]|0})`;g.fillRect(ox+x,oy+y,1,1);
    }
  }
  fill(0,[84,170,62],36);
  fill(1,[134,96,60],34,(x,y,c)=>{if(y<4+((x*7)%3))return [84+(R()*20),170-(R()*20),62]});
  fill(2,[134,96,60],34);
  fill(3,[128,130,135],40,(x,y,c)=>{if(hash2(x,y,5)>.9)return [92,94,100]});
  fill(4,[231,214,150],22);
  fill(5,[110,78,46],30,(x,y,c)=>{if(x%4===0)return [80,56,32]});
  fill(6,[166,128,76],24,(x,y,c)=>{const d=Math.max(Math.abs(x-7.5),Math.abs(y-7.5));if(((d|0)%3)===0)return [120,88,50]});
  fill(7,[48,128,40],50,(x,y,c)=>{if(hash2(x,y,9)>.82)return [24,90,24]});
  fill(8,[200,158,94],18,(x,y,c)=>{if(y%4===3)return [150,112,60];if((x+(y>>2)*5)%8===0)return [165,122,70]});
  fill(9,[170,70,52],20,(x,y,c)=>{if(y%4===3||(x+((y>>2)%2)*4)%8===0)return [215,205,190]});
  fill(10,[110,112,118],20,(x,y,c)=>{const dx=x-7.5,dy=y-7.5;if(Math.abs(dx)+Math.abs(dy)<6.5){return Math.abs(dx)+Math.abs(dy)<3?[210,255,255]:[40,200+R()*30,230]}});
  fill(11,[40,40,46],20);
  const tex=new THREE.CanvasTexture(c);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.colorSpace=THREE.SRGBColorSpace;tex.generateMipmaps=false;
  return {tex,c};
}
const atlas=makeAtlas();

// ---------- renderer ----------
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
const scene=new THREE.Scene();scene.background=new THREE.Color(0x87ceeb);scene.fog=new THREE.Fog(0x87ceeb,24,56);
const camera=new THREE.PerspectiveCamera(70,1,.05,120);camera.rotation.order='YXZ';
function resize(){const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,300));setTimeout(resize,500);resize();
const mat=new THREE.MeshBasicMaterial({map:atlas.tex,vertexColors:true});
const chunks=new Map();
const FACES=[
 {d:[1,0,0],c:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],s:.8,t:1},
 {d:[-1,0,0],c:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],s:.8,t:1},
 {d:[0,1,0],c:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],s:1,t:0},
 {d:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],s:.5,t:2},
 {d:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],s:.9,t:1},
 {d:[0,0,-1],c:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],s:.65,t:1},
];
function buildChunk(cx,cz){
  const pos=[],uv=[],col=[],ind=[];let n=0;
  for(let y=0;y<H;y++)for(let z=cz*CH;z<cz*CH+CH;z++)for(let x=cx*CH;x<cx*CH+CH;x++){
    const b=world[idx(x,y,z)];if(!b)continue;
    for(const f of FACES){
      const nb=getB(x+f.d[0],y+f.d[1],z+f.d[2]);
      if(nb!==AIR&&nb!==-1||(nb===-1&&false))continue;
      if(nb===-1&&f.d[1]===0&&false)continue;
      const tile=TILES[b][f.t],tx=(tile%4)/4,ty=1-(Math.floor(tile/4)+1)/4,e=.002;
      // slight per-block tint for variety
      const tint=1-hash2(x,y*31+z,3)*.08, sh=f.s*tint;
      const uvs=[[0,0],[1,0],[1,1],[0,1]];
      for(let i=0;i<4;i++){const c=f.c[i];pos.push(x+c[0],y+c[1],z+c[2]);
        uv.push(tx+(uvs[i][0]*(1-2*e)+e)/4,ty+(uvs[i][1]*(1-2*e)+e)/4);col.push(sh,sh,sh);}
      ind.push(n,n+1,n+2,n,n+2,n+3);n+=4;
    }
  }
  const key=cx+','+cz;let m=chunks.get(key);
  if(!m){m=new THREE.Mesh(new THREE.BufferGeometry(),mat);m.frustumCulled=true;scene.add(m);chunks.set(key,m)}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setIndex(ind);g.computeBoundingSphere();g.computeBoundingBox();
  m.geometry.dispose();m.geometry=g;
}
function rebuildAll(){for(let cx=0;cx<W/CH;cx++)for(let cz=0;cz<D/CH;cz++)buildChunk(cx,cz)}
function rebuildAround(x,z){
  const cx=Math.floor(x/CH),cz=Math.floor(z/CH);buildChunk(cx,cz);
  const lx=x-cx*CH,lz=z-cz*CH;
  if(lx===0&&cx>0)buildChunk(cx-1,cz);if(lx===CH-1&&cx<W/CH-1)buildChunk(cx+1,cz);
  if(lz===0&&cz>0)buildChunk(cx,cz-1);if(lz===CH-1&&cz<D/CH-1)buildChunk(cx,cz+1);
}
const hl=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004)),new THREE.LineBasicMaterial({color:0x000000}));
hl.visible=false;scene.add(hl);

// ---------- audio ----------
let ac=null;
function beep(f,d=.08,type='square',v=.06,f2){
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.value=f;if(f2)o.frequency.linearRampToValueAtTime(f2,ac.currentTime+d);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);
  o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d);}catch(e){}
}

// ---------- UI ----------
function t(k){return T[lang][k]}
function applyLang(){
  document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
  $('play').textContent=hasSave()?t('cont'):t('play');$('newg').textContent=t('newg');$('install').textContent=t('install');
  $('help').innerHTML=t('help')+'<br>'+(touchDevice?t('helpT'):t('helpD'));
  document.querySelectorAll('.lg').forEach(b=>b.classList.toggle('on',b.dataset.l===lang));
  $('best').textContent=t('best')+': '+best;
  $('winB').textContent=t('again');
  [...$('hotbar').children].forEach((s,i)=>s.title=t('blocks')[i]);
  hud();
}
function hasSave(){return !!localStorage.getItem('hc_save')}
document.querySelectorAll('.lg').forEach(b=>b.onclick=()=>{lang=b.dataset.l;localStorage.setItem('hc_lang',lang);applyLang()});
const hotbar=$('hotbar');
HOT.forEach((b,i)=>{
  const s=document.createElement('button');s.className='slot';const c=document.createElement('canvas');c.width=c.height=16;
  const tile=TILES[b][1];c.getContext('2d').drawImage(atlas.c,(tile%4)*16,Math.floor(tile/4)*16,16,16,0,0,16,16);
  s.appendChild(c);s.addEventListener('pointerdown',e=>{e.stopPropagation();sel=i;hud()});hotbar.appendChild(s);
});
function hud(){
  [...hotbar.children].forEach((s,i)=>s.classList.toggle('sel',i===sel));
  $('stats').innerHTML=`${t('score')}: <b>${score}</b><br>${t('gems')}: <b>${gemsFound}/${GEMS}</b>`;
}
let toastTimer;
function toast(s){const e=$('toast');e.textContent=s;e.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>e.style.opacity=0,1400)}
function addScore(n){score+=n;if(score>best){const was=best;best=score;localStorage.setItem('hc_best',best);if(was>0&&!bestToasted){bestToasted=true;toast('★ '+t('newbest'))}}hud()}
let bestToasted=false;

// ---------- raycast ----------
function raycast(maxD=5.5){
  const o=new THREE.Vector3(player.x,player.y+1.62,player.z);
  const dir=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);
  let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);
  const sx=Math.sign(dir.x),sy=Math.sign(dir.y),sz=Math.sign(dir.z);
  const tdx=sx?Math.abs(1/dir.x):1e9,tdy=sy?Math.abs(1/dir.y):1e9,tdz=sz?Math.abs(1/dir.z):1e9;
  let tmx=sx>0?(x+1-o.x)*tdx:(o.x-x)*tdx,tmy=sy>0?(y+1-o.y)*tdy:(o.y-y)*tdy,tmz=sz>0?(z+1-o.z)*tdz:(o.z-z)*tdz;
  let px=x,py=y,pz=z,tt=0;
  while(tt<=maxD){
    const b=getB(x,y,z);
    if(b>0&&b!==BED||(b===BED&&false)) return {x,y,z,px,py,pz,b};
    if(b===BED) return {x,y,z,px,py,pz,b};
    px=x;py=y;pz=z;
    if(tmx<tmy&&tmx<tmz){x+=sx;tt=tmx;tmx+=tdx}else if(tmy<tmz){y+=sy;tt=tmy;tmy+=tdy}else{z+=sz;tt=tmz;tmz+=tdz}
  }
  return null;
}
function doBreak(){
  const h=raycast();if(!h||h.b===BED||h.b===-1)return;
  world[idx(h.x,h.y,h.z)]=0;mods[h.x+','+h.y+','+h.z]=0;rebuildAround(h.x,h.z);
  blocksBroken++;
  if(h.b===GEM){gemsFound++;addScore(25);toast('💎 '+t('gem'));beep(880,.25,'triangle',.1,1760);if(gemsFound>=GEMS)setTimeout(winGame,900)}
  else{addScore(1);beep(h.b===STONE?140:200,.07,'square',.07)}
  hud();save();
}
function doPlace(){
  const h=raycast();if(!h)return;
  const x=h.px,y=h.py,z=h.pz;if(x<0||z<0||x>=W||z>=D||y<1||y>=H)return;
  if(world[idx(x,y,z)]!==AIR)return;
  // not inside the player
  const hw=.3;if(x+1>player.x-hw&&x<player.x+hw&&z+1>player.z-hw&&z<player.z+hw&&y+1>player.y&&y<player.y+1.8)return;
  const b=HOT[sel];world[idx(x,y,z)]=b;mods[x+','+y+','+z]=b;rebuildAround(x,z);beep(300,.06,'square',.06);save();
}
function winGame(){
  addScore(100);$('winT').innerHTML=t('win')+'<br>'+t('finalS')+': '+score;$('win').style.display='flex';save();
  if(document.pointerLockElement)document.exitPointerLock();
}
$('winB').onclick=()=>{$('win').style.display='none';newGame()};

// ---------- input ----------
const keys={};let joy={x:0,y:0};let breakHeld=false,breakT=0;
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code>='Digit1'&&e.code<='Digit8'){sel=+e.code.slice(5)-1;hud()}if(e.code==='Escape')showMenu()});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('wheel',e=>{sel=(sel+(e.deltaY>0?1:7))%8;hud()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
let playing=false;
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&playing){player.yaw-=e.movementX*.0025;player.pitch=Math.max(-1.5,Math.min(1.5,player.pitch-e.movementY*.0025))}});
canvas.addEventListener('mousedown',e=>{if(touchDevice&&e.pointerType==='touch')return;if(!playing)return;
  if(document.pointerLockElement!==canvas&&!touchDevice){canvas.requestPointerLock?.();return}
  if(e.button===0)doBreak();else if(e.button===2)doPlace();});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing&&!touchDevice&&$('win').style.display!=='flex'){/* stay in game, click to re-lock */}});
// touch: joystick (left) + look (right)
let joyId=null,joyO=null,lookId=null,lookLast=null;
const joyEl=$('joy'),knob=$('knob');
addEventListener('pointerdown',e=>{
  if(!playing||e.pointerType==='mouse')return;
  if(e.target.closest('.btn,.slot'))return;
  if(e.clientX<innerWidth*.4&&joyId===null){joyId=e.pointerId;joyO={x:e.clientX,y:e.clientY};}
  else if(lookId===null){lookId=e.pointerId;lookLast={x:e.clientX,y:e.clientY}}
},{passive:false});
addEventListener('pointermove',e=>{
  if(e.pointerId===joyId){let dx=e.clientX-joyO.x,dy=e.clientY-joyO.y;const m=50,l=Math.hypot(dx,dy);if(l>m){dx*=m/l;dy*=m/l}
    joy.x=dx/m;joy.y=dy/m;knob.style.transform=`translate(${dx}px,${dy}px)`}
  else if(e.pointerId===lookId){player.yaw-=(e.clientX-lookLast.x)*.006;player.pitch=Math.max(-1.5,Math.min(1.5,player.pitch-(e.clientY-lookLast.y)*.006));lookLast={x:e.clientX,y:e.clientY}}
});
function endPtr(e){if(e.pointerId===joyId){joyId=null;joy.x=joy.y=0;knob.style.transform=''}if(e.pointerId===lookId)lookId=null}
addEventListener('pointerup',endPtr);addEventListener('pointercancel',endPtr);
function bindBtn(id,down,up){const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');down()});
  const u=e=>{b.classList.remove('on');up&&up()};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('pointerleave',u)}
bindBtn('bBreak',()=>{breakHeld=true;breakT=0;doBreak()},()=>breakHeld=false);
bindBtn('bPlace',()=>doPlace());
bindBtn('bJump',()=>keys.Jump=true,()=>keys.Jump=false);
$('bMenu').addEventListener('pointerdown',e=>{e.stopPropagation();showMenu()});

// ---------- physics ----------
function collides(px,py,pz){
  const hw=.3;
  for(let x=Math.floor(px-hw);x<=Math.floor(px+hw);x++)for(let y=Math.floor(py);y<=Math.floor(py+1.79);y++)for(let z=Math.floor(pz-hw);z<=Math.floor(pz+hw);z++)if(solid(x,y,z))return true;
  return false;
}
function moveAxis(ax,d){
  const steps=Math.ceil(Math.abs(d)/.2);if(!steps)return false;const s=d/steps;
  for(let i=0;i<steps;i++){
    const n={x:player.x,y:player.y,z:player.z};n[ax]+=s;
    if(collides(n.x,n.y,n.z))return true;
    player[ax]=n[ax];
  }
  return false;
}
function step(dt){
  const fwd=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-joy.y;
  const str=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;
  let mx=-Math.sin(player.yaw)*fwd+Math.cos(player.yaw)*str,mz=-Math.cos(player.yaw)*fwd-Math.sin(player.yaw)*str;
  const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  const sp=4.4;
  player.vx=mx*sp;player.vz=mz*sp;
  player.vy-=24*dt;if(player.vy<-40)player.vy=-40;
  if((keys.Space||keys.Jump)&&player.ground){player.vy=8.2;player.ground=false;}
  moveAxis('x',player.vx*dt);moveAxis('z',player.vz*dt);
  const hit=moveAxis('y',player.vy*dt);
  if(hit){if(player.vy<0)player.ground=true;player.vy=0}else player.ground=false;
  if(player.y<-5||player.y>H+30)spawn();
}

// ---------- loop ----------
let last=performance.now(),saveT=0;
function nearestGem(){
  let best=1e9,g=null;
  for(const q of gemList){if(world[idx(q.x,q.y,q.z)]!==GEM)continue;const d=Math.hypot(q.x+.5-player.x,q.z+.5-player.z,(q.y-player.y)*.3);if(d<best){best=d;g=q}}
  return g?{g,d:best}:null;
}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(playing){
    step(dt);
    if(breakHeld){breakT+=dt;if(breakT>.28){breakT=0;doBreak()}}
    saveT+=dt;if(saveT>5){saveT=0;save()}
  }
  camera.position.set(player.x,player.y+1.62,player.z);camera.rotation.set(player.pitch,player.yaw,0);
  const h=playing?raycast():null;
  if(h&&h.b>0&&h.b!==BED){hl.visible=true;hl.position.set(h.x+.5,h.y+.5,h.z+.5)}else hl.visible=false;
  const ng=nearestGem();
  if(ng){const dx=ng.g.x+.5-player.x,dz=ng.g.z+.5-player.z;const tY=Math.atan2(-dx,-dz);
    $('arrow').style.transform=`rotate(${(-(tY-player.yaw)*180/Math.PI)-90}deg)`;$('dist').textContent=Math.round(ng.d)+' '+t('dist')}
  else $('dist').textContent='';
  renderer.render(scene,camera);
}

// ---------- start ----------
function showMenu(){playing=false;save();applyLang();$('menu').classList.remove('hide');if(document.pointerLockElement)document.exitPointerLock();joy.x=joy.y=0;breakHeld=false}
async function startPlay(){
  $('menu').classList.add('hide');playing=true;
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume&&ac.resume()}catch(e){}
  const standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone;
  if(touchDevice&&!standalone){try{const p=document.documentElement.requestFullscreen?.({navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{})}catch(e){}}
  hud();
}
function newGame(){
  localStorage.removeItem('hc_save');mods={};score=0;gemsFound=0;blocksBroken=0;bestToasted=false;
  generate();spawn();rebuildAll();hud();startPlay();
}
$('play').onclick=startPlay;
$('newg').onclick=()=>{if(!hasSave()||confirm(t('confirm')))newGame()};
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').style.display='block'});
$('install').onclick=async()=>{if(deferred){deferred.prompt();await deferred.userChoice;deferred=null;$('install').style.display='none'}};
addEventListener('appinstalled',()=>$('install').style.display='none');
generate();
if(!load())spawn();
rebuildAll();applyLang();hud();
window.__hc={rebuildAll,player,world,setPlaying:v=>{playing=v},startPlay,showMenu,get state(){return {score,gemsFound}},doBreak,doPlace,gemList,spawn};
requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
