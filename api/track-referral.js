const {rpc}=require('../lib/production');
const {carrierInfo}=require('../pending-referrals');
const validOrigin=new Set(['https://primetravel365.com','https://www.primetravel365.com']);
function parse(b){
 if(typeof b==='string'){if(b.length>1500)return null;try{b=JSON.parse(b)}catch{return null}}
 if(!b||typeof b!=='object'||Array.isArray(b)||typeof b.id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(b.id))return null;
 if(typeof b.partner!=='string'||b.partner.trim().length<2||b.partner.length>140||/[<>\x00-\x1f]/.test(b.partner))return null;
 if(!['flight','hotel','airline','agent','extra'].includes(b.source))return null;
 const carrier=['airline','agent','flight'].includes(b.source)?carrierInfo(b.partner.trim()):null;
 return {p_id:b.id,p_partner:carrier?.canonicalName||b.partner.trim(),p_source:carrier?.canonicalName?'airline':b.source};
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'method_not_allowed'});
 if(process.env.VERCEL_ENV!=='production'||process.env.PUBLIC_REFERRALS_ENABLED!=='true'||!validOrigin.has(req.headers?.origin))return res.status(403).json({error:'not_enabled'});
 const body=parse(req.body);if(!body)return res.status(400).json({error:'invalid_event'});
 try{const saved=await rpc('record_site_referral',body);return res.status(saved?200:429).json({ok:saved===true});}catch{return res.status(503).json({error:'unavailable'});}
};
module.exports.parse=parse;
