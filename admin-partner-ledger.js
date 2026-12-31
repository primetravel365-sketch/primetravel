(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PTAdminLedger=api;})(globalThis,function(){
'use strict';
const approved=r=>['approved','approved_email'].includes(r.membership);
const ready=r=>approved(r)&&r.selected_offer_approved===true&&r.attribution_verified===true;
const key=r=>[String(r.name).toLowerCase().replace(/[^a-z0-9]/g,''),r.kind].join('|');
function groups(records,registry=[]){
 const rows=Array.isArray(records)?records.slice():[], known=new Set(rows.map(key));
 for(const row of registry){if(!known.has(key(row))){rows.push({...row,membership:'unknown',link:'public',reviewed:null,next:'تحتاج مراجعة الشروط والرابط'});known.add(key(row));}}
 return {approved:rows.filter(approved),other:rows.filter(r=>!approved(r)),ready:rows.filter(ready),all:rows};
}
function report(value){
 if(!value||!Number.isSafeInteger(value.clicks)||value.clicks<0||!Number.isSafeInteger(value.bookings)||value.bookings<0||!Number.isSafeInteger(value.legacyClickRows)||value.legacyClickRows<0||!Array.isArray(value.partners)||!Array.isArray(value.coverage)||!Array.isArray(value.amounts)||!Array.isArray(value.recentClicks)||!Array.isArray(value.transactions))throw Error('Invalid report');
 return value;
}
return {groups,ready,report};
});
