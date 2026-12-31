const test=require('node:test'),assert=require('node:assert/strict');
const {carrierOffers,carrierInfo}=require('../pending-referrals.js');
const offer=agent=>({agent,price:1234,referralStatus:'selected_offer',action:{kind:'selected_offer_redirect'}});
test('prioritizes actual airline booking action, retaining other travel sellers',()=>{
 const f={segments:[{airline:'Air Arabia Abu Dhabi'},{airline:'Air Arabia'}]};
 const a=offer('Air Arabia'),b=offer('Mytrip');
 const r=carrierOffers([f,f],[a,b]); assert.equal(r.carriers.length,1);assert.deepEqual(r.carriers[0].offers,[a]);assert.deepEqual(r.other,[b]);
});
test('fallback official page does not manufacture price, affiliate status, or exact booking',()=>{
 const r=carrierOffers([{segments:[{airline:'Air Arabia'}]}],[]);
 assert.equal(r.carriers[0].url,'https://www.airarabia.com/en/plan/reservation/book-flight');
 assert.equal(r.carriers[0].price,undefined);assert.equal(r.carriers[0].affiliateStatus,undefined);assert.equal(r.carriers[0].offers.length,0);
});
test('mixed carriers listed independently and unknown carrier never gets guessed URL',()=>{
 const r=carrierOffers([{segments:[{airline:'EgyptAir'},{airline:'Unknown Airlines'}]},{segments:[{airline:'KLM'}]}],[offer('KLM')]);
 assert.equal(r.carriers.length,3);assert.equal(r.carriers[1].url,null);assert.equal(r.carriers[2].offers.length,1);assert.equal(carrierInfo('Air India Express').key,'airindiaexpress');
});
test('unlinked airline quote cannot be upgraded into an exact booking offer',()=>{
 const a={agent:'Air Arabia',price:444,referralStatus:'unavailable',action:null};
 const r=carrierOffers([{segments:[{airline:'Air Arabia'}]}],[a]);
 assert.equal(r.carriers[0].offers.length,0); assert.deepEqual(r.other,[a]);
});
test('EgyptAir and Air Arabia are retained as pending additional partners',()=>{
 const {getPartners}=require('../pending-referrals.js');const p=getPartners('flight');
 for(const name of ['EgyptAir','Air Arabia'])assert.equal(p.find(x=>x.name===name).status,'pending');
});
test('Arabic provider names map to the official carrier without collapsing distinct airlines',()=>{
 const {carrierInfo,carrierOffers}=require('../pending-referrals.js');
 assert.equal(carrierInfo('مصر للطيران').key,carrierInfo('EgyptAir').key);
 assert.equal(carrierInfo('العربية للطيران').key,carrierInfo('Air Arabia').key);
 assert.notEqual(carrierInfo('شركة غير معروفة ١').key,carrierInfo('شركة أخرى').key);
 const r=carrierOffers([{segments:[{airline:'مصر للطيران'}]}],[offer('EgyptAir')]);
 assert.equal(r.carriers[0].offers.length,1);
 assert.equal(r.carriers[0].url,'https://www.egyptair.com/');
});

test('Qatar has an official pending route and all known aliases match',()=>{
 const {getPartners}=require('../pending-referrals.js');
 const p=getPartners('flight').find(p=>p.name==='Qatar Airways');
 assert.equal(p.status,'pending');assert.equal(p.url,'https://www.qatarairways.com/');
 for(const name of ['QR','القطرية','الخطوط الجوية القطرية','Qatar Airways'])assert.equal(carrierInfo(name).key,'qatarairways');
});
test('booking providers order verified first then real price then unpriced, deduplicated',()=>{
 const {bookingRows}=require('../pending-referrals');
 const rows=bookingRows([{agent:'Mytrip',price:200},{agent:'Gotogate',price:100},{agent:'Other',price:50}],[{name:'MyTrip',url:'https://ae.mytrip.com'},{name:'Unpriced'}],['Mytrip']);
 assert.deepEqual(rows.map(r=>r.name),['MyTrip','Other','Gotogate','Unpriced']);
 assert.equal(rows.at(-1).offer,null);
});
test('priority read fails closed and selects only verified names',async()=>{
 const {verifiedNames}=require('../api/booking-priority');
 assert.deepEqual(await verifiedNames(async()=>({ok:false}),'test'),[]);
 const result=await verifiedNames(async url=>{const p=new URL(url).searchParams;assert.equal(p.get('attribution_verified'),'eq.true');assert.equal(p.get('selected_offer_approved'),'eq.true');assert.equal(p.get('select'),'name');return {ok:true,json:async()=>[{name:'MyTrip'},{name:'MyTrip'}]};},'test');
 assert.deepEqual(result,['MyTrip']);
});

test('verified EaseMyTrip public search keeps UAE currency, route, dates and party without affiliate attribution',()=>{
 const {easeTestLink}=require('../pending-referrals.js');
 const q={origin:'AUH',destination:'CAI',departure_date:'2027-07-04',return_date:'2027-09-01',adults:'2',children:'0',infants:'0',cabin:'1'};
 const u=new URL(easeTestLink(q));
 assert.equal(u.origin,'https://www.easemytrip.ae');assert.equal(u.searchParams.get('CCODE'),'AE');assert.equal(u.searchParams.get('curr'),'AED');assert.equal(u.searchParams.get('srch'),'AUH--|CAI--|04/07/2027-01/09/2027');assert.equal(u.searchParams.get('px'),'2-0-0');assert.equal(u.searchParams.get('affiliate_id'),null);assert.equal(easeTestLink({...q,adults:'3'}),null);
});
