/* Narration-cued films for the four selected experiments. Never records learner data. */
(function () {
  const titles={target:'Which combination hits the target?',candle:'How tall will the candle be?',charge:'How full will the battery be?',rocket:'Will this rocket reach orbit?'};
  const clamp=x=>Math.max(0,Math.min(1,x)), mix=(a,b,t)=>a+(b-a)*clamp(t);
  const text=(x,y,value,cls='')=>`<text x="${x}" y="${y}" text-anchor="middle" class="${cls}">${value}</text>`;
  const pill=(x,y,value,tone='')=>`<g class="film-pill ${tone}"><rect x="${x-130}" y="${y-27}" width="260" height="44" rx="22"/>${text(x,y,value)}</g>`;
  const question=value=>`<g class="film-question"><rect x="180" y="438" width="600" height="50" rx="20"/>${text(480,471,value)}</g>`;
  function target(step,p) {
    let x=2,y=2;
    if(step===1)x=p<.6?mix(2,8,p/.6):mix(8,4,(p-.6)/.4);
    if(step===2){x=4;y=p<.55?mix(2,8,p/.55):mix(8,5,(p-.55)/.45);}
    if(step>=3){x=4;y=5;}if(step===4){x=mix(4,8,p/.4);y=mix(5,7,p/.4);}if(step>=5){x=8;y=7;}
    const px=335+x*29,py=375-y*29;
    let s=`<circle cx="480" cy="230" r="157" fill="#ded3ee" opacity=".35"/><circle cx="480" cy="230" r="145" fill="#f4e9df" stroke="#dfc8b4" stroke-width="3"/><circle cx="480" cy="230" r="72.5" fill="#f6c17f"/><circle cx="480" cy="230" r="48" fill="#f8e3c4"/><circle cx="480" cy="230" r="24" fill="#9773c3"/><path d="M335 397H625M310 375V85" stroke="#b7a5c9" stroke-width="2"/>${text(480,427,'Across',step===1?'film-active':'')}${text(263,235,'Up',step===2?'film-active':'')}${text(335,418,'0','film-small')}${text(625,418,'10','film-small')}${text(291,375,'0','film-small')}${text(291,90,'10','film-small')}`;
    if(step<5)s+=`<path d="M${px} 397V${py}H310" stroke="#9b81c2" stroke-dasharray="5 7" fill="none"/><g transform="translate(${px} ${py})" stroke="#674297" stroke-width="3" fill="none"><circle r="13"/><path d="M-22 0H22M0-22V22"/></g>`;
    if(step===3||step===4){const flight=clamp((p-(step===4?.4:0))/(step===4?.45:.7));if(flight<1)s+=`<circle cx="${mix(150,px,flight)}" cy="${mix(360,py,flight)-110*Math.sin(flight*Math.PI)}" r="9" fill="#68518f" stroke="white" stroke-width="3"/>`;}
    if(step>3||(step===3&&p>=.7))s+=`<circle cx="451" cy="230" r="9" fill="#387a60" stroke="white" stroke-width="3"/>${pill(780,190,'4 across · 5 up')}${text(780,229,'Score!','film-success')}`;
    if(step>4||(step===4&&p>=.85))s+=`<path d="M567 163l9 9-9 9-9-9z" fill="#bc773c" stroke="white" stroke-width="2"/>${pill(780,290,'8 across · 7 up')}${text(780,329,'Miss','film-miss')}`;
    if(step<5)s+=pill(480,53,`Across ${x.toFixed(1)} · Up ${y.toFixed(1)}`);
    if(step>=5)s+=question(step===6?"Let's find out!":'Which combinations will score?');
    return s;
  }
  function candle(step,p,elapsed) {
    const hours=step===0?0:step===1?mix(0,2,p):step===2?mix(2,4,p):4;
    const height=20-1.4*hours,h=height*12,top=370-h;
    let s=`<ellipse cx="490" cy="382" rx="113" ry="14" fill="#e5d9ed"/><rect x="452" y="${top}" width="76" height="${h}" rx="9" fill="url(#film-wax)" stroke="#d6b77d" stroke-width="2"/><ellipse cx="490" cy="${top+5}" rx="36" ry="8" fill="#fff1cb"/><path d="M490 ${top}v-12" stroke="#6d4d3f" stroke-width="3"/><g transform="translate(490 ${top-15}) scale(${1+.035*Math.sin(elapsed/100)})"><path d="M0-43C-6-23-27-14-15 3C-4 21 22 6 16-11C12-22 4-27 0-43" fill="#f2a14b"/><path d="M0-20C-11-5-11 8 0 10C12 9 9-6 0-20" fill="#ffdf82"/></g><path d="M370 130V370M363 130H377M363 250H377M363 370H377" stroke="#b7a5c9" stroke-width="2"/>${text(339,135,'20','film-small')}${text(339,255,'10','film-small')}${text(339,375,'0','film-small')}${text(340,101,'cm','film-small')}<circle cx="195" cy="220" r="58" fill="white" stroke="#d9cce8" stroke-width="4"/><path d="M195 220V181" stroke="#9677bb" stroke-width="4" stroke-linecap="round" transform="rotate(${hours*90} 195 220)"/><circle cx="195" cy="220" r="5" fill="#9677bb"/>${text(195,310,`${hours.toFixed(1)} hours`)}${pill(720,235,`${height.toFixed(1)} cm`)}${text(720,275,'Height remaining','film-small')}`;
    if(step>=4)s+=question(step===5?"Let's find out!":'8 hours · ? cm');
    else s+=text(480,451,step>=2?'2 hours · 17.2 cm     /     4 hours · 14.4 cm':'Watch time pass and the candle shorten','film-small');
    return s;
  }
  function charge(step,p) {
    const minutes=step===0?0:step===1?mix(0,10,p):step===2?(p<.4?mix(10,30,p/.4):p<.58?30:mix(30,60,(p-.58)/.42)):60;
    const percent=100*(1-Math.exp(-minutes/30));
    return `<path d="M190 298H310Q340 298 340 265" stroke="#ac9abc" stroke-width="9" fill="none"/><g transform="translate(${step===0?mix(-45,0,p):0} 0)"><rect x="309" y="274" width="62" height="34" rx="8" fill="#8a769f"/><path d="M365 282H384M365 297H384" stroke="#8a769f" stroke-width="5"/></g><rect x="385" y="75" width="220" height="315" rx="32" fill="#5f506e"/><rect x="396" y="87" width="198" height="290" rx="23" fill="#f6fbf8"/><rect x="453" y="96" width="84" height="10" rx="5" fill="#d7e5de"/><rect x="423" y="162" width="144" height="110" rx="15" fill="#e8f2ed" stroke="#8ba895" stroke-width="3"/><rect x="432" y="171" width="${percent*1.26}" height="92" rx="8" fill="url(#film-charge)"/>${text(495,235,`${Math.round(percent)}%`,'film-battery-value')}${pill(185,205,`${Math.round(minutes)} minutes`)}${text(185,245,'Charging time','film-small')}${text(755,217,step>=2?'Fast at first…':'Plugged in','film-small')}${text(755,247,step>=2?'then slower near full':'', 'film-small')}${step>=4?question(step===5?"Let's find out!":'50 minutes · ?%'):text(480,451,step>=2?'10 min · 28%    /    30 min · 63%    /    60 min · 86%':'An empty battery, ready to charge','film-small')}`;
  }
  const rocketShape=(x,y,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-14 30L0 64 14 30" fill="#f6bc6f"/><path d="M-21 6L-39 35-15 29M21 6L39 35 15 29" fill="#9b7ac4"/><path d="M0-65C-27-43-26 10-18 32H18C26 10 27-43 0-65" fill="#fefbff" stroke="#9b8aac" stroke-width="2"/><circle cy="-15" r="12" fill="#a6cfe3" stroke="#7da3b9" stroke-width="3"/></g>`;
  function rocket(step,p) {
    const success=step>=4, fuel=step===0?0:step===1?mix(0,30,p):step===2?30:step===3?mix(30,70,p):70,weight=step<3?30:step===3?mix(30,10,p):10;
    let y=330,x=480;
    if(step===2)y=330-160*Math.sin(Math.PI*p);
    if(step===4){y=mix(330,113,p);x=mix(480,570,p);}
    if(step>=5){y=113;x=570;}
    let s=`<rect x="50" y="25" width="860" height="370" rx="30" fill="#f0edf8"/>${[110,220,380,650,750,840].map((x,i)=>`<circle cx="${x}" cy="${60+i%3*40}" r="3" fill="#c3b5db"/>`).join('')}<path d="M200 120Q480-5 800 120" fill="none" stroke="#ad99cb" stroke-width="3" stroke-dasharray="8 9"/>${text(480,52,'ORBIT','film-small')}<path d="M80 397Q480 320 880 397" fill="#c5ddd5"/><path d="M420 367H540" stroke="#8b8498" stroke-width="8" stroke-linecap="round"/>${rocketShape(x,y,.7+weight/100)}<rect x="170" y="190" width="50" height="150" rx="12" fill="#e6dced"/><rect x="175" y="${335-fuel*1.3}" width="40" height="${fuel*1.3}" rx="8" fill="#edb774"/>${text(195,365,`${Math.round(fuel)} t fuel`)}${pill(745,250,`${Math.round(weight)} t weight`)}${text(745,288,'t = tonnes','film-small')}`;
    if(step===2&&p>.9)s+=pill(480,180,'Falls back','miss');
    if(success&&(step>4||p>.85))s+=pill(480,205,'Reaches orbit!','success');
    if(step>=5)s+=question(step===6?"Let's find out!":'Which fuel + weight combinations work?');
    else s+=text(480,450,'Fuel + rocket weight → launch result','film-small');
    if(step===5)s+=`${text(195,145,'30 t + 30 t: falls back','film-small')}${text(745,145,'70 t + 10 t: orbit','film-small')}`;
    return s;
  }
  // ── Grade 6–10 films (Target board, Rocket to orbit, Burning candle). After the first tries, no graph yet: in pictures
  // and words, what kind of answer we want. Sorting: the two possible answers, a decision (not a number), the word
  // classification, and that nobody knows the boundary yet. Candle: the question, its answer is a number, the word
  // regression. Last, an AI can only learn it from data, so we collect some: a table filling with rows.
  const say=(big,a,y=200)=>text(480,y,big,'film-cap')+(a?text(480,y+48,a,'film-sub'):'');
  const term=(what,word)=>text(480,170,what,'film-cap')+text(480,218,'is called','film-sub')+text(480,286,word,'film-term');
  const chip=(x,y,v,tone)=>`<g class="film-pill ${tone}"><rect x="${x-95}" y="${y-30}" width="190" height="48" rx="24"/>${text(x,y+2,v)}</g>`;
  const ask=(big,a)=>text(480,205,'?','film-ask')+say(big,a,300);
  // The two possible answers, side by side: a little picture of each, named in its own colour.
  function answers(head,pics,names){return text(480,80,head,'film-sub')+pics[0](300,235)+pics[1](660,235)+text(480,245,'or','film-sub')+text(300,375,names[0][0],names[0][1])+text(660,375,names[1][0],names[1][1])}
  // A data table filling with rows: what the AI will learn from.
  function table(cols,rows,p,head,sub){const X=cols.length===2?[380,580]:[300,460,630],n=Math.max(1,Math.round(rows.length*clamp(p/.7)));
   let s=say(head,sub,70)+`<rect x="190" y="140" width="580" height="${44+n*40}" rx="16" class="film-table"/>`+cols.map((c,i)=>text(X[i],170,c,'film-th')).join('');
   rows.slice(0,n).forEach((r,j)=>{s+=`<path d="M205 ${184+j*40}H755" class="film-row"/>`+r.map((v,i)=>text(X[i],212+j*40,v,String(v)[0]==='●'?'film-g0':String(v)[0]==='◆'?'film-g1':'')).join('')});return s}
  const board=(sc)=>(x,y)=>`<circle cx="${x}" cy="${y}" r="70" fill="#f4e9df" stroke="#dfc8b4" stroke-width="3"/><circle cx="${x}" cy="${y}" r="35" fill="#f6c17f"/><circle cx="${x}" cy="${y}" r="12" fill="#9773c3"/>`+(sc?`<circle cx="${x-14}" cy="${y-8}" r="9" fill="#387a60" stroke="white" stroke-width="3"/>`:`<path d="M${x+52} ${y-62}l10 10-10 10-10-10z" fill="#bc773c" stroke="white" stroke-width="2"/>`);
  const launch=(up)=>(x,y)=>up?`<path d="M${x-80} ${y-30}Q${x} ${y-110} ${x+80} ${y-30}" fill="none" stroke="#ad99cb" stroke-width="3" stroke-dasharray="7 8"/>${rocketShape(x+30,y-40,.6)}`:`${rocketShape(x,y-30,.6)}<path d="M${x+48} ${y-60}V${y+30}M${x+38} ${y+18}L${x+48} ${y+32}L${x+58} ${y+18}" fill="none" stroke="#bc773c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const steps={
    target:[p=>answers('Every throw ends one of two ways',[board(1),board(0)],[['● Score','film-success'],['◆ Miss','film-miss']]),
      p=>say('Did it score?')+chip(380,290,'Score','success')+chip(580,290,'Miss','miss')+text(480,390,'A decision, not a number','film-sub'),
      p=>term('Choosing a group','classification'),
      p=>ask('Which throws score?','We don’t know yet'),
      p=>table(['Across','Up','Result'],[[4,5,'● Score'],[8,7,'◆ Miss'],[5,6,'● Score'],[1,8,'◆ Miss'],[6,4,'● Score']],p,'An AI learns it from data','So we throw many times'),
      p=>table(['Across','Up','Result'],[[4,5,'● Score'],[8,7,'◆ Miss'],[5,6,'● Score'],[1,8,'◆ Miss'],[6,4,'● Score']],1,'Let’s collect data','and find out!')],
    rocket:[p=>answers('Every launch ends one of two ways',[launch(0),launch(1)],[['● Falls back','film-g0'],['◆ Reaches orbit','film-g1']]),
      p=>say('Will it reach orbit?')+chip(380,290,'Yes','success')+chip(580,290,'No','miss')+text(480,390,'A decision, not a number','film-sub'),
      p=>term('Choosing a group','classification'),
      p=>table(['Fuel (t)','Weight (t)','Result'],[[30,30,'● Falls back'],[70,10,'◆ Reaches orbit'],[50,20,'◆ Reaches orbit'],[20,40,'● Falls back'],[90,45,'● Falls back']],p,'Which launches reach orbit?','We don’t know yet. An AI learns it from data.'),
      p=>table(['Fuel (t)','Weight (t)','Result'],[[30,30,'● Falls back'],[70,10,'◆ Reaches orbit'],[50,20,'◆ Reaches orbit'],[20,40,'● Falls back'],[90,45,'● Falls back']],1,'Let’s collect data','and find out!')],
    candle:[p=>candle(4,1,0).replace(/<g class="film-question">[\s\S]*$/,'')+question('How tall after 8 hours?'),
      p=>say('Not a choice: a number')+chip(480,300,'12.5 cm','success')+text(480,390,'The answer is a height','film-sub'),
      p=>term('Predicting a number','regression'),
      p=>table(['Hours','Height (cm)'],[[0,20],[2,17.2],[4,14.4],[6,11.6],[8,'?']],p,'An AI learns the pattern from data','So we measure the candle many times')]};
  const gradeFrom={target:5,rocket:5,candle:4},gradeArt={};
  for(const id in steps)gradeArt[id]=(step,p)=>steps[id][Math.min(step-gradeFrom[id],steps[id].length-1)](p);
  const draw={target,candle,charge,rocket};
  const defs='<defs><linearGradient id="film-wax"><stop stop-color="#ffe6ae"/><stop offset="1" stop-color="#edc880"/></linearGradient><linearGradient id="film-charge"><stop stop-color="#97d8b1"/><stop offset="1" stop-color="#60af95"/></linearGradient></defs>';
  function render(id,session,grade){return `<section class="ae-workspace ae-intro-film" data-film="${id}" data-session="${session}"${grade?` data-grade="${grade}"`:''}><div class="ae-work-head"><h2>${titles[id]}</h2></div><div class="ae-film-screen"><svg viewBox="0 0 960 500" role="img" aria-label="${titles[id]}">${defs}<g data-film-art>${draw[id](0,0,0)}</g></svg><div class="ae-film-progress" aria-hidden="true">${Array.from({length:grade&&id==='target'?11:grade&&id==='rocket'?10:grade&&id==='candle'?8:id==='rocket'||id==='target'?7:6},(_,i)=>`<i data-film-step="${i}"></i>`).join('')}</div></div></section>`;}
  function attach(root){
    let element=null,art=null,cue=-1,replay=0,elapsed=0,last=0,raf=0,paused=true,done=false;
    function refresh(){const next=root.querySelector('.ae-intro-film');if(next===element)return;cancelAnimationFrame(raf);raf=0;element=next;art=element?.querySelector('[data-film-art]');cue=-1;replay=0;elapsed=0;last=0;paused=true;done=false;}
    function frame(now){raf=0;if(!element?.isConnected||paused||cue<0)return;elapsed+=last?Math.min(now-last,100):0;last=now;const id=element.dataset.film,duration=id==='charge'&&cue===2?4800:id==='rocket'&&cue===4?1600:2400;const p=matchMedia('(prefers-reduced-motion: reduce)').matches?1:clamp(elapsed/duration);const g=Number(element.dataset.grade)||0;art.innerHTML=g&&gradeArt[id]&&cue>=gradeFrom[id]?gradeArt[id](cue,p):draw[id](cue,p,elapsed,g);if(p<1||(id==='candle'&&!matchMedia('(prefers-reduced-motion: reduce)').matches))raf=requestAnimationFrame(frame);}
    function receive(e){
      if(e.origin!==location.origin||e.source!==window.parent||e.data?.type!=='canvas:view')return;
      refresh();if(!element)return;const v=e.data.view||{};
      paused=!!(v.cover||v.paused||v.blocked);if(paused){cancelAnimationFrame(raf);raf=0;last=0;return;}
      if(Number(element.dataset.session)!==v.introSession)return;
      if(v.introDone&&!done){done=true;cancelAnimationFrame(raf);root.dispatchEvent(new CustomEvent('ai-explorer:intro-finished'));return;}
      if(Number.isInteger(v.introCue)&&(v.introCue!==cue||(v.introReplay||0)!==replay)){cue=v.introCue;replay=v.introReplay||0;elapsed=0;last=0;element.querySelectorAll('[data-film-step]').forEach((el,i)=>el.classList.toggle('seen',i<=cue));}
      if(cue>=0&&!raf)raf=requestAnimationFrame(frame);
    }
    window.addEventListener('message',receive);
    return {refresh,destroy(){cancelAnimationFrame(raf);window.removeEventListener('message',receive);}};
  }
  window.AIExplorerIntro={render,attach};
})();
