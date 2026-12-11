const P = require('../shared/physics.js'), R = require('../shared/rules.js');
for (const mode of ['8ball','snooker','fusion']) {
  let s = R.newGame(mode, 12345, ['A','B']);
  const t0 = Date.now();
  // break: aim at the apex/reds
  const t = R.tableOf(s); const cue = s.balls[0];
  const tgt = mode==='8ball' ? s.balls.find(b=>b.id===1) : s.balls.find(b=>b.kind==='red');
  let dx = tgt.x-cue.x, dy = tgt.y-cue.y, l=Math.sqrt(dx*dx+dy*dy);
  let r = R.playShot(s, {dx:dx/l, dy:dy/l, power: mode==='snooker'?0.45:1, spinX:0, spinY:0});
  console.log(mode, 'time', r.sim.time.toFixed(2)+'s sim', (Date.now()-t0)+'ms', 'pots', r.sim.summary().potted.map(p=>p.id), '| msg:', r.state.msg, 'turn', r.state.turn, 'inHand', r.state.inHand, 'on', r.state.on);
  // determinism: run twice
  let r2 = R.playShot(s, {dx:dx/l, dy:dy/l, power: mode==='snooker'?0.45:1});
  console.log(' deterministic:', JSON.stringify(r.state.balls)===JSON.stringify(r2.state.balls));
  // check all balls within bounds
  const bad = r.state.balls.filter(b=>b.on && (b.x<0||b.y<0||b.x>t.L||b.y>t.W));
  console.log(' out of bounds:', bad.length);
  // random play to stress
  let st = r.state, shots=0, t1=Date.now();
  const rnd = P.rng(99);
  while(!st.over && shots<300){
    const a = rnd()*Math.PI*2;
    const sh = {dx:Math.cos(a), dy:Math.sin(a), power: 0.2+rnd()*0.8, spinX: rnd()-0.5, spinY: rnd()*2-1};
    if (st.inHand) sh.cue = R.defaultCue(st);
    const res = R.playShot(st, sh);
    if(!res){ console.log('illegal', st.inHand); break; }
    st = res.state; shots++;
    const bad = st.balls.filter(b=>b.on && (b.x<-0.1||b.y<-0.1||b.x>t.L+0.1||b.y>t.W+0.1));
    if (bad.length) console.log('  OOB after shot', shots, bad);
  }
  console.log(' random game:', shots,'shots', (Date.now()-t1)+'ms', 'over', st.over, st.reason, st.players.map(p=>p.score));
}
