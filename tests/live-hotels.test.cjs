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

test('hotel search echo must match all requested parameters before any quote is returned',()=>{
 const p={engine:'google_hotels',q:q.city,currency:q.currency,check_in_date:q.checkin,check_out_date:q.checkout,adults:2,children:0};
 assert.equal(h.matchesSearch({search_parameters:p},q),true);
 for(const d of [{currency:'USD'},{check_in_date:'2027-07-05'},{check_out_date:'2027-07-09'},{adults:1},{children:1},{q:'Dubai'},{engine:'google_flights'}])assert.equal(h.matchesSearch({search_parameters:{...p,...d}},q),false);
 assert.equal(h.matchesSearch({},q),false);
});
test('hotel totals are supplied only by the upstream source, not fabricated by multiplication',()=>{
 const rate={name:'Test',rate_per_night:{extracted_lowest:100}};
 const p=h.normalize({properties:[{...rate,total_rate:{extracted_lowest:413,extracted_after_taxes_fees:493}},{...rate}, {...rate,total_rate:{extracted_lowest:-10,extracted_after_taxes_fees:0}}]},q).properties;
 assert.equal(p[0].total,413);assert.equal(p[0].totalAfterTax,493);
 assert.equal(p[1].total,null);assert.equal(p[2].totalAfterTax,null);
});

test('third-party tracking is not retained on Booking.com property search links',()=>{
 const r=h.normalize({properties:[{name:'Example',rate_per_night:{extracted_lowest:100},link:'https://www.booking.com/hotel/eg/example.html?aid=123&label=foo&utm_source=other&checkin=2027-07-04'}]},q);
 const u=new URL(r.properties[0].website);
 assert.equal(u.searchParams.get('aid'),null);assert.equal(u.searchParams.get('label'),null);assert.equal(u.searchParams.get('utm_source'),null);
 assert.equal(u.searchParams.get('checkin'),q.checkin);
});
