window.AIExplorerActivities = [
{id:'target',title:'Target board',icon:'🎯',kind:'class',tool:'closed',trials:10,x:['Across','',1],y:['Up','',1],labels:['Score','Miss'],sequence:[[2,2],[4,5],[8,7],[6,6],[5,4],[1,8],[7,4],[9,2],[3,5],[6,8]],controls:['Across','Up'],action:'Aim',prompt:'Tap the target. Try ten.',edit:'Wrap around the scoring data points.',newCase:{x:6.8,y:5.3},truth:(x,y)=>(x-5)**2+(y-5)**2<=6.25?0:1,success:.8,reveal:'Classification: which group?',
  concept:'classify',conceptLabel:'Sorting into Groups',conceptWhy:'Each landing spot Scores or Misses — two groups.',hook:'Which part of the board actually scores?',
  intro:{scenario:"You'll aim throws at a target board.",data:'We’ll mark where each throw lands, and score or miss.',predict:'Then guess if a new spot scores.'}},
{id:'candle',title:'Burning candle',icon:'🕯️',kind:'number',tool:'trend',trials:6,x:['Hours','',1],y:['Height','cm',2],labels:[],sequence:[[1,0],[2,0],[3,0],[4,0],[5,0],[6,0]],controls:['Hours'],action:'Next hour',prompt:'Watch it burn down.',edit:'Follow the falling line.',newCase:{x:8},measure:x=>10-.7*x,success:.65,
  concept:'regress',conceptLabel:'Predicting a Number',conceptWhy:'You are predicting an exact height, not a group. It falls in a straight line as time passes.',hook:'How short will the candle be after more hours?',
  intro:{scenario:"You'll watch a candle burn, hour by hour.",data:'We’ll record the hours passed and its height.',predict:'Then guess its height after more hours.'}}
];
