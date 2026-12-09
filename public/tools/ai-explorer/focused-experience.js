/* Shared focus and celebration effects for the sample experiment. */
(function () {
  function attach(root) {
    let reward=null,cleanup=null;
    function clearReward(){clearTimeout(cleanup);reward?.remove();reward=null;}
    return {
      update(enabled,guide,held){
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
      destroy(){clearReward();}
    };
  }
  window.AIExplorerFocused={has:id=>!!id,bespoke:()=>false,scene:()=>null,attach};
})();
