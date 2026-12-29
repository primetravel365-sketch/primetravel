const {test}=require('node:test'),assert=require('node:assert/strict');
const gate=require('../lib/production');
const track=require('../api/track-referral');
test('public search requires the additional explicit production opt-in',()=>{
 const saved={...process.env};try{
 process.env.VERCEL_ENV='production';process.env.LIVE_FLIGHTS_ENABLED='true';delete process.env.PUBLIC_LIVE_ENABLED;
 assert.equal(gate.searchEnabled('LIVE_FLIGHTS_ENABLED'),false);
 process.env.PUBLIC_LIVE_ENABLED='true';assert.equal(gate.searchEnabled('LIVE_FLIGHTS_ENABLED'),true);
 delete process.env.PUBLIC_DAILY_SEARCH_CAP;
 }finally{for(const k of ['VERCEL_ENV','LIVE_FLIGHTS_ENABLED','PUBLIC_LIVE_ENABLED','PUBLIC_DAILY_SEARCH_CAP']){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k]}}
});
test('referral event has no price, commission, booking ID, or personal data',()=>{
 const id='12345678-1234-4123-8123-123456789abc';
 assert.deepEqual(track.parse({id,partner:'Etihad Airways',source:'airline',commission:99,bookingReference:'private'}),{p_id:id,p_partner:'Etihad Airways',p_source:'airline'});
 assert.equal(track.parse({id,partner:'<script>',source:'airline'}),null);
 assert.equal(track.parse({id,partner:'Etihad Airways',source:'booking'}),null);
});
