/* The focused experience is on for every experiment. Four of them (ids) keep hand-drawn films and data-collection
   pictures; the rest use the experiment's own illustration (explorer.js genericIntro). */
(function () {
  const ids = new Set(['candle', 'charge', 'target', 'rocket']);
  const intro=(c,session)=>window.AIExplorerIntro.render(c.id,session,c.grade);

  /* Data-collection pictures drawn like the intro films (intro-film.js), in the scene's 900×430 box.
     Only the picture changes: the numbers come from the experiment exactly as before. A try animates
     for .85s (the explorer's trial time) with SVG <animate>, and stands still when motion is reduced. */
  const clamp=(v,lo=0,hi=10)=>Math.max(lo,Math.min(hi,v));
  const T=(x,y,v,cls='')=>`<text x="${x}" y="${y}" text-anchor="middle"${cls?` class="${cls}"`:''}>${v}</text>`;
  const pill=(x,y,v,tone='')=>`<g class="film-pill ${tone}"><rect x="${x-130}" y="${y-27}" width="260" height="44" rx="22"/>${T(x,y,v)}</g>`;
  const anim=(on,attrs)=>on?`<animate ${attrs} dur=".85s" fill="freeze"/>`:'';
  const turn=(on,attrs)=>on?`<animateTransform attributeName="transform" ${attrs} dur=".85s" fill="freeze"/>`:'';
  const defs='<defs><linearGradient id="fx-wax"><stop stop-color="#ffe6ae"/><stop offset="1" stop-color="#edc880"/></linearGradient><linearGradient id="fx-charge"><stop stop-color="#97d8b1"/><stop offset="1" stop-color="#60af95"/></linearGradient></defs>';

  // Grade 6–10 copies: the board drawn on graph paper, the way a child would on a graph notebook. The paper fills the
  // picture; x and y cross at the origin (marked 0 once), each axis has an arrow and its letter, and the key in the
  // top-right corner says what x and y are. o = where (0, 0) is, k = the size of one step.
  function paper({o,k,w=900,h=430}){let g='<g class="fx-paper">';for(let v=Math.floor(-o[0]/k*2)/2;o[0]+v*k<=w;v+=.5){const X=o[0]+v*k;g+='<path d="M'+X+' 0V'+h+'" class="'+(v%1?'fx-pn':'fx-pj')+'"/>'}
   for(let v=Math.floor((o[1]-h)/k*2)/2;o[1]-v*k>=0;v+=.5){const Y=o[1]-v*k;g+='<path d="M0 '+Y+'H'+w+'" class="'+(v%1?'fx-pn':'fx-pj')+'"/>'}
   return g+'</g>'}
  function axes({o,ex,ey,x,y,ticks,kx=884}){const [ox,oy]=o;let a='<path class="fx-axes" d="M'+ox+' '+oy+'H'+ex+'M'+ox+' '+oy+'V'+ey+'"/><path class="fx-axes" d="M'+(ex-10)+' '+(oy-7)+'L'+ex+' '+oy+'L'+(ex-10)+' '+(oy+7)+'M'+(ox-7)+' '+(ey+10)+'L'+ox+' '+ey+'L'+(ox+7)+' '+(ey+10)+'"/>';
   a+=T(ox-14,oy+24,'0','fx-origin')+T(ex-4,oy+26,'x','fx-letter')+T(ox-18,ey+8,'y','fx-letter');(ticks||[]).forEach(t=>{a+=T(t[0],t[1],t[2],'film-small')});
   return a+'<g class="fx-key"><text x="'+kx+'" y="30" text-anchor="end"><tspan class="fx-key-l">x-axis:</tspan> '+x+'</text><text x="'+kx+'" y="56" text-anchor="end"><tspan class="fx-key-l">y-axis:</tspan> '+y+'</text></g>'}

  // The board is tappable (explorer.js maps a tap at 290 + 32·x, 380 − 32·y), so it keeps that geometry.
  function target(s){
    if(s.grade)return targetGrade(s);
    const ax=290+clamp(s.x)*32,ay=380-clamp(s.y)*32,move=s.running&&!s.reduced,score=s.label===0;
    let o=`<circle cx="450" cy="220" r="176" fill="#ded3ee" opacity=".35"/><circle cx="450" cy="220" r="160" fill="#f4e9df" stroke="#dfc8b4" stroke-width="3"/><circle cx="450" cy="220" r="80" fill="#f6c17f"/><circle cx="450" cy="220" r="53" fill="#f8e3c4"/><circle cx="450" cy="220" r="26.5" fill="#9773c3"/><rect data-target="true" x="290" y="60" width="320" height="320" fill="transparent"/>`;
    o+=`<path d="M290 404H610M266 380V60" stroke="#b7a5c9" stroke-width="2"/>${T(450,428,'Across')}${T(290,428,'0','film-small')}${T(610,428,'10','film-small')}${T(246,385,'0','film-small')}${T(246,66,'10','film-small')}${T(212,226,'Up')}`;
    o+=s.records.map(p=>{const px=290+p.x*32,py=380-p.y*32;return p.label===0?`<circle cx="${px}" cy="${py}" r="9" fill="#387a60" stroke="white" stroke-width="3"/>`:`<path d="M${px} ${py-10}l10 10-10 10-10-10z" fill="#bc773c" stroke="white" stroke-width="2"/>`}).join('');
    o+=`<path d="M${ax} 404V${ay}H266" stroke="#9b81c2" stroke-dasharray="5 7" fill="none"/><g transform="translate(${ax} ${ay})" stroke="#674297" stroke-width="3" fill="none"><circle r="13"/><path d="M-22 0H22M0-22V22"/></g>`;
    if(s.running)o+=move?`<circle r="9" fill="#68518f" stroke="white" stroke-width="3"><animateMotion path="M110 380Q${(110+ax)/2} ${Math.min(ay,380)-150} ${ax} ${ay}" dur=".85s" fill="freeze"/></circle>`:`<circle cx="${ax}" cy="${ay}" r="9" fill="#68518f" stroke="white" stroke-width="3"/>`;
    o+=pill(765,150,`Across ${s.num(s.x,'x')} · Up ${s.num(s.y,'y')}`);
    if(s.show)o+=T(765,196,score?'Score!':'Miss',score?'film-success':'film-miss');
    return o;
  }
  // Target board · Grade 6–10: the board fills its whole box. The picture is s.h tall (the box's own shape) and the board,
  // on graph paper, sits in its bottom-left corner with the axes along the edges. explorer.js tgBoard() gives o and k,
  // and maps a tap the same way.
  function targetGrade(s){
    const H=s.h||430,{o,k}=s.board||{o:[56,382],k:34},bx=v=>o[0]+v*k,by=v=>o[1]-v*k,ax=bx(clamp(s.x)),ay=by(clamp(s.y)),move=s.running&&!s.reduced,score=s.label===0,
      ring=(u,a)=>'<circle cx="'+bx(5)+'" cy="'+by(5)+'" r="'+(u*k)+'" '+a+'/>',side=(bx(10)+900)/2,from=bx(10)+150;
    let o2=paper({o,k,w:900,h:H})+ring(5.5,'fill="#ded3ee" opacity=".35"')+ring(5,'fill="#f4e9df" stroke="#dfc8b4" stroke-width="3"')+ring(2.5,'fill="#f6c17f"')+ring(1.66,'fill="#f8e3c4"')+ring(.83,'fill="#9773c3"')+
      '<rect data-target="true" x="'+o[0]+'" y="'+by(10)+'" width="'+(10*k)+'" height="'+(10*k)+'" fill="transparent"/>';
    o2+=axes({o,ex:884,ey:Math.max(14,by(10)-26),x:'Across',y:'Up',ticks:[2,4,6,8,10].flatMap(v=>[[bx(v),o[1]+28,v],[o[0]-22,by(v)+7,v]])});
    o2+=s.records.map(p=>{const px=bx(p.x),py=by(p.y);return p.label===0?'<circle cx="'+px+'" cy="'+py+'" r="9" fill="#387a60" stroke="white" stroke-width="3"/>':'<path d="M'+px+' '+(py-10)+'l10 10-10 10-10-10z" fill="#bc773c" stroke="white" stroke-width="2"/>'}).join('');
    o2+='<path d="M'+ax+' '+o[1]+'V'+ay+'H'+o[0]+'" stroke="#9b81c2" stroke-dasharray="5 7" fill="none"/><g transform="translate('+ax+' '+ay+')" stroke="#674297" stroke-width="3" fill="none"><circle r="13"/><path d="M-22 0H22M0-22V22"/></g>';
    if(s.running)o2+=move?'<circle r="9" fill="#68518f" stroke="white" stroke-width="3"><animateMotion path="M'+from+' '+o[1]+'Q'+((from+ax)/2)+' '+(Math.min(ay,o[1])-150)+' '+ax+' '+ay+'" dur=".85s" fill="freeze"/></circle>':'<circle cx="'+ax+'" cy="'+ay+'" r="9" fill="#68518f" stroke="white" stroke-width="3"/>';
    o2+=pill(side,H/2-24,'Across '+s.num(s.x,'x')+' · Up '+s.num(s.y,'y'));
    if(s.show)o2+=T(side,H/2+22,score?'Score!':'Miss',score?'film-success':'film-miss');
    return o2;
  }

  const rocketShape=(x,y,scale)=>`<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-14 30L0 64 14 30" fill="#f6bc6f"/><path d="M-21 6L-39 35-15 29M21 6L39 35 15 29" fill="#9b7ac4"/><path d="M0-65C-27-43-26 10-18 32H18C26 10 27-43 0-65" fill="#fefbff" stroke="#9b8aac" stroke-width="2"/><circle cy="-15" r="12" fill="#a6cfe3" stroke="#7da3b9" stroke-width="3"/></g>`;
  function rocket(s){
    const fuel=s.num(s.x,'x'),weight=s.num(s.y,'y'),orbit=s.label===1,move=s.running&&!s.reduced,size=.7+weight/100,H=s.h||430,dy=s.grade?H-430:0;
    // Grade 6–10: the sky and the ground fill the whole box, and the launch stands on the ground at its foot.
    let o=s.grade?'<rect width="900" height="'+H+'" fill="#f0edf8"/>'+[[60,30],[170,90],[300,40],[520,70],[640,30],[760,95],[860,50],[110,190],[820,200],[40,300],[870,330]].filter(p=>p[1]<H-170).map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3" fill="#c3b5db"/>').join('')+'<path d="M0 '+(348+dy)+'Q450 '+(280+dy)+' 900 '+(348+dy)+'V'+H+'H0Z" fill="#c5ddd5"/><g transform="translate(0 '+dy+')">'
      :`<rect x="40" y="12" width="820" height="336" rx="28" fill="#f0edf8"/>${[100,200,350,600,700,800].map((x,i)=>`<circle cx="${x}" cy="${50+i%3*36}" r="3" fill="#c3b5db"/>`).join('')}`;
    o+=`<path d="M180 110Q450 -5 720 110" fill="none" stroke="#ad99cb" stroke-width="3" stroke-dasharray="8 9"/>${T(450,40,'ORBIT','film-small')}${s.grade?'':'<path d="M70 348Q450 280 830 348" fill="#c5ddd5"/>'}<path d="M395 318H505" stroke="#8b8498" stroke-width="8" stroke-linecap="round"/>`;
    const flight=orbit?'values="0 0;95 -162"':'values="0 0;0 -150;0 0" keyTimes="0;.5;1" calcMode="spline" keySplines=".3 .6 .5 1;.5 0 .7 .4"';
    const up=orbit&&(s.show||(s.running&&s.reduced));
    o+=`<g>${turn(move,`type="translate" ${flight}`)}${rocketShape(up?545:450,up?100:262,size)}</g>`;
    if(s.show)o+=orbit?pill(450,200,'Reaches orbit!','success'):pill(450,180,'Falls back','miss');
    o+=`<rect x="150" y="160" width="50" height="150" rx="12" fill="#e6dced"/><rect x="155" y="${305-fuel*1.4}" width="40" height="${fuel*1.4}" rx="8" fill="#edb774"/>${T(175,340,`${fuel} t fuel`)}`;
    o+=`${pill(735,235,`${weight} t weight`)}${T(735,273,'t = tonnes','film-small')}${T(450,396,'Fuel + rocket weight → launch result','film-small')}`;
    return s.grade?o+'</g>':o;
  }

  function candle(s){
    const hours=s.num(s.x,'x'),cm=s.num(s.y,'y'),move=s.running&&!s.reduced;
    const before=s.prev?{h:s.num(s.prev.x,'x'),cm:s.num(s.prev.y,'y')}:{h:0,cm:20};
    const top=352-cm*11,from=352-before.cm*11;
    const H=s.h||430,dy=s.grade?Math.round((H-430)/2):0;
    // Grade 6–10: the candle stands on a table that runs across the whole box.
    let o=(s.grade?'<rect y="'+(362+dy)+'" width="900" height="'+(H-362-dy)+'" fill="#f1eaf8"/><path d="M0 '+(362+dy)+'H900" stroke="#e1d5ee" stroke-width="2"/><g transform="translate(0 '+dy+')">':'')+`${defs}<ellipse cx="470" cy="362" rx="105" ry="13" fill="#e5d9ed"/>`;
    o+=`<rect x="435" y="${top}" width="70" height="${cm*11}" rx="9" fill="url(#fx-wax)" stroke="#d6b77d" stroke-width="2">${anim(move,`attributeName="y" from="${from}" to="${top}"`)}${anim(move,`attributeName="height" from="${before.cm*11}" to="${cm*11}"`)}</rect>`;
    const flicker=s.reduced?'':'<animateTransform attributeName="transform" type="scale" values="1;1.05;.97;1" dur="1.2s" repeatCount="indefinite"/>';
    o+=`<g transform="translate(470 ${top})">${turn(move,`type="translate" from="470 ${from}" to="470 ${top}"`)}<ellipse cy="5" rx="34" ry="7" fill="#fff1cb"/><path d="M0 0v-12" stroke="#6d4d3f" stroke-width="3"/><g transform="translate(0 -15)"><g>${flicker}<path d="M0-43C-6-23-27-14-15 3C-4 21 22 6 16-11C12-22 4-27 0-43" fill="#f2a14b"/><path d="M0-20C-11-5-11 8 0 10C12 9 9-6 0-20" fill="#ffdf82"/></g></g></g>`;
    o+=`<path d="M360 132V352M353 132H367M353 242H367M353 352H367" stroke="#b7a5c9" stroke-width="2"/>${T(334,137,'20','film-small')}${T(334,247,'10','film-small')}${T(334,357,'0','film-small')}${T(334,110,'cm','film-small')}`;
    o+=`<circle cx="190" cy="205" r="55" fill="white" stroke="#d9cce8" stroke-width="4"/><path d="M190 205V168" stroke="#9677bb" stroke-width="4" stroke-linecap="round" transform="rotate(${hours*90} 190 205)">${turn(move,`type="rotate" from="${before.h*90} 190 205" to="${hours*90} 190 205"`)}</path><circle cx="190" cy="205" r="5" fill="#9677bb"/>${T(190,295,`${hours} hour${hours===1?'':'s'}`)}`;
    o+=`${pill(720,225,`${cm} cm`)}${T(720,263,'Height remaining','film-small')}${T(450,402,'Watch time pass and the candle shorten','film-small')}`;
    return s.grade?o+'</g>':o;
  }

  function charge(s){
    const minutes=s.num(s.x,'x'),pct=s.num(s.y,'y'),move=s.running&&!s.reduced;
    const fromPct=s.prev?s.num(s.prev.y,'y'):0,bar=v=>Math.max(0,Math.min(100,v))*1.24;
    let o=`${defs}<path d="M100 262H264" stroke="#ac9abc" stroke-width="9" stroke-linecap="round" fill="none"/><rect x="262" y="246" width="58" height="32" rx="8" fill="#8a769f"/><path d="M316 254H336M316 270H336" stroke="#8a769f" stroke-width="5"/>`;
    o+=`<rect x="334" y="40" width="200" height="290" rx="30" fill="#5f506e"/><rect x="344" y="50" width="180" height="270" rx="22" fill="#f6fbf8"/><rect x="392" y="59" width="84" height="9" rx="4.5" fill="#d7e5de"/>`;
    o+=`<rect x="364" y="135" width="140" height="100" rx="15" fill="#e8f2ed" stroke="#8ba895" stroke-width="3"/><rect x="372" y="143" width="${bar(pct)}" height="84" rx="8" fill="url(#fx-charge)">${anim(move,`attributeName="width" from="${bar(fromPct)}" to="${bar(pct)}"`)}</rect>${T(434,198,`${Math.round(pct)}%`,'film-battery-value')}`;
    o+=`${pill(165,170,`${minutes} minutes`)}${T(165,208,'Charging time','film-small')}${T(720,198,minutes>0?'Plugged in':'Ready to charge','film-small')}${T(450,392,'Charging time → battery percentage','film-small')}`;
    return o;
  }
  const scenes={target,rocket,candle,charge};
  /** The film-style picture for an experiment: the four hand-made ones above, else film-scenes.js, else null to keep the explorer's own. */
  const scene=(id,s)=>{const draw=scenes[id]||window.AIExplorerFilmScenes?.[id];return draw?draw(s):null};

  function attach(root) {
    const film=window.AIExplorerIntro.attach(root);
    let reward=null,cleanup=null;
    function clearReward(){clearTimeout(cleanup);reward?.remove();reward=null;}
    return {
      update(enabled,guide,held){
        film.refresh();
        const workspace=root.querySelector('.ae-workspace');
        if(enabled&&workspace) workspace.inert=!!root.querySelector('.ae-intro-film, .ae-intro-generic')||!!(guide.lock||held);
      },
      celebrate(){
        clearReward();
        reward=document.createElement('div');reward.className='ae-prediction-reward';
        reward.setAttribute('role','status');reward.setAttribute('aria-label','Correct prediction!');
        document.body.append(reward);
        if(matchMedia('(prefers-reduced-motion: reduce)').matches){
          reward.classList.add('ae-reward-still');reward.textContent='✓ Correct prediction!';
        }else{
          const colours=['#9872cf','#efbb59','#78bba0','#86b9df','#e69daf'];
          for(const side of [-1,1]) for(let i=0;i<42;i++){
            const piece=document.createElement('i');piece.setAttribute('aria-hidden','true');
            piece.style.background=colours[i%colours.length];
            piece.style.left=side===-1?'0':'100%';piece.style.top='62%';
            reward.append(piece);
            const dx=-side*(innerWidth*(.12+Math.random()*.37)),rise=90+Math.random()*220,fall=innerHeight*.48;
            piece.animate([
              {transform:'translate(0,0) rotate(0deg)',opacity:1},
              {transform:`translate(${dx*.65}px,${-rise}px) rotate(${side*200}deg)`,opacity:1,offset:.4},
              {transform:`translate(${dx}px,${fall}px) rotate(${side*680}deg)`,opacity:0}
            ],{duration:1800+Math.random()*700,delay:Math.random()*160,easing:'cubic-bezier(.15,.5,.5,1)',fill:'both'});
          }
        }
        cleanup=setTimeout(clearReward,2800);
      },
      clearReward,
      destroy(){clearReward();film.destroy();}
    };
  }
  window.AIExplorerFocused={has:id=>!!id,bespoke:id=>ids.has(id),intro,scene,attach};
})();
