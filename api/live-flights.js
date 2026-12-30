const {searchEnabled,reserveSearch}=require('../lib/production');
const {createHmac,timingSafeEqual}=require('node:crypto');
// Preview-only Google Flights via SerpApi. Never returns synthetic fares.
const AIRPORT = /^[A-Z]{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCIES = new Set('AED SAR USD EUR EGP TRY KWD QAR GBP INR OMR BHD JOD KRW JPY CNY AUD CAD CHF RUB PKR BDT PHP IDR MYR THB ZAR NGN SGP'.split(' '));
const LANGS = new Set(['ar','en','tr','fr','ur']);
const tok = v => typeof v === 'string' && v.length <= 12000 && /^[A-Za-z0-9_+=/.-]+$/.test(v);
function validate(q, today = new Date().toISOString().slice(0,10)) {
  const validDate = v => typeof v==='string' && DATE.test(v) && !isNaN(Date.parse(v+'T00:00:00Z')) && new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
  const {origin,destination,departure_date,return_date='',currency='AED',lang='ar',cabin='1',adults='1',children='0',infants='0',bags='0',departure_token='',booking_token='',include_airlines='',selected_carriers='',selected_flights_json=''} = q;
  if(!AIRPORT.test(origin||'') || !AIRPORT.test(destination||'') || origin===destination || !validDate(departure_date) || departure_date<today || (return_date && (!validDate(return_date)||return_date<departure_date))) return null;
  if(!CURRENCIES.has(currency)||!LANGS.has(lang)||!['1','2','3','4'].includes(cabin)) return null;
  if(![adults,children,infants].every(x=>typeof x==='string'&&/^[0-9]$/.test(x))||+adults<1||+infants>+adults||+adults + +children + +infants>9) return null;
  if(typeof bags!=='string'||! /^[0-9]$/.test(bags)||+bags>+adults + +children)return null;
  if((departure_token && (!return_date||!tok(departure_token)))||(booking_token&&!tok(booking_token))||(departure_token&&booking_token))return null;
  if(include_airlines!==''&&(include_airlines!=='QR'||return_date||departure_token||booking_token))return null;
  if(selected_carriers!==''){
    if(typeof selected_carriers!=='string'||!return_date||booking_token||include_airlines)return null;
    const codes=selected_carriers.split(',');
    if(codes.length>4||new Set(codes).size!==codes.length||codes.some(c=>!/^(?![0-9]{2}$)[A-Z0-9]{2}$/.test(c)))return null;
  }
  let pinned='';
  if(selected_flights_json){
    if(typeof selected_flights_json!=='string'||selected_flights_json.length>4000||departure_token||booking_token||include_airlines||selected_carriers||!return_date)return null;
    try{
      const v=JSON.parse(selected_flights_json);
      if(!v||Object.keys(v).sort().join(',')!=='outbound,return')return null;
      for(const [leg,start,end,date] of [[v.outbound,origin,destination,departure_date],[v.return,destination,origin,return_date]]){
        if(!Array.isArray(leg)||!leg.length||leg.length>6||leg[0].departure_id!==start||leg.at(-1).arrival_id!==end||leg[0].date!==date)return null;
        if(leg.some((x,i)=>!x||Object.keys(x).sort().join(',')!=='arrival_id,date,departure_id,flight_number'||!AIRPORT.test(x.departure_id)||!AIRPORT.test(x.arrival_id)||!/^(?![0-9]{2})[A-Z0-9]{2}[0-9]{1,4}$/.test(x.flight_number)||!validDate(x.date)||(i>0&&(x.departure_id!==leg[i-1].arrival_id||x.date<leg[i-1].date))))return null;
      }
      pinned=JSON.stringify(v);
    }catch{return null;}
  }
  return {origin,destination,departure_date,return_date,currency,lang,cabin,adults,children,infants,bags,departure_token,booking_token,include_airlines,selected_carriers,...(pinned?{selected_flights_json:pinned}:{})};
}
function safeAction(r) {
  if(!r || typeof r.url!=='string') return null;
  try {
    const u=new URL(r.url);
    // Only a documented Google Flights redirect, never an arbitrary URL supplied by a client.
    if(u.protocol!=='https:'||u.hostname!=='www.google.com'||u.port||u.username||u.password||u.pathname!=='/travel/clk/f')return null;
    if(r.post_data!=null && (typeof r.post_data!=='string'||r.post_data.length>30000))return null;
    // Only a provider-generated request, not a hand-built affiliate URL.
    const body=r.post_data||'';
    if(body && (!body.includes('=') || /[\r\n\x00]/.test(body)))return null;
    // A bare Google path cannot identify an offer.
    if(!body && !u.search)return null;
    return {url:u.href,post_data:body,kind:'selected_offer_redirect',affiliateStatus:'unverified'};
  } catch {return null;}
}
function safeLogo(value){
  if(typeof value!=='string')return '';
  try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='www.gstatic.com'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/flights\/airline_logos\/[0-9]+px\/[A-Za-z0-9_-]+\.png$/.test(u.pathname)?u.href:'';}catch{return '';}
}
// Only explicit provider baggage statements; missing or ambiguous fields stay unknown.
function baggageInfo(lines){
  const details=Array.isArray(lines)?lines.filter(x=>typeof x==='string').slice(0,12).map(x=>x.slice(0,220)):[];
  // Match entire affirmative statements only. Unknown dimensions, paid allowances,
  // and negative/conditional statements must never become an included-bag claim.
  const carry=/^(?:[1-9]\d* free carry-on(?: bags?)?|(?:first|1st) carry-on(?: bag)?(?: is|:)? free|حقيبة(?: يد| مقصورة)? مجانية|حقائب (?:يد|مقصورة) مجانية)(?:\s*\((?:up to )?\d+(?:\.\d+)?\s*(?:kg|كجم|كغ)\))?\s*[.]?$/i;
  const checked=/^(?:[1-9]\d* free checked bags?|(?:first|1st) checked bag(?: is|:)? free|حقيبة (?:مسجلة|مشحونة) مجانية|حقائب (?:مسجلة|مشحونة) مجانية)(?:\s*\((?:up to )?(\d+(?:\.\d+)?)\s*(?:kg|كجم|كغ)\))?\s*[.]?$/i;
  const carryIncluded=details.some(x=>carry.test(x.trim()));
  const matches=details.map(x=>x.trim().match(checked)).filter(Boolean);
  const checkedIncluded=matches.length>0;
  const weights=matches.map(m=>m[1]?Number(m[1]):null);
  // A weight is recorded only if every affirmative checked-bag line gives
  // the same explicit allowance. Do not add up multiple weights or bags.
  const checkedKg=weights.length&&weights.every(w=>w!==null&&w===weights[0]&&w>0&&w<=50)?weights[0]:null;
  return {details,carryIncluded,checkedIncluded,...(checkedKg!==null?{checkedKg}:{})};
}
function normalize(data,q) {
  const base={source:'SerpApi / Google Flights',currency:q.currency,retrievedAt:new Date().toISOString()};
  if(q.booking_token||q.selected_flights_json){
    // Pinned quotes are only accepted with an exact structured echo from the provider.
    if(q.selected_flights_json){
      try{const parse=v=>typeof v==='string'?JSON.parse(v):v;const key=v=>JSON.stringify(['outbound','return'].map(k=>v[k].map(x=>[x.flight_number,x.departure_id,x.arrival_id,x.date])));if(key(parse(data.search_parameters?.selected_flights_json))!==key(parse(q.selected_flights_json)))return {...base,stage:'booking',options:[]};}catch{return {...base,stage:'booking',options:[]};}
    }
    const options=(Array.isArray(data.booking_options)?data.booking_options:[]).flatMap(o=>{
      // Do not pretend separate tickets are a single bookable offer.
      if(o.separate_tickets)return [];
      const t=o.together;
      if(!t || typeof t.book_with!=='string'||!Number.isFinite(t.price)||t.price<=0)return [];
      const action=safeAction(t.booking_request);
      return [{agent:t.book_with,price:t.price,baggage:baggageInfo(t.baggage_prices),action,referralStatus:action?'selected_offer':'unavailable',affiliateStatus:'unverified'}];
    // A redirectable offer is more useful than a cheaper quote with no booking path.
    }).sort((a,b)=>Number(Boolean(b.action))-Number(Boolean(a.action))||a.price-b.price);
    return {...base,stage:'booking',options};
  }
  const flights=[...(Array.isArray(data.best_flights)?data.best_flights:[]),...(Array.isArray(data.other_flights)?data.other_flights:[])].flatMap(f=>{
    if(!Number.isFinite(f.price)||f.price<=0||!Array.isArray(f.flights)||!f.flights.length)return [];
    const segments=f.flights.map(s=>({airline:s.airline||'',logo:safeLogo(s.airline_logo),number:s.flight_number||'',from:s.departure_airport?.id||'',to:s.arrival_airport?.id||'',depart:s.departure_airport?.time||'',arrive:s.arrival_airport?.time||'',minutes:Number.isFinite(s.duration)?s.duration:null}));
    if(segments.some(s=>!s.from||!s.to||!s.depart||!s.arrive))return [];
    if(q.include_airlines==='QR'&&!segments.some(s=>/^QR\s?\d/i.test(s.number)||/^(?:Qatar Airways(?: Q\.C\.S\.C\.)?|Qatar|QR|القطرية|الخطوط القطرية|الخطوط الجوية القطرية|قطر للطيران|الطيران القطري)$/i.test(s.airline.trim())))return [];
    const start=q.departure_token?q.destination:q.origin, end=q.departure_token?q.origin:q.destination;
    if(segments[0].from!==start||segments.at(-1).to!==end)return [];
    return [{price:f.price,baggage:baggageInfo(f.baggage_prices),duration:Number.isFinite(f.total_duration)?f.total_duration:null,segments,departure_token:tok(f.departure_token)?f.departure_token:'',booking_token:tok(f.booking_token)?f.booking_token:''}];
  }).filter(f=>q.return_date&&!q.departure_token?f.departure_token:f.booking_token).sort((a,b)=>a.price-b.price);
  return {...base,stage:q.return_date&&!q.departure_token?'outbound':q.return_date?'return':'one-way',flights};
}
// A polling ticket is valid for the exact normalized query, not an arbitrary archive ID.
const archiveId=v=>typeof v==='string'&&/^[a-f0-9]{24}$/i.test(v);
const signature=(key,query,id,expires)=>createHmac('sha256',key).update(JSON.stringify(['flight-archive-v1',query,id,expires])).digest('hex');
function makePollTicket(key,q,id,now=Date.now()){
 if(!archiveId(id))return null;
 const expires=now+120000;
 return [id,expires,signature(key,q,id,expires)].join('.');
}
function readPollTicket(key,q,ticket,now=Date.now()){
 if(typeof ticket!=='string'||ticket.length>130)return null;
 const [id,e,mac,...rest]=ticket.split('.'),expires=Number(e);
 if(rest.length||!archiveId(id)||!Number.isSafeInteger(expires)||expires<now||expires>now+120000||!/^[a-f0-9]{64}$/.test(mac||''))return null;
 return timingSafeEqual(Buffer.from(mac,'hex'),Buffer.from(signature(key,q,id,expires),'hex'))?id:null;
}
function freshArchive(data,now=Date.now()){
 const created=data.search_metadata?.created_at;
 const time=typeof created==='string'?Date.parse(created):NaN;
 return Number.isFinite(time)&&time<=now+30000&&time>=now-300000;
}
const handler=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET')return res.status(405).json({error:'method_not_allowed'});
  // The default and production states are intentionally disabled. Use Vercel protected Preview.
  if(!searchEnabled('LIVE_FLIGHTS_ENABLED'))return res.status(503).json({error:'preview_disabled'});
  const q=validate(req.query||{});
  if(!q)return res.status(400).json({error:'invalid_search'});
  const key=process.env.SERPAPI_KEY;
  if(!key)return res.status(503).json({error:'provider_not_configured'});
  // Report only coarse diagnostics: no token, request URL, itinerary or provider error text.
  const failure=(status,error,stage,upstreamStatus)=>{console.warn('[live-flights]',JSON.stringify({stage,error,...(Number.isInteger(upstreamStatus)?{upstreamStatus}:{})}));return res.status(status).json({error});};
  let phase='quota';
  const poll=req.query?.poll_token;
  const useAsync=Boolean(q.selected_flights_json);
  if(poll!==undefined&&(!useAsync||!readPollTicket(key,q,poll)))return res.status(400).json({error:'invalid_poll'});
  try {
    // Archive retrieval does not launch another search or consume the daily search reservation.
    if(!poll){
    if(!await reserveSearch())return failure(429,'quota_paused',phase);
    const quota=await fetch('https://serpapi.com/account.json?'+new URLSearchParams({api_key:key}),{signal:AbortSignal.timeout(6000)});
    if(!quota.ok)return failure(503,'quota_unavailable',phase,quota.status);
    const a=await quota.json();
    // Fail closed rather than exhaust the shared hotel/search plan. Not an atomic concurrency limit.
    const remaining=Number.isFinite(a.plan_searches_left)?a.plan_searches_left:a.total_searches_left;
    if(!Number.isFinite(remaining)||remaining<=15)return res.status(429).json({error:'quota_paused'});
    }
    const p=new URLSearchParams({engine:'google_flights',api_key:key,departure_id:q.origin,arrival_id:q.destination,outbound_date:q.departure_date,type:q.return_date?'1':'2',currency:q.currency,hl:q.lang,gl:'ae',travel_class:q.cabin,adults:q.adults,children:q.children,infants_on_lap:q.infants});
    if(+q.bags>0)p.set('bags',q.bags);
    if(q.include_airlines||q.selected_carriers)p.set('include_airlines',q.include_airlines||q.selected_carriers);
    if(q.return_date)p.set('return_date',q.return_date);
    if(q.departure_token)p.set('departure_token',q.departure_token);
    if(q.booking_token){p.set('booking_token',q.booking_token);p.set('no_cache','true');}
    if(q.selected_flights_json){p.set('selected_flights_json',q.selected_flights_json);p.set('async','true');}
    phase='search';
    const archive=poll?readPollTicket(key,q,poll):null;
    if(poll&&!archive)return res.status(400).json({error:'invalid_poll'});
    const url=archive?'https://serpapi.com/searches/'+archive+'.json?'+new URLSearchParams({api_key:key}):'https://serpapi.com/search.json?'+p;
    const response=await fetch(url,{signal:AbortSignal.timeout(useAsync?12000:25000)});
    if(!response.ok)return failure(response.status===429?429:502,response.status===429?'provider_rate_limited':'provider_unavailable',phase,response.status);
    const data=await response.json();
    if(useAsync){
      const status=data.search_metadata?.status;
      if(['Queued','Processing'].includes(status)){
        const ticket=poll||makePollTicket(key,q,data.search_metadata?.id);
        if(!ticket||data.error)return failure(502,'provider_unavailable',phase);
        return res.status(202).json({stage:'waiting',currency:q.currency,poll_token:ticket,retry_after_ms:2500});
      }
      if(status!=='Success'||data.error)return failure(502,'provider_unavailable',phase);
      // async cannot be combined with no_cache, so never show a stale cached archive as a fresh quote.
      if(!freshArchive(data))return failure(502,'provider_stale',phase);
    }
    if(data.search_parameters?.currency && data.search_parameters.currency!==q.currency)return failure(502,'provider_currency_mismatch',phase);
    const echo=data.search_parameters||{};
    if([['adults','adults'],['children','children'],['infants_on_lap','infants']].some(([k,v])=>echo[k]!=null && Number(echo[k])!==Number(q[v])))return failure(502,'provider_passengers_mismatch',phase);
    if(data.error)return failure(502,'provider_unavailable',phase);
    return res.status(200).json(normalize(data,q));
  } catch(e) {const timeout=e?.name==='TimeoutError'||e?.name==='AbortError';return failure(timeout?504:502,timeout?'provider_timeout':'provider_unavailable',phase);}
};
module.exports=handler;
module.exports.validate=validate;
module.exports.normalize=normalize;
module.exports.safeAction=safeAction;
module.exports.safeLogo=safeLogo;

module.exports.baggageInfo=baggageInfo;
module.exports.makePollTicket=makePollTicket;
module.exports.readPollTicket=readPollTicket;
module.exports.freshArchive=freshArchive;
