const app=document.getElementById('app');
const missionLabel=document.getElementById('missionLabel');
const teacherDialog=document.getElementById('teacherDialog');

const state={
  mission:'', pieces:[], nextId:1,
  l2Mode:'trace', l2Model:'ありがとう', l3Model:'',
  helpSelected:[], selected:null,
  courierCount:0, courierIndex:0, couriers:[],
  cameraStream:null, cameraMode:null, paperType:null,
  route:[],
  settings:{slow:false,reduce:false,camera:true,bgTarget:3}
};

const emotions={
  happy:['うれしかった','うきうきした','ほっとした','しあわせな きもちになった','うれしくて えがおになった','できて うれしかった','ほめられて うれしかった','○○してくれて うれしかった'],
  fun:['たのしかった','おもしろかった','わくわくした','どきどきした','むちゅうになった','もっと やりたいと おもった','また やりたい','みんなと できて たのしかった'],
  sad:['かなしかった','ざんねんだった','しょんぼりした','くやしかった','なきたい きもちになった','もっと やりたかった','できなくて かなしかった','おわってしまって かなしかった'],
  lonely:['さびしかった','あいたいと おもった','いっしょに いたかった','もっと はなしたかった','もっと いっしょに いたかった','ひとりで さびしかった','かえってしまって さびしかった','また あいたいと おもった']
};
const samples=['このまえ ○○してくれて ありがとう。','○○が できて うれしかった。','○○をして わくわくした。','○○がおわって さびしかった。','また ○○したいと おもった。'];
const missions=[['🎄','クリスマスカードを とどけよう'],['🎍','ねんがじょうを とどけよう'],['💌','「ありがとう」を とどけよう'],['🎂','おめでとうを とどけよう'],['✉️','じぶんの メッセージを とどけよう']];

function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function sleep(ms){return new Promise(r=>setTimeout(r,ms));}
function $(id){return document.getElementById(id);}
function set(html){stopCamera();app.innerHTML=html;window.scrollTo({top:0,behavior:'auto'});}
function label(){missionLabel.textContent=state.mission||'ミッションを えらぼう';}
function reset(){stopCamera();Object.assign(state,{mission:'',pieces:[],nextId:1,l2Mode:'trace',l2Model:'ありがとう',l3Model:'',helpSelected:[],selected:null,courierCount:0,courierIndex:0,couriers:[],cameraStream:null,cameraMode:null,paperType:null,route:[]});label();}

function home(){
  set(`<section class="screen center"><div class="hero">✉️</div><h1>MESSAGE QUEST</h1><p class="lead">メッセージを とどけよう！</p><button class="primary huge" id="start">QUESTを はじめる</button><button class="secondary" id="teacherOpen">せんせい</button><p class="note">iPad・iPhone・Windows・MacBook・電子黒板対応 / オフライン対応</p></section>`);
  $('start').onclick=mission;
  $('teacherOpen').onclick=openTeacher;
}

function mission(){
  set(`<section class="screen"><h2>ミッションを えらぼう</h2><div class="grid missionGrid">${missions.map(([i,t])=>`<button class="card mission" data-m="${esc(t)}"><span>${i}</span>${esc(t)}</button>`).join('')}</div></section>`);
  document.querySelectorAll('.mission').forEach(b=>b.onclick=()=>{state.mission=b.dataset.m;label();buildMenu();});
}

function buildMenu(){
  const bg=state.pieces.filter(p=>p.type==='background').length;
  const w=state.pieces.filter(p=>p.type==='word').length;
  const m=state.pieces.filter(p=>p.type==='message').length;
  set(`<section class="screen"><h2>みんなの さくひんを つくろう</h2><p class="lead">ひとりずつ つくって、さいごに みんなで ひとつに しよう。</p><div class="grid levelGrid"><button class="card level1" id="l1"><span>🌱</span><b>LEVEL 1</b> はいけいを つくる</button><button class="card level2" id="l2"><span>🌿</span><b>LEVEL 2</b> ことばを かく</button><button class="card level3" id="l3"><span>🌳</span><b>LEVEL 3</b> メッセージを かく</button></div><div class="summary">はいけい：${bg}こ（めやす ${state.settings.bgTarget}こ）<br>ことば：${w}こ<br>メッセージ：${m}こ</div><div class="row"><button class="primary" id="layout">みんなで おくばしょを きめる</button></div></section>`);
  $('l1').onclick=level1;$('l2').onclick=level2Choice;$('l3').onclick=level3;
  $('layout').onclick=()=>state.pieces.length?layoutScreen():alert('まだ さくひんが ありません');
}

