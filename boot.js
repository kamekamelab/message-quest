(async()=>{
  const statusProxy={
    get textContent(){return document.getElementById('status')?.textContent||'';},
    set textContent(value){const el=document.getElementById('status');if(el)el.textContent=value;}
  };

  const style=document.createElement('style');
  style.textContent=`
    .piece.background img{object-fit:contain!important;background:transparent!important}
    .traceCanvasStack{position:relative;background:#fff}
    .traceCanvasStack .traceGuide{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:20px;z-index:1;pointer-events:none;text-align:center;font-weight:700;font-family:"UD Digi Kyokasho N-R","BIZ UDPMincho","Yu Mincho",serif;font-size:clamp(2.8rem,9vw,6.5rem);line-height:1.2;color:rgba(35,35,35,.14);white-space:pre-wrap;overflow:hidden}
    .traceCanvasStack canvas.draw{position:relative;z-index:2;background:transparent!important}
    .piece.gestureActive{outline:5px solid rgba(49,95,189,.35);outline-offset:2px}
    .gestureHint{display:inline-flex;gap:8px;align-items:center;background:#eef5ff;border:2px solid #a9c2f3;border-radius:16px;padding:10px 14px;font-weight:800;margin:6px 0 12px}
  `;
  document.head.appendChild(style);

  function replaceBetween(source,startMarker,endMarker,replacement){
    const start=source.indexOf(startMarker);
    if(start<0)throw new Error('patch start not found: '+startMarker);
    const end=source.indexOf(endMarker,start+startMarker.length);
    if(end<0)throw new Error('patch end not found: '+endMarker);
    return source.slice(0,start)+replacement+source.slice(end);
  }

  document.addEventListener('click',event=>{
    if(event.target?.id==='textHelp'){
      setTimeout(()=>{
        const use=document.getElementById('useHelp');
        if(use)use.onclick=()=>{
          const text=document.getElementById('helpText')?.value.trim()||'';
          if(window.__mq){window.__mq.state.l3Model=text;window.__mq.level3();}
        };
      },0);
    }
  },true);

  try{
    const response=await fetch('./app.js');
    if(!response.ok)throw new Error('app.js load failed');
    let source=await response.text();

    source=source.replace('switch.onclick=level2Choice;','document.getElementById("switch").onclick=level2Choice;');
    source=source.replace('const order=[...state.pieces].sort((a,b)=>({background:0,word:1,message:2}[a.type]-({background:0,word:1,message:2}[b.type]));','const rank={background:0,word:1,message:2};const order=[...state.pieces].sort((a,b)=>rank[a.type]-rank[b.type]);');

    source=replaceBetween(source,'function saveCanvasPiece(c,type){','function level1(){',`function saveCanvasPiece(c,type){
  const isBackground=type==='background';
  state.pieces.push({
    id:state.nextId++,type,img:c.toDataURL('image/png'),x:.5,y:.5,
    w:isBackground?.72:.36,h:isBackground?.645:.23,r:0,z:state.nextId
  });
  buildMenu();
}
`);

    source=replaceBetween(source,'function renderL2Canvas(){','function level3(){',`function renderL2Canvas(){
  const slot=$('slot'); if(!slot)return;
  const trace=state.l2Mode==='trace';
  slot.innerHTML=\`<div class="model">\${esc(state.l2Model)}</div><div class="canvasWrap \${trace?'traceCanvasStack':''}">\${trace?\`<div class="traceGuide" aria-hidden="true">\${esc(state.l2Model)}</div>\`:''}<canvas id="draw" class="draw" width="1000" height="520"></canvas></div><div class="toolbar"><label>いろ <input id="color" type="color" value="#222222"></label><label>ふとさ <input id="size" type="range" min="3" max="22" value="8"></label><button class="secondary" id="clear2">かきなおし</button></div><div class="row"><button class="secondary" id="paper2">📷 かみに かいたものを とる</button><button class="primary" id="done2">できた！</button></div>\`;
  const c=$('draw');setupDraw(c);
  $('clear2').onclick=()=>c.getContext('2d').clearRect(0,0,c.width,c.height);
  $('paper2').onclick=()=>paperCameraScreen('word');
  $('done2').onclick=()=>saveCanvasPiece(c,'word');
}

`);

    source=replaceBetween(source,'function dragPiece(el,p,board){','function adjust(a){',`function dragPiece(el,p,board){
  const pointers=new Map();
  let dragStart=null,gesture=null;
  const localPoint=e=>{const r=board.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top,r};};
  const makeGesture=()=>{
    if(pointers.size<2){gesture=null;return;}
    const vals=[...pointers.values()].slice(0,2),a=vals[0],b=vals[1];
    const dx=b.x-a.x,dy=b.y-a.y;
    gesture={dist:Math.max(1,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx),w:p.w,h:p.h,r:p.r,x:p.x,y:p.y,midX:(a.x+b.x)/2,midY:(a.y+b.y)/2,rect:a.r};
    el.classList.add('gestureActive');
  };
  el.onpointerdown=e=>{
    e.preventDefault();selectPiece(p.id);el.setPointerCapture?.(e.pointerId);
    const q=localPoint(e);pointers.set(e.pointerId,q);
    if(pointers.size===1)dragStart={id:e.pointerId,px:q.x,py:q.y,x:p.x,y:p.y,r:q.r};
    if(pointers.size===2)makeGesture();
  };
  el.onpointermove=e=>{
    if(!pointers.has(e.pointerId))return;
    const q=localPoint(e);pointers.set(e.pointerId,q);
    if(pointers.size>=2){
      if(!gesture)makeGesture();
      const vals=[...pointers.values()].slice(0,2),a=vals[0],b=vals[1];
      const dx=b.x-a.x,dy=b.y-a.y,dist=Math.max(1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx);
      const scale=Math.max(.35,Math.min(3,dist/gesture.dist));
      p.w=Math.max(.10,Math.min(.96,gesture.w*scale));
      p.h=Math.max(.07,Math.min(.90,gesture.h*scale));
      p.r=gesture.r+(angle-gesture.angle)*180/Math.PI;
      const midX=(a.x+b.x)/2,midY=(a.y+b.y)/2;
      p.x=gesture.x+(midX-gesture.midX)/gesture.rect.width;
      p.y=gesture.y+(midY-gesture.midY)/gesture.rect.height;
      p.x=Math.max(p.w/2,Math.min(1-p.w/2,p.x));
      p.y=Math.max(p.h/2,Math.min(1-p.h/2,p.y));
      place(el,p);return;
    }
    if(dragStart&&dragStart.id===e.pointerId){
      p.x=Math.max(p.w/2,Math.min(1-p.w/2,dragStart.x+(q.x-dragStart.px)/dragStart.r.width));
      p.y=Math.max(p.h/2,Math.min(1-p.h/2,dragStart.y+(q.y-dragStart.py)/dragStart.r.height));
      place(el,p);
    }
  };
  const endPointer=e=>{
    pointers.delete(e.pointerId);
    el.classList.remove('gestureActive');gesture=null;
    if(pointers.size===1){const [id,q]=[...pointers.entries()][0];dragStart={id,px:q.x,py:q.y,x:p.x,y:p.y,r:q.r};}
    else dragStart=null;
  };
  el.onpointerup=endPointer;el.onpointercancel=endPointer;
}
`);

    source=source.replace('みんなで そうだんして、さくひんを じゆうに うごかそう。','みんなで そうだんして、さくひんを じゆうに うごかそう。<br><span class="gestureHint">☝️ 1本指でうごかす　✌️ 2本指で大きさ・向きをかえる</span>');

    source+='\nwindow.__mq={state,level3};';
    const run=new Function('status',source);
    run(statusProxy);
  }catch(error){
    console.error(error);
    document.getElementById('app').innerHTML='<section class="screen center"><h2>アプリを よみこめませんでした</h2><p>いちどオンラインで開いてから、もう一度お試しください。</p></section>';
  }
})();
