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
test('compact list covers all independent combinations, diverse first and strict price sorting',()=>{
 const out=[f(100,100,'A'),f(105,105,'A'),f(130,70,'B')],ret=[f(90,100,'A'),f(99,110,'A'),f(150,60,'C')];
 const all=rank.comparisonList(out,ret,'recommended');
 assert.equal(all.length,9);
 assert.equal(new Set(all.slice(0,4).map(p=>p.carrierPair)).size,4);
 assert.ok(all.some(p=>p.out===out[2]&&p.ret===ret[2]&&p.mixed&&p.total===280));
 assert.ok(all.every(p=>p.total===p.out.price+p.ret.price));
 assert.deepEqual(rank.comparisonList(out,ret,'cheapest').map(p=>p.total),[190,195,199,204,220,229,250,255,280]);
 assert.equal(rank.comparisonList(out,ret,'fastest')[0].minutes,130);
 assert.deepEqual(rank.comparisonList(out,[]),[]);
});
test('cross-card selection preserves opposite leg, replaces only same direction, and totals only a complete pair',()=>{
 const a=f(650,200,'Air Arabia'),b=f(750,220,'EgyptAir'),c=f(700,200,'Air Arabia'),d=f(800,220,'EgyptAir');
 let selected={out:null,ret:null};
 selected=rank.selectLeg(selected,'out',a,true);
 assert.equal(rank.selectionTotal(selected),null);
 selected=rank.selectLeg(selected,'ret',d,true);
 assert.equal(rank.selectionTotal(selected),1450);
 assert.equal(selected.out,a);assert.equal(selected.ret,d);
 selected=rank.selectLeg(selected,'out',b,true);
 assert.equal(rank.selectionTotal(selected),1550);
 assert.equal(selected.ret,d);
 selected=rank.selectLeg(selected,'out',a,false);
 assert.equal(selected.out,b); // unchecking an unrelated repeated quote must not clear the current one
 selected=rank.selectLeg(selected,'ret',c,true);
 assert.equal(rank.selectionTotal(selected),1450);
 selected=rank.selectLeg(selected,'ret',c,false);
 assert.equal(rank.selectionTotal(selected),null);assert.equal(selected.out,b);
 assert.equal(rank.selectLeg(selected,'unexpected',a,true),selected);
});
test('combined checkout requires the exact selected outbound + return and a round-trip booking token',()=>{
 const leg=(number,from,to,day,token)=>({price:500,booking_token:token,segments:[{number,from,to,depart:day+' 12:00',arrive:day+' 15:00'}]});
 const out=leg('3L 431','AUH','CAI','2027-07-04','oneway-out');
 const ret=leg('MS 914','CAI','AUH','2027-09-01','oneway-ret');
 const q={origin:'AUH',destination:'CAI',departure_date:'2027-07-04',return_date:'2027-09-01',currency:'AED',adults:'2'};
 const joint={out:{...out,departure_token:'round-out'},ret:{...ret,booking_token:'round-trip'}};
 assert.deepEqual(rank.roundTripBookingQuery(q,out,ret,joint),{...q,booking_token:'round-trip'});
 assert.equal(rank.roundTripBookingQuery(q,out,ret,null),null);
 assert.equal(rank.roundTripBookingQuery(q,out,ret,{...joint,ret:{...ret,segments:[{...ret.segments[0],number:'MS 915'}]}}),null);
 assert.equal(rank.roundTripBookingQuery({...q,return_date:''},out,ret,joint),null);
 assert.equal(rank.roundTripBookingQuery({...q,return_date:'2027-09-02'},out,ret,joint),null);
 assert.equal(rank.roundTripBookingQuery(q,out,ret,{out,ret}),null);
 assert.equal(rank.roundTripBookingQuery(q,out,ret,{...joint,ret:{...joint.ret,booking_token:''}}),null);
});