function canvasEditor({title,lead,type}){
  set(`<section class="screen"><h2>${title}</h2><p class="lead">${lead}</p><div class="canvasWrap"><canvas id="draw" class="draw" width="1000" height="560"></canvas></div><div class="toolbar"><label>いろ <input id="color" type="color" value="#315fbd"></label><label>ふとさ <input id="size" type="range" min="3" max="28" value="10"></label><button class="secondary" id="clear">かきなおし</button></div><div class="row"><button class="secondary" id="paper">📷 かみに かいたものを とる</button><button class="primary" id="done">できた！</button></div></section>`);
  const c=$('draw');setupDraw(c);
  $('clear').onclick=()=>c.getContext('2d').clearRect(0,0,c.width,c.height);
  $('paper').onclick=()=>paperCameraScreen(type);
  $('done').onclick=()=>saveCanvasPiece(c,type);
}
function setupDraw(c){
  const x=c.getContext('2d');x.lineCap='round';x.lineJoin='round';let d=false;
  const p=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
  c.onpointerdown=e=>{d=true;c.setPointerCapture?.(e.pointerId);const q=p(e);x.beginPath();x.moveTo(q.x,q.y);};
  c.onpointermove=e=>{if(!d)return;const q=p(e);x.strokeStyle=$('color')?.value||'#315fbd';x.lineWidth=Number($('size')?.value||10);x.lineTo(q.x,q.y);x.stroke();};
  c.onpointerup=c.onpointercancel=()=>d=false;
}
function saveCanvasPiece(c,type){state.pieces.push({id:state.nextId++,type,img:c.toDataURL('image/png'),x:.5,y:.5,w:type==='background'?.65:.36,h:type==='background'?.5:.23,r:0,z:state.nextId});buildMenu();}
function level1(){canvasEditor({title:'LEVEL 1　はいけいを つくろう',lead:'せん・いろ・もようで、みんなの さくひんの はいけいを つくろう。',type:'background'});}

function level2Choice(){
  set(`<section class="screen center"><h2>LEVEL 2　どうやって かく？</h2><div class="grid levelGrid"><button class="card" id="trace"><span>✏️</span>なぞって かく</button><button class="card" id="copy"><span>👀</span>みて かく</button></div></section>`);
  $('trace').onclick=()=>{state.l2Mode='trace';level2();};
  $('copy').onclick=()=>{state.l2Mode='copy';level2();};
}
function level2(){
  set(`<section class="screen"><h2>LEVEL 2　${state.l2Mode==='trace'?'なぞって':'みて'} かこう</h2><div class="row"><input id="modelInput" class="inputBig" value="${esc(state.l2Model)}" maxlength="30"><button class="secondary" id="apply">みほんを だす</button><button class="secondary" id="switchMode">かきかたを かえる</button></div><div id="slot"></div></section>`);
  $('apply').onclick=()=>{state.l2Model=$('modelInput').value.trim()||'ありがとう';renderL2Canvas();};
  $('switchMode').onclick=level2Choice;
  renderL2Canvas();
}
function renderL2Canvas(){
  const slot=$('slot'); if(!slot)return;
  slot.innerHTML=`<div class="model">${esc(state.l2Model)}</div><div class="canvasWrap"><canvas id="draw" class="draw" width="1000" height="520"></canvas></div><div class="toolbar"><label>いろ <input id="color" type="color" value="#222222"></label><label>ふとさ <input id="size" type="range" min="3" max="22" value="8"></label><button class="secondary" id="clear2">かきなおし</button></div><div class="row"><button class="secondary" id="paper2">📷 かみに かいたものを とる</button><button class="primary" id="done2">できた！</button></div>`;
  const c=$('draw');setupDraw(c);
  if(state.l2Mode==='trace')drawTraceModel(c,state.l2Model);
  $('clear2').onclick=()=>{const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);if(state.l2Mode==='trace')drawTraceModel(c,state.l2Model);};
  $('paper2').onclick=()=>paperCameraScreen('word');
  $('done2').onclick=()=>saveCanvasPiece(c,'word');
}
function drawTraceModel(c,text){const x=c.getContext('2d');x.save();x.globalAlpha=.13;x.fillStyle='#333';x.textAlign='center';x.textBaseline='middle';x.font='700 105px "UD Digi Kyokasho N-R","BIZ UDPMincho",sans-serif';x.fillText(text,c.width/2,c.height/2);x.restore();}

