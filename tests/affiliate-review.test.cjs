const test=require('node:test'),assert=require('node:assert/strict');
const review=require('../affiliate-review');
const fixture={schema:1,rows:[{name:'Example provider',kind:'flight',network:'Example network',membership:'approved',link:'regional_home',scope:'pending',next:'Review scope',candidate:'https://example.com/',rate:'example',cookieDays:30,selectedOfferApproved:true,attributionVerified:true}]};
test('import does not authorize tracking or selected-offer links',()=>{
 let rows=review.parse(JSON.stringify(fixture));assert.equal(rows[0].membership,'approved');assert.equal(rows[0].selectedOfferApproved,false);assert.equal(rows[0].attributionVerified,false);
});
test('private entries are not bundled and clear from session',()=>{
 assert.equal(review.list().length,0);assert.equal(review.load(JSON.stringify(fixture)),1);assert.equal(review.list().length,1);review.clear();assert.equal(review.list().length,0);
});
test('invalid schema, membership or malformed entries rejected',()=>{
 assert.throws(()=>review.parse('{}'));assert.throws(()=>review.parse('not json'));assert.throws(()=>review.parse(JSON.stringify({...fixture,rows:[{...fixture.rows[0],membership:'unknown'}]})));
});
