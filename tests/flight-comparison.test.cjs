const test=require('node:test'),assert=require('node:assert/strict'),rank=require('../live-search.js');
const f=(price,duration,airline)=>({price,duration,segments:[{airline}]});
test('automatic picks include cheapest mixed-carrier pair without provider calls',()=>{
 const out=[f(100,500,'A'),f(130,100,'B')],ret=[f(100,500,'A'),f(125,110,'B'),f(145,90,'C')];
 const p=rank.pairs(out,ret);
 assert.equal(p.cheapest.total,200);assert.equal(p.fastest.total,275);
 assert.equal(p.recommended.total,255);assert.equal(p.mixed.total,225);
 assert.equal(p.mixed.out,out[0]);assert.equal(p.mixed.ret,ret[1]);
});
test('unknown duration is not treated as fastest or best value; no impossible pair',()=>{
 const out=[f(100,null,'A')],ret=[f(80,55,'B')];
 const p=rank.pairs(out,ret);assert.equal(p.cheapest.total,180);assert.equal(p.fastest,undefined);assert.equal(p.recommended,undefined);
 assert.deepEqual(rank.pairs(out,[]),{});
});
test('carrier aliases do not get falsely counted as two airlines',()=>{
 const p=rank.pairs([f(100,100,'Air Arabia')],[f(100,100,'Arabic alias')],()=> 'airarabia');
 assert.equal(p.mixed,undefined);
});
test('booking totals honor independent filters and require redirectable actual quotes',()=>{
 const action={kind:'selected_offer_redirect'},options=[{price:80},{price:100,action,baggage:{carryIncluded:true}},{price:120,action,baggage:{checkedIncluded:true,checkedKg:23}},{price:130,action,baggage:{carryIncluded:true,checkedIncluded:true,checkedKg:30}}];
 assert.equal(rank.bestOffer(options).price,100);assert.equal(rank.bestOffer(options,'checked').price,120);assert.equal(rank.bestOffer(options,'kg20').price,120);assert.equal(rank.bestOffer(options,'kg30').price,130);assert.equal(rank.bestOffer(options,'both').price,130);assert.equal(rank.bestOffer(options.slice(0,2),'kg23'),null);
});
