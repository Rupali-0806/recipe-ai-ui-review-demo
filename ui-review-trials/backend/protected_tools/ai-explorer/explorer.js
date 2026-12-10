/* Reusable, local-only scene → data → graph → prediction engine. */
(function(){
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(n,a=0,b=10)=>Math.max(a,Math.min(b,n));
// The plot frame is 70–830 × 70–390; the data range is mapped inside it with a margin so dots, handles and the
// prediction star at the very ends of the range (0 or 10) sit fully inside the frame instead of being cut in half.
function fitRange(arr,minSpan,padFrac=.12){let lo=Math.min(...arr),hi=Math.max(...arr),span=hi-lo;if(span<minSpan){const mid=(hi+lo)/2;lo=mid-minSpan/2;hi=mid+minSpan/2;span=minSpan}const pad=span*padFrac;lo-=pad;hi+=pad;lo=Math.max(0,lo);hi=Math.min(10,hi);if(hi-lo<minSpan){if(lo<=0)hi=Math.min(10,lo+minSpan);else if(hi>=10)lo=Math.max(0,hi-minSpan)}return [lo,hi]}
// Axis ticks at round values in the axis's own units (a = [label, unit, scale, offset]), e.g. 0, 10, 20 … rather than 0, 10.7, 21.3 ….
function niceStep(span,count){const raw=span/count||1,p=Math.pow(10,Math.floor(Math.log10(raw))),m=raw/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p}
function axisTicks(min,max,a){const s=a[2]||1,o=a[3]||0,lo=min*s+o,hi=max*s+o,step=niceStep(hi-lo,5),dec=(String(+step.toPrecision(6)).split('.')[1]||'').length,out=[];for(let v=Math.ceil(lo/step-1e-9)*step;v<=hi+1e-9;v+=step)out.push({at:(v-o)/s,label:Number(v.toFixed(dec))});return out}

function waveform(size,talking){return `<svg class="ae-wave${talking?' talking':''}" width="${size}" height="${size}" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="27" fill="#efe9fb"/><clipPath id="ae-wave-clip"><circle cx="28" cy="28" r="21"/></clipPath><g clip-path="url(#ae-wave-clip)"><path class="ae-wave-path" d="M-28,28 Q-21,9 -14,28 T0,28 T14,28 T28,28 T42,28 T56,28 T70,28 T84,28" fill="none" stroke="#7050bd" stroke-width="3.5" stroke-linecap="round"/></g></svg>`}
function mount(root,options={}){
 if(!root)throw Error('AI Explorer needs a root element.');
 const configs=options.activities||window.AIExplorerActivities, E=window.AIExplorerEvaluation;
 const EMBED=!!options.embed;
 const lineX1=()=>activeDomain.xMin+(activeDomain.xMax-activeDomain.xMin)*.25,lineX2=()=>activeDomain.xMin+(activeDomain.xMax-activeDomain.xMin)*.75,lineXMid=()=>(activeDomain.xMin+activeDomain.xMax)/2;
 const key=options.storageKey||'ai-explorer-standalone-v1';let timer=null,trainTimer=null,active=true,epoch=0,undo=[],capture=null,held=false,heldFns=[];
 let progress={index:0,completed:[],sound:false},state=null,home=true;
 const q=s=>root.querySelector(s),qa=s=>root.querySelectorAll(s),cfg=()=>configs[progress.index];
 const lab=()=>cfg()?.id==='target-copy';
const widePlot={x0:70,x1:830,y0:390,y1:70,padX:24,padY:22};
const squarePlot={...widePlot,x1:390,padX:widePlot.padY};
let PLOT=widePlot;
let X,Y,invX,invY,activeDomain;
function applyDomain(d){activeDomain=d;const l=PLOT.x0+PLOT.padX,r=PLOT.x1-PLOT.padX,b=PLOT.y0-PLOT.padY,t=PLOT.y1+PLOT.padY,sx=(r-l)/(d.xMax-d.xMin),sy=(b-t)/(d.yMax-d.yMin);X=x=>l+(x-d.xMin)*sx;Y=y=>b-(y-d.yMin)*sy;invX=px=>d.xMin+(px-l)/sx;invY=py=>d.yMin+(b-py)/sy}
applyDomain({xMin:0,xMax:10,yMin:0,yMax:10});
const path=ps=>ps.map((p,i)=>`${i?'L':'M'}${X(p.x).toFixed(2)},${Y(p.y).toFixed(2)}`).join(' ');
 const focused=()=>window.AIExplorerFocused?.has(cfg()?.id);
 const pointer=window.AIExplorerFocused?.attach(root);
 function notify(type,detail={}){root.dispatchEvent(new CustomEvent('ai-explorer:'+type,{bubbles:true,detail:{activityId:cfg().id,...detail}}));}
 // Embedded, tell the host page where the student is (phase, tries, the last Check) so its guide can coach
 // along. Sent only when something the guide cares about changes, not on every animation frame.
 let lastBroadcast='';
 // Embedded, the host page's guide (Rai) teaches step by step: it can point at part of the game (`at`) and hold
 // the controls (`lock`) while it explains, so the student isn't rushed past an explanation.
 let guide={at:null,lock:false,rows:[]};
 const guideClass=()=> (lab()&&!home?' ae-lab':'')+(focused()&&!home?' ae-focused':'')+(EMBED?(guide.lock?' ae-guide-lock':'')+(guide.at?' ae-guide-at-'+guide.at:'')+(held?' ae-held':''):'');
 function applyGuide(){document.body.classList.toggle('target-lab',lab()&&!home);root.className='ae-app'+guideClass();pointer?.update(focused()&&!home,guide,held);if(focused())applyDemoGlow()}
 // Rio's demonstrations in the four focused experiments. Her sentences carry cues (lesson.ts → `canvas:view`
 // demoCue/demoSeq): while she explains fitting, the shape moves on its own and the dot or button that does it
 // glows, then it settles back where it was; before the student predicts, she works out a different example
 // (also a star) on the student's own shape.
 const DEMO_MS=2600,clone=o=>JSON.parse(JSON.stringify(o));
 let demo={seq:null,glow:[],base:null,raf:0,shade:false,step:0,hideStar:false};
 // "Meet the experiment" for every experiment without a hand-drawn film: its own picture works through two example
 // tries in step with Rio's cues (lesson.ts introBeats → `canvas:view` introRole). The tries are worked out from the
 // experiment's own rule, so the numbers Rio says are the ones on screen; nothing here is ever recorded as the learner's data.
 // Recording a data point: the student sets the sliders and lets go; once they have been still for a moment, that setting is
 // recorded as one try (the picture runs it and the table gains a row), with no button to press. Moving a slider again cancels it,
 // so a drag in progress never records. The experiments that have no sliders (they step through values) keep their button.
 let autoTimer=null;
 const autoOn=()=>{const c=cfg();return !lab()&&!!(c&&c.controls&&c.controls.length&&!c.stepThrough)};
 function scheduleRecord(){clearTimeout(autoTimer);if(!state||home||!autoOn()||!(['simulate','collect'].includes(state.phase)||tgChecking()))return;autoTimer=setTimeout(autoRecord,900)}
 function autoRecord(){autoTimer=null;if(state&&!home&&tgChecking()){if(!state.running&&!guide.lock&&!held)checkThrow();return}if(!state||home||!autoOn()||!['simulate','collect'].includes(state.phase)||state.running||state.awaitingLabel||state.walk||guide.lock||held)return;
  const c=cfg();if(state.records.length>=c.trials)return;const last=state.records.at(-1);
  // the same settings as the last try are the same data point
  if(last&&Math.abs(last.x-state.x)<.05&&(c.controls.length<2||Math.abs(last.y-state.y)<.05))return;trial(true)}
 let film={session:null,cue:'',role:'scene',rows:[],star:false,tr:[],done:false};
 function introTrials(c){const seq=c.sequence||[];if(!seq.length)return [];
  const out=(x,y)=>{if(c.measure)y=clamp(c.measure(x));return {nx:x,ny:y,label:c.truth?c.truth(x,y):null}};
  const a=out(seq[0][0],seq[0][1]),far=(t)=>Math.hypot(t.nx-a.nx,t.ny-a.ny);let b=null;
  if(c.truth){// a try with a different result: from the example sequence, else the farthest such spot on the board
   for(const [x,y] of seq.slice(1)){const t=out(x,y);if(t.label!==a.label){b=t;break}}
   if(!b)for(const x of [1,3,5,7,9])for(const y of [1,3,5,7,9]){const t=out(x,y);if(t.label!==a.label&&(!b||far(t)>far(b)))b=t}}
  else{// a measured number: the example farthest away in x, unless its result is about the same as the first (then the one that differs most)
   for(const [x,y] of seq.slice(1)){const t=out(x,y);if(!b||Math.abs(t.nx-a.nx)>Math.abs(b.nx-a.nx))b=t}
   if(b&&Math.abs(b.ny-a.ny)<1)for(const [x,y] of seq.slice(1)){const t=out(x,y);if(Math.abs(t.ny-a.ny)>Math.abs(b.ny-a.ny))b=t}}
  return b?[a,b]:[a]}
 function introInfo(){const c=cfg();return {trials:introTrials(c).map(t=>({x:format(t.nx,'x'),y:format(t.ny,'y'),label:t.label==null?null:c.labels?.[t.label]??null}))}}
 function setIntroScene(x,y,shown,running,label){state.x=x;state.y=y;state.running=running;state.last=shown?{x,y,...(label==null?{}:{label})}:null}
 function filmPanel(){const c=cfg(),cls=c.kind==='class',hasY=tableHasY(c),r=film.role,head=a=>esc(a[0])+(a[1]?` <small>(${esc(a[1])})</small>`:'');
  const titles={scene:'Meet the experiment',controls:'What we can change',trial0:'An example try',trial1:'Another example try',record:'What we will record',question:'The question',go:'Let’s find out!'};
  const rows=film.rows.map((p,i)=>`<tr><td>${i+1}</td><td>${format(p.nx,'x')}</td>${hasY?`<td>${format(p.ny,'y')}</td>`:''}${cls?`<td>${p.label===1?'◇':'●'} ${esc(c.labels[p.label]??'')}</td>`:''}</tr>`).join('');
  const nc=c.newCase,ncY=nc&&(nc.y!=null?format(nc.y,'y'):c.measure&&cls?format(c.measure(nc.x),'y'):null),star=film.star&&nc?`<tr class="ae-new-row"><td>★</td><td>${format(nc.x,'x')}</td>${hasY?`<td>${cls?(ncY??'–'):'?'}</td>`:''}${cls?'<td>?</td>':''}</tr>`:'';
  const body=r==='scene'?`<p class="ae-film-hook">${esc(c.hook||c.intro?.scenario||'')}</p>`
   :r==='controls'?`<ul class="ae-film-controls">${(c.controls||[]).map((l,i)=>{const u=(i?c.y:c.x)[1];return `<li>${esc(l)}${u?` <small>(${esc(u)})</small>`:''}</li>`}).join('')}</ul>`
   :`<div class="ae-table-wrap"><table><thead><tr><th>Try</th><th>${head(c.x)}</th>${hasY?`<th>${head(c.y)}</th>`:''}${cls?'<th>Result</th>':''}</tr></thead><tbody>${rows}${star}</tbody></table></div>`;
  return `<aside class="ae-data-panel ae-film-panel" data-role="${r}" aria-label="Example tries"><h3>${titles[r]||titles.scene} <span>not recorded</span></h3>${body}</aside>`}
 function genericIntro(){const c=cfg();if(film.session!==state.introSession){film={session:state.introSession,cue:'',role:'scene',rows:[],star:false,tr:introTrials(c),done:false};const v=c.sequence[0];setIntroScene(v[0],v[1],false,false)}
  return `<section class="ae-workspace ae-intro-generic" data-session="${state.introSession}"><div class="ae-work-head"><h2>${esc(c.title)}</h2></div><div class="ae-surface-row"><div class="ae-surface ae-film-surface">${sceneSVG()}</div>${filmPanel()}</div></section>`}
 function paintIntro(){const s=q('.ae-film-surface'),p=q('.ae-film-panel');if(s)s.innerHTML=sceneSVG();if(p)p.outerHTML=filmPanel()}
 function introCue(v){if(!state||state.phase!=='intro'||!q('.ae-intro-generic')||v.introSession!==state.introSession)return;
  if(v.introDone&&!film.done){film.done=true;root.dispatchEvent(new CustomEvent('ai-explorer:intro-finished'));return}
  if(!Number.isInteger(v.introCue))return;const k=v.introCue+':'+(v.introReplay||0);if(k===film.cue)return;film.cue=k;
  clearTimeout(timer);const c=cfg(),role=v.introRole||'scene',s0=c.sequence[0];film.role=role;
  if(role==='scene'||role==='controls'){if(role==='scene'){film.rows=[];film.star=false}setIntroScene(s0[0],s0[1],false,false)}
  else if(role==='trial0'||role==='trial1'){const i=role==='trial0'?0:1,t=film.tr[i];
   if(t){setIntroScene(t.nx,t.ny,false,true);paintIntro();later(()=>{setIntroScene(t.nx,t.ny,true,false,t.label);if(!film.rows.some(r=>r.i===i))film.rows.push({i,...t});paintIntro()},900);return}}
  else if(role==='question'||role==='go'){const n=c.newCase;if(n){setIntroScene(n.x,n.y??s0[1],false,false);film.star=true}}
  paintIntro()}
 function applyDemoGlow(){qa('[data-act],[data-handle]').forEach(el=>el.classList.toggle('ae-demo-glow',demo.glow.includes(el.dataset.act||el.dataset.handle)))}
 function refreshGraph(){const g=q('.ae-graph');if(!g)return;const s=document.createElement('div');s.innerHTML=graphSVG(true);g.innerHTML=s.firstElementChild.innerHTML;if(lab()&&state.phase==='predict'){const p=q('.lab-prediction-panel');if(p)p.outerHTML=TargetBoardCopy.predictionPanel(state,cfg(),demo.hideStar)}applyDemoGlow()}
 function endDemoMotion(){cancelAnimationFrame(demo.raf);demo.raf=0;if(demo.base){state.rule=demo.base;demo.base=null}demo.shade=false}
 function stopDemo(){endDemoMotion();demo.glow=[];demo.step=0;demo.hideStar=false}
 // Moves a copy of the rule in a loop of DEMO_MS (step gets the copy, the original and t in 0..1) for as long as
 // Rio is on that sentence; the next cue, or Rio letting go, puts the original back (endDemoMotion).
 function motion(step){if(reduced())return;demo.base=clone(state.rule);let spent=0,last=0;
  const tick=now=>{demo.raf=0;if(!demo.base||!state)return;if(held){last=0;demo.raf=requestAnimationFrame(tick);return}spent+=last?now-last:0;last=now;const r=clone(demo.base);step(r,demo.base,(spent%DEMO_MS)/DEMO_MS);state.rule=r;refreshGraph();demo.raf=requestAnimationFrame(tick)};
  demo.raf=requestAnimationFrame(tick)}
 function runDemo(cue){if(!state||home)return;endDemoMotion();demo.glow=[];const d=activeDomain,sx=d.xMax-d.xMin,sy=d.yMax-d.yMin,wave=t=>Math.sin(2*Math.PI*t);
  if(['explore','evaluate'].includes(state.phase)){switch(cue){
   case 'line-move':demo.glow=['moveline'];motion((r,b,t)=>{const k=.16*sy*wave(t);r.a=b.a+k;r.b=b.b+k});break;
   case 'line-tilt':demo.glow=['end'];motion((r,b,t)=>pivotLine(r,lineX1(),E.curveAt(b,lineX1()),lineX2(),E.curveAt(b,lineX2())+.22*sy*wave(t)));break;
   case 'sides':demo.glow=['flip'];demo.shade=!reduced();motion((r,b,t)=>{r.flip=t>.3&&t<.75?!b.flip:b.flip});break;
   case 'circle-move':demo.glow=['move'];motion((r,b,t)=>{const k=Math.sin(Math.PI*t);r.x=b.x+.14*sx*k;r.y=b.y+.1*sy*k});break;
   case 'circle-size':demo.glow=['size'];motion((r,b,t)=>{const k=1+.32*wave(t);r.rx=b.rx*k;r.ry=b.ry*k});break;
   case 'curve-bend':demo.glow=['curve-2'];motion((r,b,t)=>{r.points[2].y=b.points[2].y+.2*sy*wave(t)});break;
   case 'curve-ends':demo.glow=['curve-0','curve-4'];motion((r,b,t)=>{const k=.16*sy*wave(t);r.points[0].y=b.points[0].y+k;r.points[4].y=b.points[4].y+k});break;
   case 'shapes':demo.glow=['shape','draw'];break;
   case 'draw':demo.glow=['draw'];break;
   case 'undo-reset':demo.glow=['undo','reset'];break;
   case 'check':demo.glow=['check'];break;
  }}
  if(state.phase==='predict'&&state.demoCase){const steps={'pd-star':1,'pd-up':2,'pd-side':2,'pd-across':3,'pd-answer':4};if(cue==='pd-turn'){demo.step=0;demo.hideStar=false}else if(steps[cue]){demo.step=steps[cue];demo.hideStar=true}}
  refreshGraph()}
 if(EMBED)window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==window.parent||!focused())return;
  if(e.data?.type==='canvas:view'){const v=e.data.view||{};if(v.demoSeq!=null&&v.demoSeq!==demo.seq){demo.seq=v.demoSeq;runDemo(v.demoCue||null);if(grade())handCue(v.demoCue||null)}introCue(v)}
  // Rio has finished (or was paused): the student's star comes back and nothing glows.
  if(e.data?.type==='ai-explorer:guide'&&!e.data.lock){hideHand();endDemoMotion();demo.glow=[];if(state?.phase==='predict'){demo.step=0;demo.hideStar=false}if(state&&!home)refreshGraph()}});
 // How far a point sits from the edge of the rule (0–10 units), so the demo example is clearly on one side.
 function margin(r,p){if(r.type==='line'||r.type==='curve'){const y=E.curveAt(r,p.x);return y==null?0:Math.abs(p.y-y)}if(r.type==='circle')return Math.abs(Math.hypot((p.x-r.x)/r.rx,(p.y-r.y)/r.ry)-1)*Math.min(r.rx,r.ry);if(r.type==='zone')return Math.min(Math.abs(p.x-r.x),Math.abs(p.x-r.x-r.w),Math.abs(p.y-r.y),Math.abs(p.y-r.y-r.h));return 1}
 // A demonstration example the student never tried, away from the star they will answer, worked out with their own rule.
 function demoCase(){const c=cfg(),recs=state.records,nc=c.newCase;if(!recs.length)return null;const xs=recs.map(p=>p.x),lo=Math.min(...xs),hi=Math.max(...xs),span=Math.max(hi-lo,1),half=v=>Math.round(v*2)/2;
  // Regression: a round value away from the star, preferably one no try used (else any away from the star).
  if(c.kind!=='class'){const opts=[.5,.35,.65,.25,.75,.15,.85].map(f=>half(lo+f*span)).filter(x=>Math.abs(x-nc.x)>=.25*span&&E.curveAt(state.rule,x)!=null),x=opts.find(x=>!recs.some(p=>Math.abs(p.x-x)<.05))??opts[0],y=x==null?null:E.curveAt(state.rule,x);return y==null||!Number.isFinite(y)?null:{x,y:clamp(y)}}
  const ys=recs.map(p=>p.y),ylo=Math.min(...ys),yspan=Math.max(Math.max(...ys)-ylo,1),cx=(lo+hi)/2,cy=ylo+yspan/2;
  // The clearest spot: well away from the star and from the edge of the rule, in the emptiest part of the data.
  for(const [far,edge] of [[2.5,.8],[1.5,.4]]){let best=null;for(let i=1;i<8;i++)for(let j=1;j<8;j++){const x=half(lo+i/8*span),y=half(ylo+j/8*yspan);if(Math.hypot(x-nc.x,y-(nc.y??0))<far||margin(state.rule,{x,y})<edge)continue;const room=Math.min(...recs.map(p=>Math.hypot(p.x-x,p.y-y)))-.15*Math.hypot(x-cx,y-cy);if(!best||room>best.room)best={x,y,room}}if(best)return {x:best.x,y:best.y}}
  return null}
 const shapeNoun=r=>({line:'line',circle:'circle',zone:'square',curve:'curve',sketch:'drawing'})[r.type]||'shape';
 function demoInfo(){const c=cfg(),p=state.demoCase;if(!p||state.phase!=='predict')return null;if(c.kind!=='class')return {x:format(p.x,'x'),y:null,answer:format(p.y,'y'),shape:shapeNoun(state.rule)};const g=E.classify(state.rule,p);return {x:format(p.x,'x'),y:format(p.y,'y'),answer:c.labels[g],shape:shapeNoun(state.rule),inside:['circle','zone'].includes(state.rule.type)?g===0:null}}
 // The demo's drawing on the graph: the star, the dashed path to the answer, the shaded side and the answer chip.
 function demoOverlay(){const c=cfg(),p=state.demoCase,anim=(a,from,to)=>reduced()?'':`<animate attributeName="${a}" from="${from}" to="${to}" dur=".9s" fill="freeze"/>`;if(!p||!demo.step)return '';const px=X(p.x);let o='';
  if(c.kind!=='class'){const py=Y(p.y),bottom=PLOT.y0-8,up=demo.step>=2,chipX=PLOT.x0+64;
   if(up)o+=`<path d="M${px} ${PLOT.y0}V${py}" stroke="#d6a43c" stroke-width="2.5" stroke-dasharray="6 6" fill="none"/>`;
   if(demo.step>=3)o+=`<path d="M${px} ${py}H${PLOT.x0}" stroke="#d6a43c" stroke-width="2.5" stroke-dasharray="6 6" fill="none">${demo.step===3?anim('stroke-dashoffset',px-PLOT.x0,0):''}</path>`;
   o+=`<text x="${px}" y="${(up?py:bottom)+10}" class="ae-star ae-demo-star" text-anchor="middle">★${demo.step===2?anim('y',bottom+10,py+10):''}</text>`;
   if(demo.step>=3)o+=`<g class="ae-demo-chip${demo.step>=4?' on':''}"><rect x="${chipX-52}" y="${py-19}" width="104" height="38" rx="19"/><text x="${chipX}" y="${py+6}" text-anchor="middle">${shown(p.y,'y')}</text></g>`;
   return o}
  const py=Y(p.y),r=state.rule,g=E.classify(r,p),col=g===1?'#edaa4c':'#9773ce';
  if(demo.step>=2){let shade='';const fade=anim('fill-opacity',0,.16);
   if(r.type==='line'||r.type==='curve'){const xs=Array.from({length:41},(_,i)=>invX(PLOT.x0)+(invX(PLOT.x1)-invX(PLOT.x0))*i/40),pts=xs.map(x=>`${X(x)} ${Y(E.curveAt(r,x)??0)}`).join(' L'),above=p.y>=E.curveAt(r,p.x);shade=`<path d="M${pts} L${PLOT.x1} ${above?PLOT.y1:PLOT.y0} L${PLOT.x0} ${above?PLOT.y1:PLOT.y0}Z" fill="${col}" fill-opacity=".16">${fade}</path>`}
   if(r.type==='circle'){const e=`M${X(r.x-r.rx)} ${Y(r.y)}A${X(r.x+r.rx)-X(r.x)} ${Y(r.y)-Y(r.y+r.ry)} 0 1 0 ${X(r.x+r.rx)} ${Y(r.y)}A${X(r.x+r.rx)-X(r.x)} ${Y(r.y)-Y(r.y+r.ry)} 0 1 0 ${X(r.x-r.rx)} ${Y(r.y)}Z`;shade=`<path d="${g===0?'':`M${PLOT.x0} ${PLOT.y1}H${PLOT.x1}V${PLOT.y0}H${PLOT.x0}Z`}${e}" fill-rule="evenodd" fill="${col}" fill-opacity=".16">${fade}</path>`}
   if(r.type==='zone'){const z=`M${X(r.x)} ${Y(r.y+r.h)}H${X(r.x+r.w)}V${Y(r.y)}H${X(r.x)}Z`;shade=`<path d="${g===0?'':`M${PLOT.x0} ${PLOT.y1}H${PLOT.x1}V${PLOT.y0}H${PLOT.x0}Z`}${z}" fill-rule="evenodd" fill="${col}" fill-opacity=".16">${fade}</path>`}
   o+=shade}
  o+=`<text x="${px}" y="${py+10}" class="ae-star ae-demo-star" text-anchor="middle">★</text>`;
  // The answer sits beside the star, on whichever side has room.
  if(demo.step>=4){const w=Math.max(120,c.labels[g].length*11+56),right=px+28+w<=PLOT.x1-6,cx=right?px+28+w/2:px-28-w/2,cy=clamp(py,PLOT.y1+26,PLOT.y0-26);o+=`<g class="ae-demo-chip on"><rect x="${cx-w/2}" y="${cy-19}" width="${w}" height="38" rx="19"/><text x="${cx}" y="${cy+6}" text-anchor="middle"><tspan fill="${col}">${g===1?'◆':'●'}</tspan> ${esc(c.labels[g])}</text></g>`}
  return o}
 // While Rio shows Sides, each side of the line takes its group's colour, so the swap is visible.
 function sidesShade(){const c=cfg(),r=state.rule;if(r.type!=='line'||c.kind!=='class')return '';const xa=invX(PLOT.x0),xb=invX(PLOT.x1),ya=Y(E.curveAt(r,xa)),yb=Y(E.curveAt(r,xb)),up=r.flip?'#edaa4c':'#9773ce',down=r.flip?'#9773ce':'#edaa4c',lab=(x,y,g,col)=>`<text x="${x}" y="${y}" text-anchor="middle" class="ae-side-label" fill="${col}">${g===1?'◆':'●'} ${esc(c.labels[g])}</text>`;
  return `<path d="M${PLOT.x0} ${PLOT.y1}H${PLOT.x1}V${yb}L${PLOT.x0} ${ya}Z" fill="${up}" fill-opacity=".14"/><path d="M${PLOT.x0} ${ya}L${PLOT.x1} ${yb}V${PLOT.y0}H${PLOT.x0}Z" fill="${down}" fill-opacity=".14"/>${lab(PLOT.x0+110,PLOT.y1+34,r.flip?1:0,up)}${lab(PLOT.x1-110,PLOT.y0-22,r.flip?0:1,down)}`}
 if(EMBED)window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==window.parent||e.data?.type!=='ai-explorer:guide')return;guide={at:/^[a-z]+$/.test(e.data.at||'')?e.data.at:null,lock:!!e.data.lock,rows:Array.isArray(e.data.rows)?e.data.rows.filter(Number.isInteger):[]};applyGuide();qa('[data-record]').forEach(el=>el.classList.toggle('ae-row-hi',guide.rows.includes(Number(el.dataset.record))))});
 function broadcast(){document.body.classList.toggle('tg-grade',!home&&!!state&&!!cfg()?.grade);if(!EMBED||window.parent===window)return;const c=cfg(),st=state;const msg=home||!st?{type:'ai-explorer:state',home:true}:{type:'ai-explorer:state',home:false,id:c.id,introSession:st.introSession,phase:st.phase,tries:(st.records||[]).length,trials:c.trials,awaitingLabel:!!st.awaitingLabel,running:!!st.running,attempts:st.attempts||0,good:st.result?!!st.result.good:null,predicted:st.prediction!=null,kind:c.kind,tool:c.tool,action:c.action,xLabel:c.x[0],yLabel:c.y[0],labels:c.labels||null,controls:c.controls||[],xUnit:c.x[1]||'',yUnit:c.y[1]||'',showY:tableHasY(c),records:(st.records||[]).map(p=>({id:p.id,x:format(p.x,'x'),y:format(p.y,'y'),nx:p.x,ny:p.y,label:p.label==null?null:c.labels?.[p.label]??null})),newCase:c.newCase?{x:format(c.newCase.x,'x'),y:c.newCase.y==null?null:format(c.newCase.y,'y'),nx:c.newCase.x,ny:c.newCase.y??null}:null,guess:st.prediction==null?null:c.kind==='class'?c.labels?.[st.prediction]??null:format(st.prediction,'y'),actual:st.actual?c.kind==='class'?c.labels?.[st.actual.label]??null:format(st.actual.y,'y'):null,close:st.actual&&st.prediction!=null?(c.kind==='class'?st.actual.label===st.prediction:Math.abs(st.actual.y-st.prediction)<=(c.success||1)):null,auto:autoOn(),demo:focused()?demoInfo():null,intro:focused()&&st.phase==='intro'?introInfo():null,grade:c.grade||null,tg:c.grade?gradeInfo():null};const key=JSON.stringify({...msg,running:undefined});if(key===lastBroadcast)return;lastBroadcast=key;window.parent.postMessage(msg,location.origin)}
 function save(){if(options.persist!==false)try{localStorage.setItem(key,JSON.stringify({version:1,progress,state}))}catch{} }
 function restore(data){if(!data||data.version!==1||!Number.isInteger(data.progress?.index)||data.progress.index<0||data.progress.index>=configs.length)return false;progress={index:data.progress.index,completed:Array.isArray(data.progress.completed)?data.progress.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<configs.length):[],sound:!!data.progress.sound};const st=data.state;if(st&&['intro','simulate','collect','balance','transform','explore','evaluate','predict','reveal','complete','split','train','error','testset'].includes(st.phase)&&Array.isArray(st.records)&&st.records.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))){state=st;if(lab()&&state.labNewCase&&Number.isFinite(state.labNewCase.x)&&Number.isFinite(state.labNewCase.y))cfg().newCase={...state.labNewCase};state.running=false;state.pending=null;state.awaitingLabel=false;if(state.tg){state.tg.playing=false;state.tg.running=false}if(state.phase==='transform')state.phase='explore';state.message='';if(state.phase==='explore'&&!state.attempted)state.rule=defaultRule(cfg(),fittedDomain());}else state=null;return true}
 if(options.persist!==false)try{restore(JSON.parse(localStorage.getItem(key)))}catch{}
 function walkSteps(c){const spread=c.controls&&c.controls.length?' Try to make each one quite different from the last — spread them across low, middle and high, so your data covers everything.':'';const steps=[{text:c.intro.scenario,at:'scene'}];if(c.controls&&c.controls.length)steps.push({text:c.intro.data+spread,at:'controls'});else steps[0].text+=' '+c.intro.data;steps.push({text:c.intro.predict,at:'action'});return steps}
 function scheduleWalkAdvance(){if(!state.walk)return;later(advanceWalk,speakDuration(state.walk.steps[state.walk.step].text))}
 function advanceWalk(){if(!state.walk)return;const w=state.walk;if(w.step<w.steps.length-1){w.step++;speak(w.steps[w.step].text);save();render();scheduleWalkAdvance()}else{state.walk=null;state.message=cfg().prompt;save();render()}}
 function begin(){cancel();stopDemo();const c=cfg(),v=c.sequence[0];state={introSession:Date.now(),phase:focused()?'intro':'simulate',records:[],x:v[0],y:v[1],rule:defaultRule(c),attempted:false,result:null,prediction:null,revealed:false,attempts:0,message:c.prompt,running:false,tool:'edit',stroke:[],collapsed:false,last:null,walk:EMBED||focused()?null:{step:0,steps:walkSteps(c)}};undo=[];home=false;save();render();notify('activity-started');if(state.walk){speak(state.walk.steps[0].text);scheduleWalkAdvance()}}
 // Starting rules, placed inside the given range (the graph's fitted range once there is data).
 // On the full 0–10 range these are exactly the original defaults.
 function ruleIn(type,d,zone=[.2,.3]){d=d||{xMin:0,xMax:10,yMin:0,yMax:10};const sx=d.xMax-d.xMin,sy=d.yMax-d.yMin,X0=f=>d.xMin+f*sx,Y0=f=>d.yMin+f*sy;
 if(type==='line'){const m=(.2*sy)/sx,a=Y0(.4)-m*d.xMin;return {type:'line',a,b:a+m*10,flip:false}}
 if(type==='threshold')return {type:'threshold',cut:X0(.3)};
 if(type==='zone')return {type:'zone',x:X0(zone[0]),y:Y0(zone[0]),w:zone[1]*sx,h:zone[1]*sy};
 if(type==='circle')return {type:'circle',x:X0(.4),y:Y0(.4),rx:.18*sx,ry:.18*sy};
 return {type:'curve',points:[[0,.7],[.25,.4],[.5,.3],[.75,.4],[1,.7]].map(([fx,fy])=>({x:X0(fx),y:Y0(fy)}))}}
 function defaultRule(c,d){const t=['line','trend'].includes(c.tool)?'line':c.tool==='closed'?'circle':['threshold','zone'].includes(c.tool)?c.tool:'curve';return ruleIn(t,d)}
 function fittedDomain(){return computeDomain(cfg().tool==='threshold',false)}
 function cancel(){pointer?.clearReward();epoch++;clearTimeout(timer);timer=null;clearTimeout(trainTimer);trainTimer=null;if(state?.tg)state.tg.playing=false;clearTimeout(autoTimer);autoTimer=null;if(state)state.running=false;}
 // While the lesson canvas is paused (hold), anything due waits and runs when it resumes.
 function later(fn,ms,real=false){const e=epoch;timer=setTimeout(()=>{if(!active||e!==epoch)return;if(held)heldFns.push({fn,e});else fn()},!real&&reduced()?Math.min(ms,150):ms)}
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 function speakDuration(text){const words=String(text).split(/\s+/).filter(Boolean).length;return Math.min(7000,Math.max(1200,words*480+600))}
 function renderWave(){qa('.ae-wave').forEach(el=>el.classList.toggle('talking',!!state.narrating))}
 function setNarrating(ms){state.narrating=true;renderWave();later(()=>{state.narrating=false;renderWave()},ms)}
 function speak(text){if(EMBED||focused())return;setNarrating(speakDuration(text));if(!progress.sound||!('speechSynthesis'in window))return;let voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('en'));if(!voice)return;speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(text);u.voice=voice;u.rate=.95;speechSynthesis.speak(u)}
 // Standalone, messages show in the helper bubble. Embedded there is no bubble (Rio narrates), so a message the student needs
 // right now (e.g. "Draw from edge to edge." after Check) shows as a short notice instead of nothing happening.
 function toast(text){let t=q('.ae-toast');if(!t){t=document.createElement('div');t.className='ae-toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');root.append(t)}t.textContent=text;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),4500)}
 function say(text){state.message=text;const el=q('.ae-bubble');if(el)el.textContent=text;else if(EMBED)toast(text);speak(text)}
 function format(n,axis){const a=axis==='x'?cfg().x:cfg().y;return Number((n*a[2]+(a[3]||0)).toFixed(1))}
 function shown(n,axis){let a=axis==='x'?cfg().x:cfg().y;return format(n,axis)+(a[1]?' '+a[1]:'')}
 const button=(text,act,cls='',disabled=false)=>`<button type="button" class="${cls}" data-act="${act}" ${act==='sound'?'aria-label="Toggle local narration"':act==='restart'?'aria-label="Reset all progress"':''} ${disabled?'disabled':''}>${text}</button>`;
 function render(){if(!active)return;if(grade())measureBox();queueMicrotask(broadcast);root.className='ae-app'+guideClass();root.innerHTML=`<div class="ae-top"><button class="ae-brand" data-act="home"><span>${ICON.brand}</span> AI Explorer</button>${!home&&state&&!EMBED?`<span class="ae-concept-pill ${cfg().concept}">${esc(cfg().conceptLabel)}</span>`:''}<div class="ae-top-actions">${EMBED?'':button(progress.sound?ICON.soundOn:ICON.soundOff,'sound','ae-icon')}${button(ICON.reset,'restart','ae-icon')}</div></div>${home?homeScreen():activityScreen()}`;bindGraph();watchBox();applyGuide();if(state&&state.phase==='transform')morph();}
 function dots(){return `<div class="ae-progress" aria-label="${progress.completed.length} of ${configs.length} explored">${configs.map((_,i)=>`<i class="${progress.completed.includes(i)?'done':''}"></i>`).join('')}</div>`}
 const SVG_A='viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ae-svg"';
