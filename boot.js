(async()=>{
  const statusProxy={
    get textContent(){return document.getElementById('status')?.textContent||'';},
    set textContent(value){const el=document.getElementById('status');if(el)el.textContent=value;}
  };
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
    source+='\nwindow.__mq={state,level3};';
    const run=new Function('status',source);
    run(statusProxy);
  }catch(error){
    console.error(error);
    document.getElementById('app').innerHTML='<section class="screen center"><h2>アプリを よみこめませんでした</h2><p>いちどオンラインで開いてから、もう一度お試しください。</p></section>';
  }
})();