test('new searches default to cheapest and keep all combinations in ascending order',()=>{
 const out=[f(200,70,'A'),f(90,180,'B')],ret=[f(150,80,'C'),f(100,200,'D')];
 assert.equal(rank.DEFAULT_SORT,'cheapest');
 assert.deepEqual(rank.comparisonList(out,ret).map(p=>p.total),[190,240,300,350]);
 assert.deepEqual(rank.order(out,rank.DEFAULT_SORT).map(p=>p.price),[90,200]);
});
test('every available airline has a selectable lowest fare even when the cheapest pairs repeat one carrier',()=>{
 const j=Array.from({length:12},(_,i)=>f(100+i,100,'Jazeera'));
 const egypt=f(450,100,'EgyptAir'),arabia=f(400,90,'Air Arabia'),arabiaAlias=f(410,90,'العربية للطيران');
 const out=[...j,egypt,arabiaAlias,arabia],ret=[f(90,100,'Etihad'),f(120,110,'EgyptAir')];
 const carrierKey=name=>name==='العربية للطيران'?'air arabia':name.toLowerCase();
 assert.ok(rank.comparisonList(out,ret).slice(0,12).every(p=>p.out.segments[0].airline==='Jazeera'));
 assert.deepEqual(rank.carrierChoices(out,carrierKey),[j[0],arabia,egypt]);
 assert.deepEqual(rank.carrierChoices(ret,carrierKey),ret);
 assert.deepEqual(rank.carrierChoices([]),[]);
 const selected=rank.selectLeg({out:null,ret:ret[0]},'out',rank.carrierChoices(out,carrierKey)[2],true);
 assert.equal(rank.selectionTotal(selected),540);
});
test('airline and nonstop/transit filters combine with price and support multiple airlines',()=>{
 const direct={price:120,duration:100,segments:[{airline:'Air Arabia',depart:'2027-07-04 10:00'}]};
 const transit={price:95,duration:260,segments:[{airline:'EgyptAir',depart:'2027-07-04 11:00'},{airline:'EgyptAir'}]};
 assert.equal(rank.matchesFilters(direct,{stops:['0'],airlines:['Air Arabia']}),true);
 assert.equal(rank.matchesFilters(transit,{stops:['0']}),false);
 assert.equal(rank.matchesFilters(transit,{stops:['1','2'],airlines:['EgyptAir'],maxPrice:100}),true);
 assert.equal(rank.matchesFilters(direct,{airlines:['EgyptAir']}),false);
 assert.equal(rank.matchesFilters(direct,{maxPrice:119}),false);
 assert.equal(rank.matchesFilters(direct,{airlines:['EgyptAir','Air Arabia']}),true);
 const quotes=[{out:direct,ret:{...transit,price:500}},{out:transit,ret:{...direct,price:350}}];
 assert.deepEqual(rank.jointOrder(quotes).map(p=>p.ret.price),[350,500]);
});

test('a missing exact Qatar leg triggers one focused round-trip search and matches both exact flights',async()=>{
 const leg=(number,from,to,day,extra={})=>({price:500,segments:[{number,from,to,depart:day+' 12:00',arrive:day+' 15:00'}],...extra});
 const q={origin:'AUH',destination:'CAI',departure_date:'2027-07-04',return_date:'2027-09-01',adults:'2',currency:'AED'};
 const out=leg('QR 1055','AUH','CAI',q.departure_date),ret=leg('MS 914','CAI','AUH',q.return_date);
 const calls=[];
 const load=async(params,stage)=>{calls.push({params,stage});if(stage==='outbound')return {flights:[{...out,departure_token:'joint-out'}]};
 return {flights:[leg('MS 915','CAI','AUH',q.return_date,{booking_token:'wrong'}),{...ret,booking_token:'joint-ret',price:800}]};};
 const match=await rank.exactCombined(q,out,ret,load,{outbound:{flights:[]}});
 assert.equal(calls.length,2);assert.equal(calls[0].params.selected_carriers,'MS,QR');assert.equal(calls[1].params.selected_carriers,'MS,QR');
 assert.equal(rank.roundTripBookingQuery(q,out,ret,match).booking_token,'joint-ret');
 assert.equal(await rank.exactCombined(q,out,ret,async(p,stage)=>stage==='outbound'?{flights:[{...out,departure_token:'joint-out'}]}:{flights:[leg('MS 915','CAI','AUH',q.return_date,{booking_token:'wrong'})]},{outbound:{flights:[]}}),null);
 assert.equal(rank.selectedCarrierCodes({...out,segments:[{number:'invalid'}]},ret),'');
});
test('a cached exact pair does not consume extra searches',async()=>{
 const out={price:100,departure_token:'out',segments:[{number:'3L 123',from:'AUH',to:'CAI',depart:'2027-07-04 10:00',arrive:'2027-07-04 14:00'}]};
 const ret={price:200,booking_token:'round',segments:[{number:'EY 123',from:'CAI',to:'AUH',depart:'2027-09-01 10:00',arrive:'2027-09-01 14:00'}]};
 const match=await rank.exactCombined({},out,ret,()=>{throw Error('Unexpected provider call')},{outbound:{flights:[out]},returns:new Map([['out',{flights:[ret]}]])});
 assert.equal(match.ret,ret);
});
