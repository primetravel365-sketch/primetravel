const test=require('node:test'),assert=require('node:assert/strict');
const handler=require('../api/live-flights.js');
const {validate,normalize,safeAction}=handler;
const q={origin:'DXB',destination:'CAI',departure_date:'2027-01-20',return_date:'2027-01-26',currency:'AED',lang:'ar',adults:'2',children:'1',infants:'0',cabin:'3'};
const s={airline:'Example Airline',flight_number:'XX 123',departure_airport:{id:'DXB',time:'2027-01-20 12:00'},arrival_airport:{id:'CAI',time:'2027-01-20 14:30'},duration:210};
test('validate passengers, date, cabin and airport',()=>{
 assert.equal(validate(q,'2026-12-26').adults,'2');
 for(const override of [{destination:'DXB'},{departure_date:'2027-02-30'},{return_date:'2027-01-19'},{adults:'1',infants:'2'},{adults:'9',children:'1'},{cabin:'5'},{currency:'XXX'},{origin:'../'}])assert.equal(validate({...q,...override},'2026-12-26'),null);
});
test('roundtrip uses provider quote and token, not independent return price',()=>{
 const data=normalize({best_flights:[{price:1250,flights:[s],departure_token:'abc='},{price:0,flights:[s],departure_token:'xyz'}]},q);
 assert.equal(data.stage,'outbound');assert.equal(data.flights.length,1);assert.equal(data.flights[0].price,1250);assert.equal(data.flights[0].segments[0].arrive,s.arrival_airport.time);
 const ret=normalize({other_flights:[{price:1488,flights:[{...s,departure_airport:{...s.departure_airport,id:'CAI'},arrival_airport:{...s.arrival_airport,id:'DXB'}}],booking_token:'xyz='}]},{...q,departure_token:'abc='});assert.equal(ret.stage,'return');assert.equal(ret.flights[0].price,1488);
});
test('booking options are actual provider amounts and safe actions only',()=>{
 const t=normalize({booking_options:[{together:{book_with:'Agent A',price:1500,booking_request:{url:'https://www.google.com/travel/clk/f',post_data:'a=b'}}},{together:{book_with:'Agent B',price:1400,booking_request:{url:'javascript:alert(1)'}}},{separate_tickets:true,together:{book_with:'Agent C',price:1000}}]},{...q,booking_token:'xyz='});
 assert.equal(t.options.length,2);assert.equal(t.options[1].action,null);assert.equal(t.options[0].action.post_data,'a=b');assert.equal(t.options[0].price,1500);assert.equal(t.options[0].referralStatus,'selected_offer');assert.equal(t.options[0].affiliateStatus,'unverified');
 assert.equal(safeAction({url:'https://www.google.com.evil.test/travel/clk/f'}),null);
});
test('no data means no generated fares',()=>assert.deepEqual(normalize({},q).flights,[]));
test('production disabled without provider calls',async()=>{
 let status,body;const res={setHeader(){},status(n){status=n;return this;},json(j){body=j;return this;}};
 const previous=process.env.VERCEL_ENV;process.env.VERCEL_ENV='production';
 try{await handler({method:'GET',query:q},res);assert.equal(status,503);assert.equal(body.error,'preview_disabled');}finally{if(previous===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=previous;}
});

test('referral link cannot be a blank, general, insecure or spoofed destination',()=>{
 for(const url of ['https://www.google.com/travel/clk/f','https://www.google.com/travel/flights','http://www.google.com/travel/clk/f','https://www.google.com.evil.test/travel/clk/f','https://user@www.google.com/travel/clk/f'])assert.equal(safeAction({url}),null);
 assert.equal(safeAction({url:'https://www.google.com/travel/clk/f',post_data:'a=b'}).kind,'selected_offer_redirect');
 assert.equal(safeAction({url:'https://www.google.com/travel/clk/f',post_data:'not-a-form'}),null);
});
test('no affiliate status is invented for Awin partners in provider data',()=>{
 const result=normalize({booking_options:[{together:{book_with:'Gotogate',price:1000,booking_request:{url:'https://www.google.com/travel/clk/f',post_data:'a=b'}}},{together:{book_with:'Mytrip',price:850}}]},{...q,booking_token:'xyz='});
 assert.equal(result.options[0].agent,'Gotogate');
 assert.equal(result.options[0].affiliateStatus,'unverified');
 assert.equal(result.options[1].referralStatus,'unavailable');
});

test('only provider airline logo URLs from approved host and path are returned',()=>{
 const good='https://www.gstatic.com/flights/airline_logos/70px/G9.png';
 const f=normalize({best_flights:[{price:1200,flights:[{...s,airline_logo:good}],departure_token:'abc='}]},q).flights[0];
 assert.equal(f.segments[0].logo,good);
 for(const bad of ['https://www.gstatic.com.evil.com/flights/airline_logos/70px/G9.png','https://www.gstatic.com/other.png','https://user@www.gstatic.com/flights/airline_logos/70px/G9.png','javascript:alert(1)'])assert.equal(handler.safeLogo(bad),'');
});

test('preview rejects mismatched supplier pricing and distinguishes timeouts',async()=>{
 const env={VERCEL_ENV:process.env.VERCEL_ENV,LIVE_FLIGHTS_ENABLED:process.env.LIVE_FLIGHTS_ENABLED,SERPAPI_KEY:process.env.SERPAPI_KEY};
 const before=global.fetch;
 process.env.VERCEL_ENV='preview';process.env.LIVE_FLIGHTS_ENABLED='true';process.env.SERPAPI_KEY='test-only-not-real';
 const d=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
 const query={...q,departure_date:d(30),return_date:d(40)};
 async function attempt(reply){
  let n=0,status,body;
  global.fetch=async()=>++n===1?{ok:true,json:async()=>({plan_searches_left:99})}:reply();
  await handler({method:'GET',query}, {setHeader(){},status(v){status=v;return this},json(v){body=v;return this}});
  return [status,body.error];
 }
 try{
  for(const [params,expected] of [[{currency:'USD'},'provider_currency_mismatch'],[{adults:1},'provider_passengers_mismatch']]){
   assert.deepEqual(await attempt(async()=>({ok:true,json:async()=>({search_parameters:params})})),[502,expected]);
  }
  assert.deepEqual(await attempt(async()=>{const e=new Error();e.name='TimeoutError';throw e}),[504,'provider_timeout']);
  assert.deepEqual(await attempt(async()=>({ok:false,status:429})),[429,'provider_rate_limited']);
 }finally{
  global.fetch=before;
  for(const [k,v] of Object.entries(env))if(v===undefined)delete process.env[k];else process.env[k]=v;
 }
});

test('carry-on baggage input must be within passengers with bag allowances',()=>{
 assert.equal(validate({...q,bags:'3'},'2026-12-26').bags,'3');
 for(const bags of ['4','-1','1.5','bad'])assert.equal(validate({...q,bags},'2026-12-26'),null);
});
test('baggage filter only confirms explicit free allowance, not unknown or paid bags',()=>{
 const {baggageInfo}=handler;
 assert.equal(baggageInfo(['1 free carry-on','1st checked bag: 187']).carryIncluded,true);
 assert.equal(baggageInfo(['1 free carry-on','1st checked bag: 187']).checkedIncluded,false);
 assert.equal(baggageInfo(['1 free checked bag']).checkedIncluded,true);
 assert.equal(baggageInfo(['No checked bags']).checkedIncluded,false);
 assert.deepEqual(baggageInfo(undefined),{details:[],carryIncluded:false,checkedIncluded:false});
 const data=normalize({booking_options:[{together:{book_with:'Airline',price:1000,baggage_prices:['1 free carry-on','No checked bags']}}]},{...q,booking_token:'xyz='});
 assert.equal(data.options[0].baggage.carryIncluded,true);
 assert.equal(data.options[0].baggage.checkedIncluded,false);
});

test('explicit included checked weight only, no paid or uncertain weight',()=>{
 const {baggageInfo}=handler;
 assert.equal(baggageInfo(['1 free checked bag (23 kg)']).checkedKg,23);
 assert.equal(baggageInfo(['1st checked bag: free (30 kg)']).checkedKg,30);
 for(const lines of [['1st checked bag: 187 (23 kg)'],['No free checked bags (23 kg)'],['1 free checked bag (23 kg)','1 free checked bag (30 kg)'],['1 free checked bag','1 free checked bag (23 kg)'],['1 free checked bag (23 kg) if eligible']])assert.equal(baggageInfo(lines).checkedKg,undefined);
 assert.equal(baggageInfo(['1st checked bag: 187 (23 kg)']).checkedIncluded,false);
});

test('Qatar-only supplemental searches are restricted to one-way QR and use actual Qatar quotes',()=>{
 const one={...q,return_date:'',include_airlines:'QR'};
 assert.equal(validate(one,'2026-12-26').include_airlines,'QR');
 for(const extra of [{include_airlines:'QR,MS'},{include_airlines:'XX'},{return_date:'2027-01-26'},{booking_token:'abc'}])assert.equal(validate({...one,...extra},'2026-12-26'),null);
 const result=normalize({best_flights:[{price:200,flights:[s],booking_token:'x'},{price:400,flights:[{...s,airline:'الخطوط الجوية القطرية',flight_number:'QR 123'}],booking_token:'y'}]},one);
 assert.equal(result.flights.length,1);assert.equal(result.flights[0].price,400);
 assert.deepEqual(normalize({},one).flights,[]);
});

test('focused round-trip carrier filter is bounded and cannot be attached to a booking token',()=>{
 assert.equal(validate({...q,selected_carriers:'MS,QR'},'2026-12-26').selected_carriers,'MS,QR');
 assert.equal(validate({...q,selected_carriers:'3L,EY',departure_token:'abc'},'2026-12-26').selected_carriers,'3L,EY');
 for(const bad of [{selected_carriers:'QR,QR'},{selected_carriers:'99'},{selected_carriers:'QR,MS,3L,EY,G9'},{selected_carriers:'QR',booking_token:'abc'},{selected_carriers:'QR',return_date:''},{selected_carriers:'QR',include_airlines:'QR'}])assert.equal(validate({...q,...bad},'2026-12-26'),null);
});
test('pinned exact selection accepts only matching route and echo; rejects mixed or separate booking',()=>{
 const {validate,normalize}=require('../api/live-flights');
 const q={origin:'AUH',destination:'CAI',departure_date:'2027-07-04',return_date:'2027-09-01'};
 const selected={outbound:[{flight_number:'3L424',departure_id:'AUH',arrival_id:'CAI',date:q.departure_date}],return:[{flight_number:'MS915',departure_id:'CAI',arrival_id:'AUH',date:q.return_date}]};
 const query=validate({...q,selected_flights_json:JSON.stringify(selected)},'2026-12-30');
 assert.ok(query);assert.equal(validate({...q,selected_flights_json:JSON.stringify(selected),booking_token:'abc'},'2026-12-30'),null);
 assert.equal(validate({...q,selected_flights_json:JSON.stringify({...selected,return:[{...selected.return[0],departure_id:'DXB'}]})},'2026-12-30'),null);
 const offer={together:{book_with:'Seller',price:1000,booking_request:{url:'https://www.google.com/travel/clk/f',post_data:'a=b'}}};
 assert.equal(normalize({booking_options:[offer]},query).options.length,0);
 assert.equal(normalize({search_parameters:{selected_flights_json:selected},booking_options:[offer,{...offer,separate_tickets:true}]},query).options.length,1);
});

test('pinned archive tickets are short-lived, bound to the exact query and reject tampering',()=>{
 const {makePollTicket,readPollTicket,freshArchive}=handler;
 const key='test-key',id='1234567890abcdef12345678',now=Date.parse('2026-12-30T10:00:00Z');
 const ticket=makePollTicket(key,q,id,now);
 assert.equal(readPollTicket(key,q,ticket,now+1000),id);
 assert.equal(readPollTicket(key,{...q,adults:'3'},ticket,now),null);
 assert.equal(readPollTicket(key,q,ticket,now+120001),null);
 assert.equal(readPollTicket(key,q,ticket.slice(0,-1)+(ticket.endsWith('0')?'1':'0'),now),null);
 assert.equal(makePollTicket(key,q,'../account',now),null);
 assert.equal(freshArchive({search_metadata:{created_at:'2026-12-30 09:59:58 UTC'}},now),true);
 assert.equal(freshArchive({search_metadata:{created_at:'2026-12-30 09:00:00 UTC'}},now),false);
 assert.equal(freshArchive({},now),false);
});
test('async pinned search polls the same job and only returns verified fresh booking offers',async()=>{
 const before=global.fetch,env={VERCEL_ENV:process.env.VERCEL_ENV,LIVE_FLIGHTS_ENABLED:process.env.LIVE_FLIGHTS_ENABLED,SERPAPI_KEY:process.env.SERPAPI_KEY};
 Object.assign(process.env,{VERCEL_ENV:'preview',LIVE_FLIGHTS_ENABLED:'true',SERPAPI_KEY:'test-key'});
 const d=offset=>new Date(Date.now()+offset*86400000).toISOString().slice(0,10);
 const params={...q,departure_date:d(30),return_date:d(40)};
 const pin={outbound:[{flight_number:'MS123',departure_id:'DXB',arrival_id:'CAI',date:params.departure_date}],return:[{flight_number:'MS456',departure_id:'CAI',arrival_id:'DXB',date:params.return_date}]};
 params.selected_flights_json=JSON.stringify(pin);
 const calls=[],id='1234567890abcdef12345678';
 global.fetch=async raw=>{
  const u=new URL(raw);calls.push(u.pathname);
  if(u.pathname==='/account.json')return {ok:true,json:async()=>({plan_searches_left:99})};
  if(u.pathname==='/search.json'){assert.equal(u.searchParams.get('async'),'true');assert.equal(u.searchParams.has('no_cache'),false);return {ok:true,json:async()=>({search_metadata:{id,status:'Queued'}})};}
  assert.equal(u.pathname,'/searches/'+id+'.json');
  return {ok:true,json:async()=>({search_metadata:{id,status:'Success',created_at:new Date().toISOString()},search_parameters:{selected_flights_json:pin,currency:'AED',adults:2,children:1,infants_on_lap:0},booking_options:[{together:{book_with:'Airline',price:1000,booking_request:{url:'https://www.google.com/travel/clk/f',post_data:'a=b'}}}]})};
 };
 async function req(query){let status,body;await handler({method:'GET',query},{setHeader(){},status(v){status=v;return this},json(v){body=v;return this}});return {status,body};}
 try{
  const a=await req(params);assert.equal(a.status,202);assert.equal(a.body.stage,'waiting');
  const bad=await req({...params,adults:'3',poll_token:a.body.poll_token});assert.equal(bad.status,400);
  const b=await req({...params,poll_token:a.body.poll_token});assert.equal(b.status,200);assert.equal(b.body.options[0].price,1000);
  assert.deepEqual(calls,['/account.json','/search.json','/searches/'+id+'.json']);
 }finally{global.fetch=before;for(const [k,v] of Object.entries(env))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});