const ICON={
 brand:`<svg ${SVG_A}><circle cx="6" cy="7" r="2.4"/><circle cx="18" cy="7" r="2.4"/><circle cx="12" cy="17.5" r="2.4"/><path d="M8.3 7h7.4M7.2 9.1l3.6 6.3M16.8 9.1l-3.6 6.3"/></svg>`,
 soundOn:`<svg ${SVG_A}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>`,
 soundOff:`<svg ${SVG_A}><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>`,
 classify:`<svg ${SVG_A}><circle cx="7" cy="8" r="2"/><circle cx="5.5" cy="15" r="2"/><circle cx="17" cy="9" r="2"/><circle cx="18.5" cy="16" r="2"/><path d="M12 3v18" stroke-dasharray="2 3"/></svg>`,
 regress:`<svg ${SVG_A}><path d="M3 20h18"/><path d="M4 17 20 6"/><circle cx="7" cy="13" r="1.4"/><circle cx="12" cy="11.5" r="1.4"/><circle cx="16" cy="7" r="1.4"/></svg>`,
 target:`<svg ${SVG_A}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>`,
 check:`<svg ${SVG_A}><path d="M20 6 9 17l-5-5"/></svg>`,
 pencil:`<svg ${SVG_A}><path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/></svg>`,
 undo:`<svg ${SVG_A}><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>`,
 reset:`<svg ${SVG_A}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
 replay:`<svg ${SVG_A}><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>`,
 swap:`<svg ${SVG_A}><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>`,
 sparkle:`<svg ${SVG_A}><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>`,
 trophy:`<svg ${SVG_A}><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>`,
 arrow:`<svg ${SVG_A}><path d="M5 12h14M13 6l6 6-6 6"/></svg>`
};
const CONCEPT_ICON={classify:ICON.classify,regress:ICON.regress};
 function moduleCard(c,i){const done=progress.completed.includes(i);return `<button type="button" class="ae-card" data-act="select" data-index="${i}" aria-label="${esc(c.title)}${done?' — completed':''}"><span class="ae-card-icon">${c.icon}</span><span class="ae-card-title">${esc(c.title)}</span><span class="ae-card-hook">${esc(c.hook)}</span><span class="ae-card-tag ${c.concept}">${CONCEPT_ICON[c.concept]} ${esc(c.conceptLabel)}</span><span class="ae-card-kind ${c.concept}" title="${c.concept==='classify'?'Classification':'Regression'}" aria-hidden="true">${c.concept==='classify'?'C':'R'}</span>${done?`<span class="ae-card-done" aria-hidden="true">${ICON.check}</span>`:''}</button>`}
 function homeScreen(){return `<section class="ae-home"><div class="ae-home-visual" aria-hidden="true"><span>${ICON.target}</span><span class="ae-arrow">${ICON.arrow}</span><span>● ◇ ●</span><span class="ae-arrow">${ICON.arrow}</span><span>${ICON.regress}</span></div><h1>Try • Tweak • Test</h1><p class="ae-home-sub">Pick any experiment below. Try it, look at the data, then make a prediction.</p><div class="ae-modules">${configs.map(moduleCard).join('')}</div>${dots()}<div class="ae-home-pip" aria-hidden="true">${waveform(56,false)}</div></section>`}
 function pip(){if(EMBED)return '';return `<div class="ae-pip ${state.collapsed?'collapsed':''}"><div class="ae-bubble" role="status" aria-live="polite">${esc(state.message||cfg().edit)}</div><button data-act="pip" aria-label="Toggle Pip’s hint" title="Toggle hint">${waveform(36,!!state.narrating)}</button></div>`}
 function activityScreen(){if(lab()&&state.phase==='balance')return TargetBoardCopy.balance(state.records);if(focused()&&state.phase==='intro')return window.AIExplorerFocused.bespoke(cfg().id)?window.AIExplorerFocused.intro(cfg(),state.introSession):genericIntro();const phase=state.phase,scene=['simulate','collect'].includes(phase),c=cfg(),editPhase=['explore','evaluate'].includes(phase)||(focused()&&phase==='transform'),walking=!!state.walk;
 const below=tgChecking()?checkControls():scene?sceneControls():phase==='reveal'?revealControls():phase==='predict'?graphControls():'';
 const gradeStage=gradeTitle(phase),checking=tgChecking();
 return `<section class="ae-workspace${walking?' ae-walking ae-walk-at-'+state.walk.steps[state.walk.step].at:''}"><div class="ae-work-head"><button type="button" class="ae-back" data-act="home">← All experiments</button><h2 class="ae-fade-key" data-key="${phase}">${lab()?TargetBoardCopy.title(phase):gradeStage?gradeStage:scene?esc(c.title):phase==='predict'?'What happens next?':phase==='reveal'?'Let’s see!':phase==='complete'?'Discovered!':phase==='transform'?'Watch your tries…':esc(c.edit)}</h2></div>${phase==='complete'?completeScreen():`<div class="ae-surface-row"><div class="ae-surface ae-fade-key" data-key="${phase}">${checking?checkScene():scene?sceneSVG():phase==='reveal'?sceneSVG(true):graphSVG()}${lab()&&!['predict','reveal'].includes(phase)?TargetBoardCopy.recordStrip(state):''}</div>${gradeStage?gradePanel():editPhase?sidePanel(c):(scene||phase==='predict'||phase==='reveal')?dataPanel(c):''}</div>${below}`}${walking?walkOverlay():pip()}</section>`}
 // Every try as a row of a data table: the inputs, then what we found out (the measured number, or the group).
function tableHasY(c){return !(c.kind==='class'&&(c.controls||[]).length<2&&!c.measure)}
function dataPanel(c){if(lab()&&['predict','reveal'].includes(state.phase))return TargetBoardCopy.predictionPanel(state,c,demo.hideStar);const hasY=tableHasY(c),cls=c.kind==='class',head=a=>esc(a[0])+(a[1]?` <small>(${esc(a[1])})</small>`:''),phase=state.phase,newRow=['predict','reveal'].includes(phase)&&c.newCase,nc=c.newCase,shownNow=phase==='reveal'&&!state.running&&state.actual,ncY=nc&&(nc.y!=null?format(nc.y,'y'):c.measure&&cls?format(c.measure(nc.x),'y'):null);
 const rows=state.records.map(p=>`<tr data-record="${p.id}" class="${cls&&p.label===1?'other':''}${guide.rows.includes(p.id)||(lab()&&state.labSelected===p.id)?' ae-row-hi':''}"><td>${p.id}</td><td>${format(p.x,'x')}</td>${hasY?`<td>${format(p.y,'y')}</td>`:''}${cls?`<td>${p.label===1?'◇':'●'} ${esc(c.labels[p.label]??'')}</td>`:''}</tr>`).join('');
 const extra=newRow?`<tr class="ae-new-row"><td>★</td><td>${format(nc.x,'x')}</td>${hasY?`<td>${cls?(ncY??'–'):shownNow?format(state.actual.y,'y'):'?'}</td>`:''}${cls?`<td>${shownNow?esc(c.labels[state.actual.label]):'?'}</td>`:''}</tr>`:'';
 return `<aside class="ae-data-panel" aria-label="Your data"><h3>${lab()?'Our observations':'Your data'} <span>${state.records.length} data point${state.records.length===1?'':'s'}</span></h3>${lab()?TargetBoardCopy.summary(state.records):''}<div class="ae-table-wrap"><table><thead><tr><th>Try</th><th>${head(c.x)}</th>${hasY?`<th>${head(c.y)}</th>`:''}${cls?'<th>Result</th>':''}</tr></thead><tbody>${rows}${extra}</tbody></table>${state.records.length?'':'<p class="ae-table-empty">Your data points will appear here, one row for each try.</p>'}</div></aside>`}
 function sidePanel(c){const showShapes=c.kind==='class'&&c.tool!=='threshold'&&c.tool!=='curve';return `<div class="ae-side-panel">${showShapes?shapePalette(c):''}${graphControls()}${grade()?gradeEquation():''}${lab()?TargetBoardCopy.evidence(state.records,state.result?.matches):''}</div>`}
 function walkOverlay(){const w=state.walk,s=w.steps[w.step];return `<div class="ae-walk-bubble">${waveform(40,!!state.narrating)}<div><div class="ae-walk-dots">${w.steps.map((_,i)=>`<i class="${i===w.step?'on':''}"></i>`).join('')}</div><p>${esc(s.text)}</p></div></div>`}
 function shapeDefault(type){return ruleIn(type,fittedDomain(),[.3,.4])}
 function equationText(r,c){const xx=v=>v*c.x[2]+(c.x[3]||0),yy=v=>v*c.y[2]+(c.y[3]||0),n=v=>Math.round(v*100)/100;
 if(r.type==='line'){const x0=xx(0),x1=xx(10),y0=yy(r.a),y1=yy(r.b),m=(y1-y0)/(x1-x0),b=y0-m*x0;return `y = ${n(m)}x ${b<0?'− '+n(-b):'+ '+n(b)}`}
 if(r.type==='zone')return `${n(xx(r.x))} ≤ x ≤ ${n(xx(r.x+r.w))} and ${n(yy(r.y))} ≤ y ≤ ${n(yy(r.y+r.h))}`;
 if(r.type==='circle'){const cx=n(xx(r.x)),cy=n(yy(r.y)),rx=n(Math.abs(r.rx*c.x[2])),ry=n(Math.abs(r.ry*c.y[2]));return `((x − ${cx}) / ${rx})² + ((y − ${cy}) / ${ry})² ≤ 1`}
 return null}
 function shapePalette(c){const opts=c.kind==='class'?[['line','▬','Line'],['circle','◯','Circle'],['zone','▭','Square']]:[['line','▬','Line']];const eq=lab()?null:equationText(state.rule,c);return `<div class="ae-shape-palette" role="group" aria-label="Choose a shape">${opts.map(([type,icon,label])=>`<button type="button" class="ae-shape-btn ${state.rule.type===type?'selected':''}" data-act="shape" data-shape="${type}"><span class="ae-shape-icon">${icon}</span>${label}</button>`).join('')}${eq?`<div class="ae-equation-box">${esc(eq)}</div>`:''}</div>`}
 function updateEquationBox(){const g=q('.tg-eq');if(g)g.outerHTML=gradeEquation();const el=q('.ae-equation-box');if(!el)return;const t=equationText(state.rule,cfg());if(t)el.textContent=t}
 // Target board · Grade 6–10: the boundary's equation, typeset as maths (MathML), large, under Check. It follows the
 // shape live while it is moved; x is Across and y is Up.
 function gradeEquation(){if(!['explore','evaluate'].includes(state.phase))return '';const r=state.rule,c=cfg(),n=v=>String(Math.round(v*10)/10),mn=v=>`<mn>${n(v)}</mn>`,mi=v=>`<mi>${v}</mi>`,mo=v=>`<mo>${v}</mo>`,
   sq=inner=>`<msup><mrow>${inner}</mrow><mn>2</mn></msup>`,less=(v,a)=>Math.round(a*10)?mo('(')+mi(v)+mo('−')+mn(a)+mo(')'):mi(v),name=a=>esc(a[0])+(a[1]?' ('+esc(a[1])+')':'');
  let eq='',points=['<b>x</b> is '+name(c.x),'<b>y</b> is '+name(c.y)];
  if(r.type==='circle'){const round=Math.abs(r.rx-r.ry)<.05;
   eq=round?sq(less('x',r.x))+mo('+')+sq(less('y',r.y))+mo('=')+sq(mn(r.rx))
    :'<mfrac>'+sq(less('x',r.x))+sq(mn(r.rx))+'</mfrac>'+mo('+')+'<mfrac>'+sq(less('y',r.y))+sq(mn(r.ry))+'</mfrac>'+mo('=')+'<mn>1</mn>';
   points.push('Centre: ('+n(r.x)+', '+n(r.y)+')');if(round)points.push('Radius: '+n(r.rx)+', every point of the circle is this far from its centre')}
  else if(r.type==='line'){const e=lineEq(r),uy=c.y[1]?' '+c.y[1]:'';eq=mi('y')+mo('=')+(Math.abs(e.m)<.05?'':mn(e.m)+mi('x')+mo(e.c<0?'−':'+'))+mn(Math.abs(e.c));
   const per=c.x[1]?'1 '+c.x[1]+' more '+c.x[0].toLowerCase():'1 more '+c.x[0].toLowerCase().replace(/s$/,'');points.push('Slope: '+n(e.m)+', y changes by '+n(e.m)+uy+' for every '+per);points.push('Where it crosses the y-axis: '+n(e.c)+uy)}
  else if(r.type==='zone')eq=mn(r.x)+mo('≤')+mi('x')+mo('≤')+mn(r.x+r.w)+mo(',')+'<mspace width="1em"/>'+mn(r.y)+mo('≤')+mi('y')+mo('≤')+mn(r.y+r.h);
  else return '';
  return `<div class="tg-eq" aria-live="polite"><math display="block"><mrow>${eq}</mrow></math><ul>${points.map(x=>'<li>'+x+'</li>').join('')}</ul></div>`}
 function condenseCurve(){if(state.rule.type!=='curve'||state.rule.points.length<=9)return;const previous=state.rule.points,n=cfg().curvePoints||(cfg().id==='wheel'?9:5);state.rule.points=Array.from({length:n},(_,i)=>{const x0=previous[0].x,x1=previous.at(-1).x,x=x0+i*(x1-x0)/(n-1);return {x,y:E.curveAt({type:'curve',points:previous},x)??5}})}
 function curvedPath(points){return E.segments(points).map((s,i)=>`${i?'':`M${X(s.x)},${Y(s.a)}`}C${X(s.x+s.h/3)},${Y(s.a+s.b/3)} ${X(s.x+2*s.h/3)},${Y(s.a+2*s.b/3+s.c/3)} ${X(s.x+s.h)},${Y(s.a+s.b+s.c+s.d)}`).join(' ')}
 function controlsSlider(axis,label){return `<label>${label}<input type="range" min="0" max="10" step=".1" data-control="${axis}" value="${state[axis]}" ${state.running||state.awaitingLabel||state.walk?'disabled':''}><output>${shown(state[axis],axis)}</output></label>`}
 function sceneControls(){let c=cfg(),count=state.records.length;return `<div class="ae-tools ae-scene-tools">${c.controls.map((label,i)=>controlsSlider(i?'y':'x',label)).join('')}${state.awaitingLabel?c.labels.map((label,i)=>`<button data-observation="${i}">${i?'◇':'●'} ${label}</button>`).join(''):button(c.action,'trial','ae-primary',state.running||!!state.walk)}${grade()&&count<c.trials?'':button(lab()?'Review class balance →':'See my data →','transform','',count<c.trials||state.running||state.awaitingLabel||!!state.walk)}${autoOn()&&state.records.length<c.trials?'<span class="ae-auto-hint">Let go of a slider to record a data point</span>':''}<span class="ae-trial-count">${count} / ${c.trials} tries</span></div>`}
 function sceneSVG(reveal=false){const c=cfg(),record=reveal?state.actual:state.last,x=reveal?state.actual.x:record&&!state.running?record.x:state.x,y=reveal?state.actual.y:record&&!state.running?record.y:c.measure?c.measure(x):state.y,label=reveal?record.label:record?record.label:c.truth?c.truth(x,y):null;let content='',posX=110+x*65,posY=330-y*25;
 const emoji=(t,px,py,size=65,cls='')=>`<text class="${cls}" x="${px}" y="${py}" font-size="${size}" text-anchor="middle">${t}</text>`;
 // The app's own illustrations (../shared/sprites.js), drawn where the text would be.
 const sprite=(n,px,py,size=65,cls='')=>`<text class="${cls}" data-sprite="${n}" x="${px}" y="${py}" font-size="${size}" text-anchor="middle">·</text>`;
 if(window.Sprites)Sprites.setKid(c.id);
 const known=!!record&&!state.running;
 const base='<path d="M75 340H830" stroke="#d9d3e8" stroke-width="3"/>';
 // A bin on the floor: a throw that suits the distance lands in it; too weak falls short of it, too strong flies past it.
 if(c.id==='bin'){const manX=130,launchX=manX+45,binX=260+clamp(x,0,10)*50,hit=label!=null?label===0:c.truth(x,y)===0,reach=(y-2.75)/.6,over=!hit&&reach>x,landX=hit?binX:over?Math.min(875,Math.max(binX+70,260+reach*50)):Math.max(210,Math.min(binX-70,260+reach*50)),landY=hit?282:326,peakY=Math.max(60,190-Math.abs(landX-launchX)*.2),arcD=`M${launchX} 250Q${(launchX+landX)/2} ${peakY} ${landX} ${landY}`,preview=!record&&!reveal&&!state.running;
 content=base+sprite(state.running?'kid:throw:calm':known?(hit?'kid:cheer:happy':'kid:stand:sad'):'kid:stand:calm',manX,325,90)+emoji('🗑️',binX,330,105)+`<path d="${arcD}" fill="none" stroke="#d9ceef" stroke-width="3" stroke-dasharray="8 9"/>`+(state.running&&!reduced()?`<text x="0" y="0" font-size="36" text-anchor="middle">⚪<animateMotion dur=".95s" fill="freeze" path="${arcD}"/></text>`:emoji('⚪',preview?launchX:landX,preview?250:landY,36))+`<text x="${manX}" y="365">${shown(y,'y')} throw</text><text x="${binX}" y="365">${shown(x,'x')} away</text>`}
 if(c.id==='penalty'){const kickX=470,kickY=330,keeperX=350,goalX=350+clamp(y,0,10)*35,peakY=130+clamp(x,0,10)*13,isGoal=label===1,preview=!record&&!reveal&&!state.running,depthY=preview?110:(isGoal?105:165),arcD=`M${kickX} ${kickY}Q${(kickX+goalX)/2} ${peakY} ${goalX} ${depthY}`,diveX=preview?keeperX:isGoal?keeperX+Math.max(-50,Math.min(60,(goalX-keeperX)*.35))-(goalX-keeperX<70?55:0):goalX,diveY=isGoal||preview?175:depthY+45;
 const dive=preview?'keeper:ready':goalX>=keeperX?'keeper:diveR':'keeper:diveL';
 content=`<rect x="300" y="80" width="430" height="110" fill="none" stroke="#c9c4d6" stroke-width="6"/><path d="M300 80V190M730 80V190" stroke="#c9c4d6" stroke-width="6"/>`+base+sprite(state.running?'kid:kick:calm':known?(isGoal?'kid:cheer:happy':'kid:stand:sad'):'kid:stand:calm',kickX-38,340,85)+(state.running&&!reduced()?`<text data-sprite="${dive}" x="${keeperX}" y="175" font-size="70" text-anchor="middle">·<animate attributeName="x" from="${keeperX}" to="${diveX}" dur=".8s" fill="freeze"/><animate attributeName="y" from="175" to="${diveY}" dur=".8s" fill="freeze"/></text>`:sprite(dive,diveX,diveY,70))+`<path d="${arcD}" fill="none" stroke="#d9ceef" stroke-width="3" stroke-dasharray="8 9"/>`+(state.running&&!reduced()?`<text x="0" y="0" font-size="34" text-anchor="middle">⚽<animateMotion dur=".8s" fill="freeze" path="${arcD}"/></text>`:emoji('⚽',preview?kickX:goalX,preview?kickY:depthY,34))+`<text x="450" y="400">Power ${shown(x,'x')} · Aim ${shown(y,'y')}</text>`}
 if(c.id==='sound'){let bars=x<=5?Math.max(1,Math.ceil(5-x)):0;content=base+emoji('🔊',150,320,85)+emoji('🧍',300+x*42,320,85)+Array.from({length:5},(_,i)=>`<rect x="${340+i*42}" y="${190-i*16}" width="25" height="${30+i*16}" rx="7" fill="${i<bars?'#9b79dc':'#eeebf4'}"/>`).join('')+`<text x="450" y="370">${shown(x,'x')}</text>`}
 if(c.id==='camera'){/* The photo is clear when exposure balances the room light (dark room → more exposure); otherwise too dark or washed out. */const bal=x+y-10,off=Math.max(0,Math.abs(bal)-2),clear=label!=null?label===0:off===0,filter=clear?`brightness(${1+bal*.04})`:`brightness(${bal<0?Math.max(.22,.62+bal*.05):1.3+bal*.07}) blur(${1.6+off*.9}px) saturate(${bal<0?.6:1.4})`;content=`<rect x="235" y="65" width="430" height="280" rx="28" fill="#f2edf9" stroke="#706280" stroke-width="10"/><g style="filter:${filter}"><rect x="250" y="80" width="400" height="250" rx="20" fill="#b7dcd4"/>${emoji('🪴',450,290,145)}</g><circle cx="450" cy="355" r="12" fill="#857591"/>`}
 if(c.id==='target'){let aimX=290+clamp(x,0,10)*32,aimY=380-clamp(y,0,10)*32;content=`<circle cx="450" cy="220" r="160" fill="#f7efe9"/><circle cx="450" cy="220" r="80" fill="#ffc478"/><circle cx="450" cy="220" r="53" fill="#f5ead8"/><circle cx="450" cy="220" r="26" fill="#aa7dd7"/><rect data-target="true" x="290" y="60" width="320" height="320" fill="transparent"/>${state.records.map(p=>`<text x="${290+p.x*32}" y="${380-p.y*32}" font-size="24" text-anchor="middle">${p.label===0?'●':'◇'}</text>`).join('')}`;if(!state.running&&!reveal&&['simulate','collect'].includes(state.phase))content+=`<g class="ae-aim"><line x1="${aimX-16}" y1="${aimY}" x2="${aimX+16}" y2="${aimY}"/><line x1="${aimX}" y1="${aimY-16}" x2="${aimX}" y2="${aimY+16}"/><circle cx="${aimX}" cy="${aimY}" r="8"/></g>`;if(reveal)content+=emoji('★',290+x*32,380-y*32,40,'ae-star');}
 if(c.id==='walk'){content=base+`<path d="M110 340H${150+x*60}" stroke="#b695e6" stroke-width="12" stroke-linecap="round"/>`+(state.running?`<text x="150" y="320" font-size="80">🚶<animate attributeName="x" from="150" to="${150+x*60}" dur=".85s" fill="freeze"/></text>`:emoji('🚶',150+x*60,320,80))+`<text x="450" y="120">${shown(x,'x')} steps → ${shown(y,'y')}</text>`}
 if(c.id==='bottle'){content=`<path d="M345 70V325Q345 345 365 345H535Q555 345 555 325V70" fill="#f8fcff" stroke="#b0b5c4" stroke-width="8"/><rect x="350" y="${338-y*25}" width="200" height="${y*25}" fill="#7cc9ed" class="ae-water">${state.running?`<animate attributeName="y" from="${338-(c.measure(Math.max(0,x-1)))*25}" to="${338-y*25}" dur=".85s" fill="freeze"/><animate attributeName="height" from="${c.measure(Math.max(0,x-1))*25}" to="${y*25}" dur=".85s" fill="freeze"/>`:''}</rect><path d="M350 100V330H550" fill="none" stroke="#ffffff" stroke-width="3"/>${emoji('🫗',520,70,60)}<text x="680" y="240">${shown(y,'y')}</text><text x="450" y="380">${shown(x,'x')}</text>`}
 if(c.id==='plant'){content=base+`<rect x="415" y="316" width="70" height="34" rx="8" fill="#c9926a"/>`+(state.running?`<rect x="447" y="${316-y*20}" width="6" height="${y*20}" fill="#6bb26a"><animate attributeName="y" from="${316-(state.records.at(-1)?.y??0)*20}" to="${316-y*20}" dur=".85s" fill="freeze"/><animate attributeName="height" from="${(state.records.at(-1)?.y??0)*20}" to="${y*20}" dur=".85s" fill="freeze"/></rect>`:`<rect x="447" y="${316-y*20}" width="6" height="${y*20}" fill="#6bb26a"/>`)+emoji('🌿',450,`${316-y*20-18}`,46)+`<text x="450" y="380">${shown(x,'x')} · ${shown(y,'y')}</text>`}
 if(c.id==='candle'){content=`<rect x="430" y="${340-y*22}" width="40" height="${y*22}" rx="4" fill="#f5e6c4" stroke="#d8c090" stroke-width="2">${state.running?`<animate attributeName="y" from="${340-(state.records.at(-1)?.y??10)*22}" to="${340-y*22}" dur=".85s" fill="freeze"/><animate attributeName="height" from="${(state.records.at(-1)?.y??10)*22}" to="${y*22}" dur=".85s" fill="freeze"/>`:''}</rect>`+emoji('🔥',450,`${340-y*22-16}`,36)+`<text x="450" y="380">${shown(x,'x')} · ${shown(y,'y')}</text>`}
 if(c.id==='cool'){content=base+emoji('☕',370,320,155)+`<rect x="590" y="80" width="30" height="230" rx="15" fill="#f0e8ef"/><rect x="596" y="${310-y*23}" width="18" height="${y*23}" rx="9" fill="#e19e73">${state.running?`<animate attributeName="y" from="${310-(state.records.at(-1)?.y??9)*23}" to="${310-y*23}" dur=".85s" fill="freeze"/><animate attributeName="height" from="${(state.records.at(-1)?.y??9)*23}" to="${y*23}" dur=".85s" fill="freeze"/>`:''}</rect><text x="650" y="230">${shown(y,'y')}</text><text x="380" y="380">${shown(x,'x')}</text>`}
 if(c.id==='wheel'){let angle=x*Math.PI/3,cx=450,cy=220,r=140,cabX=cx+r*Math.sin(angle),cabY=360-28*y;content=base+`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#d7cdea" stroke-width="6"/>`+[0,1,2,3,4,5].map(i=>{let a=i*Math.PI/3;return `<line x1="${cx}" y1="${cy}" x2="${cx+r*Math.sin(a)}" y2="${cy-r*Math.cos(a)}" stroke="#e4dbf2" stroke-width="3"/>`}).join('')+`<line x1="${cabX}" y1="360" x2="${cabX}" y2="${cabY}" stroke="#cdbfe6" stroke-width="2" stroke-dasharray="5 5"/><circle cx="${cabX}" cy="${cabY}" r="17" fill="#f2a65a" stroke="#c97c2e" stroke-width="3"/>`+emoji('🧍',cabX,cabY+7,20)+`<text x="${cx}" y="395">${shown(x,'x')} · height ${shown(y,'y')}</text>`}
 if(c.id==='shadow'){let sx=120+x*65,sy=200-140*Math.sin(x*Math.PI/10);content=base+emoji('☀️',sx,sy,70)+`<ellipse cx="${450+(x<5?1:-1)*y*12}" cy="338" rx="${Math.max(10,y*18)}" ry="10" fill="#b6b1c6"/>`+emoji('🧍',450,330,100)+`<text x="450" y="390">${shown(x,'x')} · ${shown(y,'y')}</text>`}
 if(c.scene)content=c.scene({x,y,label,record,reveal,show:!!record&&!state.running,running:state.running,prev:state.records.at(-1),records:state.records,base,emoji,sprite,shown,num:format,ani:(attr,from,to)=>state.running&&!reduced()?`<animate attributeName="${attr}" from="${from}" to="${to}" dur=".85s" fill="freeze"/>`:''});
 // The four focused experiments draw data collection like their intro films; the result is part of that picture.
 const film=focused()&&!reveal?window.AIExplorerFocused.scene(c.id,{x,y,label,record,show:known,running:state.running,prev:state.records.at(-1),records:state.records,num:format,reduced:reduced(),grade:grade(),h:sceneH(),board:tgBoard()}):null;if(film)content=film;
 let outcome=record&&!state.running&&!film&&!lab()?`<g class="ae-outcome"><rect x="330" y="15" width="240" height="43" rx="20" fill="#f0e9fc"/><text x="450" y="44">${c.kind==='class'?(record.label===0?'● ':'◇ ')+c.labels[record.label]:shown(record.y,'y')}</text></g>`:'';
 return `<svg class="ae-scene${(film||lab())?' ae-film-scene':''}" viewBox="0 0 900 ${film&&grade()?sceneH():430}" role="img" aria-label="${esc(c.title)} simulation">${content}${outcome}</svg>`}
 function trial(auto){const c=cfg();if(state.running||state.awaitingLabel||state.walk||!['simulate','collect'].includes(state.phase))return;
 if(c.id==='bottle')state.x=(state.records.at(-1)?.x||0)>=10?1:(state.records.at(-1)?.x||0)+1;
 if(c.stepThrough)state.x=c.sequence[state.records.length%c.sequence.length][0];
 state.pending={x:state.x,y:state.y};state.last=null;state.running=true;state.startedAt=performance.now();
 state.duration=850;
 state.message='Watch what changes.';render();
 later(()=>{if(['sound','camera'].includes(c.id)&&!auto){state.running=false;state.awaitingLabel=true;state.message=c.id==='sound'?'Use the bars: heard or quiet?':'Clear or not clear?';render()}else finishTrial(state.pending.x,state.pending.y)},state.duration,true)
 }
 function finishTrial(x,y,observedLabel){if(!state.pending)return;state.awaitingLabel=false;let c=cfg();clearTimeout(timer);timer=null;state.running=false;if(c.measure)y=clamp(c.measure(x));const r={id:state.records.length+1,x:clamp(x),y:clamp(y),source:'learner',...(c.truth?{label:observedLabel===undefined?c.truth(x,y):observedLabel}:{})};state.pending=null;state.records.push(r);if(lab())state.labSelected=r.id;state.last=r;state.x=r.x;state.y=r.y;state.phase='collect';state.message=state.records.length>=c.trials?'These tries become our data.':c.id==='bottle'?'Pour another equal amount.':'Try a setting that’s quite different from your last one — spreading out low, middle and high gives clearer data.';save();render();speak(state.message);}
 function transform(){if(lab()){cancel();state.phase='balance';save();render();return}startFit()}
 function startFit(){cancel();state.phase='transform';state.rule=defaultRule(cfg(),fittedDomain());undo=[];state.message='These dots are your tries.';save();render()}
 function morph(){later(()=>{qa('.ae-morph-dot').forEach(el=>{el.style.transform=`translate(${el.dataset.dx}px,${el.dataset.dy}px)`});q('.ae-axis')?.classList.add('show');later(()=>{state.phase='explore';state.message=cfg().edit;save();render()},1400)},80)}
 // The graph's range comes from the student's own tries (plus the new case and the guesses
 // once predicting), with a little padding so no dot sits on an edge. The rule is deliberately left out: it
 // is placed inside this range (defaultRule) and kept inside it while dragging (adjust), so it
 // can never stretch the axes and squeeze the data into a corner.
 function computeDomain(threshold,wide=true){if(lab())return {xMin:0,xMax:12,yMin:0,yMax:12};const c=cfg(),r=state.rule,predicting=['predict','reveal','error'].includes(state.phase),extra=gradeExtraPoints();let xs=state.records.map(p=>p.x).concat(extra.map(p=>p.x));if(predicting)xs.push(c.newCase.x);if(!xs.length)xs=[0,10];const [xMin,xMax]=fitRange(xs,1.2);
 let ys=[];if(!threshold)state.records.concat(extra).forEach(p=>ys.push(p.y));if(predicting&&!threshold){if(c.newCase.y!==undefined&&c.kind==='class')ys.push(c.newCase.y);if(c.kind!=='class'&&r){const own=E.curveAt(r,c.newCase.x);if(Number.isFinite(own))ys.push(Math.max(0,Math.min(10,own)))}if(state.prediction!=null)ys.push(state.prediction);if(state.actual&&Number.isFinite(state.actual.y))ys.push(state.actual.y)}if(!ys.length)ys=[0,10];const [yMin,yMax]=fitRange(ys,c.kind==='class'?1.2:1.5);
 // Zoom out the viewport only; input limits, initial rules and scoring remain unchanged.
 if(focused()&&wide){const upper=values=>Math.max(2,2*Math.ceil(Math.max(...values)));if(grade())return {xMin:0,xMax:10,yMin:0,yMax:10};return {xMin:0,xMax:upper(xs),yMin:0,yMax:upper(ys)}}
 return {xMin,xMax,yMin,yMax}}
 function graphTicks(min,max,a){if(grade())return Array.from({length:11},(_,i)=>({at:i,label:i%2?'':String(Number((i*(a[2]||1)+(a[3]||0)).toFixed(1))),minor:i%2===1}));return focused()?Array.from({length:5},(_,i)=>{const at=min+(max-min)*i/4;return {at,label:Number((at*(a[2]||1)+(a[3]||0)).toFixed(1))}}):axisTicks(min,max,a)}
 function graphSVG(freeze){let c=cfg(),threshold=c.tool==='threshold',transforming=state.phase==='transform',predicting=state.phase==='predict';let graphY=p=>threshold?5:p.y;
 if(!freeze){PLOT=grade()?gradePlot():lab()?squarePlot:widePlot;applyDomain(computeDomain(threshold));}const d=activeDomain;
 let svg=`<svg class="ae-graph${grade()&&state.tg?.freezing?' tg-freezing':''}${grade()&&state.phase==='testset'&&state.tg&&!state.tg.collect&&!state.tg.shown&&!state.tg.running?' tg-enter':''}" viewBox="0 0 ${grade()?graphW():lab()?450:900} 445" tabindex="0" role="group" aria-label="${esc(c.edit)} Use handles or draw with mouse or touch."><defs><clipPath id="ae-plot">${grade()?'<rect x="'+(PLOT.x0-14)+'" y="'+(PLOT.y1-14)+'" width="'+(PLOT.x1-PLOT.x0+28)+'" height="'+(PLOT.y0-PLOT.y1+28)+'"/>':`<rect x="70" y="70" width="${PLOT.x1-PLOT.x0}" height="320"/>`}</clipPath></defs><g class="ae-axis ${transforming?'':'show'}">${grade()&&!threshold?gradePaper():''}`;
 graphTicks(d.xMin,d.xMax,c.x).forEach(t=>{if(!grade())svg+=`<path d="M${X(t.at)} 70V390" stroke="${t.minor?'#f3eff8':'#e4dcef'}"/>`;if(!(grade()&&t.at===0))svg+=`<text x="${X(t.at)}" y="${threshold?260:grade()?Y(0)+22:413}" text-anchor="middle">${t.label}</text>`});
 if(!threshold)graphTicks(d.yMin,d.yMax,c.y).forEach(t=>{if(!grade())svg+=`<path d="M70 ${Y(t.at)}H${PLOT.x1}" stroke="${t.minor?'#f3eff8':'#e4dcef'}"/>`;if(!(grade()&&t.at===0))svg+=`<text x="${grade()?X(0)-12:53}" y="${Y(t.at)+5}" text-anchor="end">${t.label}</text>`});
 if(threshold)svg+=`<path d="M70 ${Y(5)}H830" stroke="#aaa0ba" stroke-width="2"/>`;if(!threshold)svg+=grade()?gradeAxes():`<path class="tg-frame" d="M70 70V390H${PLOT.x1}" fill="none" stroke="#8a7aa3" stroke-width="2"/>`;
 svg+=(grade()&&!threshold?'':`<text x="${(PLOT.x0+PLOT.x1)/2}" y="438" text-anchor="middle">${c.x[0]}</text>${threshold?'':`<text transform="translate(20 235) rotate(-90)" text-anchor="middle">${c.y[0]}</text>`}`)+'</g><g clip-path="url(#ae-plot)">';
 if(!transforming&&c.missing){const missing=c.missing.map(i=>state.records[i]).filter(Boolean);if(missing.length){const k=(d.xMax-d.xMin)/10*.35,x0=X(Math.max(d.xMin,missing[0].x-k));svg+=`<rect x="${x0}" y="70" width="${Math.max(50,X(Math.min(d.xMax,missing.at(-1).x+k))-x0)}" height="320" fill="#fff0c955"/>`}}
 if(state.result&&c.kind!=='class'&&!(grade()&&state.phase!=='evaluate')){state.records.forEach(p=>{let pred=E.curveAt(state.rule,p.x);if(pred!==null)svg+=`<path d="M${X(p.x)} ${Y(p.y)}V${Y(pred)}" stroke="#d9a678" stroke-dasharray="4 4"/>`});if(c.tool==='curve')svg+=`<path d="${path(Array.from({length:61},(_,i)=>({x:i/6,y:c.measure(i/6)})))}" fill="none" stroke="#6ab298" stroke-width="2" stroke-dasharray="5 5"/>`}
 const pts=gradePoints()||state.records;
 pts.forEach((p,i)=>{let hidden=c.missing?.includes(i)&&!transforming&&!state.result;if(hidden)return;let px=X(p.x),py=Y(graphY(p)),match=p.match!==undefined?p.match:pts===state.records&&!(grade()&&state.phase!=='evaluate')?state.result?.matches?.[i]:undefined;if(transforming){let startX=lab()||grade()?92+(i%8)*39:115+(i%8)*88,startY=350-Math.floor(i/8)*50;svg+=`<g class="ae-morph-dot" data-dx="${px-startX}" data-dy="${py-startY}"><circle cx="${startX}" cy="${startY}" r="12" fill="${p.label===1?'#edaa4c':'#9773ce'}"/><text x="${startX}" y="${startY+4}" text-anchor="middle" fill="white" font-size="12">${p.id}</text></g>`}else svg+=`<g data-record="${p.id}" class="ae-point ${lab()&&state.labSelected===p.id?'lab-selected-point ':''}${p.hollow?'tg-hollow ':''}${p.unknown?'tg-unchecked ':''}${p.current?'tg-current ':''}${match===false?'mismatch':match===true?'matched':''}" tabindex="0" role="button" aria-label="${lab()?'Inspect':'Replay'} try ${p.id}">${p.hollow?`<circle cx="${px}" cy="${py}" r="15" class="tg-test-ring" style="animation-delay:${(i*0.07).toFixed(2)}s"/>`:''}${p.label===1?`<rect x="${px-7}" y="${py-7}" width="14" height="14" transform="rotate(45 ${px} ${py})" rx="2" fill="#edaa4c"/>`:`<circle cx="${px}" cy="${py}" r="8" fill="#9773ce"/>`}${match!==undefined?`<text x="${px+13}" y="${py-10}" font-size="15">${match?'✓':String(p.id)[0]==='t'?'✗':'↺'}</text>`:''}</g>`});
 if(focused()&&demo.shade)svg+=sidesShade();
 if(!transforming&&!(state.phase==='train'&&state.tg?.model))svg+=lab()?'<g class="lab-boundary">'+ruleSVG()+'</g>':ruleSVG();if(predicting&&!(focused()&&demo.hideStar)){let p=c.newCase;svg+=`<path d="M${X(p.x)} ${PLOT.y1}V${PLOT.y0}" stroke="#b8a2d8" stroke-dasharray="5 5"/>`;let py=c.kind==='class'?Y(graphY(p)):state.prediction===null?Y(5):Y(state.prediction);svg+=`<text x="${X(p.x)}" y="${py+10}" class="ae-star" text-anchor="middle">${c.kind==='class'||state.prediction!==null?'★':'?'}</text>`}
 if(predicting&&focused())svg+=demoOverlay();
 if(grade())svg+=gradeOverlay();
 svg+='</g>'+(grade()||(c.kind==='class'&&c.labels&&!transforming)?gradeLegend():'')+'</svg>';return svg}
 // Target board · Grade 6–10: graph paper over the whole board (it runs past the plot, out to the board's edges), a
 // small square every half step and a darker line every whole step.
 // Graph-paper axes (Grade 6–10): x and y cross at the origin, marked 0 once, each with an arrow and its letter; the
 // key in the top-right corner says what x and y are.
 function gradeAxes(){const c=cfg(),W=graphW(),x0=X(0),y0=Y(0),xe=W-14,ye=PLOT.y1-28,name=a=>esc(a[0])+(a[1]?' ('+esc(a[1])+')':'');
  return '<path class="tg-axes" d="M'+x0+' '+y0+'H'+xe+'M'+x0+' '+y0+'V'+ye+'" fill="none"/>'+
   '<path class="tg-axes tg-arrow" d="M'+(xe-9)+' '+(y0-6)+'L'+xe+' '+y0+'L'+(xe-9)+' '+(y0+6)+'M'+(x0-6)+' '+(ye+9)+'L'+x0+' '+ye+'L'+(x0+6)+' '+(ye+9)+'" fill="none"/>'+
   '<text x="'+(x0-10)+'" y="'+(y0+20)+'" text-anchor="end" class="tg-origin">0</text><text x="'+(xe+2)+'" y="'+(y0+22)+'" text-anchor="end" class="tg-axis-letter">x</text><text x="'+(x0-12)+'" y="'+(ye+6)+'" text-anchor="end" class="tg-axis-letter">y</text>'+
   '<g class="tg-axis-key" transform="translate('+(W-8)+' 46)"><text text-anchor="end"><tspan class="tg-ak-l">x-axis:</tspan> '+name(c.x)+'</text><text y="18" text-anchor="end"><tspan class="tg-ak-l">y-axis:</tspan> '+name(c.y)+'</text></g>'}
 function gradePaper(){let o='<g class="tg-paper">';for(let v=-30;v<=40;v+=.5){const k=v%1?'tg-pn':'tg-pj';o+=`<path d="M${X(v)} -600V1100" class="${k}"/><path d="M-900 ${Y(v)}H1400" class="${k}"/>`}return o+'</g>'}
 function handle(x,y,id){return `<circle class="ae-handle" data-handle="${id}" tabindex="0" role="slider" aria-label="Adjust ${id} with arrow keys" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${y.toFixed(1)}" cx="${X(x)}" cy="${Y(y)}" r="13" fill="white" stroke="#7050bd" stroke-width="3"/>`}
 function ruleSVG(){let r=state.rule,editable=['explore','evaluate'].includes(state.phase),out='';if(r.type==='line'){const xa=invX(PLOT.x0),xb=invX(PLOT.x1);out=`<path d="M${PLOT.x0} ${Y(E.curveAt(r,xa))}L${PLOT.x1} ${Y(E.curveAt(r,xb))}" stroke="#7050bd" stroke-width="4" fill="none"/>`;if(editable)out+=handle(lineX1(),E.curveAt(r,lineX1()),'start')+handle(lineX2(),E.curveAt(r,lineX2()),'end')+handle(lineXMid(),E.curveAt(r,lineXMid()),'moveline')}
 if(r.type==='threshold'){out=`<path d="M${X(r.cut)} 135V320" stroke="#7050bd" stroke-width="4"/>`;if(editable)out+=handle(r.cut,5,'cutoff')}
 if(r.type==='zone'){out=`<rect data-handle="move" x="${X(r.x)}" y="${Y(r.y+r.h)}" width="${X(r.x+r.w)-X(r.x)}" height="${Y(r.y)-Y(r.y+r.h)}" fill="#9773ce22" stroke="#7050bd" stroke-width="3"/>`;if(editable)out+=handle(r.x+r.w,r.y+r.h,'size')+handle(r.x+r.w/2,r.y+r.h/2,'move')}
 if(r.type==='circle'){out=`<ellipse cx="${X(r.x)}" cy="${Y(r.y)}" rx="${X(r.x+r.rx)-X(r.x)}" ry="${Y(r.y)-Y(r.y+r.ry)}" fill="#9773ce22" stroke="#7050bd" stroke-width="3"/>`;if(editable)out+=handle(r.x,r.y,'move')+handle(r.x+r.rx,r.y+r.ry,'size')}
 if(r.type==='curve'||r.type==='sketch'){out=`<path class="ae-ink" d="${r.type==='curve'?curvedPath(r.points):path(r.points)}" fill="${r.polygon?'#9773ce17':'none'}" stroke="#7050bd" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;if(editable&&r.type==='curve'&&state.tool==='edit')out+=r.points.map((p,i)=>handle(p.x,p.y,'curve-'+i)).join('')}
 if(state.tool==='draw'&&editable)out+='<path class="ae-draft" fill="none" stroke="#7050bd" stroke-width="4" stroke-linecap="round"/>';return out}
 function graphControls(){const c=cfg(),predict=state.phase==='predict';if(predict)return `<div class="ae-tools">${lab()?'<span class="lab-eyebrow">CHOOSE YOUR PREDICTION</span>':`<span class="ae-new-value">${shown(c.newCase.x,'x')}</span>`}${c.kind==='class'?c.labels.map((v,i)=>`<button data-predict="${i}" class="${state.prediction===i?'selected':''}">${i?'◇':'●'} ${v}</button>`).join(''):`<label>My guess<input data-prediction type="number" min="0" max="${format(10,'y')}" step=".1" placeholder="${c.y[1]||'number'}" value="${state.prediction===null?'':format(state.prediction,'y')}"></label>`}${button('Reveal','reveal','ae-primary',state.prediction===null)}</div>`;
 const allowDraw=['line','trend','closed','curve'].includes(c.tool);return `<div class="ae-tools">${allowDraw?button(state.tool==='draw'?ICON.check+' Draw':ICON.pencil+' Draw','draw',state.tool==='draw'?'selected':''):''}${button(ICON.undo+' Undo','undo','',!undo.length)}${button(ICON.reset+' Reset','reset')}${button(ICON.replay+' Replay','replay')}${c.kind==='class'&&['line','curve'].includes(state.rule.type)?button(ICON.swap+' Sides','flip'):''}${button('Check','check','ae-primary',!state.attempted)}${state.result?`<span class="ae-result">${lab()?'Results for your examples':state.result.good?ICON.sparkle+' Nice!':ICON.reset+' Almost'}</span>${grade()===10?button('How does a machine do it? →','tg-split','ae-primary'):grade()===9?button('Let the computer learn →','tg-train','ae-primary'):button('Predict →','predict','ae-primary')}`:''}</div>`}
 function revealControls(){let c=cfg(),p=state.prediction,actual=state.actual,watching=state.running;return `<div class="ae-tools"><span>You: <b>${c.kind==='class'?c.labels[p]:shown(p,'y')}</b></span><span class="${watching?'ae-watching':''}">${watching?'Watching…':`Observed: <b>${c.kind==='class'?c.labels[actual.label]:shown(actual.y,'y')}</b>`}</span>${button('Continue →',grade()===7||grade()===8?'tg-error':'complete','ae-primary',watching)}</div>`}
 // Grade 6–10 copies: the real-world example Rio ends with, as a picture, so the end screen shows what she is saying.
 const TG_WORLD={
  target:{say:'Doctors use AI to mark the round area on a scan where something unusual is.',art:'<rect x="250" y="20" width="400" height="300" rx="26" fill="#2f2a45"/><ellipse cx="450" cy="170" rx="130" ry="115" fill="#4b4466"/><ellipse cx="450" cy="170" rx="88" ry="80" fill="#5d5580"/><circle cx="492" cy="146" r="34" fill="#c58bd8" opacity=".85"/><circle cx="492" cy="146" r="50" fill="none" stroke="#f2b13a" stroke-width="4" stroke-dasharray="9 7"/><path d="M542 110L600 70" stroke="#f2b13a" stroke-width="3"/><rect x="600" y="48" width="150" height="40" rx="12" fill="#fff"/><text x="675" y="74" text-anchor="middle" class="tg-w-label">unusual</text><rect x="120" y="230" width="150" height="40" rx="12" fill="#fff"/><text x="195" y="256" text-anchor="middle" class="tg-w-label">healthy</text><path d="M270 250L360 215" stroke="#fff" stroke-width="3"/>'},
  rocket:{say:'Space agencies use models trained on past launches to check that a rocket has enough fuel for its weight.',art:'<rect x="80" y="30" width="330" height="270" rx="22" fill="#fff" stroke="#e1d8ef" stroke-width="2"/><path d="M120 270H380M120 270V60" stroke="#3f3452" stroke-width="3"/><path d="M130 250L370 90" stroke="#7050bd" stroke-width="4"/><circle cx="300" cy="215" r="10" fill="#edaa4c"/><circle cx="190" cy="120" r="9" fill="#9773ce"/><circle cx="160" cy="170" r="9" fill="#9773ce"/><circle cx="330" cy="240" r="9" fill="#edaa4c"/><text x="250" y="292" text-anchor="middle" class="tg-w-small">fuel →</text><g transform="translate(610 190)"><path d="M-14 30L0 64 14 30" fill="#f6bc6f"/><path d="M-21 6L-39 35-15 29M21 6L39 35 15 29" fill="#9b7ac4"/><path d="M0-65C-27-43-26 10-18 32H18C26 10 27-43 0-65" fill="#fefbff" stroke="#9b8aac" stroke-width="2"/><circle cy="-15" r="12" fill="#a6cfe3" stroke="#7da3b9" stroke-width="3"/></g><path d="M520 300H700" stroke="#8b8498" stroke-width="8" stroke-linecap="round"/><rect x="690" y="70" width="170" height="44" rx="14" fill="#e8f4ed"/><text x="775" y="99" text-anchor="middle" class="tg-w-label">enough fuel ✓</text>'},
  candle:{say:'Factories use AI to predict when a machine part will wear down, so they can replace it before it breaks.',art:'<g transform="translate(220 170)"><circle r="92" fill="#d9d1e6"/><circle r="46" fill="#f6f2fb"/>'+Array.from({length:10},(_,i)=>'<rect x="-14" y="-118" width="28" height="34" rx="5" fill="#d9d1e6" transform="rotate('+i*36+')"/>').join('')+'</g><rect x="420" y="30" width="400" height="270" rx="22" fill="#fff" stroke="#e1d8ef" stroke-width="2"/><path d="M460 270H790M460 270V60" stroke="#3f3452" stroke-width="3"/><path d="M470 90L780 230" stroke="#7050bd" stroke-width="4"/><path d="M460 200H790" stroke="#c27a35" stroke-width="3" stroke-dasharray="8 7"/><text x="785" y="190" text-anchor="end" class="tg-w-small">replace here</text><circle cx="520" cy="113" r="8" fill="#9773ce"/><circle cx="590" cy="145" r="8" fill="#9773ce"/><circle cx="660" cy="176" r="8" fill="#9773ce"/><text x="625" y="292" text-anchor="middle" class="tg-w-small">weeks of use →</text>'}};
 function gradeWorld(c){const w=TG_WORLD[c.id];return w?`<figure class="tg-world"><svg viewBox="0 0 900 330" role="img" aria-label="${esc(w.say)}">${w.art}</svg><figcaption>${esc(w.say)}</figcaption></figure>`:''}
 function completeScreen(){let c=cfg();if(lab())return TargetBoardCopy.report(state,c,E.classify(state.rule,c.newCase));return `<div class="ae-complete"><span class="ae-medal">${ICON.trophy}</span><h2>Discovered!</h2><span class="ae-card-tag ${c.concept}">${CONCEPT_ICON[c.concept]} ${esc(c.conceptLabel)}</span><p>${esc(c.conceptWhy)}</p>${c.grade?gradeWorld(c)+`<p class="tg-done">Grade ${c.grade}: ${esc(gradeDone(c.grade))}</p>`:''}<div class="ae-complete-actions">${button('Try again','retry')}${button('All experiments →','home','ae-primary')}</div></div>`}
 function stash(){undo.push(JSON.parse(JSON.stringify(state.rule)));if(undo.length>25)undo.shift()}
 function changed(){state.attempted=true;state.result=null;state.phase='explore';state.message=cfg().edit;save()}
 function check(){if(!state.attempted)return;let result=E.score(cfg(),state.records,state.rule,focused()?computeDomain(cfg().tool==='threshold',false):activeDomain);if(typeof result.error==='string'){say(result.error);return}state.attempts++;state.result=result;state.phase='evaluate';state.message=result.good?'Nice! What happens next?':state.attempts>1?'Look at these highlighted data points.':'Almost. Try moving it.';save();render();speak(state.message);notify('checked',{score:result.score})}
 function showPrediction(){if(lab()){cfg().newCase=TargetBoardCopy.novel(state.records);state.labNewCase={...cfg().newCase};}state.phase='predict';state.prediction=null;state.message='What happens next?';if(focused()){stopDemo();state.demoCase=demoCase();if(lab()&&(!state.demoCase||state.records.some(p=>Math.hypot(p.x-state.demoCase.x,p.y-state.demoCase.y)<.15)||Math.hypot(state.demoCase.x-cfg().newCase.x,state.demoCase.y-cfg().newCase.y)<.15))state.demoCase=TargetBoardCopy.novel(state.records,cfg().newCase);demo.hideStar=!!state.demoCase}save();render()}
 function reveal(){if(state.prediction===null)return;cancel();let c=cfg(),p=c.newCase;state.actual={...p,y:c.measure?c.measure(p.x):p.y,label:c.truth?c.truth(p.x,p.y):undefined};state.phase='reveal';state.message='Your guess. Now the real result.';state.running=!reduced();state.duration=850;save();render();if(state.running)later(()=>{state.running=false;save();render();rewardPrediction()},state.duration,true);else rewardPrediction()}
 function rewardPrediction(){if(!focused()||!state.actual||state.prediction==null)return;const c=cfg(),correct=c.kind==='class'?state.prediction===state.actual.label:Math.abs(state.prediction-state.actual.y)<=(c.success||1);if(correct)pointer?.celebrate()}
 // ── Grade 6–10 copies: Target board, Rocket to orbit, Burning candle ─────────────────────────────────────────
 // One continuous lesson per grade, inside the original experiment (cfg().grade comes from generated.js). Each grade
 // keeps the ideas of the grades below it and adds one; nothing is done twice:
 //   6  collect → plot → fit a boundary (or a line) by hand → predict a new case → check it
 //   7  + the error on one input–output pair                              (reveal → error)
 //   8  + accuracy (sorting) or the average error (a number) on a ready-made set   (error → testset)
 //   9  fit by hand → the computer learns from its errors (one guess, error and update explained, then the rest)
 //      → checked on data the student collects fresh → predict with what it learned
 //   10 fit by hand → training data and testing data → one error and update explained → Run: train, then test
 //      → predict with the trained model
 // The model learned (TargetGradeCore) is the experiment's own: a circle (Target board), a straight border (Rocket to
 // orbit), or a line through the points (Burning candle). Rio shows every action with a hand (handCue below) and
 // builds every calculation in the panel as she says it (calc cues), from her sentences (lesson.ts).
 function grade(){return cfg()?.grade||0}
 // Grade 6–10: the picture and the graph fill their whole box, with the graph's axes along its left and bottom edges.
 // Each is drawn in the box's own shape: BOX is its height ÷ width, measured before each render and watched for
 // resizing (0 on narrow screens, where the box follows the picture instead).
 let BOX=0,boxWatch=null;
 function measureBox(){if(innerWidth<900){BOX=0;return}const r=q('.ae-surface')?.getBoundingClientRect();if(r&&r.width>50&&r.height>50)BOX=r.height/r.width}
 function watchBox(){boxWatch?.disconnect();boxWatch=null;const el=grade()&&q('.ae-surface');if(!el||!window.ResizeObserver)return;
  boxWatch=new ResizeObserver(([e])=>{const r=e.contentRect;if(innerWidth<900?BOX:r.width>50&&r.height>50&&Math.abs(r.height/r.width-BOX)>.03)render()});boxWatch.observe(el)}
 const sceneH=()=>BOX?Math.round(Math.max(430,Math.min(860,900*BOX))):430,graphW=()=>BOX?Math.round(Math.max(450,Math.min(900,445/BOX))):450;
 // The Target board's collecting board (focused-experience.js targetGrade): its origin (bottom-left) and one step's size.
 function tgBoard(){const H=sceneH();return {o:[56,H-48],k:Math.min((H-90)/10,52)}}
 // The graph's plot: x and y in equal steps (a circle stays round), the origin near the bottom-left corner, and room
 // above for the legend. The axes run on to the box's edges (gradeAxes).
 function gradePlot(){const W=graphW(),L=52,B=38,T=78,R=30,s=Math.min((445-B-T)/10,(W-L-R)/10);return {x0:L,x1:L+10*s,y0:445-B,y1:445-B-10*s,padX:0,padY:0}}
 const TG=window.TargetGradeCore,MAX_ROUNDS=12,CHECK_N=6,CHECK_MAX=10;
 const tgKind=()=>cfg().kind!=='class'?'fit':cfg().tool==='closed'?'circle':'border';
 const tgNumbers=()=>cfg().kind!=='class';
 // What one example is called in each experiment.
 const TG_WORDS={target:['throw','throws'],rocket:['launch','launches'],candle:['measurement','measurements']};
 const tgWord=(n=1)=>(TG_WORDS[cfg().id]||['data point','data points'])[n===1?0:1];
 const machineWord=()=>grade()===10?'machine':'computer';
 const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
 // A distance on the y axis in the experiment's own unit (Burning candle: centimetres), and that unit.
 const dv=v=>Math.abs(v*(cfg().y[2]||1));
 const yUnit=()=>cfg().y[1]?' '+cfg().y[1]:'';
 const f1=v=>String(Math.round(v*10)/10),f2=v=>v.toFixed(2);
 // The distance between two values as it is shown: from the rounded values, so every number on screen adds up.
 const gap=(a,b)=>f1(Math.abs(format(a,'y')-format(b,'y')));
 function gradeTitle(ph){if(!grade())return null;return {split:'Training data and testing data',train:grade()===10?'How a machine learns':'Watch the computer learn',error:'How wrong was the prediction?',testset:tgChecking()?'Collect new '+tgWord(2)+' to check it':grade()===10?'The test':tgNumbers()?'How far off is it?':'How often is it right?'}[ph]||null}
 function gradeDone(g){const w=tgWord(2);return {6:'You used your '+(tgNumbers()?'line':'boundary')+' to predict something new.',7:'You found the error between a prediction and what really happened.',8:tgNumbers()?'You found the average error: how far off a line is over many '+w+'.':'You found the accuracy: how often a boundary is right over many '+w+'.',9:'You watched the computer learn from its errors, and checked it on new '+w+'.',10:'You ran the whole workflow: collect, fit, split, train, test and predict.'}[g]}
 const tgs=()=>state.tg||(state.tg={});
 const asRule=m=>TG.toRule(m);
 const predictFrozen=p=>tgNumbers()?E.curveAt(state.rule,p.x):E.classify(state.rule,p);
 function testMetrics(){const t=state.tg,rs=t.test.slice(0,t.shown);
  if(tgNumbers()){const rows=rs.map(p=>{const pr=E.curveAt(state.rule,p.x);return {...p,predicted:pr,error:Math.abs(p.y-pr)}});return {rows,total:rs.length,average:rs.length?rows.reduce((s,r)=>s+r.error,0)/rs.length:0}}
  return TG.metrics({type:'original',rule:state.rule},rs)}
 function tgChecking(){return !!state&&grade()===9&&state.phase==='testset'&&!!state.tg?.collect}
 // Grade 9's checking data can be checked once there are CHECK_N, with both groups among them when sorting (more are
 // allowed, up to CHECK_MAX, until both are there).
 const checkBoth=()=>tgNumbers()||TG.counts(state.tg?.test||[]).every(Boolean);
 const checkReady=()=>{const n=(state.tg?.test||[]).length;return n>=CHECK_N&&checkBoth()||n>=CHECK_MAX};
 // Grade 10, after the student's own boundary: a quarter of the data (of each group, when sorting) is kept aside.
 function enterSplit(){cancel();const t=tgs();t.testIds=TG.split(state.records).test.map(p=>p.id);t.ownRule=clone(state.rule);state.phase='split';save();render()}
 // The testing data leaves the data the machine learns from; it comes back for the test.
 function finishSplit(){const t=tgs(),ids=new Set(t.testIds||[]);t.heldOut=state.records.filter(p=>ids.has(p.id));state.records=state.records.filter(p=>!ids.has(p.id))}
 // Grades 9–10: the computer starts from a rough guess and learns from errors only (TargetGradeCore.update), while the
 // student's own boundary stays on the graph, faint, so they can watch the computer find it too. The first example is
 // one the guess gets badly wrong, so the first update is easy to see.
 const tgWeights=()=>tgNumbers()?()=>1:TG.weights(state.records);
 const avgError=m=>state.records.reduce((s,p)=>s+TG.errorOf(m,p),0)/Math.max(1,state.records.length);
 const wrongSide=m=>tgNumbers()?0:state.records.filter(p=>TG.predict(m,p)!==p.label).length;
 function trainOrder(m){const rs=state.records,score=p=>TG.errorOf(m,p)+(!tgNumbers()&&p.label===0&&TG.predict(m,p)!==0?1:0);let first=0;rs.forEach((p,i)=>{if(score(p)>score(rs[first]))first=i});return [first,...rs.map((_,i)=>i).filter(i=>i!==first)]}
 const nextPoint=()=>{const t=state.tg,n=state.records.length;return state.records[t.order[t.step%n]]};
 function startTraining(){cancel();const t=tgs();if(grade()===10)finishSplit();else t.ownRule=clone(state.rule);const model=TG.initial(tgKind());Object.assign(t,{model,start:clone(model),order:trainOrder(model),step:0,update:null,done:false,frozen:false,playing:false,ran:false,calc:0,history:[avgError(model)]});state.rule=asRule(model);state.phase='train';save();render()}
 // One update per example; after each round (every example used once) the average error is plotted, and training
 // stops once it has settled (TargetGradeCore.settled) or after MAX_ROUNDS.
 function trainStep(){const t=tgs(),n=state.records.length;if(t.done)return;const p=nextPoint();t.update=TG.update(t.model,p,tgWeights()(p));t.step++;state.rule=asRule(t.model);
  if(t.step%n===0){const round=t.step/n;t.history.push(avgError(t.model));if(TG.settled(t.model,state.records,t.history.at(-2)-t.history.at(-1),round)||round>=MAX_ROUNDS)t.done=true}}
 function refreshTrain(){const s=q('.ae-surface');if(s)s.innerHTML=graphSVG();const p=q('.tg-panel');if(p)p.outerHTML=gradePanel();applyDemoGlow()}
 function playTraining(){const t=tgs();if(t.done)return;t.playing=true;t.ran=true;const tick=()=>{trainTimer=null;if(!active||state.phase!=='train'||!t.playing)return;if(held){trainTimer=setTimeout(tick,250);return}trainStep();refreshTrain();if(t.done){t.playing=false;save();render();if(grade()===10)later(freezeModel,EMBED?40000:1200);return}trainTimer=setTimeout(tick,grade()===10?110:240)};tick()}
 function stopTraining(){clearTimeout(trainTimer);trainTimer=null;if(state.tg)state.tg.playing=false}
 function freezeModel(){stopTraining();const t=tgs();if(t.freezing||t.frozen)return;t.freezing=true;state.rule=asRule(t.model);render();later(()=>{t.freezing=false;t.frozen=true;enterTest()},reduced()?0:1100)}
 // Grade 7+: the case just predicted, as one input–output pair: the prediction against the real result.
 function enterError(){cancel();tgs().calc=0;state.phase='error';save();render()}
 // Accuracy, or the average error. Grade 8: a ready-made set of new data, each with its real result. Grade 9: data the
 // student collects now, never used for learning. Grade 10: the testing data kept aside at the split (checked by itself).
 function enterTest(){cancel();const t=tgs(),c=cfg(),g=grade();t.shown=0;t.tested=false;t.running=false;t.collect=false;t.calc=0;
  if(g===10)t.test=(t.heldOut||[]).map(p=>({x:p.x,y:p.y,label:p.label}));
  else if(g===9){t.test=[];t.collect=true;state.last=null;state.running=false;state.pending=null}
  else t.test=tgNumbers()?TG.testValues(c.measure,[...state.records,c.newCase]):TG.testSet(c.truth,[...state.records,c.newCase]);
  state.phase='testset';save();render();if(g===10)later(runTest,EMBED?30000:1500)}
 function runTest(){const t=tgs();if(t.running||t.tested||t.collect)return;t.running=true;const step=()=>{if(!active||state.phase!=='testset')return;t.shown++;refreshTrain();if(t.shown<t.test.length)later(step,grade()===10?450:550);else{t.running=false;t.tested=true;t.calc=0;save();render()}};later(step,400)}
 // Grade 9's checking data: collected like the first (let go of a slider, or tap the board), kept apart from the data
 // the computer learned from.
 function checkThrow(){const t=tgs(),c=cfg();if(!tgChecking()||state.running||checkReady())return;clearTimeout(autoTimer);state.pending={x:state.x,y:state.y};state.last=null;state.running=true;render();
  later(()=>{if(!tgChecking()||!state.pending)return;const x=clamp(state.pending.x),p={id:'t'+(t.test.length+1),x,y:c.measure?clamp(c.measure(x)):clamp(state.pending.y)};p.label=c.truth?c.truth(p.x,p.y):null;t.test.push(p);state.pending=null;state.running=false;state.last=p;save();render()},850,true)}
 function checkScene(){const keep=state.records;state.records=state.tg.test||[];try{return sceneSVG()}finally{state.records=keep}}
 function checkControls(){const c=cfg(),t=state.tg,n=t.test.length,full=checkReady(),need=n>=CHECK_N&&!full&&!tgNumbers()?TG.counts(t.test).findIndex(k=>!k):-1,count=need>=0?'Collect at least one '+esc(c.labels[need]):Math.min(n,CHECK_N)+' / '+CHECK_N+' '+tgWord(2);return `<div class="ae-tools ae-scene-tools">${c.controls.map((label,i)=>controlsSlider(i?'y':'x',label)).join('')}${button(c.action,'tg-throw','ae-primary',state.running||full)}${full?'':'<span class="ae-auto-hint">Let go of a slider to collect one</span>'}<span class="ae-trial-count">${count}</span></div>`}
 function gradeAction(act){const t=tgs();switch(act){
  case'tg-split':enterSplit();break;
  case'tg-train':startTraining();break;
  case'tg-step':if(!t.done){stopTraining();trainStep();t.calc=0;save();render()}break;
  case'tg-play':case'tg-run':if(t.step<1)return;playTraining();refreshTrain();break;
  case'tg-pause':stopTraining();save();render();break;
  case'tg-freeze':freezeModel();break;
  case'tg-error':enterError();break;
  case'tg-test':enterTest();break;
  case'tg-throw':checkThrow();break;
  case'tg-runtest':if(t.collect){if(!checkReady())return;t.collect=false;state.last=null;save();render()}runTest();refreshTrain();break}}
 function gradePoints(){if(!grade()||!state.tg)return null;const t=state.tg,ph=state.phase;
  if(ph==='split'&&t.testIds){const ids=new Set(t.testIds);return state.records.map(p=>({...p,hollow:ids.has(p.id)}))}
  if(ph==='train')return state.records.map(p=>({...p}));
  if(ph==='testset'&&t.test&&!t.collect)return t.test.map((p,i)=>({...p,id:'t'+(i+1),hollow:true,unknown:i>=t.shown,match:i<t.shown&&!tgNumbers()?predictFrozen(p)===p.label:undefined}));
  return null}
 function gradeExtraPoints(){return cfg()?.grade&&state?.phase==='testset'&&state.tg?.test?state.tg.test:[]}
 // The student's own boundary, drawn faint behind the computer's (the same drawing as theirs, without handles).
 function ownBoundary(){const t=state.tg;if(!t?.ownRule)return '';const keep=state.rule;state.rule=t.ownRule;try{return `<g class="tg-own">${ruleSVG()}</g>`}finally{state.rule=keep}}
 // A line model as a path across the plot (the plot's clip trims it).
 const lineD=r=>'M'+X(-3)+' '+Y(E.curveAt(r,-3))+'L'+X(13)+' '+Y(E.curveAt(r,13));
  // The error of one point against a line, drawn as the distance it is: a bracket from the point to the line, labelled.
 function errorBar(x,yReal,yPred,label,cls){const px=X(x),a=Y(yReal),b=Y(yPred),mid=(a+b)/2,right=px<PLOT.x1-120,tx=right?px+14:px-14;
  return `<g class="tg-errbar ${cls||''}" data-tg="errbar"><path d="M${px} ${a}V${b}" class="tg-eb-line"/><path d="M${px-6} ${a}H${px+6}M${px-6} ${b}H${px+6}" class="tg-eb-cap"/><text x="${tx}" y="${mid+5}" text-anchor="${right?'start':'end'}">${label}</text></g>`}
 function gradeOverlay(){const t=state.tg||{},c=cfg(),num=tgNumbers();let o='';
  // Learning: the student's boundary (faint), the model before the last update (dashed, only while Rio explains the
  // update) and now, which glides from one to the other; the example it is learning from is ringed in gold.
  if(state.phase==='train'&&t.model){const u=t.update,teach=!t.ran&&!t.done,ring=t.done?null:t.playing||!u?(t.playing&&u?u.point:nextPoint()):u.point;
   o+=ownBoundary();
   if(tgKind()==='circle'){const box=m=>({cx:X(m.x),cy:Y(m.y),rx:X(m.x+m.r)-X(m.x),ry:Y(m.y)-Y(m.y+m.r)}),ell=(m,attrs,inner='')=>{const b=box(m);return `<ellipse cx="${b.cx}" cy="${b.cy}" rx="${b.rx}" ry="${b.ry}" ${attrs}>${inner}</ellipse>`},
     glide=u&&!reduced()?['cx','cy','rx','ry'].map(a=>`<animate attributeName="${a}" from="${box(u.before)[a]}" to="${box(t.model)[a]}" dur="${t.playing?'.2s':'.9s'}" fill="freeze"/>`).join(''):'';
    if(u&&teach)o+=ell(u.before,'fill="none" stroke="#a796c4" stroke-width="2.5" stroke-dasharray="7 7" class="tg-before"');
    o+=ell(t.model,'fill="#9773ce22" stroke="#7050bd" stroke-width="3" class="tg-model"',glide)}
   else{const now=asRule(t.model),was=u?asRule(u.before):null,glide=(from,to)=>was&&!reduced()?`<animate attributeName="d" from="${from}" to="${to}" dur="${t.playing?'.2s':'.9s'}" fill="freeze"/>`:'';
    if(was&&teach)o+=`<path d="${lineD(was)}" fill="none" stroke="#a796c4" stroke-width="2.5" stroke-dasharray="7 7" class="tg-before"/>`;
    o+=`<path d="${lineD(now)}" fill="none" stroke="#7050bd" stroke-width="3.5" class="tg-model">${glide(was?lineD(was):'',lineD(now))}</path>`}
   if(ring)o+=`<circle class="tg-ring" cx="${X(ring.x)}" cy="${Y(ring.y)}" r="17" fill="none" stroke="#f2b13a" stroke-width="3"/>`;
   // A number's error is a distance: drawn from the point to the line while Rio explains it.
   if(num&&teach){const p=t.step===0?nextPoint():u?.point,m=t.step===0?t.model:u?.before;if(p&&m){const pr=TG.value(m,p.x);o+=errorBar(p.x,p.y,pr,'error '+gap(p.y,pr)+yUnit())}}}
  if(state.phase==='error'&&state.actual){const p=c.newCase;
   if(num){const real=state.actual.y,pr=predictFrozen(p);o+=errorBar(p.x,real,pr,'error '+gap(real,pr)+yUnit(),'big')+`<circle cx="${X(p.x)}" cy="${Y(pr)}" r="8" class="tg-predicted"/><text x="${X(p.x)}" y="${Y(real)+10}" class="ae-star" text-anchor="middle">★</text>`}
   else{const m=predictFrozen(p),ok=m===state.actual.label;o+=`<g class="tg-errstar"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="24" fill="none" stroke="${ok?'#387a60':'#c27a35'}" stroke-width="3"/><text x="${X(p.x)}" y="${Y(p.y)+10}" class="ae-star" text-anchor="middle">★</text></g>`;
    }}
  // A number's test: each checked point's distance to the line.
  if(state.phase==='testset'&&num&&t.test&&!t.collect)t.test.slice(0,t.shown).forEach(p=>{const pr=predictFrozen(p);o+=errorBar(p.x,p.y,pr,gap(p.y,pr),'small')});
  return o}
 // The legend above the board: what the points are, plus whatever this stage adds to the graph. The axes' names are
 // in the top-right corner (graphSVG), as on graph paper.
 function gradeLegend(){const c=cfg(),t=state.tg||{},ph=state.phase,m=cap1(machineWord()),num=tgNumbers(),items=num?[`<g><circle cx="6" cy="0" r="6" fill="#9773ce"/><text x="17" y="5">${cap1(tgWord(2))}</text></g>`]:[
   `<g><circle cx="6" cy="0" r="6" fill="#9773ce"/><text x="17" y="5">${esc(c.labels[0])}</text></g>`,
   `<g><rect x="1" y="-5" width="10" height="10" rx="2" transform="rotate(45 6 0)" fill="#edaa4c"/><text x="17" y="5">${esc(c.labels[1])}</text></g>`];
  if(!grade()){const w=it=>it.replace(/<[^>]+>/g,'').length*7.2+30;let x=0;const out=items.map(it=>{const g=`<g transform="translate(${x.toFixed(0)} 0)">${it}</g>`;x+=w(it);return g}).join('');return `<g class="tg-legend" role="list" aria-label="Legend" transform="translate(${((70+PLOT.x1)/2-x/2).toFixed(0)} 40)">${out}</g>`}
  // Testing data: ringed, in its own group's mark and colour.
  const ringItem=label=>`<g><circle cx="6" cy="0" r="9" class="tg-test-ring"/><circle cx="6" cy="0" r="3.5" fill="#8b769b"/><text x="21" y="5">${label}</text></g>`;
  if(ph==='split')items.push(ringItem('Testing data'));
  if(ph==='train'){if(t.ownRule)items.push(`<g><path d="M0 0H14" stroke="#a99cc0" stroke-width="2.5" stroke-dasharray="2 4"/><text x="19" y="5">Yours</text></g>`);items.push(`<g><path d="M0 0H14" stroke="#7050bd" stroke-width="3"/><text x="19" y="5">${m}</text></g>`)}
  if(ph==='testset'&&t.test&&!t.collect)items.push(ringItem(grade()===10?'Testing data':'Checking '+tgWord(2)));
  if(['predict','reveal','error'].includes(ph))items.push(`<g><text x="6" y="6" text-anchor="middle" class="tg-lg-star">★</text><text x="17" y="5">New ${tgWord()}</text></g>`);
  const w=it=>it.replace(/<[^>]+>/g,'').length*8.4+34;let x=0;const out=items.map(it=>{const g=`<g transform="translate(${x.toFixed(0)} 0)">${it}</g>`;x+=w(it);return g}).join('');
  return `<g class="tg-legend" role="list" aria-label="Legend" transform="translate(16 22)">${out}</g>`}
 // One example, as the computer sees it. Sorting: its guess, how sure it is (its "Score number", 0 to 1), the right
 // number and the error between them. A number: the line's prediction, the measured value and the distance between.
 function judge(m,p){if(tgNumbers()){const pred=TG.value(m,p.x);return {pred,real:p.y,error:Math.abs(p.y-pred),up:p.y>pred}}
  const prob=TG.probability(m,p),target=p.label===0?1:0;return {prob,target,predicted:TG.predict(m,p),error:Math.abs(target-prob)}}
 // The equation of a line rule in the experiment's own units: y = m·x + c.
 function lineEq(r){const c=cfg(),sx=c.x[2]||1,sy=c.y[2]||1,ox=c.x[3]||0,oy=c.y[3]||0,m=(r.b-r.a)/10*sy/sx,k=r.a*sy+oy-m*ox;return {m,c:k}}
 // The average error right now, as Rio explains it: every example's error added up, divided by how many there are.
 function avgParts(m){const errs=state.records.map(p=>TG.errorOf(m,p)).map(e=>tgNumbers()?dv(e):e);const sum=errs.reduce((s,e)=>s+e,0);return {errs,sum,n:errs.length,value:sum/Math.max(1,errs.length)}}
 // What Rio needs to talk about the grade stages (lesson.ts).
 function gradeInfo(){const t=state?.tg||{},c=cfg(),name=n=>c.labels?.[n]??null,r2=v=>+v.toFixed(2),r1=v=>+v.toFixed(1),num=tgNumbers(),
   info={kind:tgKind(),unit:c.y[1]||'',trained:!!t.done,frozen:!!t.frozen,playing:!!t.playing,ran:!!t.ran,trainSize:state.records.length,step:t.step||0};
  if(t.history?.length){const e=v=>num?r1(dv(v)):r2(v);info.errorStart=e(t.history[0]);if(t.done){info.errorEnd=e(t.history.at(-1));info.rounds=t.history.length-1;info.allRight=!wrongSide(t.model)}}
  if(state.phase==='train'&&t.model&&!t.done){const p=t.step===0?nextPoint():t.update?.point;if(p){const j=t.step===0?judge(t.model,p):judge(t.update.before,p);
    info.example=num?{x:format(p.x,'x'),pred:r1(format(j.pred,'y')),real:r1(format(j.real,'y')),error:r1(Math.abs(r1(format(j.real,'y'))-r1(format(j.pred,'y')))),up:j.up}:{says:name(j.predicted),real:name(p.label),prob:r2(j.prob),target:j.target,error:r2(j.error),right:j.predicted===p.label}}
   if(t.update){const u=t.update;if(tgKind()==='circle'){const d=m=>Math.hypot(m.x-u.point.x,m.y-u.point.y);info.nudge={grew:u.after.r>u.before.r,toward:d(u.after)<d(u.before)}}
    else if(num)info.nudge={up:TG.value(u.after,u.point.x)>TG.value(u.before,u.point.x)};
    else info.nudge={toward:TG.errorOf(u.after,u.point)<TG.errorOf(u.before,u.point)};
    const a=avgParts(t.model);info.avg={sum:num?r1(a.sum):r2(a.sum),n:a.n,value:num?r1(a.value):r2(a.value)}}}
  if(t.testIds)info.split={train:state.phase==='split'?state.records.length-t.testIds.length:state.records.length,test:t.testIds.length};
  if(state.actual&&['error','complete'].includes(state.phase)){if(num){const pr=predictFrozen(c.newCase);info.numError={x:format(c.newCase.x,'x'),pred:r1(format(pr,'y')),real:r1(format(state.actual.y,'y')),error:r1(Math.abs(r1(format(state.actual.y,'y'))-r1(format(pr,'y'))))}}else{const m=predictFrozen(c.newCase);info.model=name(m);info.error=m===state.actual.label?0:1}}
  if(t.test){info.testCount=t.collect?CHECK_N:t.test.length;info.testBoth=checkBoth();if(t.collect){info.collected=t.test.length;info.checkReady=checkReady();if(!num&&t.test.length>=CHECK_N&&!checkBoth())info.missing=name(TG.counts(t.test).findIndex(k=>!k))}
   if(t.tested){const r=testMetrics();info.test=num?(()=>{const sum=r.rows.reduce((s,x)=>s+Number(gap(x.y,x.predicted)),0);return {total:r.total,sum:r1(sum),average:r1(r.total?sum/r.total:0)}})():{right:r.right,total:r.total,percent:Math.round(r.accuracy),score:[r.classes[0].right,r.classes[0].total],miss:[r.classes[1].right,r.classes[1].total]}}}
  if(['explore','evaluate'].includes(state.phase)&&state.rule){const r=state.rule;if(r.type==='circle'&&Math.abs(r.rx-r.ry)<.05)info.eq={type:'circle',cx:r1(format(r.x,'x')),cy:r1(format(r.y,'y')),r:r1(r.rx*(c.x[2]||1))};else if(r.type==='line'){const e=lineEq(r);info.eq={type:'line',m:r1(e.m),c:r1(e.c)}}}
  return info}
 // Each group's own mark and colour, as on the graph (● the first group in violet, ◆ the second in orange).
 const tgMark=n=>`<i class="tg-m tg-m${n}">${n===1?'◆':'●'}</i>`;
 // The average error after each round of training, as a chart with axes (Round across, Average error up). One point
 // is added per round while it trains; when it stops, the last round is marked.
 function errorChart(hist,done){const num=tgNumbers(),val=v=>num?dv(v):v,W=300,H=150,L=40,R=12,T=12,B=34,rounds=Math.max(6,hist.length),top0=Math.max(...hist.map(val)),top=num?Math.max(1,Math.ceil(top0)):Math.max(.1,Math.ceil(top0*10)/10),
   px=i=>L+i*(W-L-R)/rounds,py=v=>T+(1-val(v)/top)*(H-T-B),pts=hist.map((v,i)=>px(i).toFixed(1)+','+py(v).toFixed(1)).join(' ');
  let g='';for(let i=0;i<=rounds;i++)g+=`<path d="M${px(i)} ${T}V${H-B}" class="tg-cg"/>`+(i%(rounds>8?2:1)?'':`<text x="${px(i)}" y="${H-B+16}" text-anchor="middle">${i}</text>`);
  for(const v of [0,top/2,top])g+=`<path d="M${L} ${T+(1-v/top)*(H-T-B)}H${W-R}" class="tg-cg"/><text x="${L-6}" y="${T+(1-v/top)*(H-T-B)+4}" text-anchor="end">${+v.toFixed(2)}</text>`;
  const last=hist.length-1;
  return `<svg class="tg-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Average error after each round">${g}<path d="M${L} ${T}V${H-B}H${W-R}" class="tg-ca"/><text x="${(L+W-R)/2}" y="${H-3}" text-anchor="middle" class="tg-cl">${grade()===10?'Round (epoch)':'Round'}</text>`+
   `<polyline points="${pts}" fill="none" stroke="#7050bd" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${hist.map((v,i)=>`<circle cx="${px(i)}" cy="${py(v)}" r="4" fill="#7050bd"/>`).join('')}`+
   (done&&last>0?`<circle cx="${px(last)}" cy="${py(hist[last])}" r="8" fill="none" stroke="#2f6d53" stroke-width="2.5"/><text x="${Math.min(px(last),W-R-20)}" y="${Math.max(T+10,py(hist[last])-14)}" text-anchor="middle" class="tg-cstop">Stopped</text>`:'')+'</svg>'}
 // A calculation line Rio builds as she says it: hidden until her cue reaches its number (calc cues, handCue).
 const calcRow=(k,html,cls='')=>`<p class="tg-calc ${cls}${guide.lock&&(state.tg?.calc??99)<k?' tg-later':''}" data-calc="${k}">${html}</p>`;
 // Part of one calculation line, shown the same way (so a whole sum reads on one line).
 const calcPart=(k,html,cls='')=>`<span class="tg-calc ${cls}${guide.lock&&(state.tg?.calc??99)<k?' tg-later':''}" data-calc="${k}">${html}</span>`;
 // A number's error, built line by line: the bigger value minus the smaller one (a distance is never below zero).
 function gapCalc(real,pred,u1){const a=f1(format(real,'y')),b=f1(format(pred,'y')),hi=Math.max(+a,+b),lo=Math.min(+a,+b);return '<p class="tg-sum">'+calcPart(1,'Error = bigger − smaller')+calcPart(2,' = '+hi+' − '+lo)+calcPart(3,' = <b>'+f1(hi-lo)+u1+'</b>','tg-calc-end')+'</p>'}
 // A numbered step card: what happens, then what it shows.
 const stepCard=(n,title,body,tg)=>`<div class="tg-step"${tg?` data-tg="${tg}"`:''}><span class="tg-step-n">${n}</span><div><h4>${title}</h4>${body}</div></div>`;
 function gradePanel(){const t=state.tg||{},c=cfg(),L=n=>esc(c.labels[n]),mark=tgMark,ph=state.phase,g=grade(),num=tgNumbers(),fx=v=>format(v,'x'),fy=v=>format(v,'y'),u1=yUnit(),
   split=n=>`<span>${mark(0)} ${L(0)} <b>${n[0]}</b> · ${mark(1)} ${L(1)} <b>${n[1]}</b></span>`,where=p=>esc(c.x[0])+' '+shown(p.x,'x')+(c.controls.length>1?' · '+esc(c.y[0])+' '+shown(p.y,'y'):'');let h='';
  if(ph==='split'&&t.testIds){const ids=new Set(t.testIds),tr=state.records.filter(p=>!ids.has(p.id)),te=state.records.filter(p=>ids.has(p.id)),groups=n=>num?'':split(TG.counts(n));
   h=`<h3>Two sets of data <span>${state.records.length} ${tgWord(2)}</span></h3><div class="tg-set tg-set-train"><b><i class="tg-dot"></i> Training data · ${tr.length} ${tgWord(2)}</b>${groups(tr)}<small>The ${machineWord()} learns from these.</small></div><div class="tg-set tg-set-test"><b><i class="tg-dot ring"></i> Testing data · ${te.length} ${tgWord(2)}</b>${groups(te)}<small>Kept aside, for the test at the end.</small></div>${button('Teach the machine →','tg-train','ae-primary')}`}
  if(ph==='train'&&t.model){const u=t.update,n=state.records.length,hist=t.history,head=`<h3>How the ${machineWord()} learns <span>${n} training ${tgWord(2)}</span></h3>`;
   if(!t.ran&&t.step===0){
    // The first example, step by step: the guess, the real answer, and the error between them.
    const p=nextPoint(),j=judge(t.model,p);
    h=head+stepCard(1,'It picks one '+tgWord(),`<p class="tg-big-line">${where(p)}</p>`,'throw')+
     (num?stepCard(2,'Its line predicts',`<p class="tg-big-line">${f1(format(j.pred,'y'))}${u1}</p>`,'says')+stepCard(3,'The real '+esc(c.y[0].toLowerCase())+' is',`<p class="tg-big-line">${f1(format(j.real,'y'))}${u1}</p>`,'real')+
       stepCard(4,'Error: the distance between them',gapCalc(j.real,j.pred,u1),'error')
     :stepCard(2,'It guesses',`<p class="tg-big-line">${mark(j.predicted)} ${L(j.predicted)}</p><p class="tg-note">${L(0)}? It says <b>${f2(j.prob)}</b> <small>(0 = no, 1 = yes)</small></p>`,'says')+
       stepCard(3,'The real answer',`<p class="tg-big-line">${mark(p.label)} ${L(p.label)}</p><p class="tg-note">${L(0)}? ${j.target?'Yes':'No'}, so the right number is <b>${j.target}</b></p>`,'real')+
       stepCard(4,'The error: how far off the guess is','<p class="tg-sum">'+calcPart(1,'Error = '+(j.target===1?'1 − '+f2(j.prob):f2(j.prob)+' − 0'))+calcPart(2,' = <b>'+f2(j.error)+'</b>','tg-calc-end')+'</p>'+calcRow(3,'0 = exactly right · 1 = completely wrong','tg-note'),'error'))+
     `<div class="tg-buttons">${button('One step','tg-step','ae-primary')}</div>`}
   else if(!t.ran){
    // After one step: the update, what a round is, and the average error, each built as Rio explains it.
    const a=avgParts(t.model),fmt=v=>num?f1(v):f2(v),shownErrs=a.errs.length>4?a.errs.slice(0,3).map(fmt).join(' + ')+' + …':a.errs.map(fmt).join(' + ');
    let change='';if(tgKind()==='circle'){const b=u.before,m=t.model;change=calcRow(1,'Centre ('+f1(b.x)+', '+f1(b.y)+') → <b>('+f1(m.x)+', '+f1(m.y)+')</b> · radius '+f1(b.r)+' → <b>'+f1(m.r)+'</b>')}
    else{const e0=lineEq(asRule(u.before)),e1=lineEq(asRule(t.model)),eq=e=>'y = '+f1(e.m)+'x '+(e.c<0?'− ':'+ ')+f1(Math.abs(e.c));change=calcRow(1,eq(e0)+' → <b>'+eq(e1)+'</b>')}
    h=head+stepCard('✓','The update',change+`<p class="tg-note">Big error → big change. Small error → small change.</p>`,'nudge')+
     stepCard('↻','One round',calcRow(2,'Every training '+tgWord()+' used once = <b>1 round</b>'+(g===10?' = <b>1 epoch</b>':''))+`<p class="tg-note">${n} ${tgWord(2)} → ${n} updates in each round</p>`,'round')+
     stepCard('Ø','Average error','<p class="tg-sum">'+calcPart(3,'Add up: '+shownErrs)+calcPart(4,' = '+fmt(a.sum)+(num?u1:''))+'</p><p class="tg-sum">'+calcPart(5,'Divide by how many: '+fmt(a.sum)+' ÷ '+a.n)+calcPart(6,' = <b>'+fmt(a.value)+(num?u1:'')+'</b>','tg-calc-end')+'</p>','avg')+
     `<div class="tg-buttons">${g===10?button('Run: train → test','tg-run','ae-primary'):button('Play','tg-play','ae-primary')}</div>`}
   else{
    // Training: the average error after each round, until it stops.
    const now=hist.at(-1),fmt=v=>num?f1(dv(v))+u1:f2(v),round=Math.floor(t.step/n);
    h=head+`<div class="tg-chart-box"><div><span>${t.done?'Stopped after '+(hist.length-1)+' rounds'+(g===10?' ('+(hist.length-1)+' epochs)':''):'Round '+(round+1)+(g===10?' (epoch '+(round+1)+')':'')}</span><b>Average error ${fmt(now)}</b></div>${errorChart(hist,t.done)}</div>`+
     (g===10?'':(t.done?button('Freeze the model →','tg-freeze','ae-primary'):`<div class="tg-buttons">${t.playing?button('Pause','tg-pause'):button('Play','tg-play','ae-primary')}</div>`))}}
  if(ph==='error'&&state.actual){const p=c.newCase;
   if(num){const real=state.actual.y,pr=predictFrozen(p);
    h=`<h3>Find the error</h3>`+stepCard(1,'The new '+tgWord(),`<p class="tg-big-line">${where(p)}</p>`,'throw')+stepCard(2,'Your line predicted',`<p class="tg-big-line">${f1(format(pr,'y'))}${u1}</p>`,'says')+stepCard(3,'The real '+esc(c.y[0].toLowerCase()),`<p class="tg-big-line">${f1(format(real,'y'))}${u1}</p>`,'real')+
     stepCard(4,'Error: the distance between them',gapCalc(real,pr,u1),'big')+button(g===8?'Check more '+tgWord(2)+' →':'Finish →',g===8?'tg-test':'complete','ae-primary')}
   else{const m=predictFrozen(p),a=state.actual.label,err=m===a?0:1;
    h=`<h3>Find the error</h3>`+stepCard(1,'The new '+tgWord(),`<p class="tg-big-line">${where(p)}</p>`,'throw')+stepCard(2,'Your boundary predicted',`<p class="tg-big-line">${mark(m)} ${L(m)}</p>`,'says')+stepCard(3,'The real answer',`<p class="tg-big-line">${mark(a)} ${L(a)}</p>`,'real')+
     `<div class="tg-big ${err?'bad':'good'}"><strong>${err}</strong><span>error<small>${err?'They don’t match: error 1':'They match: error 0'}</small></span></div>`+button(g===8?'Check more '+tgWord(2)+' →':'Finish →',g===8?'tg-test':'complete','ae-primary')}}
  if(ph==='testset'&&t.test){const r=t.collect?null:testMetrics(),head=g===10?'Testing data':g===9?'New '+tgWord(2):cap1(tgWord(2))+' for checking',count=t.collect&&t.test.length<CHECK_N?t.test.length+' of '+CHECK_N:t.test.length+' '+tgWord(2);
   if(num){const rows=t.test.map((p,i)=>{const seen=!t.collect&&i<t.shown,pr=seen?predictFrozen(p):null;return `<tr><td>${i+1}</td><td>${fx(p.x)}</td><td>${f1(format(p.y,'y'))}</td><td>${seen?f1(format(pr,'y')):'?'}</td><td>${seen?'<b>'+gap(p.y,pr)+'</b>':''}</td></tr>`}).join(''),errs=r?r.rows.map(x=>gap(x.y,x.predicted)):[],sum=errs.reduce((s,e)=>s+Number(e),0),avg=errs.length?sum/errs.length:0;
    h=`<h3>${head} <span>${count}</span></h3>`+(t.tested?`<div class="tg-big good"><strong>${f1(avg)}${u1}</strong><span>average error<small>how far off the line is, on average</small></span></div>`+calcRow(1,'Add up the errors: '+(errs.length>5?errs.slice(0,4).join(' + ')+' + …':errs.join(' + '))+' = '+f1(sum))+calcRow(2,'Divide by how many: '+f1(sum)+' ÷ '+r.total+' = <b>'+f1(avg)+u1+'</b>','tg-calc-end'):'')+
     `<div class="ae-table-wrap"><table><thead><tr><th>#</th><th>${esc(c.x[0])}</th><th>Real${u1}</th><th>${g===8?'Your line':cap1(machineWord())}</th><th>Error</th></tr></thead><tbody>${rows}</tbody></table>${t.test.length?'':'<p class="ae-table-empty">Each new '+tgWord()+' appears here.</p>'}</div>`+
     (t.tested?button(g>=9?'Predict something new →':'Finish →',g>=9?'predict':'complete','ae-primary'):g===10?'':button(t.running?'Checking…':'Find the average error','tg-runtest','ae-primary',t.running||(t.collect&&!checkReady())))}
   else{const n=TG.counts(t.test),rows=t.test.map((p,i)=>{const seen=!t.collect&&i<t.shown,m=seen?predictFrozen(p):null;return `<tr class="${seen&&m!==p.label?'tg-wrong':''}"><td>${i+1}</td><td>${fx(p.x)}</td><td>${fy(p.y)}</td><td>${mark(p.label)}</td><td>${seen?mark(m):'?'}</td><td>${seen?(m===p.label?'✓':'✗'):''}</td></tr>`}).join('');
    h=`<h3>${head} <span>${count}</span></h3>`+(t.test.length&&!t.tested?`<p class="tg-both">${split(n)}</p>`:'')+(t.tested?`<div class="tg-big good"><strong>${Math.round(r.accuracy)}%</strong><span>accuracy<small>how often it is right</small></span></div>`+'<p class="tg-sum">'+calcPart(1,'Right: '+r.right+' out of '+r.total+' → ')+calcPart(2,r.right+' ÷ '+r.total+' = <b>'+Math.round(r.accuracy)+'%</b>','tg-calc-end')+'</p>':'')+
     `<div class="ae-table-wrap"><table><thead><tr><th>#</th><th>${esc(c.x[0])}</th><th>${esc(c.y[0])}</th><th>Real</th><th>${g===8?'Boundary':cap1(machineWord())}</th><th></th></tr></thead><tbody>${rows}</tbody></table>${t.test.length?'':'<p class="ae-table-empty">Each new '+tgWord()+' appears here.</p>'}</div>`+
     (t.tested?button(g>=9?'Predict something new →':'Finish →',g>=9?'predict':'complete','ae-primary'):g===10?'':button(t.running?'Checking…':'Check accuracy','tg-runtest','ae-primary',t.running||(t.collect&&!checkReady())))}}
  const swap=ph!==lastPanel;lastPanel=ph;
  return `<aside class="ae-data-panel tg-panel${swap?' tg-swap':''}" data-phase="${ph}" aria-label="${gradeTitle(ph)||''}">${h}</aside>`}
 let lastPanel=null;
 // ── Rio's hand (grade games): every "how to" is shown, not only said. Each of Rio's sentences can carry a cue
 // (lesson.ts → canvas:view demoCue) saying what the hand does: point at something, press a button, follow a dot
 // she is moving, or work the sliders. A cue can also carry "calc:N", which shows the panel's calculation up to its
 // line N as she says it ("point:error|calc:2"). The hand looks for its target every frame, so it follows anything
 // that moves or is drawn again. Nothing it does is recorded: the slider demo puts the student's settings back.
 const HAND_AT={controls:'.ae-scene-tools, .ae-workspace > .ae-tools',legend:'.tg-legend',axes:'.tg-axis-key',table:'.ae-data-panel .ae-table-wrap',board:'.ae-surface',graph:'.ae-graph',ring:'.tg-ring',model:'.tg-model',own:'.tg-own',throw:'[data-tg="throw"]',says:'[data-tg="says"]',real:'[data-tg="real"]',error:'[data-tg="error"]',errbar:'[data-tg="errbar"]',nudge:'[data-tg="nudge"]',round:'[data-tg="round"]',avg:'[data-tg="avg"]',calc:'.tg-calc:not(.tg-later):last-of-type',eq:'.tg-eq',chart:'.tg-chart',trainset:'.tg-set-train',testset:'.tg-set-test',hollow:'.tg-hollow',grey:'.tg-hollow',big:'.tg-big, .tg-errbar.big',errstar:'.tg-errstar',star:'.ae-demo-star',chip:'.ae-demo-chip.on',newstar:'.ae-graph .ae-star:not(.ae-demo-star)',row:'.tg-demo-row',world:'.tg-world',outcome:'.ae-surface'};
 // A rounded pointer in Rio's violet with a white edge (the junior look's cursor), tip at (5, 3).
 const HAND_SVG='<svg viewBox="0 0 40 44" width="40" height="44" aria-hidden="true"><path d="M5.5 3.2v30.4c0 1.2 1.4 1.8 2.3 1l7-6.6 5 11.2c.4.8 1.3 1.1 2 .8l3.9-1.8c.8-.4 1.1-1.3.8-2.1l-5-11 9.5-.6c1.2-.1 1.7-1.5.9-2.3L7.8 2.4c-.9-.8-2.3-.2-2.3 1z" fill="#6c5cf5" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg>';
 // The demo try for each experiment: one that lands in the first group (a Score, Falls back… ) or any hour.
 const DEMO_AIM={target:{x:4.2,y:5.8},rocket:{x:3,y:6},candle:{x:3,y:0}};
 const demoAim=()=>DEMO_AIM[cfg().id]||{x:4,y:5};
 let hand={cue:null,raf:0,el:null,saved:null,anim:null,x:null,y:null,t:0};
 function handEl(){if(!hand.el||!hand.el.isConnected){hand.el=document.createElement('div');hand.el.className='tg-hand';hand.el.hidden=true;hand.el.innerHTML='<i class="tg-hand-halo"></i><div class="tg-hand-in">'+HAND_SVG+'<i class="tg-hand-ripple"></i></div>';document.body.appendChild(hand.el)}return hand.el}
 // The panel's calculations, shown up to line n (Infinity: all of them, once Rio has finished or been skipped).
 function revealCalc(n){const t=state?.tg;if(!t||t.calc===n)return;t.calc=n;qa('.tg-calc[data-calc]').forEach(el=>el.classList.toggle('tg-later',Number(el.dataset.calc)>n))}
 function handCue(cue){if(!grade()||home||!state){hideHand();return}
  const parts=String(cue||'').split('|');cue=parts.find(p=>p&&!p.startsWith('calc:'))||null;const calc=parts.find(p=>p.startsWith('calc:'));if(calc)revealCalc(Number(calc.slice(5)));
  const slider=['slide-x','slide-y','throw','row'].includes(cue);if(!slider)endSliderDemo();
  hand.cue=cue||null;hand.anim=null;if(!hand.cue){hideHand(true);return}
  if(slider)sliderDemo(cue);
  // Grade 10's test runs by itself, as Rio says it does (and on its own after a while if she doesn't).
  if(cue==='run-test'&&state.phase==='testset'&&grade()===10)runTest();
  // Grade 10 freezes its model once Rio has said why training stopped (and on its own after a while if she doesn't).
  if(cue==='freeze'&&state.phase==='train'&&grade()===10&&state.tg?.done)freezeModel();
  if(!hand.raf)hand.raf=requestAnimationFrame(handFrame)}
 function hideHand(keepCalc){hand.cue=null;cancelAnimationFrame(hand.raf);hand.raf=0;if(hand.el){hand.el.classList.remove('on');hand.el.dataset.mode=''}endSliderDemo();if(!keepCalc)revealCalc(Infinity)}
 // What the cue points at, and how: 'tap' presses, 'drag' holds a dot that is moving, 'point' rests and bobs.
 function handTarget(cue){if(!cue)return null;const [kind,arg]=cue.includes(':')?cue.split(/:(.*)/):[cue,''];
  const button_=name=>[...root.querySelectorAll('button')].find(b=>b.offsetParent&&b.textContent.replace(/\s+/g,' ').trim().toLowerCase().startsWith(name.toLowerCase()));
  const lastSlider=()=>q('[data-control="y"]')||q('[data-control="x"]');
  switch(kind){
   case'press':return {el:button_(arg),mode:'tap'};
   case'point':{if(arg==='calc'){const shown=[...qa('.tg-calc[data-calc]')].filter(e=>!e.classList.contains('tg-later'));return {el:shown.at(-1),mode:'point'}}return {el:q(HAND_AT[arg]||arg),mode:'point',edge:arg==='model'||arg==='own'}}
   // The sliders' demo: the hand holds each slider's knob and slides it; for the try it lets go of the last slider.
   case'slide-x':case'slide-y':return {el:q(`[data-control="${kind==='slide-x'?'x':'y'}"]`),mode:'drag',thumb:true};
   case'throw':return {el:lastSlider(),mode:'point',thumb:true};
   case'run-test':return {el:q('.tg-unchecked')||q(HAND_AT.table),mode:'point'};
   case'row':return {el:q('.tg-demo-row')||q(HAND_AT.table),mode:'point'};
   case'circle-move':case'circle-size':case'line-move':case'line-tilt':case'curve-bend':case'curve-ends':return {el:q('.ae-handle.ae-demo-glow'),mode:'drag'};
   case'shapes':case'draw':return {el:q('.ae-demo-glow'),mode:'point'};
   case'undo-reset':case'sides':return {el:q('.ae-demo-glow'),mode:'tap'};
   case'check':return {el:q('[data-act="check"]'),mode:'tap'};
   case'pd-star':case'pd-side':case'pd-up':return {el:q(HAND_AT.star),mode:'point'};
   case'pd-answer':case'pd-across':return {el:q(HAND_AT.chip)||q(HAND_AT.star),mode:'point'};
   case'pd-turn':return {el:q(HAND_AT.newstar),mode:'point'};
  }return null}
 function handFrame(now){hand.raf=0;if(!hand.cue||!state||home){hideHand(true);return}const h=handEl(),t=handTarget(hand.cue),el=t?.el;
  if(!el||!el.getClientRects().length){h.classList.remove('on');hand.raf=requestAnimationFrame(handFrame);return}
  const r=el.getBoundingClientRect();let x=r.left+r.width/2,y=r.top+r.height/2;
  if(t.thumb){const v=Number(el.value),min=Number(el.min||0),max=Number(el.max||10);x=r.left+9+(r.width-18)*(v-min)/(max-min)}
  else if(t.edge){x=r.right-2;y=r.top+r.height/2}
  else if(r.width<56&&r.height<56&&el.closest('svg')){x=r.right-3;y=r.bottom-3}
  else if(r.width>220||r.height>160){y=r.top+Math.min(r.height/2,90)}
  // In the side panel the tip rests on the middle of what it shows.
  if(t.mode==='point'&&!t.thumb&&el.closest('.ae-data-panel, .ae-side-panel')){x=r.left+r.width/2;y=r.top+r.height/2}
  // Glide: a critically damped follow, quicker when holding something that moves (a slider, a handle).
  const dt=Math.min(.05,Math.max(0,((now||performance.now())-(hand.t||now||0))/1000));hand.t=now||performance.now();
  if(hand.x==null||h.hidden||reduced()){hand.x=x;hand.y=y}else{const k=1-Math.exp(-dt*(t.mode==='drag'?26:7.5));hand.x+=(x-hand.x)*k;hand.y+=(y-hand.y)*k}
  h.hidden=false;h.classList.add('on');h.dataset.mode=Math.hypot(x-hand.x,y-hand.y)>6&&t.mode!=='drag'?'move':t.mode;h.style.transform=`translate3d(${(hand.x-5).toFixed(1)}px,${(hand.y-3).toFixed(1)}px,0)`;
  hand.raf=requestAnimationFrame(handFrame)}
 // The slider demo, in steps (each a sentence): slide the first slider, the second (if there is one), let go (the
 // try), and the row it adds to the table.
 function sliderDemo(cue){if(!['simulate','collect'].includes(state.phase))return;if(!hand.saved)hand.saved={x:state.x,y:state.y};const c=cfg(),aim=demoAim();
  const setSlider=(axis,v)=>{state[axis]=v;const el=q(`[data-control="${axis}"]`);if(el){el.value=v;if(el.nextElementSibling)el.nextElementSibling.textContent=shown(v,axis)}};
  const scene=()=>{const s=q('.ae-surface');if(s)s.innerHTML=sceneSVG()};
  const slide=(axis,to,done)=>{const from=state[axis],t0=performance.now(),run=now=>{if(hand.cue!=='slide-'+axis)return;const k=Math.min(1,(now-t0)/1300),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;setSlider(axis,+(from+(to-from)*e).toFixed(1));scene();if(k<1)requestAnimationFrame(run);else done?.()};requestAnimationFrame(run)};
  state.running=false;state.last=null;
  if(cue==='slide-x'){setSlider('y',hand.saved.y);scene();slide('x',aim.x)}
  if(cue==='slide-y'){setSlider('x',aim.x);scene();slide('y',aim.y)}
  if(cue==='throw'||cue==='row'){setSlider('x',aim.x);if(c.controls.length>1)setSlider('y',aim.y);const y=c.measure?c.measure(aim.x):aim.y,shot={id:'e',x:aim.x,y,label:c.truth?c.truth(aim.x,y):undefined};
   const land=()=>{state.running=false;state.last=shot;scene();if(cue==='row')demoRow(shot)};
   if(cue==='throw'&&!reduced()){state.running=true;scene();setTimeout(()=>{if(hand.cue==='throw')land()},850)}else land()}}
 function demoRow(p){const body=q('.ae-data-panel tbody');if(!body||q('.tg-demo-row'))return;const c=cfg(),last=c.kind==='class'?`<td>${p.label===1?'◇':'●'} ${esc(c.labels[p.label])}</td>`:'';body.insertAdjacentHTML('beforeend',`<tr class="tg-demo-row"><td>e.g.</td><td>${format(p.x,'x')}</td>${tableHasY(c)?`<td>${format(p.y,'y')}</td>`:''}${last}</tr>`);q('.ae-table-empty')?.setAttribute('hidden','')}
 // The demo is over: the student's own settings come back, and nothing from it stays on screen.
 function endSliderDemo(){if(!hand.saved||!state)return;state.x=hand.saved.x;state.y=hand.saved.y;hand.saved=null;state.running=false;state.last=null;if(['simulate','collect'].includes(state.phase))render()}
 function bindGraph(){const graph=q('.ae-graph'),scene=q('.ae-scene');if(scene&&(cfg().id==='target'||cfg().tap)&&(['simulate','collect'].includes(state.phase)||tgChecking()))scene.onpointerdown=e=>{if(state.running||state.awaitingLabel||state.walk||e.button>0)return;const p=svgPoint(scene,e);const B=grade()?tgBoard():{o:[290,380],k:32},bx=(p.x-B.o[0])/B.k,by=(B.o[1]-p.y)/B.k;if(bx<0||bx>10||by<0||by>10)return;e.preventDefault();state.x=clamp(bx);state.y=clamp(by);if(tgChecking())checkThrow();else trial()};if(!graph||state.phase==='transform')return;
 const position=e=>{let p=svgPoint(graph,e),d=activeDomain;return {x:clamp(invX(p.x),d.xMin,d.xMax),y:clamp(invY(p.y),d.yMin,d.yMax)}};
 graph.onpointerdown=e=>{if(e.button!==undefined&&e.button!==0)return;if(state.phase==='predict'){if(cfg().kind!=='class'){state.prediction=position(e).y;save();render()}return}if(!['explore','evaluate'].includes(state.phase))return;let h=e.target.closest('[data-handle]');if(h&&state.tool==='edit'){e.preventDefault();stash();let id=h.dataset.handle;graph.setPointerCapture(e.pointerId);graph.onpointermove=ev=>{adjust(id,position(ev));changed();const stage=document.createElement('div');stage.innerHTML=graphSVG(true);graph.innerHTML=stage.firstElementChild.innerHTML;updateEquationBox();};const end=()=>{graph.onpointermove=null;graph.onpointerup=null;graph.onpointercancel=null;graph.onlostpointercapture=null;render()};graph.onpointerup=end;graph.onpointercancel=end;graph.onlostpointercapture=end;return}
 if(state.tool==='draw'){e.preventDefault();let ps=[position(e)],draft=q('.ae-draft');graph.setPointerCapture(e.pointerId);graph.onpointermove=ev=>{let p=position(ev);if(SketchMath.distance(p,ps.at(-1))>.045&&ps.length<1000){ps.push(p);draft.setAttribute('d',path(ps))}};const end=cancelled=>{graph.onpointermove=null;graph.onpointerup=null;graph.onpointercancel=null;if(cancelled||ps.length<3){render();return}let simplified=SketchMath.simplify(ps,.04),c=cfg(),r;if(c.tool==='closed'){r=SketchMath.boundary(simplified);if(!r.closed)r={error:'Finish a loop where you started.'};if(!r.error)r={...r,type:'sketch',flip:false}}else {r=SketchMath.regression(simplified);if(!r.error)r={type:'curve',points:r.points,flip:false}}if(r.error){render();say(r.error);return}stash();state.rule=r;state.stroke=ps;state.tool='edit';condenseCurve();changed();render()};graph.onpointerup=()=>end(false);graph.onpointercancel=()=>end(true)} };
 graph.onkeydown=e=>{let h=e.target.closest('[data-handle]');if(!h||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();stash();let id=h.dataset.handle,p=handlePosition(id);p.x+=e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0;p.y+=e.key==='ArrowUp'?.2:e.key==='ArrowDown'?-.2:0;adjust(id,p);changed();render();q(`[data-handle="${id}"]`)?.focus()};
 }
 function svgPoint(svg,e){let p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 function handlePosition(id){let r=state.rule;if(id==='start')return {x:lineX1(),y:E.curveAt(r,lineX1())};if(id==='end')return {x:lineX2(),y:E.curveAt(r,lineX2())};if(id==='moveline')return {x:lineXMid(),y:E.curveAt(r,lineXMid())};if(id==='cutoff')return {x:r.cut,y:5};if(id.startsWith('curve-'))return {...r.points[Number(id.split('-')[1])]};if(id==='size')return r.type==='zone'?{x:r.x+r.w,y:r.y+r.h}:{x:r.x+r.rx,y:r.y+r.ry};return r.type==='zone'?{x:r.x+r.w/2,y:r.y+r.h/2}:{x:r.x,y:r.y}}
 function pivotLine(r,fixedX,fixedY,movedX,movedY){const slope=(movedY-fixedY)/(movedX-fixedX);r.a=fixedY-slope*fixedX;r.b=fixedY+slope*(10-fixedX)}
 function adjust(id,p){let r=state.rule,d=activeDomain;p={x:clamp(p.x,d.xMin,d.xMax),y:clamp(p.y,d.yMin,d.yMax)};const sx=d.xMax-d.xMin,sy=d.yMax-d.yMin,minW=.04*sx,minH=.04*sy;
 if(id==='start')pivotLine(r,lineX2(),E.curveAt(r,lineX2()),lineX1(),p.y);else if(id==='end')pivotLine(r,lineX1(),E.curveAt(r,lineX1()),lineX2(),p.y);else if(id==='moveline'){const dy=p.y-E.curveAt(r,lineXMid());r.a+=dy;r.b+=dy}else if(id==='cutoff')r.cut=p.x;
 else if(id.startsWith('curve-')){const idx=Number(id.split('-')[1]),pts=r.points,gap=.03*sx,lo=idx>0?pts[idx-1].x+gap:d.xMin,hi=idx<pts.length-1?pts[idx+1].x-gap:d.xMax;pts[idx].x=clamp(p.x,lo,hi);pts[idx].y=p.y}
 else if(id==='move'){if(r.type==='zone'){r.x=clamp(p.x-r.w/2,d.xMin,Math.max(d.xMin,d.xMax-r.w));r.y=clamp(p.y-r.h/2,d.yMin,Math.max(d.yMin,d.yMax-r.h))}else{r.x=clamp(p.x,d.xMin+r.rx,Math.max(d.xMin+r.rx,d.xMax-r.rx));r.y=clamp(p.y,d.yMin+r.ry,Math.max(d.yMin+r.ry,d.yMax-r.ry))}}
 else if(id==='size'){if(r.type==='zone'){r.w=clamp(p.x-r.x,minW,Math.max(minW,d.xMax-r.x));r.h=clamp(p.y-r.y,minH,Math.max(minH,d.yMax-r.y))}else{r.rx=clamp(Math.abs(p.x-r.x),minW,Math.max(minW,Math.min(r.x-d.xMin,d.xMax-r.x)));r.ry=clamp(Math.abs(p.y-r.y),minH,Math.max(minH,Math.min(r.y-d.yMin,d.yMax-r.y)))}}}
 function onClick(e){let b=e.target.closest('button');if(!b||!root.contains(b))return;if(b.disabled)return;if(guide.lock&&b.dataset.act!=='home')return;if(b.dataset.observation!==undefined){if(state.awaitingLabel&&state.pending)finishTrial(state.pending.x,state.pending.y,Number(b.dataset.observation));return}if(b.dataset.predict!==undefined){state.prediction=Number(b.dataset.predict);save();render();return}if(b.dataset.act?.startsWith('tg-')&&grade()){gradeAction(b.dataset.act);return}switch(b.dataset.act){case'lab-more':if(!lab())return;state.phase='collect';save();render();break;case'lab-fit':if(!lab()||!state.records.some(p=>p.label===0)||!state.records.some(p=>p.label===1))return;startFit();break;case'collect-start':if(!focused()||state.phase!=='intro')return;state.phase='simulate';save();render();break;case'home':if(EMBED){try{window.parent.postMessage({type:'ai-explorer:exit'},location.origin)}catch{}return}cancel();save();home=true;render();break;case'select':{const idx=Number(b.dataset.index);if(Number.isInteger(idx)&&idx>=0&&idx<configs.length){progress.index=idx;begin()}break}case'retry':begin();break;case'sound':if(state.running)return;progress.sound=!progress.sound;save();render();break;case'restart':cancel();progress={index:0,completed:[],sound:progress.sound};state=null;home=true;save();render();break;case'pip':if(state.running)return;state.collapsed=!state.collapsed;render();break;case'trial':trial();break;case'transform':if(!state.running&&!state.awaitingLabel&&state.records.length>=cfg().trials)transform();break;case'shape':stash();state.rule=shapeDefault(b.dataset.shape);state.tool='edit';changed();render();break;case'draw':if(state.tool==='draw'){state.tool='edit';render();break}state.tool='draw';render();say(cfg().tool==='closed'?'Draw one closed loop.':'Draw from edge to edge.');break;case'undo':if(undo.length){state.rule=undo.pop();changed();render()}break;case'reset':stash();state.rule=defaultRule(cfg(),fittedDomain());state.attempted=false;state.result=null;state.tool='edit';state.phase='explore';save();render();break;case'flip':stash();state.rule.flip=!state.rule.flip;changed();render();break;case'check':check();break;case'predict':showPrediction();break;case'reveal':reveal();break;case'complete':{state.phase='complete';const already=progress.completed.includes(progress.index);if(!already)progress.completed.push(progress.index);state.message=cfg().reveal||'Nice! One more.';save();render();notify('activity-completed');if(!already&&progress.completed.length===configs.length)notify('journey-completed');break}case'replay':state.returnPhase=state.phase;state.phase='simulate';state.message='Try it again.';render();break;}}
 function onInput(e){let el=e.target;if(guide.lock)return;if(el.dataset.control){if(state.running||state.awaitingLabel)return;clearTimeout(autoTimer);state.last=null;state[el.dataset.control]=Number(el.value);el.nextElementSibling.textContent=shown(Number(el.value),el.dataset.control);q('.ae-surface').innerHTML=tgChecking()?checkScene():sceneSVG();bindGraph();save()}if(el.hasAttribute('data-prediction')){let n=Number(el.value),axis=cfg().y;state.prediction=el.value===''||!el.validity.valid?null:clamp((n-(axis[3]||0))/axis[2]);q('[data-act="reveal"]').disabled=state.prediction===null;q('.ae-surface').innerHTML=graphSVG();bindGraph();save()}}
 function onRecord(e){let el=e.target.closest('[data-record]');if(guide.lock||!el||!state||state.running||state.awaitingLabel)return;if(grade()&&!['simulate','collect','explore','evaluate'].includes(state.phase))return;let r=state.records.find(p=>String(p.id)===el.dataset.record);if(!r)return;if(lab()){state.labSelected=r.id;render();return}say(`Try ${r.id}: ${shown(r.x,'x')}.`);if(e.target.closest('.ae-graph')){state.last=r;state.x=r.x;state.y=r.y;state.phase='collect';render()}}
 function onKey(e){if(lab()&&!guide.lock&&['Enter',' '].includes(e.key)&&e.target.closest('.ae-point')){e.preventDefault();onRecord(e);return}if(guide.lock&&e.key!=='Tab'&&e.target.closest('.ae-workspace')){e.preventDefault();e.stopPropagation()}}
 const blockFocused=e=>{if(focused()&&(guide.lock||held)&&e.target.closest('.ae-workspace')){e.preventDefault();e.stopImmediatePropagation()}};
 ['pointerdown','click','keydown','input'].forEach(t=>root.addEventListener(t,blockFocused,true));
 const introFinished=()=>{if(!focused()||state?.phase!=='intro')return;const s0=cfg().sequence[0];setIntroScene(s0[0],s0[1],false,false);state.phase='simulate';guide={at:null,lock:true,rows:[]};save();render()};
 root.addEventListener('ai-explorer:intro-finished',introFinished);
 root.addEventListener('keydown',onKey,true);root.addEventListener('click',onClick);root.addEventListener('input',onInput);root.addEventListener('change',e=>{if(e.target.dataset?.control)scheduleRecord()});root.addEventListener('click',onRecord);render();
 return {hold(on){held=!!on;applyGuide();if(!held){const due=heldFns;heldFns=[];due.forEach(h=>{if(active&&h.e===epoch)h.fn()})}},getProgress:()=>JSON.parse(JSON.stringify({version:1,progress,state})),restore(data){cancel();let ok=restore(data);if(ok){home=false;save();render()}return ok},reset(){cancel();progress={index:0,completed:[],sound:false};state=null;home=true;save();render()},destroy(){active=false;cancel();pointer?.destroy();root.removeEventListener('ai-explorer:intro-finished',introFinished);['pointerdown','click','keydown','input'].forEach(t=>root.removeEventListener(t,blockFocused,true));root.removeEventListener('click',onClick);root.removeEventListener('input',onInput);root.removeEventListener('click',onRecord);root.removeEventListener('keydown',onKey,true);root.innerHTML=''}};
}
window.AIExplorer={mount};
})();


