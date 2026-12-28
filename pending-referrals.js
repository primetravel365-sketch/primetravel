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
    ['Air India','https://www.airindia.com/','verify'],['Wingie','https://www.wingie.com/','pending'],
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
  const canonical=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/com$/,'');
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
  return {partition,listPending,match,getPartners,easeTestLink};
});
