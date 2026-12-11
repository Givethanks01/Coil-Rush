// AI vs AI matches: sanity check that games complete and stronger AI wins more.
const P = require('../shared/physics.js'), R = require('../shared/rules.js'), AI = require('../shared/ai.js');
const modes = process.argv[2] ? [process.argv[2]] : ['8ball','fusion','snooker'];
for (const mode of modes) {
  let wins=[0,0], shotsTot=0, t0=Date.now(), games=+process.argv[3]||4;
  for (let g=0; g<games; g++) {
    const levels = [3,1];
    let s = R.newGame(mode, 1000+g, ['Master','Rookie']);
    const rnd = P.rng(g+7); let n=0;
    while(!s.over && n<250){
      const shot = AI.thinkSync(s, levels[s.turn], rnd);
      const r = R.playShot(s, shot);
      if(!r){ console.log('AI produced illegal shot', s.inHand, shot); break; }
      s = r.state; n++;
    }
    shotsTot+=n; if(s.over) wins[s.winner]++;
    console.log(mode, 'game', g, 'shots', n, '|', s.reason, s.players.map(p=>p.score));
  }
  console.log(mode, 'Master vs Rookie wins', wins, 'avg shots', shotsTot/games, ((Date.now()-t0)/shotsTot|0)+'ms/think+shot');
}
