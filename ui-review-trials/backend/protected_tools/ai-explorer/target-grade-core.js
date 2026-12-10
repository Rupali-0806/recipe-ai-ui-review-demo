/* Pure learning logic for the Grade 6–10 copies. Training receives observations, never the board's truth function.
   Three models, one per experiment:
     circle — Target board: a circle that sorts throws into Score (inside) and Miss (outside).
     border — Rocket to orbit: a straight line that sorts launches into the two groups (which side is learned too).
     fit    — Burning candle: a straight line through the measurements, used to predict a number.
   Coordinates are the board's 0–10 units; the line models work on (x−5)/5 so both inputs weigh the same. */
(function(root){
 'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const same=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)<.12;
 const counts=rs=>[rs.filter(p=>p.label===0).length,rs.filter(p=>p.label===1).length];
 function coverage(rs,min=12){
  const n=counts(rs),quadrants=new Set(rs.map(p=>(p.x>=5?1:0)+(p.y>=5?2:0)));
  const edge=rs.filter(p=>Math.abs(Math.hypot(p.x-5,p.y-5)-2.5)<=.65);
  const edgeClasses=new Set(edge.map(p=>p.label));
  return {n,quadrants:quadrants.size,edge:edge.length,ready:rs.length>=min&&Math.min(...n)>=Math.ceil(min*.4)&&quadrants.size===4&&edgeClasses.size===2&&Math.min(...n)/rs.length>=.4};
 }
 const candidates=[[5,5],[1,1],[6.4,6.4],[8.8,8.8],[3.6,6.4],[1.2,8.8],[3.6,3.6],[8.8,1.2],[6.4,3.6],[7.7,5.2],[7.3,5.2],[2.3,4.8],[2.7,4.8],[4.8,7.3],[5.2,7.7],[5.2,2.7],[4.8,2.3],[6,4],[4,6],[6,6],[4,4],[.5,5],[9.5,5],[5,.5],[5,9.5],[6.7,6.7],[3.3,6.7],[3.3,3.3],[6.7,3.3],[7,7],[3,7],[3,3],[7,3]];
 function suggest(rs,truth,min=12,excluded=[]){
  const c=coverage(rs,min),need=c.n[0]<=c.n[1]?0:1;
  const pool=candidates.map(([x,y])=>({x,y,label:truth(x,y)})).filter(p=>![...rs,...excluded].some(r=>same(r,p)));
  const q=p=>(p.x>=5?1:0)+(p.y>=5?2:0),seen=new Set(rs.map(q));
  const edges=new Set(rs.filter(p=>Math.abs(Math.hypot(p.x-5,p.y-5)-2.5)<=.65).map(p=>p.label));
  const priority=p=>(p.label===need?5:0)+(!seen.has(q(p))?3:0)+(Math.abs(Math.hypot(p.x-5,p.y-5)-2.5)<=.65&&!edges.has(p.label)?4:0);
  return pool.sort((a,b)=>priority(b)-priority(a))[0]||null;
 }
 const sig=z=>1/(1+Math.exp(-clamp(z,-35,35))),U=v=>(v-5)/5,SHARP=20;
 // The rough first guess each model starts from: deliberately off, so the first update is easy to see.
 function initial(kind='circle'){
  if(kind==='border'){const a=7,b=4,v0=U(a),v1=U(b),slope=(v1-v0)/2,mid=(v0+v1)/2;return {type:'border',w:[-slope,1,-mid]}}
  if(kind==='fit')return {type:'fit',c:6,m:2};
  return {type:'circle',x:4,y:6,r:1.5};
 }
 // How sure a sorting model is that a point is in the first group (1 = sure, 0 = sure it's the other). A sharp edge (no
 // softening), so the learned boundary settles between the nearest points of the two groups, not inside one of them.
 function probability(m,p){
  if(m.type==='border')return sig(SHARP*(m.w[0]*U(p.x)+m.w[1]*U(p.y)+m.w[2]));
  return sig(m.r*m.r-(p.x-m.x)**2-(p.y-m.y)**2);
 }
 // The fitted line's value (the predicted number) at x.
 const value=(m,x)=>m.c+m.m*U(x);
 function predict(m,p){if(m.type==='original')return root.AIExplorerEvaluation.classify(m.rule,p);if(m.type==='sketch'){let inside=false;const ps=m.points;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside?0:1;}if(m.type==='line')return p.y>=m.a+(m.b-m.a)*p.x/10?(m.flip?1:0):(m.flip?0:1);if(m.type==='border')return probability(m,p)>=.5?0:1;if(m.type==='square')return Math.abs(p.x-m.x)<=m.r&&Math.abs(p.y-m.y)<=m.r?0:1;return Math.hypot(p.x-m.x,p.y-m.y)<=m.r?0:1;}
 // Each group counts equally however many throws it has (weights), so the many Misses don't squeeze the circle smaller.
 const weights=rs=>{const n=counts(rs);return p=>rs.length/(2*Math.max(1,n[p.label]))};
 // When to stop: every training throw on its correct side, and the average error has (almost) stopped going down.
 // A fitted line has no sides to be on: it stops once its average error has stopped going down.
 const settled=(m,rs,drop,round)=>round>=3&&(m.type==='fit'?drop<.02:rs.every(p=>predict(m,p)===p.label)&&drop<.003);
 // One point's error: how far the model's number is from the right one (sorting: its sureness from 1 or 0; a fitted
 // line: its prediction from the measured value).
 const errorOf=(m,p)=>m.type==='fit'?Math.abs(p.y-value(m,p.x)):Math.abs((p.label===0?1:0)-probability(m,p));
 // One update: the model moves to make this point's error smaller, more when the error is bigger.
 function update(m,p,weight=1){
  const before=JSON.parse(JSON.stringify(m));
  if(m.type==='fit'){const pred=value(m,p.x),error=p.y-pred,rate=.5;m.c+=rate*error;m.m+=rate*error*U(p.x);
   return {point:{...p},before,after:JSON.parse(JSON.stringify(m)),predicted:pred,error}}
  const prob=probability(m,p),target=p.label===0?1:0,error=target-prob;
  if(m.type==='border'){const k=.3*weight*error;m.w[0]+=k*U(p.x);m.w[1]+=k*U(p.y);m.w[2]+=k}
  else{const rate=.5*weight;m.x=clamp(m.x+rate*error*(p.x-before.x)/2,0,10);m.y=clamp(m.y+rate*error*(p.y-before.y)/2,0,10);m.r=clamp(m.r+rate*error*before.r/2,.2,6)}
  return {point:{...p},before,after:JSON.parse(JSON.stringify(m)),predicted:predict(before,p),prob,error};
 }
 // The model as the explorer draws and checks it: a circle, or a line (a = its height at x = 0, b at x = 10).
 function toRule(m){
  if(m.type==='fit')return {type:'line',a:value(m,0),b:value(m,10),flip:false};
  if(m.type==='border'){const [wx,wy,w0]=m.w,dy=Math.abs(wy)<1e-6?1e-6*Math.sign(wy||1):wy,v=u=>-(wx*u+w0)/dy;return {type:'line',a:5+5*v(-1),b:5+5*v(1),flip:wy<0}}
  return {type:'circle',x:m.x,y:m.y,rx:m.r,ry:m.r};
 }
 function split(rs){const train=[],test=[];const numbers=rs.every(p=>p.label==null);for(const label of numbers?[null]:[0,1]){const group=rs.filter(p=>numbers||p.label===label).map(p=>({...p}));/* Seeded shuffle: reproducible, not collection-order slicing. */let seed=891+label;for(let i=group.length-1;i>0;i--){seed=(seed*1664525+1013904223)>>>0;const j=seed%(i+1);[group[i],group[j]]=[group[j],group[i]];}/* Both groups in the testing data, each still in the training data. */const n=group.length>1?Math.max(1,Math.round(group.length*.25)):0;test.push(...group.slice(0,n));train.push(...group.slice(n));}return {train,test};}
 // How good a fitted line is on some points: each one's error, and their average.
 function errors(m,rs){const rows=rs.map(p=>({...p,predicted:value(m,p.x),error:Math.abs(p.y-value(m,p.x))}));return {rows,total:rs.length,average:rs.length?rows.reduce((s,r)=>s+r.error,0)/rs.length:0}}
 function metrics(m,rs){const rows=rs.map(p=>({...p,predicted:predict(m,p),correct:predict(m,p)===p.label})),n=counts(rs);const right=rows.filter(p=>p.correct).length;return {rows,right,total:rs.length,accuracy:rs.length?100*right/rs.length:0,classes:n.map((total,label)=>({total,right:rows.filter(p=>p.label===label&&p.correct).length}))};}
 function testSet(truth,exclude){
  const out=[],pool=[];
  for(let x=.6;x<10;x+=.65)for(let y=.7;y<10;y+=.65){const p={x:+x.toFixed(2),y:+y.toFixed(2)};if(!exclude.some(r=>same(r,p)))pool.push({...p,label:truth(p.x,p.y)});}
  const quad=p=>(p.x>=5?1:0)+(p.y>=5?2:0);
  for(let i=0;i<12;i++){const seen=new Set(out.map(quad)),edges=new Set(out.filter(p=>Math.abs(Math.hypot(p.x-5,p.y-5)-2.5)<.65).map(p=>p.label)),need=counts(out)[0]<=counts(out)[1]?0:1;
   const priority=p=>(!seen.has(quad(p))?10:0)+(Math.abs(Math.hypot(p.x-5,p.y-5)-2.5)<.65&&!edges.has(p.label)?8:0)+Math.min(5,...out.map(r=>Math.hypot(p.x-r.x,p.y-r.y)));
   const next=pool.filter(p=>p.label===need&&!out.some(r=>same(r,p))).sort((a,b)=>priority(b)-priority(a))[0];if(next)out.push(next);
  }return out;
 }
 // A ready-made set of new measurements for a fitted line (Burning candle · Grade 8): spread-out x values the student
 // didn't use, each with its measured value.
 function testValues(measure,exclude,n=6){const xs=[.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5,9.5].filter(x=>!exclude.some(p=>Math.abs(p.x-x)<.3));
  const pick=xs.length<=n?xs:Array.from({length:n},(_,i)=>xs[Math.round(i*(xs.length-1)/(n-1))]);return pick.map(x=>({x,y:measure(x),label:null}))}
 root.TargetGradeCore={counts,coverage,suggest,same,initial,probability,value,predict,update,errorOf,toRule,weights,settled,split,errors,metrics,testSet,testValues};
})(typeof window==='undefined'?globalThis:window);
