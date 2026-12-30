const {searchEnabled,reserveSearch}=require('../lib/production');
// Protected preview only: no fabricated properties, rates, stars or room offers.
const validDate = v => typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v+'T00:00:00Z')) && new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
function validate(q,today=new Date().toISOString().slice(0,10)){
  const {city,checkin,checkout,adults='2',rooms='1',currency='AED',lang='en'}=q;
  if(typeof city!=='string'||!city.trim()||city.length>100||!validDate(checkin)||!validDate(checkout)||checkin<today||checkout<=checkin||rooms!=='1'||!['1','2','3','4','5','6','7','8','9'].includes(adults)||!['AED','SAR','USD','EUR','EGP','TRY','KWD','QAR','GBP','INR','OMR','BHD','JOD','KRW','JPY','CNY','AUD','CAD','CHF','RUB','PKR','BDT','PHP','IDR','MYR','THB','ZAR','NGN','SGP'].includes(currency)||!['en','ar','fr','tr','ur'].includes(lang))return null;
  return {city:city.trim(),checkin,checkout,adults,rooms,currency,lang};
}
function safeLink(v){
  try{
    const u=new URL(v);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
    // The source may supply another publisher's Booking.com tracking on a property URL.
    // Retain the property and search details, never represent that tracking as ours.
    if((u.hostname==='booking.com'||u.hostname.endsWith('.booking.com'))&&u.pathname.startsWith('/hotel/')){
      for(const key of [...u.searchParams.keys()])if(['aid','label'].includes(key.toLowerCase())||key.toLowerCase().startsWith('utm_'))u.searchParams.delete(key);
    }
    return u.href;
  }catch{return null;}
}
function matchesSearch(data,q){
  const p=data?.search_parameters;
  return p?.engine==='google_hotels'&&p.currency===q.currency&&p.check_in_date===q.checkin&&p.check_out_date===q.checkout&&String(p.adults)===q.adults&&Number(p.children??0)===0&&String(p.q).trim().toLowerCase()===q.city.toLowerCase();
}
const positive=v=>Number.isFinite(v)&&v>0?v:null;
function normalize(data,q){
  const properties=(Array.isArray(data.properties)?data.properties:[]).flatMap(p=>{
    const rate=p.rate_per_night?.extracted_lowest;
    if(typeof p.name!=='string'||!p.name.trim()||!Number.isFinite(rate)||rate<=0)return [];
    return [{name:p.name,nightly:rate,total:positive(p.total_rate?.extracted_lowest),totalAfterTax:positive(p.total_rate?.extracted_after_taxes_fees),rating:Number.isFinite(p.overall_rating)?p.overall_rating:null,reviews:Number.isFinite(p.reviews)?p.reviews:null,hotelClass:typeof p.hotel_class==='string'?p.hotel_class:null,website:safeLink(p.link)}];
  }).sort((a,b)=>a.nightly-b.nightly).slice(0,20);
  return {source:'SerpApi / Google Hotels',currency:q.currency,retrievedAt:new Date().toISOString(),properties};
}
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
  if(!searchEnabled('HOTELS_LIVE_ENABLED'))return res.status(503).json({error:'preview_disabled'});
  const q=validate(req.query||{});if(!q)return res.status(400).json({error:'invalid_search'});
  const key=process.env.SERPAPI_KEY;if(!key)return res.status(503).json({error:'provider_not_configured'});
  try{
    if(!await reserveSearch())return res.status(429).json({error:'quota_paused'});
    const quota=await fetch('https://serpapi.com/account.json?'+new URLSearchParams({api_key:key}),{signal:AbortSignal.timeout(6000)});
    if(!quota.ok)return res.status(503).json({error:'quota_unavailable'});
    const a=await quota.json(),left=Number.isFinite(a.plan_searches_left)?a.plan_searches_left:a.total_searches_left;
    if(!Number.isFinite(left)||left<=15)return res.status(429).json({error:'quota_paused'});
    const params=new URLSearchParams({engine:'google_hotels',api_key:key,q:q.city,check_in_date:q.checkin,check_out_date:q.checkout,adults:q.adults,currency:q.currency,hl:q.lang,gl:'ae'});
    const response=await fetch('https://serpapi.com/search.json?'+params,{signal:AbortSignal.timeout(25000)});
    if(!response.ok)return res.status(response.status===429?429:502).json({error:'provider_unavailable'});
    const data=await response.json();if(data.error)return res.status(502).json({error:'provider_unavailable'});
    if(!matchesSearch(data,q))return res.status(502).json({error:'provider_search_mismatch'});
    return res.status(200).json(normalize(data,q));
  }catch{return res.status(502).json({error:'provider_unavailable'});}
};
module.exports.validate=validate;module.exports.normalize=normalize;module.exports.matchesSearch=matchesSearch;
