/* Geometry of the learner's drawing. No fitted model is substituted. */
const SketchMath = (() => {
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function simplify(points,tolerance=.035){
    if(points.length<3)return points.map(p=>({...p}));
    const a=points[0],b=points.at(-1),dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
    let far=0,index=0;
    for(let i=1;i<points.length-1;i++){let p=points[i],t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0,d=Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);if(d>far){far=d;index=i}}
    return far>tolerance?[...simplify(points.slice(0,index+1),tolerance).slice(0,-1),...simplify(points.slice(index),tolerance)]:[{...a},{...b}];
  }
  function crosses(a,b,c,d){let cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);return cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8}
  function selfCrosses(p){for(let i=0;i<p.length-1;i++)for(let j=i+2;j<p.length-1;j++){if(i===0&&j===p.length-2)continue;if(crosses(p[i],p[i+1],p[j],p[j+1]))return true}return false}
  function inside(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes}return yes}
  function boundary(points){
    if(points.length<2)return {error:'Draw a longer boundary first.'};
    let p=simplify(points),a=p[0],b=p.at(-1),closed=distance(a,b)<.65;
    if(closed){p[p.length-1]={...a};if(selfCrosses(p))return {error:'That loop crosses itself. Try one simple loop.'};let area=Math.abs(p.reduce((v,q,i)=>{let n=p[(i+1)%p.length];return v+q.x*n.y-q.y*n.x},0))/2;if(area<.5)return {error:'Make your loop a little bigger.'};return {points:p,polygon:p,closed:true,side:'inside'}}
    let polygon,side;
    if((a.x<.7&&b.x>9.3)||(b.x<.7&&a.x>9.3)){if(a.x>b.x)p.reverse();p[0].x=0;p.at(-1).x=10;polygon=[...p,{x:10,y:10},{x:0,y:10}];side='above'}
    else if((a.y<.7&&b.y>9.3)||(b.y<.7&&a.y>9.3)){if(a.y>b.y)p.reverse();p[0].y=0;p.at(-1).y=10;polygon=[...p,{x:0,y:10},{x:0,y:0}];side='left'}
    else return {error:'Join opposite graph edges, or finish a loop where you started.'};
    if(selfCrosses(p))return {error:'Your boundary crosses itself. Undo and try a single curve.'};return {points:p,polygon,closed:false,side};
  }
  function regression(points){
    if(points.length<2)return {error:'Draw a curve across the graph first.'};
    let p=points.map(q=>({...q}));if(p[0].x>p.at(-1).x)p.reverse();
    let backwards=0;for(let i=1;i<p.length;i++)backwards+=Math.max(0,p[i-1].x-p[i].x);
    if(backwards>.65)return {error:'Try one height for each day: draw across, without looping back.'};
    let bins=new Map();for(let q of p){let x=Math.round(q.x*20)/20,bin=bins.get(x)||[];bin.push(q.y);bins.set(x,bin)}
    p=[...bins].sort((a,b)=>a[0]-b[0]).map(([x,ys])=>({x,y:ys.reduce((a,b)=>a+b,0)/ys.length}));
    if(p.length<2||p.at(-1).x-p[0].x<1)return {error:'Keep drawing across the graph, not straight up.'};
    if(p[0].x>.7||p.at(-1).x<9.3)return {error:'Extend your curve from the left edge to the right edge.'};
    return {points:p};
  }
  function interpolate(p,x){if(!p||p.length<2||x<p[0].x||x>p.at(-1).x)return null;for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i];if(x<=b.x)return a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x)}return p.at(-1).y}
  function classify(p,rule,flip=false){return inside(p,rule.polygon)?(flip?1:0):(flip?0:1)}
  function evaluateRegression(data,curve){let residuals=data.map(p=>({point:p,predicted:interpolate(curve,p.x)}));if(residuals.some(r=>r.predicted===null))return null;return {residuals,rmse:Math.sqrt(residuals.reduce((sum,r)=>sum+(r.point.y-r.predicted)**2,0)/data.length)}}
  return {distance,simplify,boundary,regression,inside,interpolate,classify,evaluateRegression};
})();
if(typeof module!=='undefined')module.exports=SketchMath;