function level3(){
  set(`<section class="screen"><div class="row spread"><h2>LEVEL 3　じぶんの ことばで かこう</h2><button class="helpBtn" id="help">🆘 てつだって</button></div><p class="lead">かきたいことを かんがえて、メッセージに しよう。</p>${state.l3Model?`<div class="model transparentModel">${esc(state.l3Model)}</div>`:''}<textarea id="l3text" class="inputBig" rows="5" placeholder="ここに メッセージを いれても だいじょうぶ">${esc(state.l3Model)}</textarea><div class="row"><button class="secondary" id="showModel">みほんを だす</button><button class="secondary" id="paper3">📷 かみに かいたものを とる</button><button class="primary" id="makeMessage">このメッセージを さくひんにする</button></div></section>`);
  $('help').onclick=()=>{state.helpSelected=[];helpScreen();};
  $('showModel').onclick=()=>{state.l3Model=$('l3text').value.trim();level3();};
  $('paper3').onclick=()=>paperCameraScreen('message');
  $('makeMessage').onclick=()=>makeTextPiece($('l3text').value.trim()||state.l3Model||'ありがとう');
}

function startSpeech(target='help'){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){alert('この端末では音声入力が使えません。文字入力や「きもちから えらぶ」を使ってください。');return;}
  const r=new SR();r.lang='ja-JP';r.interimResults=false;r.maxAlternatives=1;
  const btn=$('voiceHelp');if(btn){btn.disabled=true;btn.textContent='🎤 きいています…';}
  r.onresult=e=>{const text=e.results?.[0]?.[0]?.transcript?.trim();if(text){if(target==='help'){state.helpSelected.push(text);renderHelpSelection();}else{state.l3Model=text;level3();}}};
  r.onerror=()=>alert('音声入力ができませんでした。文字入力も使えます。');
  r.onend=()=>{const b=$('voiceHelp');if(b){b.disabled=false;b.textContent='🎤 はなして ことばを いれる';}};
  try{r.start();}catch(e){alert('音声入力を開始できませんでした。');}
}

