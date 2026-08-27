(async()=>{
  const statusProxy={
    get textContent(){return document.getElementById('status')?.textContent||'';},
    set textContent(value){const el=document.getElementById('status');if(el)el.textContent=value;}
  };

  const style=document.createElement('style');
  style.textContent=`
    .piece.background{overflow:visible!important}
    .piece.background img{object-fit:contain!important;background:transparent!important}
    .traceCanvasStack{position:relative;background:#fff}
    .traceCanvasStack .traceGuide{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;z-index:1;pointer-events:none;text-align:center;font-weight:700;font-family:"UD Digi Kyokasho N-R","UD Digi Kyokasho NP-R","BIZ UDPMincho","Yu Mincho",serif;font-size:clamp(5rem,15vw,11rem);line-height:1.05;color:rgba(35,35,35,.15);white-space:pre-wrap;overflow:hidden}
    .traceCanvasStack canvas.draw{position:relative;z-index:2;background:transparent!important}
    .piece.gestureActive{outline:5px solid rgba(49,95,189,.35);outline-offset:2px}
    .gestureHint{display:inline-flex;gap:8px;align-items:center;background:#eef5ff;border:2px solid #a9c2f3;border-radius:16px;padding:10px 14px;font-weight:800;margin:6px 0 12px}
    .resizeHandle{display:none;position:absolute;right:-13px;bottom:-13px;width:32px;height:32px;border-radius:50%;background:#315fbd;border:5px solid white;box-shadow:0 2px 8px rgba(0,0,0,.25);z-index:30;touch-action:none;cursor:nwse-resize}
    .piece.selected .resizeHandle{display:block}
    .copyStage{margin-top:14px}
    .copyStage .model{font-size:clamp(2.4rem,7vw,5.6rem)}
    #mqPrintSheet{display:none}
    @media print{
      @page{size:A4 landscape;margin:10mm}
      body>*:not(#mqPrintSheet){display:none!important}
      #mqPrintSheet{display:block!important;position:relative;width:277mm;height:190mm;background:white;overflow:hidden;margin:0!important;padding:0!important}
      #mqPrintSheet .printPiece{position:absolute;transform-origin:center}
      #mqPrintSheet .printPiece img{display:block;width:100%;height:100%;object-fit:contain}
    }
  `;
  document.head.appendChild(style);

  function replaceBetween(source,startMarker,endMarker,replacement){
    const start=source.indexOf(startMarker);
    if(start<0)throw new Error('patch start not found: '+startMarker);
    const end=source.indexOf(endMarker,start+startMarker.length);
    if(end<0)throw new Error('patch end not found: '+endMarker);
    return source.slice(0,start)+replacement+source.slice(end);
  }

  function installPrintButton(){
    const form=document.querySelector('#teacherDialog form');
    if(!form||document.getElementById('printArtwork'))return;
    const btn=document.createElement('button');
    btn.type='button';btn.id='printArtwork';btn.className='secondary';btn.textContent='🖨️ かんせいした さくひんを いんさつ';
    const close=form.querySelector('button[value="close"]');
    form.insertBefore(btn,close);
    btn.onclick=printArtwork;
  }

  function printArtwork(){
    const state=window.__mq?.state;
    if(!state?.pieces?.length){alert('いんさつする さくひんが まだありません。');return;}
    document.getElementById('teacherDialog')?.close();
    document.getElementById('mqPrintSheet')?.remove();
    const sheet=document.createElement('div');sheet.id='mqPrintSheet';
    [...state.pieces].sort((a,b)=>a.z-b.z).forEach(p=>{
      const el=document.createElement('div');el.className='printPiece';
      el.style.left=`${(p.x-p.w/2)*100}%`;el.style.top=`${(p.y-p.h/2)*100}%`;el.style.width=`${p.w*100}%`;el.style.height=`${p.h*100}%`;el.style.transform=`rotate(${p.r}deg)`;el.style.zIndex=p.z;
      const img=document.createElement('img');img.src=p.img;el.appendChild(img);sheet.appendChild(el);
    });
    document.body.appendChild(sheet);
    setTimeout(()=>window.print(),80);
    window.addEventListener('afterprint',()=>sheet.remove(),{once:true});
  }

  try{
    const response=await fetch('./app.js');
    if(!response.ok)throw new Error('app.js load failed');
    let source=await response.text();

    source=source.replace('switch.onclick=level2Choice;','document.getElementById("switch").onclick=level2Choice;');
    source=source.replace('const order=[...state.pieces].sort((a,b)=>({background:0,word:1,message:2}[a.type]-({background:0,word:1,message:2}[b.type]));','const rank={background:0,word:1,message:2};const order=[...state.pieces].sort((a,b)=>rank[a.type]-rank[b.type]);');

    source=replaceBetween(source,'function canvasEditor({title,lead,type}){','function setupDraw(c){',`function canvasEditor({title,lead,type}){
  set(\`<section class="screen"><h2>\${title}</h2><p class="lead">\${lead}</p><div class="canvasWrap"><canvas id="draw" class="draw" width="1000" height="560"></canvas></div><div class="toolbar"><label>いろ <input id="color" type="color" value="#315fbd"></label><label>ふとさ <input id="size" type="range" min="3" max="28" value="10"></label><button class="secondary" id="undo">↩️ ひとつまえにもどる</button><button class="secondary" id="clear">ぜんぶ かきなおす</button></div><div class="row"><button class="secondary" id="paper">📷 かみに かいたものを とる</button><button class="primary" id="done">できた！</button></div></section>\`);
  const c=$('draw');setupDraw(c);
  $('undo').onclick=()=>c.undoLast?.();
  $('clear').onclick=()=>{c.getContext('2d').clearRect(0,0,c.width,c.height);c.resetHistory?.();};
  $('paper').onclick=()=>paperCameraScreen(type);
  $('done').onclick=()=>saveCanvasPiece(c,type);
}
`);

    source=replaceBetween(source,'function setupDraw(c){','function saveCanvasPiece(c,type){',`function setupDraw(c){
  const x=c.getContext('2d');x.lineCap='round';x.lineJoin='round';let d=false;
  const history=[];
  const snapshot=()=>{try{history.push(x.getImageData(0,0,c.width,c.height));if(history.length>30)history.shift();}catch(e){}};
  c.undoLast=()=>{const prev=history.pop();if(prev)x.putImageData(prev,0,0);};
  c.resetHistory=()=>{history.length=0;};
  const p=e=>{const r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height};};
  c.onpointerdown=e=>{d=true;snapshot();c.setPointerCapture?.(e.pointerId);const q=p(e);x.beginPath();x.moveTo(q.x,q.y);};
  c.onpointermove=e=>{if(!d)return;const q=p(e);x.strokeStyle=$('color')?.value||'#315fbd';x.lineWidth=Number($('size')?.value||10);x.lineTo(q.x,q.y);x.stroke();};
  c.onpointerup=c.onpointercancel=()=>d=false;
}
`);

    source=replaceBetween(source,'function saveCanvasPiece(c,type){','function level1(){',`function trimCanvasArtwork(c,pad=18){
  const x=c.getContext('2d'),data=x.getImageData(0,0,c.width,c.height),d=data.data;
  let minX=c.width,minY=c.height,maxX=-1,maxY=-1;
  for(let y=0;y<c.height;y++)for(let xx=0;xx<c.width;xx++){
    const i=(y*c.width+xx)*4;if(d[i+3]>8){if(xx<minX)minX=xx;if(xx>maxX)maxX=xx;if(y<minY)minY=y;if(y>maxY)maxY=y;}
  }
  if(maxX<0)return{url:c.toDataURL('image/png'),ratio:c.width/c.height};
  minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(c.width-1,maxX+pad);maxY=Math.min(c.height-1,maxY+pad);
  const w=maxX-minX+1,h=maxY-minY+1,out=document.createElement('canvas');out.width=w;out.height=h;
  out.getContext('2d').drawImage(c,minX,minY,w,h,0,0,w,h);
  return{url:out.toDataURL('image/png'),ratio:w/h};
}
function sizeForArtwork(type,ratio){
  const boardRatio=1.6;let w=type==='background'?.72:type==='message'?.52:.38;
  let h=w*boardRatio/Math.max(.2,ratio);
  const maxH=type==='background'?.78:.42;
  if(h>maxH){h=maxH;w=h*ratio/boardRatio;}
  return{w:Math.min(.92,w),h:Math.min(.84,h)};
}
function saveCanvasPiece(c,type){
  const trimmed=trimCanvasArtwork(c,type==='background'?24:14),s=sizeForArtwork(type,trimmed.ratio);
  state.pieces.push({id:state.nextId++,type,img:trimmed.url,x:.5,y:.5,w:s.w,h:s.h,r:0,z:state.nextId});
  buildMenu();
}
`);

    source=replaceBetween(source,'function renderL2Canvas(){','function level3(){',`function renderL2Canvas(){
  const slot=$('slot'); if(!slot)return;
  const trace=state.l2Mode==='trace';
  slot.innerHTML=\`<div class="model">\${esc(state.l2Model)}</div><div class="canvasWrap \${trace?'traceCanvasStack':''}">\${trace?\`<div class="traceGuide" aria-hidden="true">\${esc(state.l2Model)}</div>\`:''}<canvas id="draw" class="draw" width="1000" height="520"></canvas></div><div class="toolbar"><label>いろ <input id="color" type="color" value="#222222"></label><label>ふとさ <input id="size" type="range" min="3" max="22" value="8"></label><button class="secondary" id="undo2">↩️ ひとつまえ</button><button class="secondary" id="clear2">かきなおし</button></div><div class="row"><button class="secondary" id="paper2">📷 かみに かいたものを とる</button><button class="primary" id="done2">できた！</button></div>\`;
  const c=$('draw');setupDraw(c);
  $('undo2').onclick=()=>c.undoLast?.();
  $('clear2').onclick=()=>{c.getContext('2d').clearRect(0,0,c.width,c.height);c.resetHistory?.();};
  $('paper2').onclick=()=>paperCameraScreen('word');
  $('done2').onclick=()=>saveCanvasPiece(c,'word');
}

`);

    source=replaceBetween(source,'function level3(){','function startSpeech(target=\'help\'){',`function level3(){
  set(\`<section class="screen"><div class="row spread"><h2>LEVEL 3　かきたいことを かんがえよう</h2><button class="helpBtn" id="help">🆘 てつだって</button></div><p class="lead">まず、つたえたいことを ことばにしよう。きまったら、みほんを見ながら じぶんで書きます。</p><textarea id="l3text" class="inputBig" rows="5" placeholder="つたえたいことを ここに いれよう">\${esc(state.l3Model)}</textarea><div class="row"><button class="secondary" id="paper3">📷 かみに かいたものを とる</button><button class="primary" id="copyL3">👀 このぶんを みて かく</button></div></section>\`);
  $('help').onclick=()=>{state.helpSelected=[];helpScreen();};
  $('paper3').onclick=()=>paperCameraScreen('message');
  $('copyL3').onclick=()=>{state.l3Model=$('l3text').value.trim()||state.l3Model||'ありがとう';renderL3Copy();};
}
function renderL3Copy(){
  set(\`<section class="screen"><h2>LEVEL 3　みほんを みて かこう</h2><p class="lead">かんがえた ことばを見ながら、したに じぶんで書こう。</p><div class="copyStage"><div class="model">\${esc(state.l3Model)}</div><div class="canvasWrap"><canvas id="draw" class="draw" width="1000" height="560"></canvas></div></div><div class="toolbar"><label>いろ <input id="color" type="color" value="#222222"></label><label>ふとさ <input id="size" type="range" min="3" max="22" value="8"></label><button class="secondary" id="undo3">↩️ ひとつまえ</button><button class="secondary" id="clear3">かきなおし</button></div><div class="row"><button class="secondary" id="thinkAgain">ことばを かんがえなおす</button><button class="secondary" id="paper3b">📷 かみに かいたものを とる</button><button class="primary" id="done3">できた！</button></div></section>\`);
  const c=$('draw');setupDraw(c);
  $('undo3').onclick=()=>c.undoLast?.();
  $('clear3').onclick=()=>{c.getContext('2d').clearRect(0,0,c.width,c.height);c.resetHistory?.();};
  $('thinkAgain').onclick=level3;$('paper3b').onclick=()=>paperCameraScreen('message');$('done3').onclick=()=>saveCanvasPiece(c,'message');
}

`);

    source=replaceBetween(source,'function dragPiece(el,p,board){','function adjust(a){',`function dragPiece(el,p,board){
  const pointers=new Map();let dragStart=null,gesture=null;
  const handle=document.createElement('div');handle.className='resizeHandle';handle.title='ひっぱって おおきさを かえる';el.appendChild(handle);
  const localPoint=e=>{const r=board.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,r};};
  const makeGesture=()=>{if(pointers.size<2){gesture=null;return;}const vals=[...pointers.values()].slice(0,2),a=vals[0],b=vals[1],dx=b.x-a.x,dy=b.y-a.y;gesture={dist:Math.max(1,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx),w:p.w,h:p.h,r:p.r,x:p.x,y:p.y,midX:(a.x+b.x)/2,midY:(a.y+b.y)/2,rect:a.r};el.classList.add('gestureActive');};
  el.onpointerdown=e=>{e.preventDefault();selectPiece(p.id);el.setPointerCapture?.(e.pointerId);const q=localPoint(e);pointers.set(e.pointerId,q);if(pointers.size===1)dragStart={id:e.pointerId,px:q.x,py:q.y,x:p.x,y:p.y,r:q.r};if(pointers.size===2)makeGesture();};
  el.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const q=localPoint(e);pointers.set(e.pointerId,q);if(pointers.size>=2){if(!gesture)makeGesture();const vals=[...pointers.values()].slice(0,2),a=vals[0],b=vals[1],dx=b.x-a.x,dy=b.y-a.y,dist=Math.max(1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx),scale=Math.max(.25,Math.min(4,dist/gesture.dist));p.w=Math.max(.06,Math.min(.98,gesture.w*scale));p.h=Math.max(.05,Math.min(.94,gesture.h*scale));p.r=gesture.r+(angle-gesture.angle)*180/Math.PI;const midX=(a.x+b.x)/2,midY=(a.y+b.y)/2;p.x=gesture.x+(midX-gesture.midX)/gesture.rect.width;p.y=gesture.y+(midY-gesture.midY)/gesture.rect.height;p.x=Math.max(p.w/2,Math.min(1-p.w/2,p.x));p.y=Math.max(p.h/2,Math.min(1-p.h/2,p.y));place(el,p);return;}if(dragStart&&dragStart.id===e.pointerId){p.x=Math.max(p.w/2,Math.min(1-p.w/2,dragStart.x+(q.x-dragStart.px)/dragStart.r.width));p.y=Math.max(p.h/2,Math.min(1-p.h/2,dragStart.y+(q.y-dragStart.py)/dragStart.r.height));place(el,p);}};
  const endPointer=e=>{pointers.delete(e.pointerId);el.classList.remove('gestureActive');gesture=null;if(pointers.size===1){const [id,q]=[...pointers.entries()][0];dragStart={id,px:q.x,py:q.y,x:p.x,y:p.y,r:q.r};}else dragStart=null;};el.onpointerup=endPointer;el.onpointercancel=endPointer;
  let resize=null;
  handle.onpointerdown=e=>{e.preventDefault();e.stopPropagation();selectPiece(p.id);handle.setPointerCapture?.(e.pointerId);const r=board.getBoundingClientRect(),cx=p.x*r.width,cy=p.y*r.height,dist=Math.max(1,Math.hypot(e.clientX-r.left-cx,e.clientY-r.top-cy));resize={id:e.pointerId,r,cx,cy,dist,w:p.w,h:p.h};};
  handle.onpointermove=e=>{if(!resize||resize.id!==e.pointerId)return;const qx=e.clientX-resize.r.left,qy=e.clientY-resize.r.top,dist=Math.max(1,Math.hypot(qx-resize.cx,qy-resize.cy)),scale=Math.max(.2,Math.min(5,dist/resize.dist));p.w=Math.max(.06,Math.min(.98,resize.w*scale));p.h=Math.max(.05,Math.min(.94,resize.h*scale));p.x=Math.max(p.w/2,Math.min(1-p.w/2,p.x));p.y=Math.max(p.h/2,Math.min(1-p.h/2,p.y));place(el,p);};
  handle.onpointerup=handle.onpointercancel=()=>resize=null;
}
`);

    source=source.replace('みんなで そうだんして、さくひんを じゆうに うごかそう。','みんなで そうだんして、さくひんを じゆうに うごかそう。<br><span class="gestureHint">☝️ うごかす　🔵 すみの丸をひっぱって大きさをかえる　✌️ 2本指でも大きさ・向きをかえられる</span>');

    source+='\nwindow.__mq={state,level3,buildMenu,layoutScreen};';
    const run=new Function('status',source);
    run(statusProxy);
    installPrintButton();
  }catch(error){
    console.error(error);
    document.getElementById('app').innerHTML='<section class="screen center"><h2>アプリを よみこめませんでした</h2><p>いちどオンラインで開いてから、もう一度お試しください。</p></section>';
  }
})();
