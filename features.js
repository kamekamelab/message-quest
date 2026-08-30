(()=>{
  const SUPPORT_GROUPS=[
    {icon:'😊',title:'うれしい',items:['うれしかった','うきうきした','ほっとした','しあわせな きもちになった','うれしくて えがおになった','できて うれしかった','ほめられて うれしかった','○○してくれて うれしかった']},
    {icon:'😆',title:'たのしい',items:['たのしかった','おもしろかった','わくわくした','どきどきした','むちゅうになった','もっと やりたいと おもった','また やりたい','みんなと できて たのしかった']},
    {icon:'😢',title:'かなしい',items:['かなしかった','ざんねんだった','しょんぼりした','くやしかった','なきたい きもちになった','もっと やりたかった','できなくて かなしかった','おわってしまって かなしかった']},
    {icon:'🥺',title:'さびしい',items:['さびしかった','あいたいと おもった','いっしょに いたかった','もっと はなしたかった','もっと いっしょに いたかった','ひとりで さびしかった','かえってしまって さびしかった','また あいたいと おもった']}
  ];
  const SUPPORT_SAMPLES=['このまえ ○○してくれて ありがとう。','○○が できて うれしかった。','○○をして わくわくした。','○○がおわって さびしかった。','また ○○したいと おもった。'];

  const style=document.createElement('style');
  style.textContent=`
    body.mq-rebuild-active{overflow:hidden!important}
    body.mq-rebuild-active .topbar{display:none!important}
    .mqRebuildFull{position:fixed!important;inset:0!important;z-index:200!important;width:100vw!important;height:100dvh!important;min-height:0!important;margin:0!important;padding:0!important;background:#f4efe5!important;overflow:hidden!important}
    .mqRebuildStage{position:absolute;inset:0;display:grid;place-items:center;padding:max(6px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left))}
    .mqRebuildBoard{position:relative!important;width:min(100vw,calc(100dvh * 1.6))!important;height:min(100dvh,calc(100vw / 1.6))!important;min-height:0!important;max-height:none!important;aspect-ratio:16/10!important;border:0!important;border-radius:0!important;box-shadow:0 8px 40px rgba(0,0,0,.18)!important;background:#fff!important;overflow:hidden!important}
    .mqRebuildTop{position:fixed;left:0;right:0;top:0;z-index:220;text-align:center;padding:max(12px,env(safe-area-inset-top)) 18px 38px;background:linear-gradient(to bottom,rgba(255,248,234,.98) 0%,rgba(255,248,234,.82) 62%,rgba(255,248,234,0) 100%);pointer-events:none}
    .mqRebuildTop h2{margin:0;font-size:clamp(1.45rem,4vw,2.8rem);text-shadow:0 2px 0 white}
    .mqRebuildBottom{position:fixed;left:0;right:0;bottom:0;z-index:220;text-align:center;padding:44px 14px max(14px,env(safe-area-inset-bottom));background:linear-gradient(to top,rgba(255,248,234,.98) 0%,rgba(255,248,234,.82) 62%,rgba(255,248,234,0) 100%)}
    .mqAnimStatus{font-size:clamp(1.15rem,3vw,1.8rem);font-weight:900;margin-bottom:8px;min-height:1.5em}
    .mqStartButton{font-size:clamp(1.5rem,4vw,2.2rem)!important;min-width:min(430px,82vw)!important;padding:18px 34px!important}
    .mqPostButtons{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center}
    .mqPostButtons.hidden{display:none!important}
    .mqRebuildBoard .piece{border-color:transparent!important;box-shadow:none!important}
    .mqRebuildBoard .pieceTag,.mqRebuildBoard .resizeHandle{display:none!important}
    #mqPrintSheet.helpWordsSheet{display:none}
    @media print{
      @page{size:A4 landscape;margin:8mm}
      #mqPrintSheet.helpWordsSheet{display:flex!important;flex-direction:column!important;width:281mm!important;height:194mm!important;padding:5mm 6mm!important;font-family:"UD Digi Kyokasho N-R","UD Digi Kyokasho NP-R","BIZ UDPMincho","BIZ UDMincho","Yu Mincho",serif!important;color:#222!important;background:#fff!important;overflow:hidden!important}
      .helpPrintTitle{text-align:center;font-size:22pt;font-weight:900;margin:0 0 2.5mm;line-height:1.15}
      .helpPrintSub{text-align:center;font-size:10.5pt;font-weight:700;margin:0 0 3mm}
      .helpPrintGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;flex:1;min-height:0}
      .helpPrintGroup{border:1.2mm solid #444;border-radius:4mm;padding:3mm;background:#fff;min-height:0}
      .helpPrintGroup h2{font-size:17pt;margin:0 0 2mm;text-align:center;line-height:1.1}
      .helpPrintGroup ul{list-style:none;margin:0;padding:0;display:grid;gap:1.4mm}
      .helpPrintGroup li{font-size:11.2pt;font-weight:800;line-height:1.25;border-bottom:.35mm solid #ddd;padding:0 0 1.1mm}
      .helpPrintExamples{margin-top:3mm;border:1mm dashed #777;border-radius:3mm;padding:2.5mm 3mm}
      .helpPrintExamples strong{display:block;font-size:11pt;margin-bottom:1mm}
      .helpExampleRow{display:flex;gap:2.5mm;flex-wrap:wrap;font-size:9.6pt;font-weight:700;line-height:1.25}
      .helpExampleRow span{white-space:nowrap}
    }
  `;
  document.head.appendChild(style);

  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function state(){return window.__mq?.state;}

  function placePiece(el,p){
    el.style.left=`${(p.x-p.w/2)*100}%`;
    el.style.top=`${(p.y-p.h/2)*100}%`;
    el.style.width=`${p.w*100}%`;
    el.style.height=`${p.h*100}%`;
    el.style.transform=`rotate(${p.r}deg)`;
    el.style.zIndex=p.z;
  }

  function makePiece(board,p){
    const el=document.createElement('div');
    el.className=`piece ${p.type==='background'?'background':''}`;
    const img=new Image();img.src=p.img;img.alt='';el.appendChild(img);
    placePiece(el,p);board.appendChild(el);return el;
  }

  const VARIANTS=[
    {name:'ふわっ！',frames:p=>[
      {opacity:0,transform:`translateY(90px) scale(.72) rotate(${p.r-5}deg)`,filter:'blur(5px)'},
      {opacity:1,transform:`translateY(0) scale(1.04) rotate(${p.r+2}deg)`,filter:'blur(0)'},
      {opacity:1,transform:`translateY(0) scale(1) rotate(${p.r}deg)`,filter:'blur(0)'}]},
    {name:'くるくる！',frames:p=>[
      {opacity:0,transform:`scale(.2) rotate(${p.r-260}deg)`},
      {opacity:1,transform:`scale(1.06) rotate(${p.r+12}deg)`},
      {opacity:1,transform:`scale(1) rotate(${p.r}deg)`}]},
    {name:'ひだりから しゅっ！',frames:p=>[
      {opacity:0,transform:`translateX(-110vw) scale(.8) rotate(${p.r-12}deg)`},
      {opacity:1,transform:`translateX(0) scale(1.03) rotate(${p.r+2}deg)`},
      {opacity:1,transform:`translateX(0) scale(1) rotate(${p.r}deg)`}]},
    {name:'みぎから しゅっ！',frames:p=>[
      {opacity:0,transform:`translateX(110vw) scale(.8) rotate(${p.r+12}deg)`},
      {opacity:1,transform:`translateX(0) scale(1.03) rotate(${p.r-2}deg)`},
      {opacity:1,transform:`translateX(0) scale(1) rotate(${p.r}deg)`}]},
    {name:'ポンッ！',frames:p=>[
      {opacity:0,transform:`scale(.05) rotate(${p.r}deg)`},
      {opacity:1,transform:`scale(1.16) rotate(${p.r}deg)`,offset:.72},
      {opacity:1,transform:`scale(.96) rotate(${p.r}deg)`,offset:.88},
      {opacity:1,transform:`scale(1) rotate(${p.r}deg)`}]},
    {name:'うえから ふわり！',frames:p=>[
      {opacity:0,transform:`translateY(-90vh) scale(.7) rotate(${p.r+8}deg)`},
      {opacity:1,transform:`translateY(0) scale(1.04) rotate(${p.r-2}deg)`},
      {opacity:1,transform:`translateY(0) scale(1) rotate(${p.r}deg)`}]}
  ];

  let originalRebuild=null;

  function showAnimationPreview(original){
    const s=state();
    if(!s?.pieces?.length)return;
    originalRebuild=original||originalRebuild;
    document.body.classList.add('mq-rebuild-active');
    const app=document.getElementById('app');
    app.innerHTML=`<section class="mqRebuildFull"><div class="mqRebuildStage"><div id="mqRebuildBoard" class="layoutBoard mqRebuildBoard"></div></div><div class="mqRebuildTop"><h2>✨ どんなメッセージが とびだすかな？</h2></div><div class="mqRebuildBottom"><div id="mqAnimStatus" class="mqAnimStatus">わくわく…</div><button id="mqAnimStart" class="primary huge mqStartButton">▶ スタート！</button><div id="mqPostButtons" class="mqPostButtons hidden"><button class="secondary" id="mqAgain">もういちど みる</button><button class="secondary" id="mqFix">ばしょを なおす</button><button class="primary" id="mqDeliver">さあ、とどけよう！</button></div></div></section>`;
    document.getElementById('mqAnimStart').onclick=runAnimation;
    document.getElementById('mqAgain').onclick=()=>showAnimationPreview(originalRebuild);
    document.getElementById('mqFix').onclick=()=>{document.body.classList.remove('mq-rebuild-active');window.__mq?.layoutScreen?.();};
    document.getElementById('mqDeliver').onclick=()=>bridgeToDelivery();
  }

  async function runAnimation(){
    const s=state(),board=document.getElementById('mqRebuildBoard'),start=document.getElementById('mqAnimStart'),status=document.getElementById('mqAnimStatus'),post=document.getElementById('mqPostButtons');
    if(!s||!board||!start)return;
    start.disabled=true;start.style.display='none';post.classList.add('hidden');board.innerHTML='';
    const rank={background:0,word:1,message:2};
    const order=[...s.pieces].sort((a,b)=>(rank[a.type]-rank[b.type])||(a.z-b.z));
    const reduced=!!s.settings?.reduce;
    const duration=reduced?180:(s.settings?.slow?1650:950);
    const gap=reduced?35:(s.settings?.slow?280:120);
    for(let i=0;i<order.length;i++){
      const p=order[i],el=makePiece(board,p);
      const v=reduced?{name:'ふわっ！',frames:q=>[{opacity:0,transform:`scale(.94) rotate(${q.r}deg)`},{opacity:1,transform:`scale(1) rotate(${q.r}deg)`}]}:VARIANTS[i%VARIANTS.length];
      status.textContent=v.name;
      const anim=el.animate(v.frames(p),{duration,easing:'cubic-bezier(.2,.78,.18,1)',fill:'both'});
      try{await anim.finished;}catch(e){}
      anim.cancel();el.style.opacity='1';el.style.filter='none';placePiece(el,p);
      if(gap)await sleep(gap);
    }
    status.textContent='✨ みんなの さくひんが できた！';
    post.classList.remove('hidden');
  }

  async function bridgeToDelivery(){
    if(typeof originalRebuild!=='function')return;
    const app=document.getElementById('app');
    document.body.classList.remove('mq-rebuild-active');
    app.style.visibility='hidden';
    const realSetTimeout=window.setTimeout;
    window.setTimeout=(fn,_ms,...args)=>realSetTimeout(fn,0,...args);
    try{await originalRebuild();}
    catch(e){console.error(e);}
    finally{window.setTimeout=realSetTimeout;}
    const deliver=document.getElementById('deliverGo');
    if(deliver){deliver.click();}
    app.style.visibility='';
  }

  function bindDecide(){
    const decide=document.getElementById('decide');
    if(!decide||decide.dataset.mqStartBound==='1')return;
    const original=decide.onclick;
    if(typeof original!=='function')return;
    decide.dataset.mqStartBound='1';
    decide.onclick=e=>{e?.preventDefault?.();showAnimationPreview(original);};
  }

  function installHelpPrintButton(){
    const form=document.querySelector('#teacherDialog form');
    if(!form||document.getElementById('printHelpWords'))return;
    const btn=document.createElement('button');
    btn.type='button';btn.id='printHelpWords';btn.className='secondary';btn.textContent='🖨️ 「てつだって」のことばを A4印刷';
    const close=form.querySelector('button[value="close"]');
    form.insertBefore(btn,close);
    btn.onclick=printHelpWords;
  }

  function printHelpWords(){
    document.getElementById('teacherDialog')?.close();
    document.getElementById('mqPrintSheet')?.remove();
    const sheet=document.createElement('div');sheet.id='mqPrintSheet';sheet.className='helpWordsSheet';
    sheet.innerHTML=`<h1 class="helpPrintTitle">きもちを ことばにしてみよう</h1><p class="helpPrintSub">「たのしかった」だけじゃなく、いまの きもちに ちかい ことばを さがしてみよう。</p><div class="helpPrintGrid">${SUPPORT_GROUPS.map(g=>`<section class="helpPrintGroup"><h2>${g.icon} ${esc(g.title)}</h2><ul>${g.items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></section>`).join('')}</div><section class="helpPrintExamples"><strong>こんなふうに つなげても いいよ</strong><div class="helpExampleRow">${SUPPORT_SAMPLES.map(x=>`<span>${esc(x)}</span>`).join('')}</div></section>`;
    document.body.appendChild(sheet);
    setTimeout(()=>window.print(),80);
    window.addEventListener('afterprint',()=>sheet.remove(),{once:true});
  }

  const observer=new MutationObserver(()=>{bindDecide();installHelpPrintButton();});
  observer.observe(document.documentElement,{subtree:true,childList:true});

  function init(){
    installHelpPrintButton();bindDecide();
    if(!window.__mq)setTimeout(init,80);
  }
  init();
})();