function helpScreen(){
  set(`<section class="screen"><h2>🆘 てつだって　なにを かこう？</h2><p class="lead">いくつ えらんでも だいじょうぶ。えらんだ ことばを つなげて みほんに できます。</p><div class="grid helpGrid"><button class="card" id="voiceHelp"><span>🎤</span>はなして ことばを いれる</button><button class="card" id="textHelp"><span>⌨️</span>ことばを いれる</button><button class="card" id="feelHelp"><span>😊</span>きもちから えらぶ</button><button class="card" id="sampleHelp"><span>📝</span>ぶんの みほんを みる</button></div><div id="helpArea"></div><section class="selectedHelpBox"><h3>えらんだ ことば</h3><div id="selectedHelp" class="selectedHelp"></div><div class="row"><button class="secondary" id="clearHelp">ぜんぶ けす</button><button class="primary" id="useSelected">えらんだ ことばを みほんにする</button><button class="secondary" id="backHelp">もどる</button></div></section></section>`);
  $('voiceHelp').onclick=()=>startSpeech('help');
  $('textHelp').onclick=()=>{ $('helpArea').innerHTML=`<textarea id="helpText" class="inputBig" rows="3" placeholder="かきたいことば"></textarea><div class="row"><button class="primary" id="addHelpText">このことばを くわえる</button></div>`; $('addHelpText').onclick=()=>{const t=$('helpText').value.trim();if(t){state.helpSelected.push(t);$('helpText').value='';renderHelpSelection();}};};
  $('feelHelp').onclick=feelings;
  $('sampleHelp').onclick=()=>showPhrases(samples);
  $('clearHelp').onclick=()=>{state.helpSelected=[];renderHelpSelection();document.querySelectorAll('.phrase.selectedPhrase').forEach(b=>b.classList.remove('selectedPhrase'));};
  $('useSelected').onclick=()=>{if(!state.helpSelected.length)return alert('ことばを えらんでね');state.l3Model=state.helpSelected.join('\n');level3();};
  $('backHelp').onclick=level3;
  renderHelpSelection();
}
function feelings(){
  $('helpArea').innerHTML=`<div class="tabs"><button data-e="happy">😊 うれしい</button><button data-e="fun">😆 たのしい</button><button data-e="sad">😢 かなしい</button><button data-e="lonely">🥺 さびしい</button></div><div id="phrases"></div>`;
  document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-e]').forEach(x=>x.classList.remove('active'));b.classList.add('active');showPhrases(emotions[b.dataset.e],$('phrases'));});
  document.querySelector('[data-e="happy"]')?.click();
}
function showPhrases(list,target=$('helpArea')){
  if(!target)return;
  target.innerHTML=`<div class="phraseGrid">${list.map(t=>`<button class="phrase ${state.helpSelected.includes(t)?'selectedPhrase':''}" data-p="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
  target.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>toggleHelpPhrase(b.dataset.p,b));
}
function toggleHelpPhrase(text,button){
  const i=state.helpSelected.indexOf(text);
  if(i>=0){state.helpSelected.splice(i,1);button.classList.remove('selectedPhrase');}
  else{state.helpSelected.push(text);button.classList.add('selectedPhrase');}
  renderHelpSelection();
}
function renderHelpSelection(){
  const box=$('selectedHelp');if(!box)return;
  box.innerHTML=state.helpSelected.length?state.helpSelected.map((t,i)=>`<button class="selectedChip" data-i="${i}">${esc(t)} <span>×</span></button>`).join(''):'<span class="note">まだ えらんでいません</span>';
  box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{state.helpSelected.splice(Number(b.dataset.i),1);renderHelpSelection();});
}

function makeTextPiece(text){
  const c=document.createElement('canvas');c.width=1000;c.height=420;const x=c.getContext('2d');
  x.clearRect(0,0,c.width,c.height);
  x.fillStyle='#222';x.textAlign='center';x.textBaseline='top';x.font='700 58px "UD Digi Kyokasho N-R","BIZ UDPMincho",serif';
  wrapText(x,text,c.width/2,44,900,74);
  state.pieces.push({id:state.nextId++,type:'message',img:c.toDataURL('image/png'),x:.5,y:.5,w:.55,h:.30,r:0,z:state.nextId});buildMenu();
}
function wrapText(x,text,cx,y,max,line){
  const paragraphs=String(text).split(/\n+/);let yy=y;
  for(const para of paragraphs){let s='';for(const ch of [...para]){const n=s+ch;if(x.measureText(n).width>max&&s){x.fillText(s,cx,yy);yy+=line;s=ch;}else s=n;}if(s){x.fillText(s,cx,yy);yy+=line;}}
}

