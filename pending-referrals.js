/* Partner visibility is independent of affiliate approval and availability.
 * Public pages are manual search links, never a selected-offer redirect. */
(function (root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PrimeTravelPending=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const flights=[
    ['FlightNetwork','https://www.flightnetwork.com/','awin'],['MyTrip','https://ae.mytrip.com/','awin'],
    ['Gotogate','https://www.gotogate.ae/','awin'],
    ['Booking.com','https://www.booking.com/flights/','verify'],['Trip.com','https://ae.trip.com/flights/','verify'],
    ['Aviasales','https://www.aviasales.com/','verify'],['Kiwi.com','https://www.kiwi.com/','verify'],
    ['Air India','https://www.airindia.com/','verify'],['Qatar Airways','https://www.qatarairways.com/','pending'],['EgyptAir','https://www.egyptair.com/','pending'],['Air Arabia','https://www.airarabia.com/en/plan/reservation/book-flight','pending'],['Wingie','https://www.wingie.com/','pending'],
    ['Turna.com','https://www.turna.com/','pending'],['Skyscanner','https://www.skyscanner.net/','pending'],
    ['Wego','https://www.wego.com/','paused'],['Almosafer','https://ae.almosafer.com/en/flights','paused'],
    ['MakeMyTrip','https://www.makemytrip.com/flights/','paused'],
    ['EaseMyTrip','https://www.easemytrip.ae/','pending']
  ];
  const hotels=[
    ['Booking.com','https://www.booking.com/','verify'],['Agoda','https://www.agoda.com/','pending'],
    ['Expedia','https://www.expedia.com/','pending'],['Hotels.com','https://www.hotels.com/','pending'],
    ['Trip.com','https://ae.trip.com/hotels/','verify'],['MakeMyTrip','https://www.makemytrip.com/hotels','noDeep'],['EaseMyTrip','https://www.easemytrip.ae/hotels/','pending']
  ];
  const canonical=s=>String(s||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'').replace(/com$/,'');
  const getPartners=kind=>(kind==='hotel'?hotels:flights).map(([name,url,status])=>({name,url,status}));
  const partition=options=>{
    const direct=[],unlinked=[];
    for(const o of options||[]) (o.referralStatus==='selected_offer'&&o.action?.kind==='selected_offer_redirect'?direct:unlinked).push(o);
    return {direct,unlinked};
  };
  function listPending(kind,options=[]){
    const seen=new Set(options.map(o=>canonical(o.agent||o.name)));
    return getPartners(kind).filter(p=>!seen.has(canonical(p.name)));
  }
  function match(kind,name){return getPartners(kind).find(p=>canonical(p.name)===canonical(name));}
  // Exact public URL observed through the provider's own search form on 28 Dec 2026.
  // Not documented as an affiliate interface; never fabricate tracking or other itineraries.
  function easeTestLink(q){
    if(!q || q.origin!=='AUH'||q.destination!=='CAI'||q.departure_date!=='2027-07-04'||q.return_date!=='2027-09-01'||q.adults!=='2'||q.children!=='0'||q.infants!=='0'||q.cabin!=='1')return null;
    return 'https://www.easemytrip.ae/flight-search/listing?srch=AUH-Abu%20Dhabi-United%20Arab%20Emirates%7CCAI-Cairo-Egypt%7C04%2F07%2F2027-01%2F09%2F2027&px=2-0-0&cbn=0&ar=undefined&isow=false&lang=en-us&CouponCode=&isFml=false&IsDoubleSeat=false&CCODE=IN&curr=INR&apptype=B2C';
  }
  // Curated official booking destinations, never inferred from a carrier name.
  // These are public airline pages, not selected-offer links or affiliate links.
  const carrierGroups=[
    ['Air Arabia','https://www.airarabia.com/en/plan/reservation/book-flight',['Air Arabia','Air Arabia Abu Dhabi','Air Arabia Egypt','Air Arabia Maroc','العربية للطيران','العربية للطيران أبوظبي','طيران العربية','العربية للطيران أبو ظبي']],
    ['Emirates','https://www.emirates.com/',['Emirates','طيران الإمارات']],['Etihad Airways','https://www.etihad.com/',['Etihad','Etihad Airways','الاتحاد للطيران','طيران الاتحاد']],
    ['flydubai','https://www.flydubai.com/',['flydubai','فلاي دبي']],['EgyptAir','https://www.egyptair.com/',['EgyptAir','Egypt Air','مصر للطيران','مصر للطيران الجوية','الخطوط الجوية المصرية']],
    ['Nile Air','https://www.nileair.com/',['Nile Air','النيل للطيران','طيران النيل']],
    ['Qatar Airways','https://www.qatarairways.com/',['Qatar Airways','Qatar Airways Q.C.S.C.','Qatar','QR','القطرية','الخطوط القطرية','الخطوط الجوية القطرية','الطيران القطري','قطر للطيران']],['Saudia','https://www.saudia.com/',['Saudia','Saudi Arabian Airlines','الخطوط الجوية العربية السعودية','الخطوط السعودية','السعودية']],
    ['Turkish Airlines','https://www.turkishairlines.com/',['Turkish Airlines','الخطوط الجوية التركية','الخطوط التركية']],['Royal Jordanian','https://www.rj.com/',['Royal Jordanian','الملكية الأردنية']],
    ['Air India','https://www.airindia.com/',['Air India','طيران الهند','الخطوط الجوية الهندية']],['Jazeera Airways','https://www.jazeeraairways.com/',['Jazeera','Jazeera Airways','طيران الجزيرة','الجزيرة للطيران']],
    ['Kuwait Airways','https://www.kuwaitairways.com/',['Kuwait Airways']],['Gulf Air','https://www.gulfair.com/',['Gulf Air']],
    ['Oman Air','https://www.omanair.com/',['Oman Air']],['SalamAir','https://www.salamair.com/',['SalamAir','Salam Air']],
    ['flynas','https://www.flynas.com/',['flynas','Fly Nas']],['KLM','https://www.klm.com/',['KLM','KLM Royal Dutch Airlines']],
    ['Air France','https://www.airfrance.com/',['Air France']],['Lufthansa','https://www.lufthansa.com/',['Lufthansa']],
    ['British Airways','https://www.britishairways.com/',['British Airways']],['Swiss','https://www.swiss.com/',['Swiss','SWISS International Air Lines']],
    ['Austrian Airlines','https://www.austrian.com/',['Austrian','Austrian Airlines']],['ITA Airways','https://www.ita-airways.com/',['ITA Airways']],
    ['IndiGo','https://www.goindigo.in/',['IndiGo']],['Air India Express','https://www.airindiaexpress.com/',['Air India Express']],
    ['Pakistan International Airlines','https://www.piac.com.pk/',['Pakistan International Airlines','PIA']],
    ['Ethiopian Airlines','https://www.ethiopianairlines.com/',['Ethiopian Airlines']],['Kenya Airways','https://www.kenya-airways.com/',['Kenya Airways']],
    ['Singapore Airlines','https://www.singaporeair.com/',['Singapore Airlines']],['Malaysia Airlines','https://www.malaysiaairlines.com/',['Malaysia Airlines']],
    ['Thai Airways','https://www.thaiairways.com/',['Thai Airways']],['Cathay Pacific','https://www.cathaypacific.com/',['Cathay Pacific']],
    ['Qantas','https://www.qantas.com/',['Qantas']],['American Airlines','https://www.aa.com/',['American Airlines']],
    ['United Airlines','https://www.united.com/',['United','United Airlines']],['Delta Air Lines','https://www.delta.com/',['Delta','Delta Air Lines']],
    ['Air Canada','https://www.aircanada.com/',['Air Canada']],['Pegasus Airlines','https://www.flypgs.com/',['Pegasus','Pegasus Airlines']],
    ['Ryanair','https://www.ryanair.com/',['Ryanair']],['easyJet','https://www.easyjet.com/',['easyJet']],
    ['Wizz Air','https://wizzair.com/',['Wizz Air','Wizz Air Abu Dhabi','Wizz Air UK','Wizz Air Malta']]
  ];
  function carrierInfo(name){
    const key=canonical(name),g=carrierGroups.find(x=>x[2].some(n=>canonical(n)===key));
    return g?{key:canonical(g[0]),canonicalName:g[0],name:String(name),url:g[1]}:{key,name:String(name),url:null};
  }
  function carrierOffers(flights,options=[]){
    const map=new Map();
    for(const f of flights||[])for(const s of f?.segments||[]){
      if(!String(s.airline||'').trim())continue;
      const item=carrierInfo(s.airline);
      if(!map.has(item.key))map.set(item.key,{...item,names:[],offers:[]});
      const c=map.get(item.key);if(!c.names.includes(item.name))c.names.push(item.name);
    }
    const used=new Set();
    for(const o of options){
      const c=map.get(carrierInfo(o.agent).key);
      if(c && o.referralStatus==='selected_offer' && o.action?.kind==='selected_offer_redirect'){c.offers.push(o);used.add(o);}
    }
    return {carriers:[...map.values()],other:options.filter(o=>!used.has(o))};
  }
  // Confirmed prices only. Unpriced search links never appear as priced offers.
  function bookingRows(options,registry,ready=[]){
    const preferred=new Set(ready.map(canonical)),rows=new Map();
    for(const p of registry||[])if(p?.name)rows.set(canonical(p.name),{name:p.name,url:p.url,offer:null});
    for(const o of options||[]){
      if(!o?.agent||!Number.isFinite(o.price)||o.price<=0)continue;
      const k=canonical(o.agent),prior=rows.get(k)||{name:o.agent,url:null,offer:null};
      const direct=o.referralStatus==='selected_offer'&&o.action?.kind==='selected_offer_redirect';
      // Prefer an actionable quote over an unlinked reference quote for the same seller.
      const old=prior.offer,oldDirect=old?.referralStatus==='selected_offer'&&old?.action?.kind==='selected_offer_redirect';
      if(!old||(direct&&!oldDirect)||(direct===!!oldDirect&&o.price<old.price))prior.offer=o;
      rows.set(k,prior);
    }
    return [...rows.values()].sort((a,b)=>Number(preferred.has(canonical(b.name)))-Number(preferred.has(canonical(a.name)))||(a.offer?.price??Infinity)-(b.offer?.price??Infinity)||a.name.localeCompare(b.name,'en'));
  }
  return {partition,listPending,match,getPartners,easeTestLink,carrierInfo,carrierOffers,bookingRows};
});
