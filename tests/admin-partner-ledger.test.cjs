const {test}=require('node:test'),assert=require('node:assert/strict'),ledger=require('../admin-partner-ledger');
test('approval and tracking are independent, and status changes move rows automatically',()=>{
 const base={name:'Test',kind:'flight',membership:'pending',selected_offer_approved:false,attribution_verified:false};
 assert.equal(ledger.groups([base]).approved.length,0);
 const a={...base,membership:'approved'};
 assert.equal(ledger.groups([a]).approved.length,1);assert.equal(ledger.groups([a]).ready.length,0);
 assert.equal(ledger.groups([{...a,selected_offer_approved:true,attribution_verified:true}]).ready.length,1);
});
test('all partner list preserves unmatched names with no invented last review',()=>{
 const g=ledger.groups([{name:'Mytrip',kind:'flight',membership:'approved'}],[{name:'MyTrip',kind:'flight'},{name:'EgyptAir',kind:'flight'}]);
 assert.equal(g.all.length,2);assert.equal(g.other[0].reviewed,null);
});
test('unavailable reports are not represented as fake zero; actual database zero accepted',()=>{
 assert.throws(()=>ledger.report(null));
 assert.equal(ledger.report({clicks:0,legacyClickRows:27,bookings:0,partners:[],coverage:[],amounts:[],recentClicks:[],transactions:[]}).clicks,0);
});

test('legacy rows remain separate from new referral counts',()=>{
 const r={clicks:0,legacyClickRows:27,bookings:0,partners:[],coverage:[],amounts:[],recentClicks:[],transactions:[]};
 assert.equal(ledger.report(r).clicks,0); assert.equal(ledger.report(r).legacyClickRows,27);
 assert.throws(()=>ledger.report({...r,legacyClickRows:undefined}));
 assert.throws(()=>ledger.report({...r,legacyClickRows:-1}));
});