async function paperCameraScreen(type){
  state.paperType=type;
  set(`<section class="screen center"><h2>かみに かいたものを とろう</h2><p class="lead">しかくの なかに さくひんを あわせてね。</p><div class="cameraStage paperCameraStage" id="paperStage"><video id="video" autoplay playsinline muted></video><div class="paperGuide" id="paperGuide"></div></div><div class="row"><button class="secondary" id="cancelPaper">もどる</button><button class="primary" id="paperShot">📷 パシャ！</button></div><canvas id="paperCanvas" width="1000" height="650" hidden></canvas><p class="note">この撮影では写真アプリへ保存せず、MESSAGE QUESTの作品としてその場で取り込みます。</p></section>`);
  try{state.cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});$('video').srcObject=state.cameraStream;}
  catch(e){alert('カメラを使えませんでした。カメラの許可を確認してください。');return buildMenu();}
  $('cancelPaper').onclick=buildMenu;
  $('paperShot').onclick=()=>capturePaper(type);
}
function capturePaper(type){
  const v=$('video'),stage=$('paperStage'),guide=$('paperGuide'),c=$('paperCanvas');
  if(!v||!stage||!guide||!v.videoWidth)return;
  const crop=guideCropInVideo(v,stage,guide);
  const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  x.drawImage(v,crop.sx,crop.sy,crop.sw,crop.sh,0,0,c.width,c.height);
  state.pieces.push({id:state.nextId++,type,img:c.toDataURL('image/jpeg',.9),x:.5,y:.5,w:type==='background'?.7:type==='message'?.55:.4,h:type==='background'?.5:type==='message'?.30:.26,r:0,z:state.nextId});
  stopCamera();buildMenu();
}

function layoutScreen(){
  set(`<section class="screen"><h2>どこに おこう？</h2><p class="lead">みんなで そうだんして、さくひんを じゆうに うごかそう。</p><div id="board" class="layoutBoard"></div><div class="toolbar"><button class="secondary" data-a="bigger">おおきく</button><button class="secondary" data-a="smaller">ちいさく</button><button class="secondary" data-a="left">↶ かいてん</button><button class="secondary" data-a="right">↷ かいてん</button><button class="secondary" data-a="front">まえ</button><button class="secondary" data-a="back">うしろ</button></div><div class="row"><button class="secondary" id="backBuild">さくひんを つくる</button><button class="primary" id="decide">これで けってい！</button></div></section>`);
  renderPieces($('board'),true);
  document.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>adjust(b.dataset.a));
  $('backBuild').onclick=buildMenu;$('decide').onclick=rebuild;
}
function renderPieces(board,interactive=false,showTags=true){
  if(!board)return;board.innerHTML='';
  const sorted=[...state.pieces].sort((a,b)=>a.z-b.z);
  for(const p of sorted){const el=document.createElement('div');el.className=`piece ${p.type==='background'?'background':''}`;el.dataset.id=p.id;place(el,p);const im=new Image();im.src=p.img;el.appendChild(im);if(showTags){const tag=document.createElement('div');tag.className='pieceTag';tag.textContent=p.type==='background'?'背景':p.type==='word'?'ことば':'メッセージ';el.appendChild(tag);}board.appendChild(el);if(interactive)dragPiece(el,p,board);}
  if(interactive)selectPiece(state.selected);
}
function place(el,p){el.style.left=`${(p.x-p.w/2)*100}%`;el.style.top=`${(p.y-p.h/2)*100}%`;el.style.width=`${p.w*100}%`;el.style.height=`${p.h*100}%`;el.style.transform=`rotate(${p.r}deg)`;el.style.zIndex=p.z;}
function selectPiece(id){state.selected=id;document.querySelectorAll('.piece').forEach(e=>e.classList.toggle('selected',Number(e.dataset.id)===id));}
function dragPiece(el,p,board){let start=null;el.onpointerdown=e=>{selectPiece(p.id);el.setPointerCapture?.(e.pointerId);const r=board.getBoundingClientRect();start={px:e.clientX,py:e.clientY,x:p.x,y:p.y,r};};el.onpointermove=e=>{if(!start)return;p.x=Math.max(p.w/2,Math.min(1-p.w/2,start.x+(e.clientX-start.px)/start.r.width));p.y=Math.max(p.h/2,Math.min(1-p.h/2,start.y+(e.clientY-start.py)/start.r.height));place(el,p);};el.onpointerup=el.onpointercancel=()=>start=null;}
function adjust(a){const p=state.pieces.find(x=>x.id===state.selected);if(!p)return alert('うごかしたい さくひんを えらんでね');if(a==='bigger'){p.w=Math.min(.9,p.w*1.12);p.h=Math.min(.8,p.h*1.12);}if(a==='smaller'){p.w=Math.max(.12,p.w*.9);p.h=Math.max(.09,p.h*.9);}if(a==='left')p.r-=8;if(a==='right')p.r+=8;if(a==='front')p.z=Math.max(...state.pieces.map(x=>x.z))+1;if(a==='back')p.z=Math.min(...state.pieces.map(x=>x.z))-1;renderPieces($('board'),true);}

