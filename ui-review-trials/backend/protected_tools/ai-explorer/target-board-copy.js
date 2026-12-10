/* Isolated variant: never mutate the source activity. */
(function(){
const counts=rs=>({score:rs.filter(p=>p.label===0).length,miss:rs.filter(p=>p.label===1).length,total:rs.length});
function create(source){return {...source,id:'target-copy',title:'Target Board Copy',trials:12,action:'Record throw',tap:true,edit:'Fit a boundary to your evidence',hook:'Can a boundary predict which throws score?',sequence:source.sequence.map(p=>[...p]),controls:[...source.controls],labels:[...source.labels],x:[...source.x],y:[...source.y],newCase:{x:7.1,y:5.8},scene};}
function scene(s){return window.AIExplorerFocused.scene('target',{...s,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches});}
function distribution(rs){const c=counts(rs);return `<div class="lab-distribution" aria-label="Examples in each class">${[['Score',c.score,'score'],['Miss',c.miss,'miss']].map(([label,n,cls])=>`<div class="lab-class-row ${cls}"><div><strong>${label==='Score'?'●':'◇'} ${label}</strong><b>${n} <small>examples</small></b></div><div class="lab-class-track"><i style="width:${c.total?n/c.total*100:0}%"></i></div></div>`).join('')}</div>`;}
function summary(rs){const c=counts(rs),pct=c.total?Math.round(c.score/c.total*100):0;return `<div class="lab-balance" aria-label="Class counts"><div class="lab-counts"><span>● Score <b>${c.score}</b></span><span>◇ Miss <b>${c.miss}</b></span></div><div class="lab-balance-bar" aria-hidden="true"><i style="width:${pct}%"></i></div><small>${c.total?'Share of your collected examples':'Collect examples from both classes'}</small></div>`;}
function samplingMap(records) {
  const marks = records.map(point => {
    const x = 30 + 15 * point.x;
    const y = 170 - 15 * point.y;
    return point.label === 0
      ? `<circle cx="${x}" cy="${y}" r="4" fill="#8056b6" stroke="white"/>`
      : `<rect x="${x-3.5}" y="${y-3.5}" width="7" height="7" transform="rotate(45 ${x} ${y})" fill="#d68b32" stroke="white"/>`;
  }).join('');
  return `<figure class="lab-sample-map"><svg viewBox="0 0 210 200" aria-label="Positions sampled on the fixed board" role="img">
    <rect x="30" y="20" width="150" height="150" fill="white" stroke="#ded9e7"/>
    <circle cx="105" cy="95" r="37.5" fill="#fcf0de" stroke="#c99258"/>
    <path d="M30 95h150 M105 20v150" stroke="#dbd5df" stroke-dasharray="3 4"/>
    ${marks}<g font-size="11" fill="#625b72"><text x="25" y="184">0</text><text x="170" y="184">10</text><text x="10" y="26">10</text><text x="84" y="190">Across</text><text x="4" y="100">Up</text></g>
    </svg><figcaption>Each mark is one of your throws. The ring marks the scoring edge.</figcaption></figure>`;
}
function balance(records) {
  const {score, miss, total} = counts(records);
  const majority = score >= miss ? 'Score' : 'Miss';
  const minority = score >= miss ? 'Miss' : 'Score';
  const correct = Math.max(score, miss);
  const percent = total ? Math.round(correct * 100 / total) : 0;
  const missing = !score || !miss;
  return `<section class="ae-workspace lab-review">
    <div class="ae-work-head"><h2>What did your sample cover?</h2></div>
    <div class="lab-review-main"><div class="lab-sampling-layout">${samplingMap(records)}
      <div><h3>Your ${total} observations</h3>${distribution(records)}</div></div>
      <div class="lab-insight"><h3>Could a guess look accurate?</h3>
      <p>Always predicting <strong>${majority}</strong> gets <strong>${correct} of ${total} right (${percent}%)</strong>. It uses neither coordinate.</p>
      <p>${missing ? `You have no ${minority} throws yet, so the data can’t show how that guess handles them.` : `That guess misses every ${minority} throw. When one class has many more examples, this is how class imbalance can hide errors.`}</p></div>
    </div><aside class="lab-review-actions"><h3>Is this enough evidence?</h3>
    <p>${missing ? `Try adding a ${minority} throw so you can compare both classes.` : 'Look near the scoring edge. Would another throw tell you something new, or are you ready to fit a boundary?'}</p>
    <button data-act="lab-more">Collect more examples</button>
    <button class="ae-primary" data-act="lab-fit" ${missing?'disabled':''}>Plot and fit boundary →</button>
    </aside></section>`;
}
function evidence(rs,matches){const c=counts(rs);if(!matches)return `<div class="lab-evidence"><strong>How will we judge the boundary?</strong><small>Let’s check both classes. A high total can hide mistakes on the smaller group.</small></div>`;const score=rs.filter((p,i)=>p.label===0&&matches[i]).length,miss=rs.filter((p,i)=>p.label===1&&matches[i]).length;return `<div class="lab-evidence" role="status"><span class="lab-eyebrow">CHECK AGAINST OUR COLLECTED DATA</span><strong>${score+miss} / ${c.total} correctly classified</strong><div class="lab-check-row"><span>● Score</span><b>${score} / ${c.score}</b></div><div class="lab-check-row"><span>◇ Miss</span><b>${miss} / ${c.miss}</b></div><small>These are examples we used to fit the boundary. Next, we’ll test a new position.</small></div>`;}
function title(phase){return ({simulate:'Which positions score?',collect:'Which positions score?',transform:'Turn observations into a graph',explore:'Fit a classification boundary',evaluate:'Check the boundary',predict:'Try a new position',reveal:'Compare prediction and observation',complete:'What our experiment showed'})[phase]||'Target Board Copy';}
const number=v=>Number(Number(v).toFixed(1));
function recordStrip(state){
 const collecting=['simulate','collect'].includes(state.phase);
 const p=state.records.find(r=>r.id===state.labSelected)||state.records.at(-1);
 if(!p)return `<div class="lab-record-strip"><span>WHAT WE RECORD</span><strong>Across + Up</strong><span>→</span><strong>Score or Miss</strong></div>`;
 return `<div class="lab-record-strip" aria-label="Recorded observation"><span>${collecting?'RECORDED':'INSPECTING'} · TRY ${p.id}</span><strong>Across ${number(p.x)} · Up ${number(p.y)}</strong><span class="lab-result-label ${p.label===1?'miss':''}">${p.label===0?'● Score':'◇ Miss'}</span>${collecting?'':'<small>Select a point to inspect its observation.</small>'}</div>`;
}
function predictionPanel(state,c,demoActive){
 const revealing=state.phase==='reveal',worked=!revealing&&demoActive&&state.demoCase;
 const p=worked?state.demoCase:c.newCase;
 const actual=revealing&&!state.running&&state.actual;
 return `<aside class="ae-data-panel lab-prediction-panel" aria-label="${worked?'Worked example':'New test position'}"><span class="lab-eyebrow">${worked?'LET’S WORK ONE OUT TOGETHER':revealing?'OUR TEST RESULT':'YOUR PREDICTION'}</span><h3>${worked?'An example with our boundary':'A position we haven’t collected'}</h3><div class="lab-coordinate-pair"><div><span>Across</span><strong>${number(p.x)}</strong></div><div><span>Up</span><strong>${number(p.y)}</strong></div></div><p>${worked?'We’ll use the boundary to work out which group this position belongs to.':'Where does this point sit relative to your boundary? Which group does that suggest?'}</p>${!worked&&state.prediction!=null?`<div class="lab-answer-row"><span>Your prediction</span><strong>${c.labels[state.prediction]}</strong></div>`:''}${actual?`<div class="lab-answer-row"><span>Observed result</span><strong>${c.labels[actual.label]}</strong></div>`:''}<div class="lab-training-note"><strong>${state.records.length} collected examples</strong><p>Those examples helped us fit the boundary. This new position is kept separate so we can test it.</p></div></aside>`;
}
function report(state,c,modelLabel){const n=counts(state.records),correct=state.actual&&state.prediction===state.actual.label;return `<div class="ae-complete lab-report"><span class="lab-eyebrow">OUR INVESTIGATION · TARGET BOARD</span><h2>From observations to a prediction</h2><div class="lab-report-grid"><section><span>01 · OBSERVE</span><h3>${n.total} recorded throws</h3><p>${n.score} Scores and ${n.miss} Misses gave us examples of the two classes.</p></section><section><span>02 · MODEL</span><h3>A classification boundary</h3><p>We adjusted a boundary using those examples, and checked the results for each class.</p></section><section><span>03 · TEST</span><h3>${correct?'This prediction matched':'This prediction differed'}</h3><p>We predicted <strong>${c.labels[state.prediction]??'—'}</strong>. The board showed <strong>${state.actual?c.labels[state.actual.label]:'—'}</strong> at Across ${number(c.newCase.x)}, Up ${number(c.newCase.y)}.</p></section></div><div class="lab-conclusion"><h3>What can we conclude?</h3><p>${state.actual&&modelLabel===state.actual.label?'The boundary’s prediction matched the observed result.' : 'The boundary’s prediction differed from the observed result.'} ${state.prediction!==modelLabel?'Your chosen answer differed from the boundary’s prediction. It helps to check which side the point sits on.':''} To find out how well it works more generally, we would test more new positions from both classes.</p></div><div class="ae-complete-actions"><button data-act="retry">Investigate again</button><button data-act="home" class="ae-primary">All experiments →</button></div></div>`;}
function novel(rs,avoid){for(let i=0;i<100;i++){const p={x:Number((1.3+(i*1.7)%7.4).toFixed(1)),y:Number((2.1+(i*2.3)%6.8).toFixed(1))};if(!rs.some(r=>Math.hypot(r.x-p.x,r.y-p.y)<.15)&&(!avoid||Math.hypot(avoid.x-p.x,avoid.y-p.y)>2))return p;}return {x:5.17,y:4.83};}
window.TargetBoardCopy={create,summary,balance,evidence,novel,counts,title,recordStrip,predictionPanel,report};
})();
