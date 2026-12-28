const test=require('node:test'),assert=require('node:assert/strict'),h=require('../api/live-hotels');
const q={city:'Cairo Egypt',checkin:'2027-07-04',checkout:'2027-07-08',adults:'2',rooms:'1',currency:'AED',lang:'ar'};
test('validates real dates, occupancy, currency',()=>{
 assert.ok(h.validate(q,'2026-12-28'));
 for(const o of [{rooms:'2'},{checkin:'2027-02-30'},{checkout:q.checkin},{currency:'FAKE'},{adults:'0'}])assert.equal(h.validate({...q,...o},'2026-12-28'),null);
});
test('uses only positive provider rates and real fields',()=>{
 const r=h.normalize({properties:[{name:'Hotel A',rate_per_night:{extracted_lowest:200},overall_rating:4.3,link:'https://example.com'},{name:'No quote'},{name:'NaN',rate_per_night:{extracted_lowest:0}},{name:'Hotel B',rate_per_night:{extracted_lowest:100},link:'javascript:alert(1)'}]},q);
 assert.equal(r.properties.length,2);assert.equal(r.properties[0].nightly,100);assert.equal(r.properties[0].website,null);assert.equal(r.properties[0].rating,null);assert.equal(r.properties[1].nightly,200);
 assert.deepEqual(h.normalize({},q).properties,[]);
});
test('production remains disabled',async()=>{const before=process.env.VERCEL_ENV;process.env.VERCEL_ENV='production';let status,body;const res={setHeader(){},status(n){status=n;return this},json(x){body=x;return this}};try{await h({method:'GET',query:q},res);assert.equal(status,503);assert.equal(body.error,'preview_disabled')}finally{if(before===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=before}});