async function rebuild(){
  set(`<section class="screen"><h2>✨ みんなの さくひん、へんしんスタート！</h2><p class="lead">どこから どのメッセージが とびだすかな？</p><div id="rebuildBoard" class="layoutBoard"></div><div id="status" class="rebuildStatus">わくわく…</div><div id="rebuildButtons" class="row hidden"><button class="secondary" id="again">もういちど みる</button><button class="secondary" id="fix">ばしょを なおす</button><button class="primary" id="deliverGo">さあ、とどけよう！</button></div></section>`);
  const b=$('rebuildBoard');
  const rank={background:0,word:1,message:2};const order=[...state.pieces].sort((a,b)=>rank[a.type]-rank[b.type]);
  for(const p of order){
    await sleep(state.settings.reduce?80:state.settings.slow?900:520);
    const el=document.createElement('div');el.className=`piece ${p.type==='background'?'background':''}`;el.dataset.id=p.id;el.style.left='50%';el.style.top='48%';el.style.width='5%';el.style.height='5%';el.style.opacity='0';
    const im=new Image();im.src=p.img;el.appendChild(im);b.appendChild(el);
    requestAnimationFrame(()=>{el.style.transition=state.settings.reduce?'none':'all .75s cubic-bezier(.2,.8,.2,1)';el.style.opacity='1';place(el,p);});
    $('status').textContent=p.type==='background'?'はいけいが とびだした！':p.type==='word'?'ことばが とびだした！':'メッセージが とびだした！';
  }
  await sleep(state.settings.reduce?80:900);$('status').textContent='みんなの さくひんが できた！';$('rebuildButtons').classList.remove('hidden');
  $('again').onclick=rebuild;$('fix').onclick=layoutScreen;$('deliverGo').onclick=deliveryCount;
}

