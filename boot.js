(async()=>{
  const statusProxy={
    get textContent(){return document.getElementById('status')?.textContent||'';},
    set textContent(value){const el=document.getElementById('status');if(el)el.textContent=value;}
  };
  try{
    const response=await fetch('./app.js');
    if(!response.ok)throw new Error('app.js load failed');
    const source=await response.text();
    const run=new Function('status',source);
    run(statusProxy);
  }catch(error){
    console.error(error);
    document.getElementById('app').innerHTML='<section class="screen center"><h2>アプリを よみこめませんでした</h2><p>いちどオンラインで開いてから、もう一度お試しください。</p></section>';
  }
})();
