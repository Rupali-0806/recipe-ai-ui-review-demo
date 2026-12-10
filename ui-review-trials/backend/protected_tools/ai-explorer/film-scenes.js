/* Film-style pictures for every other experiment, drawn like the four hand-made ones in focused-experience.js:
   flat, cartoon-real objects in the films' palette, labelled gauges, rulers and clocks, white value pills, and
   the result in the films' green/orange (or the graph's group colours when neither outcome is "good").
   Each picture is used for the "Meet the experiment" intro and for data collection (explorer.js sceneSVG),
   in the scene's 900×430 box. Only the picture changes: every number comes from the experiment as before.
   s: {x, y, label, show, running, prev, records, num(v, axis), reduced}. A try animates for .85s (the explorer's
   trial time) with SVG <animate>, and stands still when motion is reduced. */
(function () {
  const clamp=(v,lo=0,hi=10)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,t)=>a+(b-a)*clamp(t,0,1);
  const T=(x,y,v,cls='',more='')=>`<text x="${x}" y="${y}" text-anchor="middle"${cls?` class="${cls}"`:''}${more}>${v}</text>`;
  const small=(x,y,v)=>T(x,y,v,'film-small');
  const pill=(x,y,v,tone='',w=260)=>`<g class="film-pill ${tone}"><rect x="${x-w/2}" y="${y-27}" width="${w}" height="44" rx="22"/>${T(x,y,v)}</g>`;
  const live=s=>s.running&&!s.reduced;
  const an=(s,attr,from,to)=>live(s)?`<animate attributeName="${attr}" from="${from}" to="${to}" dur=".85s" fill="freeze"/>`:'';
  const tf=(s,type,from,to)=>live(s)?`<animateTransform attributeName="transform" type="${type}" from="${from}" to="${to}" dur=".85s" fill="freeze"/>`:'';
  const along=(s,path)=>live(s)?`<animateMotion path="${path}" dur=".85s" fill="freeze"/>`:'';
  const tones={good:'film-success',bad:'film-miss',g0:'film-g0',g1:'film-g1'};
  // The result once a try is done.
  const verdict=(s,x,y,text,tone)=>s.show?T(x,y,text,tones[tone]):'';
  const was=(s,axis,fallback)=>s.prev?s.prev[axis]:fallback;
  const n=(s,v,a)=>s.num(v,a);

  /* ---------- shared pieces ---------- */
  const LINE='#b7a5c9',RIM='#d9cce8',HAND='#9677bb';
  const shade=(cx,cy,rx,ry=rx*.16)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#e5d9ed"/>`;
  const panel=(fill='#f0edf8',y=12,h=336)=>`<rect x="40" y="${y}" width="820" height="${h}" rx="28" fill="${fill}"/>`;
  const hill=(y,fill='#c5ddd5')=>`<path d="M40 ${y}Q450 ${y-40} 860 ${y}V412Q860 430 842 430H58Q40 430 40 412Z" fill="${fill}"/>`;
  const stars=(xs,fill='#c3b5db')=>xs.map((x,i)=>`<circle cx="${x}" cy="${40+(i*53)%150}" r="${i%3?2:3}" fill="${fill}"/>`).join('');
  const vruler=(x,bottom,top,labels,unit)=>{let o=`<path d="M${x} ${bottom}V${top}" stroke="${LINE}" stroke-width="2"/>`;labels.forEach((l,i)=>{const y=bottom+(top-bottom)*i/(labels.length-1);o+=`<path d="M${x-7} ${y}H${x+7}" stroke="${LINE}" stroke-width="2"/>${small(x-28,y+5,l)}`});return o+(unit?small(x-28,top-22,unit):'')};
  const hruler=(y,left,right,labels,unit)=>{let o=`<path d="M${left} ${y}H${right}" stroke="${LINE}" stroke-width="2"/>`;labels.forEach((l,i)=>{const x=left+(right-left)*i/(labels.length-1);o+=`<path d="M${x} ${y-7}V${y+7}" stroke="${LINE}" stroke-width="2"/>${small(x,y+26,l)}`});return o+(unit?small(right+34,y+5,unit):'')};
  const clock=(s,cx,cy,r,deg,from)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="white" stroke="${RIM}" stroke-width="4"/>${[0,90,180,270].map(a=>`<path d="M${cx} ${cy-r+8}v7" stroke="${RIM}" stroke-width="3" transform="rotate(${a} ${cx} ${cy})"/>`).join('')}<path d="M${cx} ${cy}V${cy-r*.68}" stroke="${HAND}" stroke-width="4" stroke-linecap="round" transform="rotate(${deg} ${cx} ${cy})">${tf(s,'rotate',`${from??deg} ${cx} ${cy}`,`${deg} ${cx} ${cy}`)}</path><circle cx="${cx}" cy="${cy}" r="5" fill="${HAND}"/>`;
  // A thermometer; f and from are 0–1 fill levels.
  const thermo=(s,x,top,h,f,from,col='#e7836b')=>{const b=top+h,fy=v=>b-clamp(v,0,1)*(h-16);return `<rect x="${x-12}" y="${top}" width="24" height="${h}" rx="12" fill="#fff" stroke="${RIM}" stroke-width="3"/><rect x="${x-5}" y="${fy(f)}" width="10" height="${b+6-fy(f)}" rx="5" fill="${col}">${an(s,'y',fy(from??f),fy(f))}${an(s,'height',b+6-fy(from??f),b+6-fy(f))}</rect><circle cx="${x}" cy="${b+13}" r="20" fill="${col}" stroke="${RIM}" stroke-width="3"/>`};
  // A half-dial gauge; f and from are 0–1, bands an optional list of colours from low to high.
  const dial=(s,cx,cy,r,f,from,bands)=>{const ang=v=>-90+180*clamp(v,0,1),pt=a=>[cx+r*Math.cos(Math.PI*(a-90)/180),cy+r*Math.sin(Math.PI*(a-90)/180)];let o=`<path d="M${cx-r-14} ${cy}A${r+14} ${r+14} 0 0 1 ${cx+r+14} ${cy}Z" fill="#fff" stroke="${RIM}" stroke-width="4"/>`;
    if(bands)bands.forEach((col,i)=>{const a0=-90+180*i/bands.length,a1=-90+180*(i+1)/bands.length,[x0,y0]=pt(a0),[x1,y1]=pt(a1);o+=`<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" stroke="${col}" stroke-width="10" fill="none"/>`});
    return o+`<path d="M${cx} ${cy}V${cy-r+12}" stroke="#5f506e" stroke-width="4" stroke-linecap="round" transform="rotate(${ang(f)} ${cx} ${cy})">${tf(s,'rotate',`${ang(from??f)} ${cx} ${cy}`,`${ang(f)} ${cx} ${cy}`)}</path><circle cx="${cx}" cy="${cy}" r="7" fill="#5f506e"/>`};
  const sun=(cx,cy,r,rays=10,glow=.35)=>`<circle cx="${cx}" cy="${cy}" r="${r*1.7}" fill="#ffe7a8" opacity="${glow}"/>${Array.from({length:rays},(_,i)=>`<path d="M${cx} ${cy-r-6}v-${r*.45}" stroke="#f3b84b" stroke-width="5" stroke-linecap="round" transform="rotate(${i*360/rays} ${cx} ${cy})"/>`).join('')}<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8c95b"/>`;
  const cloud=(cx,cy,k=1,fill='#fff')=>`<g transform="translate(${cx} ${cy}) scale(${k})" fill="${fill}"><circle cx="-34" cy="6" r="22"/><circle cx="0" cy="-8" r="30"/><circle cx="34" cy="6" r="22"/><rect x="-56" y="6" width="112" height="22" rx="11"/></g>`;
  const calendar=(cx,cy,big,word)=>`<g transform="translate(${cx} ${cy})"><rect x="-58" y="-56" width="116" height="112" rx="16" fill="#fff" stroke="${RIM}" stroke-width="3"/><rect x="-58" y="-56" width="116" height="30" rx="16" fill="#e7836b"/><rect x="-58" y="-40" width="116" height="14" fill="#e7836b"/><path d="M-30 -66v18M30 -66v18" stroke="#8a769f" stroke-width="6" stroke-linecap="round"/>${T(0,24,big,'film-big')}${small(0,46,word)}</g>`;
  const tree=(x,y,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})"><rect x="-9" y="-70" width="18" height="70" rx="6" fill="#a9805f"/><circle cx="0" cy="-92" r="40" fill="#86c29b"/><circle cx="-28" cy="-70" r="26" fill="#7ab48e"/><circle cx="28" cy="-70" r="26" fill="#7ab48e"/></g>`;
  // A cartoon child. y is the feet; pose: stand, walk, run, throw, kick, hold; mood: calm, happy, sad, sleepy.
  function kid(x,y,{k=1,pose='stand',mood='calm',shirt='#9b7ac4',skin='#e9b48f',hair='#5b3f35',cheeks=false,cap=false}={}){
    const legs={stand:'M-9 0V-36M9 0V-36',walk:'M-16 0L-6 -36M14 0L6 -36',run:'M-24 -6L-6 -36M20 0L6 -20L8 -36',kick:'M-10 0L-6 -36M32 -24L6 -36'};
    const arms={stand:'M-17 -68L-25 -40M17 -68L25 -40',walk:'M-17 -68L-30 -44M17 -68L28 -46',run:'M-17 -68L-36 -54M17 -68L32 -88',throw:'M-17 -68L-27 -42M17 -68L24 -112',kick:'M-17 -68L-38 -58M17 -68L36 -60',hold:'M-17 -68L-25 -40M17 -68L44 -82'};
    const eyes=mood==='sleepy'?'<path d="M-9 -96h6M3 -96h6" stroke="#3b2f3f" stroke-width="2.4" stroke-linecap="round"/>':'<circle cx="-6" cy="-96" r="2.4" fill="#3b2f3f"/><circle cx="6" cy="-96" r="2.4" fill="#3b2f3f"/>';
    const mouth=mood==='happy'?'M-7 -88Q0 -81 7 -88':mood==='sad'?'M-6 -85Q0 -90 6 -85':'M-5 -87Q0 -84 5 -87';
    return `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cy="3" rx="26" ry="5" fill="#d9cfe6"/><path d="${legs[pose]||legs.stand}" stroke="#4d5a8a" stroke-width="10" stroke-linecap="round" fill="none"/><path d="${arms[pose]||arms.stand}" stroke="${skin}" stroke-width="8" stroke-linecap="round" fill="none"/><rect x="-18" y="-76" width="36" height="44" rx="12" fill="${shirt}"/><circle cy="-96" r="17" fill="${skin}"/><path d="M-17 -100C-16 -117 16 -119 17 -100C10 -107 -6 -109 -17 -100" fill="${hair}"/>${cap?'<path d="M-19 -104Q0 -122 19 -104Z" fill="#e7836b"/><path d="M8 -105h20" stroke="#e7836b" stroke-width="5" stroke-linecap="round"/>':''}${eyes}${cheeks?'<circle cx="-11" cy="-89" r="4" fill="#ef8a7a" opacity=".8"/><circle cx="11" cy="-89" r="4" fill="#ef8a7a" opacity=".8"/>':''}<path d="${mouth}" stroke="#3b2f3f" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`}
  const defs=(...g)=>`<defs>${g.join('')}</defs>`;
  const grad=(id,a,b,vertical=false)=>`<linearGradient id="${id}"${vertical?' x2="0" y2="1"':''}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

  /* ---------- classification ---------- */
  function bin(s){const x=clamp(s.x),y=clamp(s.y),hit=s.label===0,manX=120,binX=190+x*60,reach=(y-2.75)/.6,landX=hit?binX:clamp(190+reach*60,170,860),handX=manX+26,handY=268,endY=hit?296:350,arc=`M${handX} ${handY}Q${(handX+landX)/2} ${Math.min(handY,endY)-150} ${landX} ${endY}`;
    let o=`<path d="M40 352H860" stroke="#d8cfe6" stroke-width="4" stroke-linecap="round"/>${hruler(386,190,790,[0,2,4,6,8,10])}${small(820,391,'m')}`;
    o+=`<g transform="translate(${binX} 0)"><path d="M-34 286H34L26 352H-26Z" fill="#9fb7c9" stroke="#7d98ad" stroke-width="3"/><path d="M-18 296L-14 344M0 296V344M18 296L14 344" stroke="#7d98ad" stroke-width="2"/><ellipse cy="286" rx="36" ry="9" fill="#c9d9e4" stroke="#7d98ad" stroke-width="3"/></g>`;
    o+=kid(manX,352,{pose:s.running?'throw':'stand',mood:s.show?(hit?'happy':'sad'):'calm'});
    const ball=`<circle r="12" fill="#fbfaf6" stroke="#b9b2c4" stroke-width="2"/><path d="M-7 -3l5 2 4 -5M-4 5l6 -3 4 4" stroke="#c7c0d0" stroke-width="1.6" fill="none"/>`;
    o+=s.running?(live(s)?`<g>${along(s,arc)}${ball}</g>`:`<g transform="translate(${landX} ${endY})">${ball}</g>`):`<g transform="translate(${s.show?landX:handX} ${s.show?endY:handY})">${ball}</g>`;
    o+=`<path d="M64 300V200" stroke="#ece4f3" stroke-width="16" stroke-linecap="round"/><path d="M64 300V${300-y*10}" stroke="#f0b25a" stroke-width="16" stroke-linecap="round"/>${small(64,328,'Strength')}`;
    return o+pill(690,60,`Distance ${n(s,s.x,'x')} m · Strength ${n(s,s.y,'y')}`,'',330)+verdict(s,690,108,hit?'In the bin!':'Miss',hit?'good':'bad')}

  function penalty(s){const x=clamp(s.x),y=clamp(s.y),goal=s.label===1,tx=330+y*38,ty=186-x*10,spot=[470,346],keeper=goal?(tx<520?640:380):tx;
    let o=`<path d="M40 196H860V412Q860 430 842 430H58Q40 430 40 412Z" fill="#cfe5d4"/><path d="M40 196H860" stroke="#fff" stroke-width="4"/><path d="M300 196V62H740V196" fill="#fff" fill-opacity=".55" stroke="#fff" stroke-width="10" stroke-linejoin="round"/><path d="M300 62H740" stroke="#e8e2ef" stroke-width="3"/>`;
    for(let i=1;i<11;i++)o+=`<path d="M${300+i*40} 64V194" stroke="#e5dff0" stroke-width="1.5"/>`;for(let j=1;j<4;j++)o+=`<path d="M302 ${62+j*33}H738" stroke="#e5dff0" stroke-width="1.5"/>`;
    o+=`<ellipse cx="${spot[0]}" cy="${spot[1]+18}" rx="14" ry="4" fill="#fff"/>`;
    const dive=s.show&&!goal?`rotate(${tx<520?-35:35})`:'';
    o+=`<g transform="translate(${s.show?keeper:420} 196)"><g transform="${dive}">${kid(0,0,{k:.9,pose:'hold',shirt:'#e9a24f',mood:s.show?(goal?'sad':'happy'):'calm'})}</g></g>`;
    if(!s.running&&!s.show)o+=`<path d="M${spot[0]} ${spot[1]}L${tx} ${ty}" stroke="#9b81c2" stroke-width="2.5" stroke-dasharray="6 8" fill="none"/><g transform="translate(${tx} ${ty})" stroke="#674297" stroke-width="3" fill="none"><circle r="12"/><path d="M-20 0H20M0-20V20"/></g>`;
    const ball=k=>`<g transform="scale(${k})"><circle r="15" fill="#fff" stroke="#5f506e" stroke-width="2.5"/><path d="M0 -6l6 4-2 7h-8l-2-7z" fill="#5f506e"/></g>`;
    o+=s.running&&live(s)?`<g>${along(s,`M${spot[0]} ${spot[1]}Q${(spot[0]+tx)/2} ${ty-40} ${tx} ${ty}`)}${ball(.85)}</g>`:`<g transform="translate(${s.show||s.running?tx:spot[0]} ${s.show||s.running?ty:spot[1]})">${ball(s.show||s.running?.75:1)}</g>`;
    o+=kid(430,420,{k:.82,pose:s.running?'kick':'stand',shirt:'#7e9fd6'});
    o+=`<path d="M86 380V250" stroke="#ece4f3" stroke-width="16" stroke-linecap="round"/><path d="M86 380V${380-x*13}" stroke="#f0b25a" stroke-width="16" stroke-linecap="round"/>${small(86,408,'Power')}`;
    return o+pill(450,32,`Power ${n(s,s.x,'x')} · Aim ${n(s,s.y,'y')}`,'',290)+verdict(s,760,320,goal?'Goal!':'Saved',goal?'good':'bad')}

  function sound(s){const x=clamp(s.x),heard=s.label===0,px=200+x*62,level=clamp(10-x),rings=Math.ceil(level/2.5);
    let o=`<path d="M40 340H860" stroke="#d8cfe6" stroke-width="4" stroke-linecap="round"/>${hruler(372,200,820,[0,4,8,12,16,20])}${small(850,377,'m')}`;
    o+=`<g transform="translate(110 0)"><rect x="-44" y="196" width="88" height="144" rx="16" fill="#5f506e"/><circle cy="236" r="18" fill="#8a7a9c" stroke="#c9bfd6" stroke-width="4"/><circle cy="292" r="30" fill="#8a7a9c" stroke="#c9bfd6" stroke-width="5"/><circle cy="292" r="10" fill="#c9bfd6"/></g>`;
    for(let i=0;i<4;i++)o+=`<path d="M${170+i*48} ${230-i*26}Q${200+i*58} ${270} ${170+i*48} ${310+i*26}" stroke="#9773c3" stroke-width="5" fill="none" stroke-linecap="round" opacity="${i<rings?.75-i*.13:.12}"/>`;
    o+=`<g>${tf(s,'translate',`${(clamp(was(s,'x',x))-x)*62} 0`,'0 0')}${kid(px,340,{pose:s.running?'walk':'stand',mood:s.show?(heard?'happy':'sad'):'calm'})}<g transform="translate(${px-32} 196)">${[0,1,2,3].map(i=>`<rect x="${i*17}" y="${24-i*8}" width="12" height="${16+i*8}" rx="3" fill="${i<Math.ceil(level/2.5)?'#8bc7a2':'#e5dff0'}"/>`).join('')}</g></g>`;
    return o+pill(690,60,`Distance ${n(s,s.x,'x')} m`)+verdict(s,690,108,heard?'Heard it!':'Too quiet',heard?'good':'bad')}

  function camera(s){const x=clamp(s.x),y=clamp(s.y),clear=s.label===0,bal=x+y-10,dark=bal<0?Math.min(.82,-bal*.085):0,bright=bal>0?Math.min(.85,bal*.085):0;
    let o=`<path d="M170 12V52" stroke="#8a769f" stroke-width="4"/><path d="M130 52H210L188 92H152Z" fill="#8a769f"/><circle cx="170" cy="104" r="${16+x*4}" fill="#ffe7a8" opacity="${.15+x*.06}"/><circle cx="170" cy="100" r="16" fill="${x>.5?'#f8d878':'#d8d1e2'}"/>${small(170,182,'Room light')}`;
    o+=`<g transform="translate(330 0)"><rect x="-80" y="220" width="160" height="108" rx="18" fill="#5f506e"/><rect x="-62" y="206" width="44" height="20" rx="6" fill="#5f506e"/><circle cy="274" r="38" fill="#3f3550" stroke="#a598b8" stroke-width="6"/><circle cy="274" r="18" fill="#7fa8c4"/><circle cx="6" cy="266" r="6" fill="#d6e8f2"/><g transform="translate(50 214)"><circle r="16" fill="#e7e1ee" stroke="#a598b8" stroke-width="3"/><path d="M0 0V-12" stroke="#5f506e" stroke-width="3" stroke-linecap="round" transform="rotate(${-120+y*24})"/></g></g>${small(330,352,'Exposure')}`;
    o+=`<rect x="520" y="96" width="300" height="230" rx="14" fill="#fff" stroke="${RIM}" stroke-width="4"/>`;
    if(s.show||s.running)o+=`<g><rect x="534" y="110" width="272" height="202" rx="6" fill="#bfe0f2"/><circle cx="752" cy="150" r="22" fill="#f8d878"/><path d="M534 262Q620 212 700 250T806 238V312H534Z" fill="#97c9a6"/><path d="M600 252h52v44h-52z" fill="#f3e4d0"/><path d="M592 254L626 226L660 254Z" fill="#e7836b"/><rect x="534" y="110" width="272" height="202" rx="6" fill="#1f1830" opacity="${dark}"/><rect x="534" y="110" width="272" height="202" rx="6" fill="#fff" opacity="${bright}"/></g>`;
    else o+=`<rect x="534" y="110" width="272" height="202" rx="6" fill="#f3eff8" stroke="#ddd3ea" stroke-dasharray="8 8"/>${small(670,218,'Your photo')}`;
    if(live(s))o+=`<rect x="520" y="96" width="300" height="230" rx="14" fill="#fff"><animate attributeName="opacity" from="1" to="0" dur=".85s" fill="freeze"/></rect>`;
    return o+pill(330,396,`Light ${n(s,s.x,'x')} · Exposure ${n(s,s.y,'y')}`,'',300)+verdict(s,670,368,clear?'Clear!':'Not clear',clear?'good':'bad')}

  function ice(s){const x=clamp(s.x),frozen=s.label===0,deg=n(s,s.x,'x');
    let o=`<rect x="330" y="50" width="290" height="320" rx="22" fill="#eef4f8" stroke="#c6d6e2" stroke-width="5"/><rect x="348" y="68" width="254" height="284" rx="12" fill="#dde9f1"/><path d="M348 250H602" stroke="#c6d6e2" stroke-width="5"/>`;
    if(deg<0)for(let i=0;i<7;i++)o+=`<path d="M${370+i*35} ${92+(i%3)*42}l6 6m-6 0l6-6M${373+i*35} ${88+(i%3)*42}v12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`;
    const water=frozen&&s.show?'#cfe9f6':'#8fc6e6';
    o+=`<path d="M432 152H518L510 246H440Z" fill="#fff" fill-opacity=".6" stroke="#a9c3d4" stroke-width="3"/><path d="M436 ${s.show&&frozen?168:176}H514L509 242H441Z" fill="${water}">${live(s)?'<animate attributeName="fill" from="#8fc6e6" to="'+water+'" dur=".85s" fill="freeze"/>':''}</path>`;
    if(s.show&&frozen)o+=`<path d="M452 180l14 22 16-14 12 26" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="446" y="176" width="16" height="16" rx="3" fill="#fff" opacity=".7"/>`;
    o+=thermo(s,200,90,220,x/10,clamp(was(s,'x',x))/10,deg<=0?'#7fb1d9':'#e7836b')+small(160,96,'10')+small(160,206,'0')+small(160,312,'−10')+small(200,72,'°C');
    return o+pill(750,180,`${deg} °C`,'',200)+verdict(s,750,228,frozen?'Frozen':'Liquid',frozen?'g0':'g1')}

  function sink(s){const x=clamp(s.x),y=clamp(s.y),sinks=s.label===0,side=34+x*7,shadeCol=`hsl(${32-y*2} ${46-y*2}% ${86-y*5}%)`,water=176,bottom=354,end=sinks?bottom-side:water-side*.35,start=60-side;
    let o=`<path d="M300 110V350Q300 362 312 362H628Q640 362 640 350V110" fill="#fff" fill-opacity=".5" stroke="#b9cfdc" stroke-width="5"/><path d="M304 ${water}Q352 ${water-8} 400 ${water}T496 ${water}T592 ${water}T636 ${water}V350Q636 358 628 358H312Q304 358 304 350Z" fill="#a9d4ec" fill-opacity=".85"/>`;
    o+=`<rect x="${470-side/2}" y="${s.show||s.running?end:start}" width="${side}" height="${side}" rx="6" fill="${shadeCol}" stroke="#8a769f" stroke-width="3">${an(s,'y',start,end)}</rect>`;
    if(s.show&&sinks)o+=`<circle cx="${450}" cy="${end-14}" r="5" fill="#fff" opacity=".8"/><circle cx="${492}" cy="${end-30}" r="4" fill="#fff" opacity=".7"/>`;
    o+=`<path d="M300 362H640" stroke="#b9cfdc" stroke-width="5"/>`;
    return o+pill(765,140,`Size ${n(s,s.x,'x')}`,'',210)+pill(765,196,`${n(s,s.y,'y')} g`,'',210)+verdict(s,765,252,sinks?'Sinks':'Floats',sinks?'g0':'g1')}

  function garden(s){const x=clamp(s.x),y=clamp(s.y),good=s.label===0,stem=s.show?(good?170:120):60;
    let o=sun(130,92,30+x*2,Math.max(1,Math.round(x)),.15+x*.04)+`<g transform="translate(760 70)"><path d="M-60 0H10L30 40H-40Z" fill="#9fb7c9" stroke="#7d98ad" stroke-width="3"/><path d="M-60 6Q-96 4 -104 36" stroke="#7d98ad" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M10 6Q40 -24 54 -4" stroke="#7d98ad" stroke-width="5" fill="none"/></g>`;
    for(let i=0;i<Math.round(y);i++)o+=`<path d="M${650-(i%3)*14} ${130+i*12}q-4 8 0 12q4-4 0-12z" fill="#7fbde3"/>`;
    o+=`<path d="M392 312H508L494 382H406Z" fill="#c98a5f" stroke="#a96f48" stroke-width="3"/><rect x="384" y="300" width="132" height="20" rx="6" fill="#d89c71"/>`;
    const col=s.show&&!good?'#b3a36a':'#6fb27f',bend=s.show&&!good?`Q${470} ${300-stem*.7} ${500} ${300-stem*.55}`:`L450 ${300-stem}`;
    o+=`<path d="M450 300${bend}" stroke="${col}" stroke-width="7" fill="none" stroke-linecap="round">${an(s,'stroke-dasharray','0 400','400 0')}</path>`;
    if(stem>60)o+=`<path d="M450 ${300-stem*.4}q-36-10-40-32q30 2 40 32zM450 ${300-stem*.6}q36-10 40-32q-30 2-40 32z" fill="${col}"/>`;else o+=`<path d="M450 252q-22-6-24-20q18 2 24 20zM450 246q22-6 24-20q-18 2-24 20z" fill="#6fb27f"/>`;
    if(s.show&&good)o+=`<g transform="translate(450 ${300-stem})">${[0,72,144,216,288].map(a=>`<ellipse cy="-14" rx="9" ry="15" fill="#f6a5b8" transform="rotate(${a})"/>`).join('')}<circle r="10" fill="#f8c95b"/></g>`;
    return o+pill(170,250,`${n(s,s.x,'x')} h of sun`,'',220)+pill(740,250,`${n(s,s.y,'y')} cups of water`,'',240)+verdict(s,450,52,good?'Thrives!':'Wilts',good?'good':'bad')}

  function spam(s){const links=Math.round(clamp(s.x)),marks=Math.round(clamp(s.y)),isSpam=s.label===0,dest=isSpam?[740,330]:[160,330];
    let o=`<g transform="translate(160 0)"><path d="M-80 300H80V370Q80 380 70 380H-70Q-80 380 -80 370Z" fill="#dcefe3" stroke="#8bc7a2" stroke-width="4"/>${small(0,402,'Inbox')}</g><g transform="translate(740 0)"><path d="M-62 300H62L52 382H-52Z" fill="#f6e1d2" stroke="#e3a27c" stroke-width="4"/><path d="M-70 296H70" stroke="#e3a27c" stroke-width="6" stroke-linecap="round"/>${small(0,402,'Spam')}</g>`;
    let card=`<rect x="-130" y="-110" width="260" height="200" rx="14" fill="#fff" stroke="${RIM}" stroke-width="3"/><rect x="-110" y="-88" width="120" height="10" rx="5" fill="#d9cfe6"/><rect x="-110" y="-66" width="200" height="8" rx="4" fill="#ebe5f2"/>`;
    for(let i=0;i<Math.min(links,8);i++)card+=`<rect x="${-110+(i%2)*110}" y="${-44+Math.floor(i/2)*18}" width="96" height="8" rx="4" fill="#8fb4e3"/>`;
    card+=T(0,70,marks?'!'.repeat(Math.min(marks,10)):'—','film-big',' style="fill:#e06d5f"');
    o+=s.show?`<g transform="translate(${dest[0]} ${dest[1]-40}) scale(.32)">${card}</g>`:`<g transform="translate(450 180)">${live(s)?`<animateTransform attributeName="transform" type="translate" from="450 180" to="${dest[0]} ${dest[1]-40}" dur=".85s" fill="freeze"/><animateTransform attributeName="transform" type="scale" additive="sum" from="1" to=".32" dur=".85s" fill="freeze"/>`:''}${card}</g>`;
    return o+pill(450,36,`${links} links · ${marks} !!! marks`,'',290)+verdict(s,450,360,isSpam?'Spam':'Inbox',isSpam?'bad':'good')}

  function pancake(s){const x=clamp(s.x),y=clamp(s.y),perfect=s.label===0,cook=x+y,col=!s.show&&!s.running?'#f6e7bf':perfect?'#e2a54f':cook<11?'#f1d79a':'#6b4632';
    let o=`<rect x="300" y="340" width="300" height="36" rx="10" fill="#5f506e"/>`+Array.from({length:Math.max(1,Math.round(x))},(_,i)=>`<path d="M${330+i*24} 340q8-${10+x*2.4} 0-${16+x*3}q-8 ${10+x*2} 0 ${16+x*3}z" fill="#f39a5b" opacity=".9"/>`).join('');
    o+=`<path d="M592 300H760" stroke="#5f506e" stroke-width="16" stroke-linecap="round"/><ellipse cx="450" cy="300" rx="160" ry="38" fill="#4b4258"/><ellipse cx="450" cy="292" rx="146" ry="30" fill="#6b6178"/>`;
    o+=`<ellipse cx="450" cy="290" rx="112" ry="24" fill="${col}">${live(s)?`<animate attributeName="fill" from="#f6e7bf" to="${col}" dur=".85s" fill="freeze"/>`:''}</ellipse><ellipse cx="420" cy="284" rx="34" ry="7" fill="#fff" opacity=".25"/>`;
    if(s.running||s.show)o+=[400,450,500].map((cx,i)=>`<path d="M${cx} 250q-12-20 0-38q12-18 0-38" stroke="#d9cfe6" stroke-width="5" fill="none" stroke-linecap="round" opacity="${s.show&&cook>13?.9:.6}"/>`).join('');
    o+=clock(s,150,150,58,y*36,clamp(was(s,'y',0))*36)+small(150,232,'Cook time');
    o+=dial(s,760,170,52,x/10,clamp(was(s,'x',x))/10,['#f8d878','#f3b84b','#ef8a5b','#e06d5f'])+small(760,200,'Pan heat');
    return o+pill(150,282,`${n(s,s.y,'y')} min`,'',160)+pill(760,240,`Heat ${n(s,s.x,'x')}`,'',160)+verdict(s,450,60,perfect?'Perfect!':cook<11?'Too pale':'Burnt',perfect?'good':'bad')}

  function bus(s){const x=clamp(s.x),y=clamp(s.y),caught=s.label===0,stop=770,start=stop-x*54,end=s.show?(caught?stop-40:stop-150):start;
    let o=`<rect x="40" y="306" width="820" height="62" fill="#a6a2b4"/><path d="M60 337H840" stroke="#fff" stroke-width="4" stroke-dasharray="26 22"/><rect x="40" y="290" width="820" height="16" fill="#ddd6e6"/>`;
    o+=`<path d="M${stop+50} 290V150" stroke="#8a769f" stroke-width="6"/><rect x="${stop+24}" y="120" width="54" height="40" rx="8" fill="#e7836b"/>${T(stop+51,147,'BUS','film-tag')}`;
    const busX=s.show&&!caught?820:700;
    o+=`<g transform="translate(${busX} 0)">${live(s)&&!caught?'<animateTransform attributeName="transform" type="translate" from="700 0" to="820 0" dur=".85s" fill="freeze"/>':''}<rect x="-10" y="200" width="200" height="104" rx="18" fill="#f3c55a" stroke="#d9a33b" stroke-width="4"/>${[0,1,2].map(i=>`<rect x="${6+i*50}" y="216" width="40" height="36" rx="6" fill="#d7ecf6"/>`).join('')}<circle cx="34" cy="306" r="18" fill="#4b4258"/><circle cx="150" cy="306" r="18" fill="#4b4258"/></g>`;
    o+=`<g>${tf(s,'translate',`${start-(caught?stop-40:stop-150)} 0`,'0 0')}${kid(end,300,{k:.85,pose:s.running?'run':'stand',mood:s.show?(caught?'happy':'sad'):'calm'})}</g>`;
    if(!s.show&&!s.running)o+=`<path d="M${start+24} 380H${stop}" stroke="#9b81c2" stroke-width="2.5" stroke-dasharray="6 8"/>`;
    return o+pill(250,56,`${n(s,s.x,'x')} m to the stop`,'',260)+pill(250,110,`Running speed ${n(s,s.y,'y')}`,'',260)+verdict(s,560,96,caught?'Caught it!':'Missed it',caught?'good':'bad')}

  function sleep(s){const fresh=s.label===1,hours=n(s,s.x,'x');
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#efe9f6"/><rect x="560" y="60" width="220" height="150" rx="12" fill="${s.show?'#cfe6f5':'#3d3a66'}" stroke="#fff" stroke-width="8"/><path d="M670 60V210M560 135H780" stroke="#fff" stroke-width="6"/>`;
    o+=s.show?`<circle cx="612" cy="104" r="22" fill="#f8c95b"/>`:`<path d="M720 92a24 24 0 1 0 22 32a18 18 0 1 1 -22 -32z" fill="#f6eec2"/>${stars([600,640,600,750],'#f6eec2')}`;
    o+=`<rect x="170" y="250" width="360" height="72" rx="14" fill="#c9b7e3"/><rect x="160" y="210" width="26" height="140" rx="8" fill="#8a6f9f"/><rect x="514" y="250" width="26" height="100" rx="8" fill="#8a6f9f"/><rect x="194" y="228" width="80" height="34" rx="14" fill="#fff"/>`;
    o+=`<g transform="translate(236 232)"><circle r="20" fill="#e9b48f"/><path d="M-20 -4C-18 -24 18 -26 20 -4C12 -12 -8 -14 -20 -4" fill="#5b3f35"/>${s.show?(fresh?'<circle cx="-7" cy="0" r="2.4" fill="#3b2f3f"/><circle cx="7" cy="0" r="2.4" fill="#3b2f3f"/><path d="M-7 8Q0 14 7 8" stroke="#3b2f3f" stroke-width="2.2" fill="none"/>':'<path d="M-10 0h7M3 0h7" stroke="#3b2f3f" stroke-width="2.4"/><ellipse cy="10" rx="4" ry="5" fill="#3b2f3f"/>'):'<path d="M-10 0h7M3 0h7" stroke="#3b2f3f" stroke-width="2.4" stroke-linecap="round"/>'}</g><path d="M260 246H510V300Q510 312 498 312H272Q260 312 260 300Z" fill="#9f87c9"/>`;
    if(!s.show)o+=T(300,190,'z',"film-big",' opacity=".55"')+T(330,160,'Z','film-big',' opacity=".75"');
    o+=clock(s,130,110,52,hours*30,clamp(was(s,'x',s.x))*30+90);
    if(s.show)o+=`<g transform="translate(236 168)"><rect x="-34" y="-14" width="64" height="28" rx="6" fill="#fff" stroke="#8a769f" stroke-width="3"/><rect x="30" y="-6" width="6" height="12" rx="2" fill="#8a769f"/><rect x="-30" y="-10" width="${fresh?56:16}" height="20" rx="4" fill="${fresh?'#8bc7a2':'#ef8a5b'}"/></g>`;
    return o+pill(670,270,`${hours} hours of sleep`,'',260)+verdict(s,670,322,fresh?'Wakes up fresh!':'Still sleepy',fresh?'good':'bad')}

  // The beach is tappable (explorer.js maps a tap at 290 + 32·x, 380 − 32·y), so it keeps that geometry.
  function treasure(s){const ax=290+clamp(s.x)*32,ay=380-clamp(s.y)*32,beep=s.label===0;
    let o=`<rect x="280" y="22" width="340" height="40" rx="14" fill="#a9d4ec"/><path d="M280 50Q320 40 360 50T440 50T520 50T620 50V70H280Z" fill="#fff" opacity=".7"/><rect data-target="true" x="290" y="60" width="320" height="320" rx="10" fill="#f3dfb3"/>`;
    for(let i=0;i<40;i++)o+=`<circle cx="${300+(i*73)%300}" cy="${74+(i*47)%296}" r="2" fill="#e2c48e"/>`;
    o+=`<path d="M290 404H610M266 380V60" stroke="${LINE}" stroke-width="2"/>${T(450,428,'Across (m)')}${small(290,428,'0')}${small(610,428,'10')}${small(246,385,'0')}${small(246,66,'10')}${T(212,226,'Up')}`;
    o+=s.records.map(p=>{const px=290+p.x*32,py=380-p.y*32;return p.label===0?`<circle cx="${px}" cy="${py}" r="10" fill="#f2c14e" stroke="#c9952e" stroke-width="3"/>`:`<path d="M${px-7} ${py-7}l14 14m0-14l-14 14" stroke="#b9a991" stroke-width="3.5" stroke-linecap="round"/>`}).join('');
    o+=`<g transform="translate(${ax} ${ay})">${live(s)?'<animateTransform attributeName="transform" type="rotate" values="-12;12;-6;0" additive="sum" dur=".85s"/>':''}<path d="M14 -4L70 -70" stroke="#5f506e" stroke-width="6" stroke-linecap="round"/><path d="M62 -78l20 -6" stroke="#5f506e" stroke-width="10" stroke-linecap="round"/><ellipse rx="28" ry="12" fill="none" stroke="#5f506e" stroke-width="6"/></g>`;
    if(s.show&&beep)o+=`<path d="M${ax-44} ${ay-26}q-10 12 0 24M${ax-56} ${ay-34}q-16 20 0 40M${ax+44} ${ay-26}q10 12 0 24" stroke="#f0a43a" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return o+pill(752,150,`Across ${n(s,s.x,'x')} m · Up ${n(s,s.y,'y')} m`,'',272)+verdict(s,752,196,beep?'Beep!':'Silent',beep?'good':'bad')}

  function kite(s){const x=clamp(s.x),y=clamp(s.y),flies=s.label===1,size=30+y*3,hand=[214,262],sky=[640,110],grass=[560,348],k=s.show?(flies?sky:grass):[380,300];
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#e3f0f8"/>`+cloud(700,60,.7)+cloud(300,80,.55)+hill(352,'#b9dcc3');
    for(let i=0;i<Math.max(1,Math.round(x/2));i++)o+=`<path d="M${70+i*16} ${120+i*34}h${40+x*8}" stroke="#a9c7dd" stroke-width="4" stroke-linecap="round"/>`;
    o+=kid(190,380,{pose:'hold',mood:s.show?(flies?'happy':'sad'):'calm'});
    const kiteArt=`<path d="M0 ${-size}L${size*.7} 0L0 ${size*1.1}L${-size*.7} 0Z" fill="#e7836b" stroke="#b9584a" stroke-width="3"/><path d="M0 ${-size}V${size*1.1}M${-size*.7} 0H${size*.7}" stroke="#b9584a" stroke-width="2"/><path d="M0 ${size*1.1}q-14 20 0 34q14 14 0 30" stroke="#9773c3" stroke-width="3" fill="none"/>`;
    o+=`<path d="M${hand[0]} ${hand[1]}Q${(hand[0]+k[0])/2} ${Math.max(hand[1],k[1])+30} ${k[0]} ${k[1]}" stroke="#8a769f" stroke-width="2" fill="none"/>`;
    o+=`<g transform="translate(${k[0]} ${k[1]})${s.show&&!flies?' rotate(70)':''}">${live(s)?`<animateTransform attributeName="transform" type="translate" values="380 300;${flies?sky.join(' '):'470 200;'+grass.join(' ')}" dur=".85s" fill="freeze"/>`:''}${kiteArt}</g>`;
    return o+pill(160,52,`Wind ${n(s,s.x,'x')} km/h`,'',220)+pill(160,106,`Kite ${n(s,s.y,'y')} g`,'',220)+verdict(s,720,250,flies?'It flies!':'Stays down',flies?'good':'bad')}

  function bridge(s){const x=clamp(s.x),y=clamp(s.y),holds=s.label===0,thick=6+y*3,w=80+x*7,sag=s.show&&!holds?70:0,truckEnd=s.show?(holds?740:450):150;
    let o=`<path d="M40 250H250V430H58Q40 430 40 412Z" fill="#c8b39b"/><path d="M650 250H860V412Q860 430 842 430H650Z" fill="#c8b39b"/><path d="M250 400Q450 380 650 400V430H250Z" fill="#9ccbe6"/><path d="M250 250H40M650 250H860" stroke="#9ec98f" stroke-width="10"/>`;
    o+=`<path d="M250 250Q450 ${250+sag*2} 650 250V${250+thick}Q450 ${250+thick+sag*2} 250 ${250+thick}Z" fill="#b9a7cf" stroke="#8a769f" stroke-width="3">${live(s)&&!holds?`<animate attributeName="d" from="M250 250Q450 250 650 250V${250+thick}Q450 ${250+thick} 250 ${250+thick}Z" to="M250 250Q450 ${250+sag*2} 650 250V${250+thick}Q450 ${250+thick+sag*2} 250 ${250+thick}Z" dur=".85s" fill="freeze"/>`:''}</path>`;
    if(s.show&&!holds)o+=`<path d="M436 ${252+sag}l10 14-8 8 12 16" stroke="#5f506e" stroke-width="3" fill="none"/>`;
    const truck=`<rect x="${-w/2}" y="-58" width="${w*.7}" height="48" rx="8" fill="#7e9fd6"/><path d="M${w*.2} -46H${w/2-6}Q${w/2} -46 ${w/2} -40V-10H${w*.2}Z" fill="#f3c55a"/><rect x="${w*.26}" y="-40" width="${w*.16}" height="14" rx="3" fill="#d7ecf6"/><circle cx="${-w/2+16}" cy="-6" r="11" fill="#4b4258"/><circle cx="${w/2-16}" cy="-6" r="11" fill="#4b4258"/>`;
    o+=`<g transform="translate(${truckEnd} ${s.show&&!holds?250+sag:250})${s.show&&!holds?' rotate(12)':''}">${live(s)?`<animateTransform attributeName="transform" type="translate" from="150 250" to="${holds?740:450} ${holds?250:250+sag}" dur=".85s" fill="freeze"/>`:''}${truck}</g>`;
    return o+pill(450,48,`Truck ${n(s,s.x,'x')} t · Bridge ${n(s,s.y,'y')} cm thick`,'',380)+verdict(s,450,100,holds?'It holds!':'Collapses',holds?'good':'bad')}

  function fruit(s){const x=clamp(s.x),y=clamp(s.y),ripe=s.label===0,col=x<5?`hsl(${mix(95,52,x/5)} ${mix(45,78,x/5)}% ${mix(52,62,x/5)}%)`:`hsl(${mix(52,28,(x-5)/5)} ${mix(78,45,(x-5)/5)}% ${mix(62,36,(x-5)/5)}%)`,press=s.running||s.show?6+y*2.4:0;
    let o=`<path d="M300 240Q450 340 610 220Q640 206 628 196Q600 220 560 236Q450 276 330 214Q312 206 300 214Q290 226 300 240Z" fill="${col}" stroke="#8a6a3b" stroke-width="3"/><path d="M296 222l-16 -10" stroke="#6b5232" stroke-width="8" stroke-linecap="round"/><path d="M630 200l10 -6" stroke="#4b3a26" stroke-width="7" stroke-linecap="round"/>`;
    for(let i=0;i<Math.max(0,Math.round((x-5)*2));i++)o+=`<circle cx="${360+(i*47)%230}" cy="${238+(i*13)%22}" r="${3+i%3}" fill="#6b4a2a" opacity=".7"/>`;
    if(press)o+=`<ellipse cx="460" cy="${250+press*.3}" rx="${10+y*1.4}" ry="${press*.35}" fill="#000" opacity=".12"/>`;
    o+=`<g transform="translate(460 ${150+press})">${tf(s,'translate','460 140',`460 ${150+press}`)}<path d="M-16 0V-60Q-16 -70 -6 -70H6Q16 -70 16 -60V0Q16 12 0 14Q-16 12 -16 0Z" fill="#e9b48f" stroke="#c48f6c" stroke-width="3"/><path d="M-10 -2Q0 6 10 -2" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/></g>`;
    o+=`<defs>${grad('fs-ripe','#7fb35a','#8a5a34')}<linearGradient id="fs-ripe2"><stop stop-color="#7fb35a"/><stop offset=".5" stop-color="#f2d14f"/><stop offset="1" stop-color="#8a5a34"/></linearGradient></defs><rect x="300" y="330" width="320" height="16" rx="8" fill="url(#fs-ripe2)"/><path d="M${300+x*32} 324l-8 -12h16z" fill="#5f506e"/>${small(300,370,'green')}${small(620,370,'brown')}`;
    o+=`<path d="M780 330V160" stroke="#ece4f3" stroke-width="18" stroke-linecap="round"/><path d="M780 330V${330-y*17}" stroke="#c9a7e3" stroke-width="18" stroke-linecap="round"/>${small(780,362,'Softness')}`;
    return o+pill(160,170,`Colour ${n(s,s.x,'x')}`,'',200)+pill(160,226,`Softness ${n(s,s.y,'y')}`,'',200)+verdict(s,450,70,ripe?'Ripe!':'Not ripe',ripe?'good':'bad')}

  function hibernate(s){const asleep=s.label===0,deg=n(s,s.x,'x'),cold=deg<=3;
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="${cold?'#e6eef6':'#e3f0f8'}"/>`+(cold?'':sun(660,70,24,8,.2))+hill(330,cold?'#f4f7fb':'#b9dcc3');
    o+=`<path d="M170 330Q170 170 330 170Q490 170 490 330Z" fill="#9b8a7c"/><path d="M220 330Q220 230 330 230Q440 230 440 330Z" fill="#4b4258"/>`;
    if(cold)for(let i=0;i<14;i++)o+=`<circle cx="${70+(i*61)%780}" cy="${40+(i*37)%260}" r="${3+i%3}" fill="#fff">${live(s)?`<animate attributeName="cy" from="${(i*37)%260}" to="${40+(i*37)%260}" dur=".85s" fill="freeze"/>`:''}</circle>`;
    else o+=tree(600,330,.9)+tree(680,336,.7);
    const bear=(x,y,sleeping)=>`<g transform="translate(${x} ${y})"><ellipse cx="0" cy="-34" rx="58" ry="38" fill="#8a5d43"/><circle cx="${sleeping?44:30}" cy="${sleeping?-30:-78}" r="30" fill="#8a5d43"/><circle cx="${sleeping?34:16}" cy="${sleeping?-56:-104}" r="10" fill="#8a5d43"/><circle cx="${sleeping?60:44}" cy="${sleeping?-56:-104}" r="10" fill="#8a5d43"/><ellipse cx="${sleeping?58:42}" cy="${sleeping?-24:-70}" rx="13" ry="10" fill="#c49a7a"/>${sleeping?`<path d="M${36} -34h8M${52} -36h8" stroke="#3b2f3f" stroke-width="2.4"/>`:`<circle cx="22" cy="-84" r="3" fill="#3b2f3f"/><circle cx="40" cy="-84" r="3" fill="#3b2f3f"/>`}</g>`;
    o+=s.show?(asleep?bear(320,330,true)+T(400,250,'Z z','film-big',' opacity=".7"'):bear(540,340,false)):bear(330,330,false);
    o+=thermo(s,800,110,170,(deg+5)/20,(n(s,clamp(was(s,'x',s.x)),'x')+5)/20,cold?'#7fb1d9':'#e7836b')+small(800,92,'°C');
    return o+pill(800,372,`${deg} °C`,'',140)+verdict(s,560,60,asleep?'Hibernates':'Stays awake',asleep?'g0':'g1')}

  function fish(s){const x=clamp(s.x),y=clamp(s.y),thrive=s.label===0,deg=n(s,s.x,'x');
    let o=`<rect x="280" y="80" width="360" height="270" rx="18" fill="#fff" fill-opacity=".5" stroke="#b9cfdc" stroke-width="5"/><path d="M284 118Q340 108 400 118T520 118T636 118V330Q636 346 620 346H300Q284 346 284 330Z" fill="#a9d4ec"/><path d="M284 320Q380 300 460 320T636 314V330Q636 346 620 346H300Q284 346 284 330Z" fill="#ecd8a8"/><path d="M330 330q-6-40 10-70M350 330q8-30-4-60M590 330q6-36-8-64" stroke="#7fb889" stroke-width="7" fill="none" stroke-linecap="round"/>`;
    const fy=s.show&&!thrive?140:220,body=s.show&&!thrive?'#cbd3dc':'#f39a5b';
    o+=`<g transform="translate(460 ${fy})${s.show&&!thrive?' rotate(-25)':''}">${live(s)?`<animateTransform attributeName="transform" type="translate" from="420 220" to="460 ${fy}" dur=".85s" fill="freeze"/>`:''}<path d="M-40 0Q-10 -34 34 0Q-10 34 -40 0Z" fill="${body}"/><path d="M-40 0L-66 -20V20Z" fill="${body}"/><circle cx="18" cy="-6" r="5" fill="#fff"/><circle cx="19" cy="-6" r="2.5" fill="#3b2f3f"/></g>`;
    if(s.show&&thrive)o+=`<circle cx="508" cy="190" r="6" fill="#fff" opacity=".8"/><circle cx="520" cy="166" r="4" fill="#fff" opacity=".7"/><circle cx="512" cy="146" r="3" fill="#fff" opacity=".6"/>`;
    o+=thermo(s,200,110,180,x/10,clamp(was(s,'x',x))/10)+small(200,92,'°C');
    o+=`<g transform="translate(740 120)"><rect x="-24" y="-30" width="48" height="66" rx="14" fill="#fff" stroke="${RIM}" stroke-width="3"/><path d="M-24 -18Q0 -46 24 -18" fill="#c9bfd6"/>${Array.from({length:Math.round(y)},(_,i)=>`<circle cx="${-14+(i*7)%28}" cy="${50+i*6}" r="2.5" fill="#b8b0c4"/>`).join('')}</g>`;
    return o+pill(740,286,`${deg} °C water`,'',210)+pill(740,340,`Saltiness ${n(s,s.y,'y')}`,'',210)+verdict(s,460,392,thrive?'Thrives!':'Struggles',thrive?'good':'bad')}

  function afford(s){const x=clamp(s.x),y=clamp(s.y),can=s.label===0,coins=Math.round(y*1.6);
    let o=`<rect x="520" y="110" width="300" height="16" rx="6" fill="#c9a07c"/><rect x="520" y="300" width="300" height="16" rx="6" fill="#c9a07c"/><rect x="534" y="126" width="12" height="174" fill="#d8b896"/><rect x="794" y="126" width="12" height="174" fill="#d8b896"/>`;
    o+=`<g transform="translate(670 296)"><ellipse cy="-46" rx="46" ry="50" fill="#c79a6d"/><circle cy="-112" r="34" fill="#c79a6d"/><circle cx="-26" cy="-138" r="13" fill="#c79a6d"/><circle cx="26" cy="-138" r="13" fill="#c79a6d"/><ellipse cy="-100" rx="15" ry="11" fill="#e8c8a4"/><circle cx="-11" cy="-118" r="3.5" fill="#3b2f3f"/><circle cx="11" cy="-118" r="3.5" fill="#3b2f3f"/><ellipse cy="-46" rx="26" ry="30" fill="#e8c8a4"/></g>`;
    o+=`<g transform="translate(760 176) rotate(10)"><rect x="-38" y="-20" width="76" height="40" rx="8" fill="#fff" stroke="#e7836b" stroke-width="3"/>${T(0,8,'$'+n(s,s.x,'x'),'film-tag',' style="fill:#c9583e"')}</g>`;
    o+=`<path d="M150 200H290V340Q290 358 272 358H168Q150 358 150 340Z" fill="#fff" fill-opacity=".6" stroke="#b9cfdc" stroke-width="5"/><rect x="142" y="186" width="156" height="18" rx="6" fill="#c9bfd6"/>`;
    for(let i=0;i<coins;i++)o+=`<ellipse cx="${200+(i%3)*20}" cy="${346-Math.floor(i/3)*10}" rx="18" ry="6" fill="#f2c14e" stroke="#c9952e" stroke-width="2"/>`;
    if(s.running)o+=`<ellipse cx="220" cy="180" rx="18" ry="6" fill="#f2c14e" stroke="#c9952e" stroke-width="2">${an(s,'cx',220,560)}${an(s,'cy',180,290)}</ellipse>`;
    return o+pill(220,404,`Savings $${n(s,s.y,'y')}`,'',220)+pill(670,370,`Price $${n(s,s.x,'x')}`,'',200)+verdict(s,410,120,can?'Can buy it!':'Not yet',can?'good':'bad')}

  function storm(s){const x=clamp(s.x),y=clamp(s.y),stormy=s.label===0,dark=s.show&&stormy,sky=dark?'#9aa0bd':`hsl(205 ${mix(70,35,x/10)}% ${mix(90,82,x/10)}%)`;
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="${sky}">${live(s)&&stormy?`<animate attributeName="fill" from="${`hsl(205 ${mix(70,35,x/10)}% ${mix(90,82,x/10)}%)`}" to="#9aa0bd" dur=".85s" fill="freeze"/>`:''}</rect>`;
    if(!dark)o+=sun(640,80,22+y*2.4,10,.15+y*.05);
    o+=cloud(330,100,.9+x*.06,dark?'#6f6a88':`hsl(250 10% ${mix(98,82,x/10)}%)`)+cloud(520,130,.6+x*.05,dark?'#7c7896':'#fff');
    if(dark)o+=`<path d="M346 150l-26 52h22l-18 50 48-66h-24l20-36z" fill="#f8d878"/>`+Array.from({length:14},(_,i)=>`<path d="M${270+i*22} ${160+(i%3)*10}l-10 26" stroke="#7fb1d9" stroke-width="3" stroke-linecap="round"/>`).join('');
    o+=hill(350,dark?'#9fbfa8':'#b9dcc3');
    o+=dial(s,140,320,46,x/10,clamp(was(s,'x',x))/10,['#e8f3fa','#bcdcf0','#8fc6e6','#5f9fcc'])+small(140,348,'Humidity');
    o+=thermo(s,780,150,150,y/10,clamp(was(s,'y',y))/10)+small(780,132,'°C');
    return o+pill(140,398,`${n(s,s.x,'x')} % humid`,'',190)+pill(760,398,`${n(s,s.y,'y')} °C`,'',150)+verdict(s,450,56,stormy?'Storm!':'Calm day',stormy?'bad':'good')}

  function planet(s){const x=clamp(s.x),y=clamp(s.y),life=s.label===0,px=180+x*64,r=12+y*3.2,dist=n(s,s.x,'x');
    const look=!s.show?['#c9bfd6','#e5dff0']:life?['#6fb2e0','#8fd19e']:x<4.5?['#e7836b','#f3b07a']:['#d7e8f4','#f4f8fb'];
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#2f2a4f"/>${stars([90,170,260,380,470,560,650,740,820,300,700],'#8f87b8')}<path d="M40 70Q120 180 40 290" fill="none"/><circle cx="40" cy="180" r="96" fill="#ffd36b" opacity=".25"/><circle cx="40" cy="180" r="70" fill="#f8c95b"/>`;
    o+=`<path d="M${px} 40A${px-40} 140 0 0 1 ${px} 320" stroke="#5a5385" stroke-width="2" stroke-dasharray="6 8" fill="none"/>`;
    o+=`<circle cx="${px}" cy="180" r="${r}" fill="${look[0]}"/>${s.show?`<path d="M${px-r*.7} ${180-r*.2}q${r*.4} ${-r*.5} ${r*.9} ${-r*.1}q${r*.2} ${r*.5} ${-r*.3} ${r*.6}z" fill="${look[1]}"/>`:''}`;
    if(s.running)o+=`<circle r="5" fill="#fff">${along(s,`M110 180Q${(110+px)/2} 90 ${px-r-8} 180`)}</circle>`;
    return o+pill(250,392,`${dist} AU from the star`,'',250)+pill(640,392,`Size ${n(s,s.y,'y')}`,'',170)+(s.show?pill(450,290,life?'Could host life!':'Too harsh',life?'success':'miss',240):'')}

  function sunscreen(s){const x=clamp(s.x),fine=s.label===0,burnt=s.show&&!fine;
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#e3f0f8"/>`+sun(140,86,22+x*2.6,10,.15+x*.06)+hill(330,'#b9dcc3')+tree(700,338,.85);
    o+=kid(450,380,{k:1.25,cap:true,mood:s.show?(fine?'happy':'sad'):'calm',skin:burnt?'#f0a08a':'#e9b48f',cheeks:burnt})+(burnt?`<path d="M430 ${380-120}l-6 -6M470 ${380-120}l6 -6" stroke="#e06d5f" stroke-width="3"/>`:'');
    o+=dial(s,720,190,56,x/10,clamp(was(s,'x',x))/10,['#8bc7a2','#f8d878','#f3b84b','#ef8a5b','#c96aa8']);
    return o+small(720,224,'UV meter')+pill(720,272,`UV index ${n(s,s.x,'x')}`,'',200)+verdict(s,450,68,fine?'Skin is fine':'Sunburn risk!',fine?'good':'bad')}

  function skate(s){const x=clamp(s.x),y=clamp(s.y),cracks=s.label===0,thick=6+x*3.6,top=244,k=.75+y*.05;
    let o=`<path d="M40 ${top}H160L210 410H40Z" fill="#c8b39b"/><path d="M860 ${top}H740L690 410H860Z" fill="#c8b39b"/><path d="M160 ${top}H740L690 410H210Z" fill="#7fb1d9"/><path d="M160 ${top}H740L735 ${top+thick}H165Z" fill="#e6f3fb" stroke="#b9d7ea" stroke-width="2"/>`;
    o+=vruler(780,top+thick,top,[n(s,s.x,'x'),0])+small(820,top+thick/2+5,'cm');
    if(s.show&&cracks)o+=`<path d="M440 ${top}l-14 ${thick*.6}l18 6l-10 ${thick*.4}M470 ${top}l12 ${thick*.7}l-12 ${thick*.3}" stroke="#5f6f8a" stroke-width="2.5" fill="none"/>`;
    o+=`<g>${tf(s,'translate','-220 0','0 0')}${kid(455,top+(s.show&&cracks?10:0),{k,pose:'walk',shirt:'#e7836b',mood:s.show?(cracks?'sad':'happy'):'calm'})}<path d="M${425} ${top+(s.show&&cracks?10:0)}h22M${463} ${top+(s.show&&cracks?10:0)}h22" stroke="#5f506e" stroke-width="3"/></g>`;
    return o+pill(220,56,`Ice ${n(s,s.x,'x')} cm thick`,'',230)+pill(220,110,`Skater ${n(s,s.y,'y')} kg`,'',230)+verdict(s,650,90,cracks?'It cracks!':'Safe to skate',cracks?'bad':'good')}

  /* ---------- regression and patterns: the measured value is s.y ---------- */
  function walk(s){const y=clamp(s.y),px=120+y*72,from=120+clamp(was(s,'y',0))*72;
    let o=`<path d="M40 330H860" stroke="#d8cfe6" stroke-width="4" stroke-linecap="round"/>${hruler(362,120,840,[0,10,20,30,40,50,60].map(String))}${small(872,367,'m')}`;
    for(let fx=140;fx<px-20;fx+=36)o+=`<ellipse cx="${fx}" cy="${336+((fx/36)%2?4:-2)}" rx="9" ry="4" fill="#cdbfe0"/>`;
    o+=`<g>${tf(s,'translate',`${from-px} 0`,'0 0')}${kid(px,330,{pose:s.running?'walk':'stand'})}</g>`;
    o+=`<g transform="translate(170 140)"><rect x="-56" y="-60" width="112" height="120" rx="22" fill="#5f506e"/><rect x="-42" y="-44" width="84" height="56" rx="10" fill="#dff2e6"/>${T(0,-8,n(s,s.x,'x'),'film-battery-value')}${small(0,40,'steps')}</g>`;
    return o+pill(720,140,`${n(s,s.y,'y')} m`,'',200)+small(720,180,'Distance walked')}

  function bottle(s){const y=clamp(s.y),from=clamp(was(s,'y',0)),lvl=v=>352-v*24;
    let o=`<g transform="translate(250 140) rotate(${s.running?-38:-12})"><path d="M-46 -56H40V40Q40 56 24 56H-30Q-46 56 -46 40Z" fill="#fff" fill-opacity=".7" stroke="#b9cfdc" stroke-width="4"/><path d="M40 -40Q62 -36 56 -10" stroke="#b9cfdc" stroke-width="6" fill="none"/><path d="M-46 0H40V40Q40 56 24 56H-30Q-46 56 -46 40Z" fill="#a9d4ec"/></g>${small(250,232,`${n(s,s.x,'x')} ml poured`)}`;
    if(s.running)o+=`<path d="M300 150Q330 150 340 ${lvl(y)}" stroke="#8fc6e6" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>`;
    o+=`<path d="M420 120Q420 100 440 92V70H500V92Q520 100 520 120V350Q520 362 508 362H432Q420 362 420 350Z" fill="#fff" fill-opacity=".55" stroke="#b9cfdc" stroke-width="5"/><rect x="434" y="58" width="72" height="16" rx="5" fill="#8fb4e3"/>`;
    o+=`<path d="M424 ${lvl(y)}H516V350Q516 358 508 358H432Q424 358 424 350Z" fill="#8fc6e6">${an(s,'d',`M424 ${lvl(from)}H516V350Q516 358 508 358H432Q424 358 424 350Z`,`M424 ${lvl(y)}H516V350Q516 358 508 358H432Q424 358 424 350Z`)}</path>`;
    o+=vruler(600,352,112,['0','5','10','15','20'],'cm');
    return o+pill(750,220,`${n(s,s.y,'y')} cm`,'',180)+small(750,260,'Water level')}

  function plant(s){const y=clamp(s.y),from=clamp(was(s,'y',.3)),h=v=>Math.max(14,v*24),stemTop=330-h(y);
    let o=`<path d="M402 330H538L522 392H418Z" fill="#c98a5f" stroke="#a96f48" stroke-width="3"/><rect x="394" y="318" width="152" height="20" rx="6" fill="#d89c71"/>`;
    o+=`<rect x="466" y="${stemTop}" width="8" height="${h(y)}" rx="4" fill="#6fb27f">${an(s,'y',330-h(from),stemTop)}${an(s,'height',h(from),h(y))}</rect>`;
    for(let i=1;i<=Math.min(6,Math.floor(h(y)/36));i++)o+=`<path d="M470 ${330-i*34}q${i%2?-40:40}-8 ${i%2?-46:46}-30q${i%2?32:-32} 0 ${i%2?46:-46} 30z" fill="#7fbf8c"/>`;
    o+=`<path d="M470 ${stemTop}q-18-6-20-20q14 2 20 20zM470 ${stemTop}q18-6 20-20q-14 2-20 20z" fill="#86c29b"/>`;
    o+=vruler(620,330,90,['0','10','20','30'],'cm')+calendar(180,180,`Day ${n(s,s.x,'x')}`,'');
    return o+pill(770,220,`${n(s,s.y,'y')} cm`,'',170)+small(770,260,'Plant height')}

  function cool(s){const y=clamp(s.y),steam=clamp((y-2)/7,0,1);
    let o=`<path d="M370 210H530V330Q530 370 490 370H410Q370 370 370 330Z" fill="#f4eef8" stroke="#8a769f" stroke-width="4"/><path d="M530 238Q580 238 576 282Q572 318 530 318" stroke="#8a769f" stroke-width="10" fill="none"/><ellipse cx="450" cy="216" rx="76" ry="12" fill="#8a5d43"/><ellipse cx="450" cy="384" rx="120" ry="12" fill="#e5d9ed"/>`;
    o+=[410,450,490].map((cx,i)=>`<path d="M${cx} 196q-14-22 0-44q14-22 0-44" stroke="#c9bfd6" stroke-width="6" fill="none" stroke-linecap="round" opacity="${(steam*(1-i*.15)).toFixed(2)}"/>`).join('');
    o+=thermo(s,660,110,210,y/10,clamp(was(s,'y',9))/10)+small(700,116,'100')+small(700,224,'50')+small(700,322,'0')+small(660,92,'°C');
    o+=clock(s,180,180,58,s.x*36,clamp(was(s,'x',0))*36)+small(180,262,`${n(s,s.x,'x')} min`);
    return o+pill(800,220,`${n(s,s.y,'y')} °C`,'',150)+small(800,260,'Drink temperature')}

  function wheel(s){const cx=400,cy=200,r=150,a=v=>clamp(v)*Math.PI/3,pos=v=>[cx+r*Math.sin(a(v)),cy+r*Math.cos(a(v))],[px,py]=pos(s.x),from=clamp(was(s,'x',0));
    let o=`<path d="M${cx-90} 384L${cx} ${cy}L${cx+90} 384" stroke="#8a769f" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#b9a7cf" stroke-width="8"/>`;
    o+=`<g>${tf(s,'rotate',`${-from*60} ${cx} ${cy}`,`${-clamp(s.x)*60} ${cx} ${cy}`)}<g transform="rotate(${-clamp(s.x)*60} ${cx} ${cy})">${Array.from({length:8},(_,i)=>`<path d="M${cx} ${cy}L${cx+r*Math.cos(i*Math.PI/4)} ${cy+r*Math.sin(i*Math.PI/4)}" stroke="#cdbfe0" stroke-width="4"/>`).join('')}</g></g>`;
    for(let i=0;i<8;i++){const b=i*Math.PI/4+a(s.x),x=cx+r*Math.sin(b),y=cy+r*Math.cos(b);if(i)o+=`<rect x="${x-16}" y="${y-6}" width="32" height="24" rx="7" fill="#d9cfe6"/>`}
    o+=`<g transform="translate(${px} ${py})">${live(s)?`<animateMotion path="M${pos(from)[0]-px} ${pos(from)[1]-py}A${r} ${r} 0 0 ${clamp(s.x)>from?0:1} 0 0" dur=".85s" fill="freeze"/>`:''}<rect x="-20" y="-8" width="40" height="30" rx="8" fill="#f39a5b" stroke="#c9733a" stroke-width="3"/><circle cy="-2" r="7" fill="#e9b48f"/></g><circle cx="${cx}" cy="${cy}" r="14" fill="#8a769f"/>`;
    o+=vruler(640,350,50,['0','5','10'])+`<path d="M${px+22} ${py}H633" stroke="#9b81c2" stroke-width="2" stroke-dasharray="5 7"/>`;
    return o+pill(780,150,`${n(s,s.x,'x')} s`,'',150)+small(780,190,'Time on the ride')+pill(780,250,`Height ${n(s,s.y,'y')}`,'',180)}

  function shadow(s){const x=clamp(s.x),y=clamp(s.y),sx=120+x*66,sy=300-210*Math.sin(Math.PI*x/10),dir=x<5?1:-1,len=y*44,from=clamp(was(s,'x',x));
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#e3f0f8"/><path d="M120 300Q450 -120 780 300" stroke="#c9dbe8" stroke-width="2" stroke-dasharray="6 8" fill="none"/>`;
    o+=`<g>${live(s)?`<animateMotion path="M${120+from*66-sx} ${300-210*Math.sin(Math.PI*from/10)-sy}L0 0" dur=".85s" fill="freeze"/>`:''}${sun(sx,sy,24,10,.25)}</g>`+hill(340,'#b9dcc3');
    o+=`<path d="M450 334L${450+dir*len} 334" stroke="#7d7396" stroke-width="16" stroke-linecap="round" opacity=".45">${an(s,'d',`M450 334L${450+dir*clamp(was(s,'y',y))*44} 334`,`M450 334L${450+dir*len} 334`)}</path>`+tree(450,336,1);
    return o+pill(720,392,`${n(s,s.x,'x')} h`,'',150)+pill(180,392,`Shadow ${n(s,s.y,'y')} m`,'',220)}

  function rent(s){const y=clamp(s.y),spin=live(s)?`<animateTransform attributeName="transform" type="rotate" from="0" to="720" dur=".85s" additive="sum"/>`:'';
    const wheelArt=cx=>`<g transform="translate(${cx} 330)">${spin}<circle r="52" fill="none" stroke="#4b4258" stroke-width="9"/>${[0,45,90,135].map(a=>`<path d="M-48 0H48" stroke="#b9b2c4" stroke-width="2" transform="rotate(${a})"/>`).join('')}<circle r="7" fill="#4b4258"/></g>`;
    let o=wheelArt(300)+wheelArt(520)+`<path d="M300 330L380 238H480L520 330M380 238L410 330H300M410 330L480 238M372 214H404M470 220L486 196H510" stroke="#7e9fd6" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="356" y="204" width="44" height="12" rx="6" fill="#5f506e"/>`;
    o+=`<g transform="translate(720 150)"><rect x="-80" y="-80" width="160" height="210" rx="20" fill="#5f506e"/><rect x="-62" y="-60" width="124" height="70" rx="10" fill="#dff2e6"/>${T(0,-14,'$'+n(s,s.y,'y'),'film-battery-value')}${small(0,40,'Rental cost')}<rect x="-40" y="74" width="80" height="20" rx="6" fill="#8a7a9c"/></g>`;
    o+=clock(s,140,150,56,s.x*36,clamp(was(s,'x',0))*36);
    return o+pill(140,250,`${n(s,s.x,'x')} h ride`,'',170)}

  function spring(s){const y=clamp(s.y),weights=Math.round(clamp(s.x)),len=v=>70+v*20,from=clamp(was(s,'y',0)),coil=L=>{let d='M480 70';const turns=12;for(let i=1;i<=turns;i++)d+=`L${i%2?510:450} ${70+L*i/turns}`;return d+`L480 ${70+L+8}`};
    let o=`<path d="M340 54H620" stroke="#8a769f" stroke-width="12" stroke-linecap="round"/><path d="M360 54V390M600 54V390" stroke="#c9bfd6" stroke-width="8"/><path d="M330 392H630" stroke="#8a769f" stroke-width="10" stroke-linecap="round"/>`;
    o+=`<path d="${coil(len(y))}" stroke="#7e9fd6" stroke-width="5" fill="none" stroke-linejoin="round">${an(s,'d',coil(len(from)),coil(len(y)))}</path>`;
    o+=`<g transform="translate(0 ${len(y)})">${tf(s,'translate',`0 ${len(from)}`,`0 ${len(y)}`)}${Array.from({length:Math.max(weights,1)},(_,i)=>weights?`<rect x="452" y="${86+i*13}" width="56" height="12" rx="4" fill="#8a7a9c" stroke="#5f506e" stroke-width="2"/>`:'<path d="M480 78v14" stroke="#7e9fd6" stroke-width="4"/>').join('')}</g>`;
    o+=vruler(680,70+len(0),70+len(10),['0','10','20'])+small(652,118,'cm')+`<path d="M520 ${78+len(y)}H673" stroke="#9b81c2" stroke-width="2" stroke-dasharray="5 7"/>`;
    return o+pill(180,190,`${weights} weight${weights===1?'':'s'}`,'',190)+pill(800,220,`${n(s,s.y,'y')} cm`,'',150)+small(800,260,'Stretch')}

  function icecream(s){const x=clamp(s.x),y=clamp(s.y),cones=Math.round(y);
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#e3f0f8"/>`+sun(760,74,20+x*2.4,10,.12+x*.05)+hill(344,'#b9dcc3');
    o+=`<path d="M300 150Q420 70 540 150Z" fill="#f6a5b8"/><path d="M340 150Q380 112 420 96V150M500 150Q460 112 420 96" stroke="#fff" stroke-width="8" fill="none"/><path d="M420 96V230" stroke="#8a769f" stroke-width="5"/><rect x="320" y="226" width="200" height="106" rx="16" fill="#fff" stroke="${RIM}" stroke-width="4"/><rect x="320" y="226" width="200" height="26" rx="12" fill="#a9d4ec"/><circle cx="350" cy="346" r="18" fill="#4b4258"/><circle cx="490" cy="346" r="18" fill="#4b4258"/>`;
    for(let i=0;i<cones;i++)o+=`<g transform="translate(${336+(i%5)*38} ${304-Math.floor(i/5)*44})">${live(s)?`<animate attributeName="opacity" from="0" to="1" dur=".85s" begin="${(i*.06).toFixed(2)}s" fill="freeze"/>`:''}<path d="M-9 0L0 22L9 0Z" fill="#e2b37a"/><circle cy="-4" r="10" fill="${['#f6a5b8','#fbe7b5','#c4a6e6'][i%3]}"/></g>`;
    o+=thermo(s,150,120,200,x/10,clamp(was(s,'x',x))/10)+small(150,102,'°C');
    return o+pill(150,392,`${n(s,s.x,'x')} °C`,'',150)+pill(720,392,`${n(s,s.y,'y')} cones sold`,'',230)}

  function phone(s){const y=clamp(s.y),pct=Math.round(n(s,s.y,'y')),bar=v=>clamp(v)*12.6;
    let o=`<rect x="355" y="40" width="200" height="300" rx="30" fill="#5f506e"/><rect x="366" y="52" width="178" height="276" rx="22" fill="#f6fbf8"/><rect x="380" y="90" width="150" height="96" rx="10" fill="#bfe0f2"/><path d="M445 118v40l34 -20z" fill="#fff"/><circle cx="400" cy="226" r="14" fill="#d9cfe6"/><rect x="420" y="218" width="100" height="8" rx="4" fill="#e5dff0"/><rect x="420" y="232" width="70" height="8" rx="4" fill="#e5dff0"/>`;
    o+=`<rect x="386" y="262" width="138" height="44" rx="10" fill="#e8f2ed" stroke="#8ba895" stroke-width="3"/><rect x="392" y="268" width="${bar(y)}" height="32" rx="6" fill="${pct<25?'#ef8a5b':'#7fc39a'}">${an(s,'width',bar(was(s,'y',10)),bar(y))}</rect>${T(455,292,pct+'%','film-tag')}`;
    o+=clock(s,170,180,58,s.x*36,clamp(was(s,'x',0))*36)+small(170,262,`${n(s,s.x,'x')} h of videos`);
    return o+pill(740,200,`${pct}%`,'',150)+small(740,240,'Battery left')}

  function ball(s){const y=clamp(s.y),bx=v=>200+clamp(v)*56,floor=370,hy=v=>floor-28-v*28,cx=bx(s.x),cy=hy(y);
    let o=`<path d="M40 ${floor}H860" stroke="#d8cfe6" stroke-width="4" stroke-linecap="round"/>`+vruler(120,floor,floor-280,['0','50','100'],'cm');
    const pts=s.records.map(p=>[bx(p.x),hy(p.y)]);if(pts.length)o+=`<path d="M${pts.map(([x,y])=>`${x} ${y}`).join('L')}" stroke="#d6c8e8" stroke-width="2" stroke-dasharray="4 8" fill="none"/>`+pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#cdbfe0"/>`).join('');
    const prev=s.prev?[bx(s.prev.x),hy(s.prev.y)]:[cx,hy(10)];
    o+=`<g transform="translate(${cx} ${cy})">${live(s)?`<animateMotion path="M${prev[0]-cx} ${prev[1]-cy}Q${(prev[0]-cx)/2} ${floor-28-cy+40} ${(prev[0]-cx)/2} ${floor-28-cy}Q0 ${floor-28-cy} 0 0" dur=".85s" fill="freeze"/>`:''}<circle r="26" fill="#ef8a5b" stroke="#c9653a" stroke-width="3"/><path d="M-26 0H26M0 -26V26M-18 -18Q0 0 -18 18M18 -18Q0 0 18 18" stroke="#c9653a" stroke-width="2.5" fill="none"/></g><path d="M${cx+30} ${cy}H128" stroke="#9b81c2" stroke-width="2" stroke-dasharray="5 7"/>`;
    return o+pill(760,80,`Bounce ${n(s,s.x,'x')}`,'',170)+pill(760,136,`${n(s,s.y,'y')} cm high`,'',200)}

  function ramp(s){const x=clamp(s.x),y=clamp(s.y),top=360-x*24,end=300+y*62,car=`<rect x="-30" y="-24" width="60" height="18" rx="7" fill="#e7836b"/><path d="M-16 -24l8 -12h18l8 12z" fill="#e7836b"/><circle cx="-18" cy="-4" r="8" fill="#4b4258"/><circle cx="18" cy="-4" r="8" fill="#4b4258"/>`;
    let o=`<path d="M40 360H860" stroke="#d8cfe6" stroke-width="4" stroke-linecap="round"/><path d="M70 360H300L70 ${top}Z" fill="#d6c3a9" stroke="#b39a7c" stroke-width="3"/>`+vruler(54,360,120,['0','25','50'],'cm');
    o+=hruler(392,300,860,['0','50','100','150','200'])+small(870,368,'cm');
    o+=s.running&&live(s)?`<g>${along(s,`M84 ${top-2}L300 358L${end} 358`)}${car}</g>`:`<g transform="translate(${s.show?end:84} ${s.show?358:top-2})${s.show?'':` rotate(${Math.atan2(360-top,230)*180/Math.PI})`}">${car}</g>`;
    return o+pill(560,80,`Ramp ${n(s,s.x,'x')} cm high`,'',240)+pill(560,136,`Rolled ${n(s,s.y,'y')} cm`,'',240)}

  function tide(s){const y=clamp(s.y),lvl=v=>356-clamp(v)*26,x=clamp(s.x),from=clamp(was(s,'y',y));
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#e3f0f8"/>`+sun(130+x*70,100-30*Math.sin(Math.PI*x/10),20,8,.2);
    o+=`<path d="M40 300Q300 260 520 360H40Z" fill="#f3dfb3"/><path d="M40 ${lvl(y)}H860V412Q860 430 842 430H58Q40 430 40 412Z" fill="#8fc6e6" opacity=".9">${an(s,'d',`M40 ${lvl(from)}H860V412Q860 430 842 430H58Q40 430 40 412Z`,`M40 ${lvl(y)}H860V412Q860 430 842 430H58Q40 430 40 412Z`)}</path>`;
    o+=`<rect x="640" y="80" width="18" height="320" rx="4" fill="#fff" stroke="#8a769f" stroke-width="3"/>`+[0,1,2,3,4,5].map(m=>`<path d="M640 ${lvl(m*2)}h10" stroke="#8a769f" stroke-width="3"/>${small(690,lvl(m*2)+5,m)}`).join('')+small(690,62,'m');
    return o+pill(240,60,`${n(s,s.x,'x')} h`,'',150)+pill(240,116,`Water ${n(s,s.y,'y')} m`,'',200)}

  function popcorn(s){const y=clamp(s.y),popped=Math.round(y*2.6);
    let o=`<rect x="300" y="346" width="300" height="30" rx="10" fill="#5f506e"/>${[340,400,460,520].map(x=>`<path d="M${x} 346q8-20 0-30q-8 12 0 30z" fill="#f39a5b"/>`).join('')}<path d="M320 220H580V330Q580 346 564 346H336Q320 346 320 330Z" fill="#a9a3b8"/><path d="M300 228H320M580 228H600" stroke="#8a7a9c" stroke-width="12" stroke-linecap="round"/><path d="M312 214Q450 150 588 214Z" fill="#e0f0f8" fill-opacity=".7" stroke="#b9cfdc" stroke-width="4"/>`;
    for(let i=0;i<26;i++){const px=344+(i*37)%216,py=320-Math.floor(i/9)*22-(i%3)*4;o+=i<popped?`<g transform="translate(${px} ${py})">${live(s)?`<animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;0 -24;0 0" dur=".85s"/>`:''}<circle r="10" fill="#fffaf0"/><circle cx="8" cy="-5" r="7" fill="#fffaf0"/><circle cx="-7" cy="-6" r="7" fill="#fff4dc"/></g>`:`<ellipse cx="${px}" cy="${py+8}" rx="5" ry="3.5" fill="#e8b84a"/>`}
    o+=clock(s,160,170,58,s.x*36,clamp(was(s,'x',0))*36)+small(160,252,`${n(s,s.x,'x')} s`);
    return o+pill(760,200,`${n(s,s.y,'y')}% popped`,'',210)}

  function braking(s){const x=clamp(s.x),y=clamp(s.y),start=120,end=start+y*66,from=start+clamp(was(s,'y',0))*66;
    let o=`<rect x="40" y="290" width="820" height="70" fill="#a6a2b4"/><path d="M60 325H840" stroke="#fff" stroke-width="4" stroke-dasharray="26 22"/>${hruler(392,start,start+660,['0','20','40','60','80'])}${small(start+700,397,'m')}`;
    o+=`<path d="M${start} 280V362" stroke="#e7836b" stroke-width="4" stroke-dasharray="8 6"/>${small(start,272,'brakes!')}`;
    if(s.show||s.running)o+=`<path d="M${start} 348H${end-50}M${start} 312H${end-50}" stroke="#5f566f" stroke-width="5" opacity=".5">${an(s,'d',`M${start} 348H${start}M${start} 312H${start}`,`M${start} 348H${end-50}M${start} 312H${end-50}`)}</path>`;
    const carArt=`<rect x="-62" y="-36" width="124" height="30" rx="10" fill="#7e9fd6"/><path d="M-34 -36l14 -22h44l16 22z" fill="#7e9fd6"/><path d="M-24 -38l10 -14h18v14zM10 -38v-14h12l10 14z" fill="#d7ecf6"/><circle cx="-36" cy="-4" r="14" fill="#4b4258"/><circle cx="36" cy="-4" r="14" fill="#4b4258"/>`;
    o+=`<g transform="translate(${s.show||s.running?end:start} 340)">${tf(s,'translate',`${from} 340`,`${end} 340`)}${carArt}</g>`;
    o+=dial(s,170,170,56,x/10,clamp(was(s,'x',x))/10,['#8bc7a2','#f8d878','#f3b84b','#ef8a5b'])+small(170,200,'km/h');
    return o+pill(365,170,`${n(s,s.x,'x')} km/h`,'',170)+pill(700,150,`${n(s,s.y,'y')} m to stop`,'',220)}

  function savings(s){const y=clamp(s.y),coins=Math.round(y*2.2);
    let o=`<path d="M380 140H520V340Q520 362 498 362H402Q380 362 380 340Z" fill="#fff" fill-opacity=".6" stroke="#b9cfdc" stroke-width="5"/><rect x="370" y="122" width="160" height="22" rx="8" fill="#c9bfd6"/>`;
    for(let i=0;i<coins;i++)o+=`<ellipse cx="${420+(i%3)*30}" cy="${348-Math.floor(i/3)*11}" rx="22" ry="7" fill="#f2c14e" stroke="#c9952e" stroke-width="2"/>`;
    if(s.running)o+=`<ellipse cx="450" cy="60" rx="22" ry="7" fill="#f2c14e" stroke="#c9952e" stroke-width="2">${an(s,'cy',60,348-Math.floor(Math.max(0,coins-1)/3)*11)}</ellipse>`;
    o+=calendar(180,190,`Week ${n(s,s.x,'x')}`,'');
    return o+pill(740,220,`$${n(s,s.y,'y')} saved`,'',200)}

  function cricket(s){const x=clamp(s.x),y=clamp(s.y),waves=Math.max(1,Math.round(y/2));
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#2f2a4f"/>${stars([100,190,280,560,640,820,360,480],'#8f87b8')}<path d="M660 70a30 30 0 1 0 26 40a22 22 0 1 1 -26 -40z" fill="#f6eec2"/>`+hill(330,'#4d6b5c');
    for(let i=0;i<18;i++)o+=`<path d="M${70+i*44} 336q${i%2?6:-6}-30 ${i%2?-4:4}-56" stroke="#6f9c80" stroke-width="5" fill="none" stroke-linecap="round"/>`;
    o+=`<g transform="translate(420 290)"><ellipse rx="44" ry="18" fill="#7fb35a"/><circle cx="40" cy="-6" r="14" fill="#7fb35a"/><path d="M50 -16Q90 -70 120 -60M46 -18Q70 -80 106 -86" stroke="#7fb35a" stroke-width="3" fill="none"/><path d="M-20 10L-50 40M10 12L-6 44M-30 -6L-70 30" stroke="#6a9a4c" stroke-width="5" stroke-linecap="round"/><circle cx="46" cy="-10" r="3" fill="#2f2a4f"/></g>`;
    for(let i=0;i<waves;i++)o+=`<path d="M${510+i*26} ${250-i*8}q16 26 0 52" stroke="#f6eec2" stroke-width="4" fill="none" stroke-linecap="round" opacity="${(.9-i*.12).toFixed(2)}">${live(s)?`<animate attributeName="opacity" values="0;.9;.4" dur=".85s"/>`:''}</path>`;
    o+=thermo(s,790,150,150,x/10,clamp(was(s,'x',x))/10)+T(790,132,'°C','',' style="fill:#c9c2e3"');
    return o+pill(200,60,`${n(s,s.x,'x')} °C tonight`,'',220)+pill(200,116,`${n(s,s.y,'y')} chirps a minute`,'',260)}

  function bacteria(s){const y=clamp(s.y),dots=Math.min(140,Math.round(y*14)),from=Math.round(clamp(was(s,'y',0))*14);
    let o=`<circle cx="450" cy="200" r="160" fill="#f4f8fb" stroke="#b9cfdc" stroke-width="8"/><circle cx="450" cy="200" r="142" fill="#f6eac8"/>`;
    for(let i=0;i<dots;i++){const a=i*2.399,r=10+Math.sqrt(i/140)*120;o+=`<circle cx="${(450+r*Math.cos(a)).toFixed(1)}" cy="${(200+r*Math.sin(a)).toFixed(1)}" r="${4+(i%4)}" fill="${i%3?'#9fc98f':'#c3b06a'}">${live(s)&&i>=from?`<animate attributeName="r" from="0" to="${4+(i%4)}" dur=".85s" fill="freeze"/>`:''}</circle>`}
    o+=clock(s,150,150,56,s.x*36,clamp(was(s,'x',0))*36)+small(150,232,`${n(s,s.x,'x')} hours`);
    return o+pill(750,190,`${n(s,s.y,'y')} thousand`,'',220)+small(750,230,'Bacteria in the dish')}

  function throwUp(s){const y=clamp(s.y),gy=380,hy=v=>gy-110-v*23,by=hy(y),from=hy(clamp(was(s,'y',1)));
    let o=`<path d="M40 ${gy}H860" stroke="#d8cfe6" stroke-width="4" stroke-linecap="round"/>`+vruler(560,gy-110,gy-110-230,['0','5','10'],'m')+kid(330,gy,{pose:'throw',k:1.05});
    o+=`<circle cx="356" cy="${by}" r="14" fill="#f39a5b" stroke="#c9733a" stroke-width="3">${an(s,'cy',from,by)}</circle><path d="M374 ${by}H553" stroke="#9b81c2" stroke-width="2" stroke-dasharray="5 7"/>`;
    o+=`<g transform="translate(730 120)"><rect x="-70" y="-40" width="140" height="92" rx="14" fill="#5f506e"/><circle r="26" fill="#3f3550" stroke="#a598b8" stroke-width="5"/><rect x="34" y="-54" width="24" height="16" rx="4" fill="#5f506e"/>${live(s)?'<rect x="-70" y="-40" width="140" height="92" rx="14" fill="#fff"><animate attributeName="opacity" from="0" to="1" begin=".6s" dur=".25s" fill="freeze"/></rect>':''}</g>`;
    return o+pill(730,230,`${n(s,s.x,'x')} s after the throw`,'',260)+pill(730,286,`${n(s,s.y,'y')} m high`,'',180)}

  function moon(s){const y=clamp(s.y),f=y/10,day=n(s,s.x,'x'),waxing=day<15,R=110,cx=450,cy=190,rx=Math.abs(1-2*f)*R;
    const lit=`M${cx} ${cy-R}A${R} ${R} 0 0 ${waxing?1:0} ${cx} ${cy+R}A${rx} ${R} 0 0 ${(f>.5)===waxing?1:0} ${cx} ${cy-R}Z`;
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#2f2a4f"/>${stars([90,160,250,640,700,780,820,300,560],'#8f87b8')}<circle cx="${cx}" cy="${cy}" r="${R}" fill="#4a4470"/><path d="${lit}" fill="#f6eec2">${live(s)?'<animate attributeName="opacity" from=".2" to="1" dur=".85s" fill="freeze"/>':''}</path>`;
    o+=calendar(170,200,`Day ${day}`,'');
    return o+pill(720,200,`${n(s,s.y,'y')}% lit`,'',170)+small(720,240,'of the Moon')}

  function altitude(s){const x=clamp(s.x),y=clamp(s.y),pos=v=>[220+clamp(v)*23,360-clamp(v)*28],[cx,cy]=pos(x),[fx,fy]=pos(clamp(was(s,'x',0)));
    let o=`<rect x="40" y="12" width="820" height="336" rx="28" fill="#e3f0f8"/><path d="M150 380L470 60L790 380Z" fill="#a8a0be"/><path d="M410 120L470 60L530 120L500 110L470 130L440 112Z" fill="#fff"/><path d="M220 360Q300 300 260 260T340 200T400 120" stroke="#cdbfe0" stroke-width="4" stroke-dasharray="6 8" fill="none"/>`;
    o+=`<g transform="translate(${cx} ${cy})">${tf(s,'translate',`${fx} ${fy}`,`${cx} ${cy}`)}${kid(0,0,{k:.55,pose:'walk',shirt:'#e7836b'})}</g>`+vruler(110,360,80,['0','2.5','5'],'km');
    o+=thermo(s,800,120,170,y/10,clamp(was(s,'y',y))/10,y<3?'#7fb1d9':'#e7836b')+small(800,102,'°C');
    return o+pill(800,392,`${n(s,s.y,'y')} °C`,'',150)+pill(380,392,`${n(s,s.x,'x')} km up`,'',190)}

  function foot(s){const cm=n(s,s.y,'y'),feet=n(s,s.x,'x'),floor=380,px=cm*1.6,k=px/124;
    let o=`<path d="M40 ${floor}H860" stroke="#d8cfe6" stroke-width="4" stroke-linecap="round"/><rect x="560" y="${floor-320}" width="40" height="320" rx="6" fill="#fff" stroke="${RIM}" stroke-width="3"/>`+[0,50,100,150,200].map(v=>`<path d="M560 ${floor-v*1.6}h16" stroke="#8a769f" stroke-width="3"/>${small(626,floor-v*1.6+5,v)}`).join('')+small(626,floor-336,'cm');
    o+=`<g transform="translate(470 ${floor})">${live(s)?'<animate attributeName="opacity" from="0" to="1" dur=".85s" fill="freeze"/>':''}${kid(0,0,{k,mood:'happy'})}</g><path d="M${470} ${floor-px}H560" stroke="#9b81c2" stroke-width="2.5" stroke-dasharray="6 7"/>`;
    const L=feet*7;o+=`<g transform="translate(200 260)"><path d="M0 ${-L/2}C26 ${-L/2} 30 ${-L/5} 26 0C22 ${L/4} 22 ${L/2} 6 ${L/2}C-12 ${L/2} -16 ${L/4} -18 0C-20 ${-L/5} -20 ${-L/2} 0 ${-L/2}Z" fill="#f2d3bc" stroke="#c48f6c" stroke-width="3"/><path d="M50 ${-L/2}V${L/2}M44 ${-L/2}h12M44 ${L/2}h12" stroke="${LINE}" stroke-width="2.5"/></g>`;
    return o+pill(200,392,`Foot ${feet} cm`,'',180)+pill(760,200,`Height ${cm} cm`,'',210)}

  function drain(s){const y=clamp(s.y),lvl=v=>336-clamp(v)*22,from=clamp(was(s,'y',9.5));
    let o=`<path d="M230 130H690V300Q690 352 638 352H282Q230 352 230 300Z" fill="#fff" stroke="#b9cfdc" stroke-width="6"/><path d="M220 124H700" stroke="#c9bfd6" stroke-width="14" stroke-linecap="round"/><path d="M262 352l-14 30M658 352l14 30" stroke="#c9bfd6" stroke-width="10" stroke-linecap="round"/>`;
    o+=`<path d="M236 ${lvl(y)}H684V300Q684 346 638 346H282Q236 346 236 300Z" fill="#a9d4ec">${an(s,'d',`M236 ${lvl(from)}H684V300Q684 346 638 346H282Q236 346 236 300Z`,`M236 ${lvl(y)}H684V300Q684 346 638 346H282Q236 346 236 300Z`)}</path><path d="M440 340q10-16 20 0q-10 -6 -20 0" stroke="#7fb1d9" stroke-width="3" fill="none"/><path d="M450 346V380" stroke="#8a7a9c" stroke-width="3" stroke-dasharray="4 4"/>`;
    o+=vruler(660,336,116,['0','25','50'],'cm')+clock(s,120,180,56,s.x*36,clamp(was(s,'x',0))*36)+small(120,262,`${n(s,s.x,'x')} min`);
    return o+pill(800,220,`${n(s,s.y,'y')} cm deep`,'',190)}

  function lemonade(s){const x=clamp(s.x),y=clamp(s.y),spoons=Math.round(x),face=y>6.5?'M-14 6Q0 20 14 6':y>3.5?'M-12 10H12':'M-12 14Q0 2 12 14';
    let o=`<path d="M390 130H530L516 360Q514 374 500 374H420Q406 374 404 360Z" fill="#fff" fill-opacity=".6" stroke="#b9cfdc" stroke-width="5"/><path d="M396 176H524L514 356Q512 368 500 368H420Q408 368 406 356Z" fill="#f8e58a"/><circle cx="540" cy="140" r="34" fill="#f8e05a" stroke="#e3c33a" stroke-width="4"/><path d="M540 108V172M508 140H572M518 118L562 162M562 118L518 162" stroke="#f3cf3f" stroke-width="2"/><path d="M470 100L452 300" stroke="#e7836b" stroke-width="8" stroke-linecap="round"/>`;
    for(let i=0;i<spoons;i++)o+=`<g transform="translate(${130+(i%5)*34} ${190+Math.floor(i/5)*50}) rotate(-30)"><ellipse rx="14" ry="10" fill="#c9bfd6"/><ellipse cy="-2" rx="9" ry="6" fill="#fff"/><path d="M12 0H48" stroke="#c9bfd6" stroke-width="5" stroke-linecap="round"/></g>`;
    if(s.running)o+=Array.from({length:6},(_,i)=>`<circle cx="${430+i*12}" cy="120" r="3" fill="#fff" stroke="#d9cfe6">${an(s,'cy',110,200+i*6)}</circle>`).join('');
    o+=dial(s,740,180,56,y/10,clamp(was(s,'y',y))/10,['#ef8a5b','#f3b84b','#f8d878','#8bc7a2'])+small(740,210,'Taste');
    o+=`<g transform="translate(740 80)"><circle r="26" fill="#f8d878"/><circle cx="-9" cy="-6" r="3" fill="#3b2f3f"/><circle cx="9" cy="-6" r="3" fill="#3b2f3f"/><path d="${face}" stroke="#3b2f3f" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    return o+pill(210,330,`${spoons} spoon${spoons===1?'':'s'} of sugar`,'',230)+pill(740,260,`Tastiness ${n(s,s.y,'y')}/10`,'',220)}

  window.AIExplorerFilmScenes={bin,penalty,sound,camera,ice,sink,garden,spam,pancake,bus,sleep,treasure,kite,bridge,fruit,hibernate,fish,afford,storm,planet,sunscreen,skate,
    walk,bottle,plant,cool,wheel,shadow,rent,spring,icecream,phone,ball,ramp,tide,popcorn,braking,savings,cricket,bacteria,throw:throwUp,moon,altitude,foot,drain,lemonade};
})();