function deliveryCount(){
  set(`<section class="screen center"><h2>なんにんで とどける？</h2><div class="courierGrid">${[1,2,3,4,5].map(n=>`<button data-c="${n}">${n}人</button>`).join('')}<button data-c="5">みんな</button></div></section>`);
  document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{state.courierCount=Number(b.dataset.c);state.courierIndex=0;state.couriers=[];courierMethod();});
}
function courierMethod(){
  if(state.courierIndex>=state.courierCount)return couriersReady();
  set(`<section class="screen center"><h2>${state.courierIndex+1}にんめの はいたついんを つくろう</h2><div class="grid levelGrid"><button class="card" id="photo" ${!state.settings.camera?'disabled':''}><span>📷</span>とどけるひとを とって<small>写真は保存しません</small></button><button class="card" id="avatar"><span>👤</span>キャラクターを つくる<small>写真をつかわないBモード</small></button></div></section>`);
  $('photo').onclick=()=>state.settings.camera?cameraScreen():null;$('avatar').onclick=avatarScreen;
}
async function cameraScreen(){
  set(`<section class="screen center"><h2>とどけるひとを とって</h2><p class="lead">まるの なかに かおを あわせてね。</p><div class="cameraStage faceCameraStage" id="faceStage"><video id="video" autoplay playsinline muted></video><div class="faceGuide" id="faceGuide"></div></div><p class="note">まるの内側だけを切り取り、このQUESTの配達だけに一時使用します。</p><div class="row"><button class="secondary" id="cancelCam">もどる</button><button class="primary" id="shot">📷 パシャ！</button></div><canvas id="camCanvas" width="360" height="360" hidden></canvas></section>`);
  try{state.cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});$('video').srcObject=state.cameraStream;}
  catch(e){alert('カメラを使えませんでした。Bモードを使ってください。');return courierMethod();}
  $('cancelCam').onclick=courierMethod;$('shot').onclick=captureFace;
}
function guideCropInVideo(video,stage,guide){
  const sr=stage.getBoundingClientRect(),gr=guide.getBoundingClientRect();const vw=video.videoWidth,vh=video.videoHeight;
  const scale=Math.max(sr.width/vw,sr.height/vh);const shownW=vw*scale,shownH=vh*scale;const offX=(shownW-sr.width)/2,offY=(shownH-sr.height)/2;
  let sx=((gr.left-sr.left)+offX)/scale,sy=((gr.top-sr.top)+offY)/scale,sw=gr.width/scale,sh=gr.height/scale;
  sx=Math.max(0,Math.min(vw-sw,sx));sy=Math.max(0,Math.min(vh-sh,sy));sw=Math.min(sw,vw-sx);sh=Math.min(sh,vh-sy);
  return{sx,sy,sw,sh};
}
function captureFace(){
  const v=$('video'),stage=$('faceStage'),guide=$('faceGuide'),c=$('camCanvas');if(!v||!v.videoWidth)return;
  const crop=guideCropInVideo(v,stage,guide),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.save();x.beginPath();x.arc(c.width/2,c.height/2,c.width/2,0,Math.PI*2);x.clip();x.drawImage(v,crop.sx,crop.sy,crop.sw,crop.sh,0,0,c.width,c.height);x.restore();
  state.couriers.push({type:'photo',face:c.toDataURL('image/png')});stopCamera();state.courierIndex++;courierMethod();
}
function stopCamera(){if(state.cameraStream){state.cameraStream.getTracks().forEach(t=>t.stop());state.cameraStream=null;}}
function avatarScreen(){const arr=['🙂','😄','😊','😎','🤓','😌'];set(`<section class="screen center"><h2>じぶんの キャラクターを つくろう</h2><div class="avatarPreview" id="avatarPreview">🙂</div><div class="avatarChoices">${arr.map(a=>`<button data-av="${a}">${a}</button>`).join('')}</div><button class="primary" id="avatarOk">これでOK！</button></section>`);let choice='🙂';document.querySelectorAll('[data-av]').forEach(b=>b.onclick=()=>{choice=b.dataset.av;$('avatarPreview').textContent=choice;});$('avatarOk').onclick=()=>{state.couriers.push({type:'avatar',avatar:choice});state.courierIndex++;courierMethod();};}
function courierHTML(c){return `<div class="courier"><div class="head">${c.type==='photo'?`<img src="${c.face}" alt="">`:c.avatar}</div><div class="body"></div></div>`;}
function couriersReady(){set(`<section class="screen center"><h2>はいたついんが そろった！</h2><div class="courierList">${state.couriers.map(courierHTML).join('')}</div><h1>はいたついん<br>じゅんび かんりょう！</h1><button class="primary huge" id="routeGo">とどけに いこう！</button></section>`);$('routeGo').onclick=routeScreen;}

