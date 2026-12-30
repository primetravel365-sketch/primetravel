// Read only the ordering keys, not the internal ledger or supporting evidence.
// Never enable a commission claim merely because membership is approved.
async function verifiedNames(fetcher=fetch,key=process.env.SUPABASE_SERVICE_ROLE_KEY){
 if(!key)return [];
 const params=new URLSearchParams({select:'name',kind:'eq.flight',membership:'in.(approved,approved_email)',selected_offer_approved:'eq.true',attribution_verified:'eq.true',limit:'100'});
 try{
  const r=await fetcher('https://pvspphmdonxvsgicmylp.supabase.co/rest/v1/affiliate_partner_registry?'+params,{headers:{apikey:key,Authorization:'Bearer '+key},signal:AbortSignal.timeout(3500)});
  if(!r.ok)return [];
  const rows=await r.json();return Array.isArray(rows)?[...new Set(rows.map(x=>x.name).filter(x=>typeof x==='string'&&x.length<=100))]:[];
 }catch{return [];}
}
const {bookingRows}=require('../pending-referrals');
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'method_not_allowed'});
 const rows=req.body?.rows;
 if(!Array.isArray(rows)||rows.length>120||rows.some(x=>!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>100||(x.price!==null&&(!Number.isFinite(x.price)||x.price<=0))))return res.status(400).json({error:'invalid_rows'});
 const ready=await verifiedNames();
 const ordered=bookingRows(rows.filter(x=>x.price!==null).map(x=>({agent:x.name,price:x.price})),rows,ready);
 // Public response contains the display order only, no membership, network or attribution status.
 return res.status(200).json({names:ordered.map(x=>x.name)});
};
module.exports.verifiedNames=verifiedNames;
