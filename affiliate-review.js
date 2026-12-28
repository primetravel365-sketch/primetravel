/* Admin-only view helper. No account records or identifiers are bundled.
 * Import from a local file, held in memory only. Never sends it to a server.
 * Data is informational: never used to authorize or build booking links. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.PrimeTravelAffiliateReview=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const membership=new Set(['approved','approved_email','contacted','historical','pending','paused','rejected','deferred']);
 const link=new Set(['regional_home','general','configured_search','configured_general','public_search','public','none']);
 const string=(value,max=250)=>typeof value==='string'?value.slice(0,max):'';
 function parse(text){
  if(typeof text!=='string'||text.length>250000)throw new Error('Invalid file size');
  const input=JSON.parse(text);
  if(!input||input.schema!==1||!Array.isArray(input.rows)||input.rows.length>250)throw new Error('Invalid review schema');
  return input.rows.map(r=>{
   if(!r||!string(r.name)||!['flight','hotel','account','extra'].includes(r.kind)||!membership.has(r.membership)||!link.has(r.link))throw new Error('Invalid review entry');
   // No href generation or executable HTML. Candidate only displayed as text.
   return {name:string(r.name,100),kind:r.kind,network:string(r.network,100),membership:r.membership,link:r.link,next:string(r.next,600),reviewed:string(r.reviewed,20),rate:string(r.rate,100),cookieDays:Number.isInteger(r.cookieDays)&&r.cookieDays>0&&r.cookieDays<=365?r.cookieDays:null,candidate:string(r.candidate,1500),selectedOfferApproved:false,attributionVerified:false};
  });
 }
 let records=[];
 return {parse,list:()=>records.map(r=>({...r})),load:text=>{records=parse(text);return records.length;},clear:()=>{records=[]}};
});