function routeScreen(){
  state.route=[];
  set(`<section class="screen"><h2>みちを かこう！</h2><p class="lead">STARTからGOALまで、ゆびやペンで みちを かいてね。</p><div class="routeStage"><div class="routeLabel startLabel">📮 START</div><div class="routeLabel goalLabel">📬 GOAL</div><canvas id="routeCanvas" width="1000" height="560"></canvas></div><div class="row"><button class="secondary" id="routeClear">けす</button><button class="primary" id="deliver">このみちで いく！</button></div></section>`);
  const c=$('routeCanvas'),x=c.getContext('2d');x.strokeStyle='#315fbd';x.lineWidth=13;x.lineCap='round';x.lineJoin='round';let d=false;
  const p=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
  c.onpointerdown=e=>{d=true;state.route=[];x.clearRect(0,0,c.width,c.height);const q=p(e);state.route.push(q);x.beginPath();x.moveTo(q.x,q.y);};
  c.onpointermove=e=>{if(!d)return;const q=p(e),last=state.route[state.route.length-1];if(!last||Math.hypot(q.x-last.x,q.y-last.y)>5){state.route.push(q);x.lineTo(q.x,q.y);x.stroke();}};
  c.onpointerup=c.onpointercancel=()=>d=false;
  $('routeClear').onclick=()=>{state.route=[];x.clearRect(0,0,c.width,c.height);};$('deliver').onclick=delivery;
}
function defaultRoute(){return[{x:90,y:470},{x:230,y:410},{x:360,y:430},{x:500,y:300},{x:650,y:335},{x:790,y:220},{x:910,y:120}];}
function delivery(){
  const pts=state.route.length>2?state.route:defaultRoute();
  set(`<section class="screen center"><h2>みんなで とどけよう！</h2><div class="deliveryStage" id="deliveryStage"><svg viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" opacity=".32" points="${pts.map(p=>`${p.x},${p.y}`).join(' ')}"></polyline></svg><div class="goal">📬</div><div id="party" class="party">${state.couriers.map(courierHTML).join('')}<div class="parcel">✉️</div></div></div><div id="deliveryStatus" class="rebuildStatus">てくてく…</div></section>`);
  animateParty($('party'),pts,delivered);
}
function animateParty(el,pts,done){
  const seg=[];let total=0;for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);seg.push(d);total+=d;}
  const dur=state.settings.reduce?80:state.settings.slow?9000:5500,start=performance.now();
  function f(now){const t=Math.min(1,(now-start)/dur),dist=t*total;let acc=0,i=0;while(i<seg.length-1&&acc+seg[i]<dist){acc+=seg[i];i++;}const a=pts[i],b=pts[i+1]||a,l=seg[i]?Math.min(1,(dist-acc)/seg[i]):0;const x=a.x+(b.x-a.x)*l,y=a.y+(b.y-a.y)*l;el.style.left=`${x/1000*100}%`;el.style.top=`${y/560*100}%`;if(t<1)requestAnimationFrame(f);else setTimeout(done,350);}
  requestAnimationFrame(f);
}
function delivered(){set(`<section class="screen center celebrate"><div class="hero">🎉</div><h1>とどいた！</h1><div class="questComplete">MESSAGE DELIVERED!</div><button class="primary huge" id="cleanup">つぎへ</button></section>`);$('cleanup').onclick=privacyCleanup;}
function privacyCleanup(){
  stopCamera();state.couriers.forEach(c=>{if(c.type==='photo')c.face=null;});
  set(`<section class="screen center"><div class="hero">🔒</div><h2>あんしんしてね</h2><p class="privacy">このアプリ内で はいたつにつかった<br><b>かおの しゃしんは けしました。</b></p><p class="note">このQUESTで一時的に使用した顔写真データを削除しました。顔写真は作品データとして保存していません。</p><button class="primary huge" id="showFinal">みんなの さくひんを みる</button></section>`);
  $('showFinal').onclick=finalArtwork;
}
function finalArtwork(){
  set(`<section class="screen center"><h2>✨ みんなの さくひん</h2><p class="lead">みんなで つくって、みんなで とどけたよ！</p><div id="finalBoard" class="layoutBoard finalBoard"></div><div class="questComplete">QUEST COMPLETE!</div><div class="row"><button class="secondary" id="newQuest">べつのQUESTをする</button><button class="primary" id="finishHome">さいしょにもどる</button></div></section>`);
  renderPieces($('finalBoard'),false,false);
  $('newQuest').onclick=()=>{reset();mission();};$('finishHome').onclick=()=>{reset();home();};
}

function openTeacher(){
  $('slowMotion').checked=state.settings.slow;$('reduceMotion').checked=state.settings.reduce;$('cameraAllowed').checked=state.settings.camera;$('backgroundTarget').value=String(state.settings.bgTarget);teacherDialog.showModal();
}
teacherDialog.addEventListener('close',()=>{state.settings.slow=$('slowMotion').checked;state.settings.reduce=$('reduceMotion').checked;state.settings.camera=$('cameraAllowed').checked;state.settings.bgTarget=Number($('backgroundTarget').value);});
$('homeBtn').onclick=()=>{if(confirm('さいしょの がめんに もどりますか？\nいまのQUESTの さくひんは きえます。')){reset();home();}};
$('teacherBtn').onclick=openTeacher;

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.error));}
home();
