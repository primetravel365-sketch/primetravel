/* PrimeTravel365 V2 preview — actual provider data only, no direct ticket sale. */
/* Pure ranking helpers: no provider calls, no imagined fares or bag fees. */
const PrimeTravelRank=(()=>{
  const DEFAULT_SORT='cheapest';
  const duration=f=>Number.isFinite(f?.duration)&&f.duration>0?f.duration:Infinity;
  const stops=f=>Math.max(0,(f?.segments?.length||1)-1);
  const price=f=>Number.isFinite(f?.price)&&f.price>0?f.price:Infinity;
  const eligible=f=>Number.isFinite(price(f))&&Array.isArray(f.segments)&&f.segments.length>0;
  function valueScore(p,t,minP,minT){return Number.isFinite(t)&&Number.isFinite(minT)?0.65*p/minP+0.35*t/minT:Infinity;}
  function order(list,mode){
    const a=list.filter(eligible),minP=Math.min(...a.map(price)),minT=Math.min(...a.map(duration));
    return a.sort((x,y)=>mode==='fastest'?duration(x)-duration(y)||price(x)-price(y):mode==='recommended'?valueScore(price(x),duration(x),minP,minT)-valueScore(price(y),duration(y),minP,minT)||price(x)-price(y):price(x)-price(y));
  }
  function pairs(out,ret,carrierKey=x=>String(x||'').trim().toLowerCase()){
    const a=out.filter(eligible),b=ret.filter(eligible),result={};
    if(!a.length||!b.length)return result;
    const minP=Math.min(...a.map(price))+Math.min(...b.map(price));
    const minT=Math.min(...a.map(duration))+Math.min(...b.map(duration));
    const cheaper=(x,y)=>x.total-y.total||x.minutes-y.minutes||x.stops-y.stops;
    const byTime=(x,y)=>x.minutes-y.minutes||cheaper(x,y);
    const byValue=(x,y)=>x.score-y.score||cheaper(x,y);
    for(const o of a)for(const r of b){
      const total=price(o)+price(r),minutes=duration(o)+duration(r),stopCount=stops(o)+stops(r);
      const oKeys=new Set(o.segments.map(x=>carrierKey(x.airline)).filter(Boolean)),rKeys=new Set(r.segments.map(x=>carrierKey(x.airline)).filter(Boolean));
      const mixed=oKeys.size===1&&rKeys.size===1&&[...oKeys][0]!==[...rKeys][0];
      const pair={out:o,ret:r,total,minutes,stops:stopCount,mixed,score:valueScore(total,minutes,minP,minT)};
      for(const [k,compare,ok] of [['cheapest',cheaper,true],['fastest',byTime,Number.isFinite(minutes)],['recommended',byValue,Number.isFinite(pair.score)],['mixed',cheaper,mixed]]){
        if(ok&&(!result[k]||compare(pair,result[k])<0))result[k]=pair;
      }
    }
    return result;
  }
  // Each combination is composed of two independently priced one-way quotes.
  function comparisonList(out,ret,mode=DEFAULT_SORT,carrierKey=x=>String(x||'').trim().toLowerCase()){
    const a=out.filter(eligible),b=ret.filter(eligible),list=[];
    if(!a.length||!b.length)return list;
    const minP=Math.min(...a.map(price))+Math.min(...b.map(price));
    const minT=Math.min(...a.map(duration))+Math.min(...b.map(duration));
    const key=f=>[...new Set(f.segments.map(s=>carrierKey(s.airline)))].sort().join('/');
    for(const o of a)for(const r of b){
      const total=price(o)+price(r),minutes=duration(o)+duration(r);
      list.push({out:o,ret:r,total,minutes,score:valueScore(total,minutes,minP,minT),carrierPair:key(o)+'|'+key(r),mixed:key(o)!==key(r)});
    }
    const lowest=(x,y)=>x.total-y.total||x.minutes-y.minutes;
    list.sort((x,y)=>mode==='cheapest'?lowest(x,y):mode==='fastest'?x.minutes-y.minutes||lowest(x,y):x.score-y.score||lowest(x,y));
    if(mode!=='recommended')return list;
    // Recommended view first highlights distinct carrier combinations; cheapest/fastest remain strictly sorted.
    const seen=new Set(),first=[],rest=[];
    for(const p of list){if(seen.has(p.carrierPair))rest.push(p);else{seen.add(p.carrierPair);first.push(p);}}
    return first.concat(rest);
  }
  // Surface every carrier in the filtered inventory independently of the top N
  // combinations. Keep actual one-way quote objects so selecting a carrier fare
  // is exactly the same operation as selecting that flight in a comparison card.
  function carrierChoices(list,carrierKey=x=>String(x||'').trim().toLowerCase()){
    const byCarrier=new Map();
    for(const f of order(list,'cheapest')){
      const key=[...new Set(f.segments.map(s=>carrierKey(s.airline)).filter(Boolean))].sort().join('/');
      if(key&&!byCarrier.has(key))byCarrier.set(key,f);
    }
    return [...byCarrier.values()];
  }
  // Selection is independent by direction. Repeated appearances refer to the same quote object.
  function selectLeg(selection,kind,flight,checked){
    if(!['out','ret'].includes(kind)||!eligible(flight))return selection;
    return {...selection,[kind]:checked?flight:selection[kind]===flight?null:selection[kind]};
  }
  function selectionTotal(selection){
    return eligible(selection?.out)&&eligible(selection?.ret)?price(selection.out)+price(selection.ret):null;
  }
  function itineraryKey(f){
    if(!Array.isArray(f?.segments)||!f.segments.length||f.segments.some(s=>![s.number,s.from,s.to,s.depart,s.arrive].every(x=>typeof x==='string'&&x.trim())))return null;
    return f.segments.map(s=>[s.number,s.from,s.to,s.depart,s.arrive].join('|')).join(';');
  }
  // A freshly returned exact itinerary is required, not a similar flight or two one-way offers.
  function selectedCarrierCodes(out,ret){
    const segments=[...(out?.segments||[]),...(ret?.segments||[])];
    if(!segments.length)return '';
    const codes=segments.map(s=>String(s.number||'').trim().toUpperCase().match(/^((?![0-9]{2})[A-Z0-9]{2})\s*[0-9]{1,4}$/)?.[1]);
    if(codes.some(c=>!c))return '';
    const list=[...new Set(codes)].sort();
    return list.length<=4?list.join(','):'';
  }
  async function exactCombined(q,out,ret,load,cache={}){
    const keyOut=itineraryKey(out),keyRet=itineraryKey(ret);
    if(!keyOut||!keyRet)return null;
    async function check(j,base,returnsCache){
      let match=null;
      const candidates=(j.flights||[]).filter(f=>f.departure_token&&itineraryKey(f)===keyOut).slice(0,2);
      for(const f of candidates){
        const returns=returnsCache?.get(f.departure_token)||await load({...base,departure_token:f.departure_token},'return');
        const r=(returns.flights||[]).filter(x=>x.booking_token&&itineraryKey(x)===keyRet&&eligible(x)).sort((a,b)=>a.price-b.price)[0];
        if(r&&(!match||r.price<match.ret.price))match={out:f,ret:r,data:returns};
      }
      return match;
    }
    const normal=await check(cache.outbound||await load(q,'outbound'),q,cache.returns);
    if(normal)return normal;
    const selected_carriers=selectedCarrierCodes(out,ret);
    if(!selected_carriers)return null;
    const focused={...q,selected_carriers};
    return check(await load(focused,'outbound'),focused,null);
  }
  function roundTripBookingQuery(q,out,ret,pair){
    if(!q?.return_date||!itineraryKey(out)||!itineraryKey(ret)||!pair?.out?.departure_token||!pair?.ret?.booking_token)return null;
    if(itineraryKey(out)!==itineraryKey(pair.out)||itineraryKey(ret)!==itineraryKey(pair.ret))return null;
    const first=out.segments[0],last=out.segments.at(-1),back=ret.segments[0],end=ret.segments.at(-1);
    if(first.from!==q.origin||last.to!==q.destination||back.from!==q.destination||end.to!==q.origin||first.depart?.slice(0,10)!==q.departure_date||back.depart?.slice(0,10)!==q.return_date)return null;
    const {departure_token,booking_token,selected_carriers,include_airlines,...base}=q;
    return {...base,booking_token:pair.ret.booking_token};
  }
  function pinnedBookingQuery(q,out,ret){
    const leg=f=>f?.segments?.map(s=>({flight_number:String(s.number||'').replace(/\s/g,'').toUpperCase(),departure_id:s.from,arrival_id:s.to,date:s.depart?.slice(0,10)}));
    const outbound=leg(out),back=leg(ret);
    if(!outbound?.length||!back?.length||[...outbound,...back].some(s=>!/^(?![0-9]{2})[A-Z0-9]{2}[0-9]{1,4}$/.test(s.flight_number)||!s.date))return null;
    const {departure_token,booking_token,selected_carriers,include_airlines,...base}=q;
    return {...base,selected_flights_json:JSON.stringify({outbound,return:back})};
  }
  function baggageMatches(o,filter){
    if(filter==='all')return true;
    const b=o?.baggage;
    if(filter==='carry')return b?.carryIncluded===true;
    if(filter==='checked')return b?.checkedIncluded===true;
    if(filter==='both')return b?.carryIncluded===true&&b?.checkedIncluded===true;
    if(/^kg(20|23|30)$/.test(filter))return b?.checkedIncluded===true&&Number.isFinite(b.checkedKg)&&b.checkedKg>=Number(filter.slice(2));
    return false;
  }
  function bestOffer(options,filter='all'){return (options||[]).filter(o=>o.action?.kind==='selected_offer_redirect'&&Number.isFinite(o.price)&&o.price>0&&baggageMatches(o,filter)).sort((a,b)=>a.price-b.price)[0]||null;}
  function matchesFilters(f,{stops=['0','1','2'],times=['morning','night'],airlines=[],maxPrice=Infinity,maxDuration=Infinity}={}){
    if(!eligible(f))return false;
    const names=f.segments.map(s=>s.airline).filter(Boolean);
    const h=Number(f.segments[0].depart?.slice(11,13));const time=h>=6&&h<18?'morning':'night';
    return stops.includes(String(Math.min(f.segments.length-1,2)))&&times.includes(time)&&(!airlines.length||names.some(n=>airlines.includes(n)))&&f.price<=maxPrice&&(f.duration==null||f.duration<=maxDuration);
  }
  function jointOrder(quotes,mode=DEFAULT_SORT){
    const list=quotes.filter(p=>eligible(p.out)&&eligible(p.ret)).map(p=>({price:p.ret.price,duration:Number.isFinite(duration(p.out)+duration(p.ret))?duration(p.out)+duration(p.ret):null,segments:[...p.out.segments,...p.ret.segments],pair:p}));
    return order(list,mode).map(f=>f.pair);
  }
  return {DEFAULT_SORT,order,pairs,comparisonList,carrierChoices,selectLeg,selectionTotal,itineraryKey,selectedCarrierCodes,exactCombined,roundTripBookingQuery,pinnedBookingQuery,baggageMatches,bestOffer,matchesFilters,jointOrder};
})();
if(typeof module==='object'&&module.exports)module.exports=PrimeTravelRank;
else (() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const words={
    ar:['نسخة تجريبية — مقارنة الطيران فقط','جارٍ البحث عن الأسعار…','لا تتوفر نتائج مؤكدة حاليًا. حاول مجددًا.','يمكنك متابعة البحث عن الأسعار لدى مواقع الحجز أدناه.','اختر رحلة الذهاب','اختر رحلة العودة','عرض خيارات الحجز','خيارات الحجز من المصدر','السعر الإجمالي للمسافرين','إجمالي ذهاب وعودة (قبل اختيار رحلة العودة)','الانتقال إلى جهة الحجز','لا يتوفر رابط مؤكّد لهذا العرض','تغيير رحلة الذهاب','الأسعار قابلة للتغيير لدى المزود. لا يتم الحجز أو الدفع داخل PrimeTravel365.','اختر مطارين مختلفين وتواريخ صحيحة. الحد الأقصى تسعة مسافرين.','الفنادق والخدمات الأخرى قيد التطوير','قارن دون حجز مباشر','ظهرت النتائج من SerpApi / Google Flights','لا توجد خيارات قابلة للعرض','السعر','الأسرع','مباشرة فقط','دقيقة','افحص السعر لدى الشريك','لا تتوفر أسعار مؤكدة للعروض الآن','الحسابات والإدارة غير مفعلة في النسخة التجريبية','لا يدعم هذا الإصدار البحث متعدد المدن.'],
    en:['Preview — flight comparison only','Searching for fares…','No verified results available. Please try again.','You can check fares at the booking sites below.','Select outbound flight','Select return flight','View booking options','Provider booking options','Total for all travelers','Round-trip total before selecting return','Continue to booking provider','No verified link for this offer','Change outbound flight','Prices may change at the provider. No booking or payment on PrimeTravel365.','Choose different airports and valid dates. Maximum nine travelers.','Hotels and other services are under development','Compare without booking directly','Results from SerpApi / Google Flights','No displayable options','Price','Fastest','Nonstop only','min','Check price with partner','No verified featured fares right now','Accounts and admin are disabled in preview','Multi-city is not supported in this preview.'],
    fr:['Version test — comparaison des vols','Recherche des tarifs…','Aucun résultat confirmé. Réessayez.','Consultez les tarifs sur les sites de réservation ci-dessous.','Choisir le vol aller','Choisir le vol retour','Voir les options de réservation','Options des prestataires','Total pour tous les voyageurs','Total aller-retour avant sélection du retour','Continuer vers le prestataire','Aucun lien vérifié','Modifier le vol aller','Tarifs modifiables chez le prestataire. Aucun paiement sur PrimeTravel365.','Choisissez des aéroports différents, des dates valides et neuf voyageurs maximum.','Hôtels et autres services en développement','Comparer sans réserver directement','Résultats de SerpApi / Google Flights','Aucune option affichable','Prix','Le plus rapide','Sans escale','min','Vérifier auprès du partenaire','Aucun tarif vedette confirmé','Comptes et administration désactivés','Multi-destinations non disponible.'],
    tr:['Önizleme — uçuş karşılaştırma','Fiyatlar aranıyor…','Doğrulanmış sonuç yok. Tekrar deneyin.','Fiyatları aşağıdaki rezervasyon sitelerinde kontrol edin.','Gidiş uçuşunu seçin','Dönüş uçuşunu seçin','Rezervasyon seçenekleri','Sağlayıcı seçenekleri','Tüm yolcular için toplam','Dönüş seçilmeden gidiş-dönüş toplamı','Rezervasyon sağlayıcısına git','Doğrulanmış bağlantı yok','Gidişi değiştir','Fiyatlar değişebilir. PrimeTravel365 ödeme veya rezervasyon almaz.','Farklı havaalanları, geçerli tarihler ve en fazla dokuz yolcu seçin.','Oteller ve diğer hizmetler geliştiriliyor','Doğrudan rezervasyonsuz karşılaştırma','SerpApi / Google Flights sonuçları','Gösterilebilir seçenek yok','Fiyat','En hızlı','Sadece aktarmasız','dk','Sağlayıcıdan fiyatı kontrol edin','Doğrulanmış kampanya yok','Hesap ve yönetim devre dışı','Çok şehirli arama desteklenmiyor.'],
    ur:['آزمائشی ورژن — صرف پروازوں کا موازنہ','قیمتیں تلاش ہو رہی ہیں…','تصدیق شدہ نتائج نہیں ملے۔ دوبارہ کوشش کریں۔','نیچے دی گئی بکنگ ویب سائٹس پر قیمتیں دیکھیں۔','روانگی کی پرواز منتخب کریں','واپسی کی پرواز منتخب کریں','بکنگ کے اختیارات','فراہم کنندہ کے اختیارات','تمام مسافروں کی کل قیمت','واپسی منتخب کرنے سے پہلے دو طرفہ قیمت','بکنگ فراہم کنندہ پر جائیں','تصدیق شدہ لنک موجود نہیں','روانگی تبدیل کریں','قیمت بدل سکتی ہے۔ PrimeTravel365 پر بکنگ یا ادائیگی نہیں ہوتی۔','مختلف ہوائی اڈے، درست تاریخیں اور زیادہ سے زیادہ نو مسافر منتخب کریں۔','ہوٹل اور دیگر خدمات زیرِ ترقی ہیں','براہ راست بکنگ کے بغیر موازنہ','SerpApi / Google Flights کے نتائج','کوئی قابلِ نمایش اختیار نہیں','قیمت','تیز ترین','صرف براہ راست','منٹ','پارٹنر سے قیمت معلوم کریں','تصدیق شدہ پیشکش نہیں','اکاؤنٹس اور انتظامیہ غیر فعال','متعدد شہر کی تلاش دستیاب نہیں۔']
  };
  // Referral labels distinguish an actual provider action from an affiliate conversion claim.
  const referralWords={
    ar:['إحالة إلى العرض المختار','رابط الحجز','لا توجد إحالات مباشرة لهذا العرض حاليًا','عروض بدون رابط حجز','إظهار الأسعار المرجعية','إخفاء الأسعار المرجعية'],
    en:['Continue to selected offer','Booking link','No direct referrals available for this selection','Offers without a booking link','Show reference quotes','Hide reference quotes'],
    fr:['Accéder à l’offre sélectionnée','Lien de réservation','Aucun lien direct pour cette sélection','Offres sans lien de réservation','Afficher les prix indicatifs','Masquer les prix indicatifs'],
    tr:['Seçilen teklife git','Rezervasyon bağlantısı','Bu seçim için doğrudan bağlantı yok','Rezervasyon bağlantısı olmayan teklifler','Referans fiyatları göster','Referans fiyatları gizle'],
    ur:['منتخب پیشکش پر جائیں','بکنگ لنک','اس انتخاب کے لیے براہ راست لنک نہیں','بکنگ لنک کے بغیر پیشکشیں','حوالہ جاتی قیمتیں دکھائیں','حوالہ جاتی قیمتیں چھپائیں']
  };
  const pending=window.PrimeTravelPending;
  function appendPending(container,kind,options=[],settings={}){
    const registry=kind==='hotel'?HOTEL_PROVIDERS:PARTNERS.filter(p=>!['travel_extra','extra'].includes(p.type));
    const known=pending.getPartners(kind), canon=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/com$/,'');
    const all=[...registry.map(p=>({...known.find(k=>canon(k.name)===canon(p.name)),name:p.name,registry:p,})),...known.filter(k=>!registry.some(p=>canon(k.name)===canon(p.name)))];
    const list=all.filter(p=>!options.some(o=>canon(o.agent||o.name)===canon(p.name)&&o.action));

    if(!list.length)return;
    const details=node('details',null,'pt-more-partners');if(settings.open)details.open=true;details.append(node('summary',(settings.roundTripSearch?label('البحث عن الذهاب والعودة لدى مواقع الحجز','Search round trip on booking sites'):label('مواقع حجز أخرى','More booking sites'))+' ('+list.length+')'));container.append(details);
    const partnerList=node('div',null,'pt-partner-list');details.append(partnerList);
    for(const p of list){
      const c=node('article',null,'pt-live-card');
      const info=node('div',null,'pt-partner-info');info.append(node('b',p.name));c.append(info);
      const a=node('a',label('زيارة موقع الحجز','Visit booking site'),'btn btn-ghost');let href=p.url||p.registry?.site;
      try{
        if(kind==='flight'&&query&&p.registry?.urlFn&&p.name!=='Booking.com')href=p.registry.urlFn(query.origin,query.destination,query.departure_date,query.return_date,{adults:+query.adults,children:+query.children,infants:+query.infants});
        if(kind==='hotel'&&hotelQuery&&p.registry?.urlFn&&p.name!=='Booking.com')href=p.registry.urlFn(hotelQuery.cityName,hotelQuery.checkin,hotelQuery.checkout,null,{adults:+hotelQuery.adults,rooms:+hotelQuery.rooms});
        const parsed=new URL(href); if(parsed.protocol!=='https:'||parsed.username||parsed.password)throw Error();
        a.href=parsed.href;
      }catch{partnerList.append(c);continue;}
      a.textContent=settings.roundTripSearch?label('بحث ذهاب وعودة — أعد تأكيد الرحلات','Search round trip — reselect flights'):label('البحث لدى الشريك — تحقق من التفاصيل','Search partner — verify details');a.target='_blank';a.rel='noopener noreferrer';
      const exact=!settings.roundTripSearch&&kind==='flight'&&p.name==='EaseMyTrip'&&container===root?pending.easeTestLink(query):null;
      if(exact){a.href=exact;a.textContent=label('فتح نتائج الرحلة لدى EaseMyTrip','Open this search on EaseMyTrip');}
      const actions=node('div',null,'pt-partner-actions');a.addEventListener('click',()=>trackClick(p.name,0,kind));actions.append(a);c.append(actions);partnerList.append(c);
    }
  }
  const label=(ar,en)=>currentLang==='ar'?ar:en;
  const rw=i=>(referralWords[currentLang]||referralWords.en)[i];
  const w=i=>(words[currentLang]||words.en)[i];
  const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
  const btn=(txt,fn)=>{const n=node('button',txt,'btn btn-primary');n.type='button';n.onclick=fn;return n;};
  const root=node('section',null,'pt-live-root');
  $('pairedFlights').replaceChildren(root);
  const flightAside=document.querySelector('#resultsPage .filters');
  const combo=$('customComboSlot');
  const flightTabs=$('sortTabs');
  // The source does not identify overnight layovers reliably. Do not offer that filter.
  $('fNoOvernight').closest('label').hidden=true;
  flightAside.querySelectorAll('details.filter-group').forEach(d=>{d.open=!!d.querySelector('.fStops,#airlineFilters,#priceRange');if(d.querySelector('#fNoOvernight'))d.hidden=true;});
  const css=node('style');
  css.textContent='.pt-live-root{display:grid;gap:14px;padding:16px 0 40px}.pt-live-card{border:1px solid var(--border);border-radius:14px;background:var(--card);padding:16px;display:grid;gap:10px}.pt-live-leg{border-top:1px solid var(--border);padding-top:10px;display:grid;gap:4px}.pt-live-leg small,.pt-live-note{color:var(--dim);font-size:12px}.pt-live-price{font-size:22px;font-weight:800;color:var(--gold-l)}.pt-live-controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pt-live-root .btn{width:auto;justify-self:start}.pt-live-controls select{padding:9px;border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:8px}.pt-live-status{padding:24px;border:1px dashed var(--border);border-radius:12px}.pt-preview-banner{padding:10px;text-align:center;background:var(--card2);color:var(--gold-l);font-weight:700}';
  css.textContent += '.pt-live-root{gap:7px;padding:0 0 30px}.pt-live-root .wego-card{margin-bottom:5px}.pt-live-root .wego-price-book-btn{cursor:pointer}.pt-live-root .wego-air{flex:1 1 150px;min-width:0;overflow-wrap:anywhere}.pt-live-root .wego-air b{font-size:16px;color:var(--text)}.pt-live-root .wego-row{align-items:center}.pt-live-root .fc-time{flex:1 1 240px;min-width:0}.pt-live-root .fc-time .t{min-width:66px}.pt-live-root .wego-price>span{white-space:normal}.pt-live-root .pt-live-card{gap:5px;padding:12px}.pt-live-root .pt-live-card b{font-size:15px}.pt-live-root .pt-live-card .btn{font-size:12px;padding:8px 12px}.pt-live-selected{margin-bottom:12px}.pt-live-selected .wego-card{border-color:var(--gold)}.pt-live-root .hotel-card{margin-bottom:5px}.pt-live-root .hotel-info b{font-size:18px}.pt-live-root .hotel-price-box strong{font-size:22px;color:var(--gold-l)}';
  css.textContent += `
  .pt-live-root{gap:10px}.pt-live-root .wego-card{padding:16px;gap:12px;align-items:center}
  .pt-live-root .wego-row{padding-bottom:8px;border-bottom:0;gap:10px}.pt-live-root .wego-row+.wego-row{border-top:1px solid var(--border);padding-top:10px}
  .pt-live-root .wego-air{flex:0 1 160px}.pt-live-root .wego-air span{display:block;font-size:12px;color:var(--dim)}.pt-live-root .wego-air b{font-size:17px}
  .pt-live-root .wego-price{flex-basis:175px}.pt-live-root .wego-price b{font-size:23px}.pt-live-root .wego-price>span{font-size:11px}.pt-live-root .fc-time .t>b{font-size:19px}
  .pt-more-partners,.pt-booking-offers{border:1px solid var(--border);border-radius:12px;background:var(--card);padding:14px;margin-top:12px}
  .pt-more-partners summary{cursor:pointer;font-weight:700}.pt-partner-list{display:grid;gap:8px;margin-top:10px}
  .pt-partner-list .pt-live-card,.pt-offer-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px}
  .pt-partner-info{display:grid;gap:4px;flex:1;min-width:150px}.pt-partner-actions{flex-shrink:0}.pt-offer-row{border-bottom:1px solid var(--border)}.pt-offer-row:last-child{border-bottom:0}
  .pt-offer-info{display:grid;gap:4px;flex:1;min-width:160px}.pt-offer-row .pt-offer-info b{font-size:17px}
  .pt-offer-action{display:grid;gap:6px;text-align:center;min-width:150px}.pt-offer-action .btn{justify-self:stretch}
  .pt-provider-grid{display:grid;grid-template-columns:minmax(255px,.85fr) minmax(0,1.65fr);gap:16px;align-items:start;margin-top:12px}.pt-provider-column{border:1px solid var(--border);border-radius:14px;padding:12px;background:var(--card);min-width:0}.pt-provider-column h4{font-size:17px;color:var(--text);padding:8px 5px 12px;border-bottom:1px solid var(--border)}.pt-provider-airlines{background:var(--card2)}.pt-provider-column .pt-offer-info{min-width:110px}.pt-provider-column .pt-offer-action{min-width:110px}.pt-provider-column .pt-offer-row{padding:12px 6px;gap:8px}.pt-provider-column .pt-live-price{font-size:20px}.pt-provider-column .btn{font-size:13px}.pt-provider-column .pt-offer-info b{overflow-wrap:anywhere}@media(max-width:760px){.pt-provider-grid{grid-template-columns:1fr}}
  .pt-airline-offer{border:1px solid var(--gold);background:var(--card2);border-radius:10px;margin:8px 0}
  .pt-stage{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px}.pt-stage span{flex:1;text-align:center;padding:8px;border-radius:8px;background:var(--card2);color:var(--dim);font-size:13px}.pt-stage span.active{background:var(--card);border:1px solid var(--gold);color:var(--text);font-weight:700}
  .pt-origin-note{font-size:11px;color:var(--dim);margin:0 0 4px}.pt-live-selected .wego-card{padding:12px}.pt-live-selected h3{font-size:14px;margin-bottom:4px}
  @media(max-width:680px){.pt-live-root .wego-air{flex:1 1 100%}.pt-live-root .wego-rows{min-width:0}.pt-live-root .wego-price{flex:1 1 100%}.pt-offer-action{min-width:0;flex:1 1 100%}.pt-stage span{font-size:11px;padding:6px}}
  `;
  css.textContent += `
  #resultsPage .results-summary{display:none}
  #resultsPage .results-head-top{margin-bottom:10px}
  #resultsPage .results-quicknav{display:none}
  #resultsPage .results-head{padding-bottom:14px}
  #resultsPage .pt-search-bar{display:grid;grid-template-columns:minmax(105px,.8fr) minmax(125px,1.3fr) minmax(125px,1.3fr) minmax(122px,1fr) minmax(122px,1fr) minmax(115px,.85fr) minmax(104px,.85fr) auto;gap:8px;background:var(--card2);border:1px solid var(--border);border-radius:14px;padding:12px;align-items:end;margin:6px 0 10px}
  #resultsPage .pt-field{display:grid;gap:4px;min-width:0;font-size:12px;color:var(--dim);font-weight:600}
  #resultsPage .pt-field input,#resultsPage .pt-field select,#resultsPage .pt-pax-summary{width:100%;min-width:0;height:41px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text);font:inherit;padding:8px;font-size:13px;text-align:start;box-sizing:border-box}
  #resultsPage .pt-search-bar .btn{height:41px;padding:8px 15px;white-space:nowrap}
  .pt-pax-details{position:relative;min-width:0}.pt-pax-summary{cursor:pointer;list-style:none;display:flex;align-items:center}.pt-pax-summary::-webkit-details-marker{display:none}
  .pt-pax-panel{position:absolute;inset-inline-end:0;top:45px;padding:12px;background:var(--card);border:1px solid var(--border);border-radius:12px;z-index:30;width:210px;box-shadow:0 8px 28px #0003;display:grid;gap:8px}
  .pt-pax-panel label{display:flex;align-items:center;justify-content:space-between;gap:12px;color:var(--text)}.pt-pax-panel input{max-width:70px}
  .pt-panel-title{font-size:12px;color:var(--dim);font-weight:700;margin-bottom:8px}
  #resultsPage .pt-pair{display:grid;grid-template-columns:minmax(180px,1fr) minmax(180px,1fr) minmax(140px,.55fr);gap:12px;align-items:start;background:var(--card);border:1px solid var(--border);border-radius:14px;padding:14px}
  #resultsPage .pt-pair.pt-one-way{grid-template-columns:minmax(180px,1fr) minmax(140px,.55fr)}
  #resultsPage .pt-pair-leg{display:grid;gap:8px;min-width:0}
  #resultsPage .pt-leg-summary{background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:12px;display:grid;gap:10px;min-width:0}
  #resultsPage .pt-leg-air{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.pt-leg-air img{width:35px;height:35px;object-fit:contain;background:white;border-radius:7px;padding:3px;box-sizing:border-box}
  #resultsPage .pt-leg-air b{font-size:14px;overflow-wrap:anywhere;color:var(--text)}.pt-leg-air small{display:block;color:var(--dim);font-size:11px}
  #resultsPage .pt-leg-time{display:grid;grid-template-columns:minmax(57px,1fr) minmax(52px,.8fr) minmax(57px,1fr);gap:7px;align-items:center;text-align:center;direction:ltr}
  .pt-leg-city{display:grid;gap:2px;min-width:0}.pt-leg-city b{font-size:21px;letter-spacing:-.6px}.pt-leg-city span{font-size:11px;line-height:1.35;color:var(--text);overflow-wrap:anywhere}.pt-leg-city small{font-size:10px;color:var(--dim)}
  .pt-leg-middle{display:grid;gap:5px;color:var(--dim);font-size:10px}.pt-leg-line{height:1px;background:var(--gold);position:relative}.pt-leg-line:after{content:'›';position:absolute;right:0;top:-10px;color:var(--gold);font-size:18px}
  #resultsPage .pt-pair-price{display:grid;gap:8px;align-self:stretch;align-content:center;text-align:center;border-inline-start:1px solid var(--border);padding-inline-start:12px;min-width:0}.pt-pair-price strong{font-size:21px;color:var(--gold-l);overflow-wrap:anywhere}.pt-pair-price .btn{width:100%;justify-self:stretch;font-size:13px;white-space:normal}
  #resultsPage .pt-pair-price .btn:disabled{opacity:.45;cursor:not-allowed}.pt-return-placeholder{border:1px dashed var(--border);min-height:144px;display:grid;place-content:center;gap:8px;text-align:center;padding:12px;border-radius:10px;color:var(--dim)}
  .pt-return-option{display:grid;gap:5px;border:1px solid var(--border);border-radius:10px;padding:8px;cursor:pointer;min-width:0}.pt-return-option.selected{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}.pt-return-option input{accent-color:var(--gold)}.pt-return-summary{display:flex;align-items:center;gap:6px;justify-content:space-between;font-size:12px}.pt-return-summary strong{color:var(--gold-l)}
  .pt-return-option .pt-leg-summary{border:0;padding:6px}.pt-flight-details{font-size:12px;color:var(--dim)}.pt-flight-details summary{cursor:pointer}.pt-flight-details div{padding:5px 0;border-top:1px solid var(--border)}
  .pt-filter-toggle{display:none;margin-bottom:8px}
  @media(max-width:1250px){#resultsPage .pt-search-bar{grid-template-columns:repeat(4,minmax(0,1fr))}#resultsPage .pt-pair{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}#resultsPage .pt-pair-price{grid-column:1/-1;border-inline-start:0;border-top:1px solid var(--border);padding:10px 0 0;grid-template-columns:1fr 1fr;align-items:center}.pt-pair-price .pt-live-note{grid-column:1/-1}}
  @media(max-width:760px){#resultsPage .pt-search-bar{grid-template-columns:repeat(2,minmax(0,1fr))}#resultsPage .pt-pair,#resultsPage .pt-pair.pt-one-way{grid-template-columns:minmax(0,1fr)}#resultsPage .pt-pair-price{grid-template-columns:1fr;grid-column:1}.pt-filter-toggle{display:block}.pt-pax-panel{inset-inline-end:auto;inset-inline-start:0}.pt-leg-city b{font-size:19px}#resultsPage .pt-return-placeholder{min-height:70px}#resultsPage .results-layout .filters.pt-mobile-collapsed{display:none!important}}
  #resultsPage .pt-pair.pt-outbound-only{grid-template-columns:minmax(0,1fr) minmax(165px,.42fr)}
  #resultsPage .pt-pair.pt-return-stage{grid-template-columns:minmax(0,1fr)}
  #resultsPage .pt-pair.pt-return-stage>.pt-pair-leg:first-child{background:var(--card2);padding:10px;border-radius:12px}
  #resultsPage .pt-pair.pt-return-stage>.pt-pair-price{border-inline-start:0;border-top:1px solid var(--border);padding:12px 0 0;grid-template-columns:1fr}
  #resultsPage .pt-return-option{padding:12px}
  @media(max-width:760px){#resultsPage .pt-pair.pt-outbound-only{grid-template-columns:minmax(0,1fr)}}
  `;
  // A distinct PrimeTravel365 layout. Preserve video sources, search controls and event handlers.
  css.textContent += `
  :root[data-pt-theme="white"]{--bg:#fff;--bg2:#f4f7fb;--card:#fff;--card2:#f2f6fa;--border:#d5dfe8;--text:#172c40;--dim:#52677a;--blue:#1d548b;--blue-l:#2e70b0;--gold:#ad7a22;--gold-l:#825a16;--green:#187546;background:#fff;color-scheme:light}
  :root[data-pt-theme="sand"]{--bg:#f5e9d7;--bg2:#ead7bf;--card:#fffaf3;--card2:#f1e3d1;--border:#cfaa69;--text:#462a18;--dim:#6b4c35;--blue:#704528;--blue-l:#94613b;--gold:#bf8830;--gold-l:#67401d;--green:#2a693d;background:#f5e9d7;color-scheme:light}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) #bgVideo{display:none}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) body::before,:root:is([data-pt-theme="white"],[data-pt-theme="sand"]) body::after{display:none}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .topbar{background:var(--card);color:var(--text)}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .nav-row a,:root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .nav-row button.navlink{color:var(--text)!important;background:transparent!important}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .btn-ghost{color:var(--text);border-color:var(--border)}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .sort-tab{background:var(--card2);color:var(--text)}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .sort-tab.active{background:var(--blue);color:#fff}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .sort-tab.active b{color:#fff}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .back-link{color:var(--text);background:var(--card2)}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .price-disclaimer{background:var(--card2);color:var(--dim);border-color:var(--border)}
  .pt-theme-picker{font:inherit;font-size:12px;border:1px solid var(--border);border-radius:8px;padding:7px 9px;color:var(--text);background:var(--card);max-width:145px}
  .pt-home-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(210px,280px);grid-template-areas:"search film";gap:22px;align-items:center;margin:18px 0 26px;direction:rtl}
  .pt-home-main{grid-area:search;min-width:0;direction:inherit}.pt-home-main .hero{text-align:start;padding:0 0 13px}
  .pt-home-main .hero h1{font-size:clamp(22px,2.3vw,34px);line-height:1.35;margin-bottom:5px}.pt-home-main .hero p{font-size:14px;margin:0;max-width:none}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .pt-home-main .hero :is(h1,p,.eyebrow){color:var(--text);text-shadow:none}
  .pt-home-hero .hero-top-row{grid-area:film;min-height:0;width:100%;height:auto;aspect-ratio:1;max-width:280px;margin:0;border:1px solid var(--gold);box-shadow:0 8px 24px #0002;border-radius:18px}
  .pt-home-hero .hero-top-row::before{display:none}
  .pt-home-main .hero-search-shell{max-width:none;margin:0;width:100%;padding:14px;box-shadow:0 7px 24px #0001;border:1px solid var(--border)}
  :root:is([data-pt-theme="white"],[data-pt-theme="sand"]) .pt-home-main .hero-search-shell{--card:inherit;--card2:inherit;--border:inherit;--text:inherit;--dim:inherit;background:var(--bg)}
  .pt-home-main .hero-search-tabs{justify-content:flex-start;gap:6px}.pt-home-main .hs-tab{flex:none;min-width:125px;padding:9px 14px;background:var(--card2);color:var(--text)}
  .pt-home-main .hs-tab.active{color:var(--text);background:var(--card);border-color:var(--gold)}
  .pt-home-main .search-block{padding:0;border:0;background:transparent}
  .pt-home-main .search-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:stretch}
  .pt-home-main .search-row .field{min-width:0;min-height:64px;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between}
  .pt-home-main .pt-airport-detail{font-size:11px;color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pt-home-main .field label{font-size:12px}.pt-home-main .flag-field-input{font-size:16px;min-height:26px}.pt-home-main .flag-dd{min-width:min(340px,75vw);z-index:100}
  .pt-home-main .flag-opt{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:10px}.pt-home-main .flag-opt .fo-city{font-weight:700}.pt-home-main .flag-opt .fo-airport{grid-row:2;font-size:11px}.pt-home-main .flag-opt .fo-sub{grid-column:2;grid-row:1/3;align-self:center}
  .pt-home-main .search-row .pref-selects{grid-column:span 2;display:grid;grid-template-columns:1fr 1fr;min-width:0;gap:10px}
  .pt-home-main .pref-selects select,.pt-home-main #paxPickerBtn{height:48px;width:100%;font-size:14px!important}
  .pt-home-main .search-row .search-btn{grid-column:span 2;width:100%;min-height:48px;margin:0;background:var(--blue);color:white;border-radius:11px}
  .pt-home-main #heroHotelForm .search-btn{grid-column:1/-1}
  #resultsPage .results-summary{display:flex;background:none;border:none;padding:0;margin:6px 0 12px}
  #resultsPage .results-summary .route{font-size:18px;color:var(--text);font-weight:700}#resultsPage .results-summary>.meta{display:none}
  #resultsPage .results-layout{gap:18px;grid-template-columns:minmax(180px,215px) minmax(0,1fr)}
  #resultsPage .pt-pair{border-radius:15px;box-shadow:0 4px 16px #0000000b}
  #resultsPage .pt-pair.pt-return-stage{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(135px,.55fr);align-items:start}
  #resultsPage .pt-pair.pt-return-stage>.pt-pair-price{grid-column:auto;border-top:0;border-inline-start:1px solid var(--border);padding:8px 0 8px 12px}
  #resultsPage .pt-pair .pt-pair-price{align-content:start}.pt-outbound-alts{display:grid;gap:6px;font-size:13px}.pt-outbound-alts summary{cursor:pointer;font-weight:700}.pt-outbound-alts .btn{white-space:normal;text-align:start;width:100%;margin-top:6px}
  .pt-panel-title{color:var(--text);font-size:15px}.pt-fare-leg{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:7px 0 0;border-top:1px solid var(--border);color:var(--dim);font-size:12px}
  .pt-fare-leg strong{color:var(--text);font-size:13px}.pt-fare-breakdown{display:grid;gap:6px;text-align:start}.pt-fare-breakdown b{font-size:12px;color:var(--text)}
  .pt-fare-explain{font-size:12px;line-height:1.5;color:var(--dim)}.pt-return-option.selected{background:var(--card2)}
  #resultsPage .pt-leg-time{direction:ltr}.pt-leg-city{direction:inherit}.pt-leg-city small{font-size:11px}
  :root[data-pt-theme="sand"] :is(.pt-home-main .hero-search-shell,#resultsPage .pt-pair,#resultsPage .pt-search-bar,.pt-booking-offers){border-color:#c99436;animation:ptGoldGlow 3.8s ease-in-out infinite}
  @keyframes ptGoldGlow{0%,100%{box-shadow:0 0 0 1px #c9943638,0 3px 12px #9d69141a}50%{box-shadow:0 0 0 2px #e8b95187,0 0 13px #d8a53165}}
  @media(prefers-reduced-motion:reduce){:root[data-pt-theme="sand"] :is(.pt-home-main .hero-search-shell,#resultsPage .pt-pair,#resultsPage .pt-search-bar,.pt-booking-offers){animation:none}}
  @media(max-width:1150px){#resultsPage .pt-pair.pt-return-stage{grid-template-columns:repeat(2,minmax(0,1fr))}#resultsPage .pt-pair.pt-return-stage>.pt-pair-price{grid-column:1/-1;border-inline-start:0;border-top:1px solid var(--border);padding:10px 0 0}}
  @media(max-width:900px){.pt-home-hero{grid-template-columns:minmax(0,1fr) 190px;gap:14px}.pt-home-main .search-row{grid-template-columns:repeat(2,minmax(0,1fr))}.pt-home-main .search-row .pref-selects{grid-column:1/-1}.pt-home-main .search-row .search-btn{grid-column:1/-1}#resultsPage .results-layout{grid-template-columns:1fr}}
  @media(max-width:760px){.pt-home-hero{grid-template-columns:1fr;grid-template-areas:"search" "film"}.pt-home-hero .hero-top-row{width:100%;max-width:220px;justify-self:center;aspect-ratio:16/10}.pt-home-main .search-row{grid-template-columns:repeat(2,minmax(0,1fr))}.pt-home-main .flag-dd{min-width:0;width:min(310px,calc(100vw - 48px))}.pt-home-main #toDD{right:auto;left:0}#resultsPage .pt-pair.pt-return-stage{grid-template-columns:1fr}#resultsPage .pt-pair.pt-return-stage>.pt-pair-price{grid-column:1}#resultsPage .results-layout{grid-template-columns:1fr}}
  `;
  function initVisualLayout(){
    const hero=document.querySelector('#homePage .hero-top-row'),form=document.querySelector('#homePage .hero-search-shell');
    if(hero&&form){
      const grid=node('div',null,'pt-home-hero'),main=node('div',null,'pt-home-main');hero.before(grid);
      main.append(hero.querySelector('.hero'),form);grid.append(main,hero);
      const pref=form.querySelector('.pref-selects'),row=form.querySelector('#heroFlightForm .search-row');
      if(pref&&row)row.insertBefore(pref,$('searchBtn'));
      const direction=()=>main.style.direction=document.documentElement.dir||'rtl';direction();
      new MutationObserver(direction).observe(document.documentElement,{attributes:true,attributeFilter:['dir']});
    }
    const theme=node('select',null,'pt-theme-picker');theme.setAttribute('aria-label',label('لون الصفحة','Page theme'));
    function options(){const saved=theme.value||document.documentElement.dataset.ptTheme||'white';theme.replaceChildren();for(const [v,t] of [['white',label('أبيض','White')],['sand',label('بني فاتح','Light brown')],['navy',label('الأزرق الأصلي','Original navy')]]){const o=node('option',t);o.value=v;theme.append(o);}theme.value=saved;}
    let selected='white';try{selected=localStorage.getItem('pt-page-theme')||'white';}catch{}
    if(!['white','sand','navy'].includes(selected))selected='white';
    function set(v){document.documentElement.dataset.ptTheme=v;theme.value=v;try{localStorage.setItem('pt-page-theme',v);}catch{}const bg=$('bgVideo');if(bg){if(v==='navy')bg.play().catch(()=>{});else bg.pause();}}
    document.documentElement.dataset.ptTheme=selected;options();set(selected);theme.onchange=()=>set(theme.value);
    document.querySelector('.nav-tools')?.append(theme);$('langSel')?.addEventListener('change',options);
  }
  initVisualLayout();
  airportLabel=(country,ap)=>((currentLang==='ar'?ap.city_ar:ap.city_en)||ap.code)+' ('+ap.code+')';
  const originalRenderFlags=renderFlagDisplays;
  renderFlagDisplays=()=>{
    originalRenderFlags();
    for(const [which,ci,ai] of [['from',fromIdx,fromApIdx],['to',toIdx,toApIdx]]){
      const field=$(which+'FieldWrap');let detail=field.querySelector('.pt-airport-detail');
      if(!detail){detail=node('small',null,'pt-airport-detail');field.append(detail);}
      const a=ci===null?null:COUNTRIES[ci]?.airports?.[ai];
      detail.textContent=a?((currentLang==='ar'?a.name_ar:a.name_en)||a.code):'';
      detail.hidden=!a;
    }
  };
  renderFlagDisplays();
  css.textContent += `
  .pt-mode-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.pt-mode-tabs .btn{flex:1;min-height:42px}
  .pt-split-summary{position:sticky;top:0;z-index:10;display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(135px,1fr);gap:10px;align-items:center;background:var(--card);border:1px solid var(--gold);border-radius:14px;padding:14px;box-shadow:0 5px 18px #0001}
  .pt-split-summary>div{display:grid;gap:4px;min-width:0}.pt-split-summary small{color:var(--dim);font-size:12px}.pt-split-summary b{font-size:clamp(16px,1.6vw,22px);color:var(--gold-l);overflow-wrap:anywhere}
  .pt-split-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
  .pt-split-column{display:grid;gap:9px;min-width:0}.pt-split-heading{padding:12px 14px;border-radius:12px;background:var(--card2);border:1px solid var(--border)}.pt-split-heading h3{font-size:16px;color:var(--text)}.pt-split-heading small{font-size:12px;color:var(--dim)}
  .pt-split-card{display:grid;gap:8px;border:1px solid var(--border);border-radius:12px;background:var(--card);padding:10px;min-width:0}.pt-split-card.selected{border:2px solid var(--gold);padding:9px;background:var(--card2)}
  .pt-split-card .pt-leg-summary{border:0;background:transparent;padding:2px}.pt-split-card .btn{justify-self:stretch;width:100%}.pt-split-card .pt-fare-leg strong{font-size:19px;color:var(--gold-l)}
  :root[data-pt-theme="sand"] :is(.pt-split-card,.pt-split-summary){border-color:#c99436}.pt-split-card.selected{box-shadow:0 0 0 2px #d8a53150}:root[data-pt-theme="sand"] :is(.pt-split-summary,.pt-split-card.selected){animation:ptGoldGlow 3.8s ease-in-out infinite}@media(prefers-reduced-motion:reduce){:root[data-pt-theme="sand"] :is(.pt-split-summary,.pt-split-card.selected){animation:none}}
  @media(max-width:760px){.pt-split-columns{grid-template-columns:1fr}.pt-split-summary{position:static;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;padding:10px}.pt-split-summary>.btn,.pt-split-summary>small{grid-column:1/-1}}
  `;
  css.textContent += `
  .pt-baggage-filter{display:grid;gap:6px;padding:10px 0;border-bottom:1px solid var(--border)}.pt-baggage-filter label{display:grid;gap:5px;font-size:13px;font-weight:700}.pt-baggage-filter select,.pt-booking-bags select{font:inherit;background:var(--card);color:var(--text);border:1px solid var(--border);border-radius:7px;padding:8px;max-width:100%}
  .pt-booking-group{display:grid;gap:5px}.pt-booking-bags{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px}.pt-bag-info{font-size:12px;color:var(--dim)}.pt-bag-info summary{cursor:pointer;font-weight:700}
  .pt-shared-compare{display:grid;gap:10px;padding:14px;background:var(--card);border:1px solid var(--border);border-radius:14px}.pt-shared-compare h3{font-size:16px}.pt-shared-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.pt-shared-card{display:grid;gap:6px;min-width:0;padding:10px;border:1px solid var(--border);border-radius:10px;background:var(--card2)}.pt-shared-card>div{display:grid;gap:3px;border-bottom:1px solid var(--border);padding-bottom:5px}.pt-shared-card small,.pt-shared-card span{font-size:11px;color:var(--dim)}.pt-shared-card strong{font-size:20px;color:var(--gold-l)}.pt-shared-card .btn{width:100%;justify-self:stretch}.pt-exact-compare{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.pt-exact-compare>div{display:grid;gap:4px}.pt-fare-leg>div{display:grid;gap:3px;text-align:end}.pt-fare-leg>div small{font-size:11px}.pt-shared-compare .btn{white-space:normal}
  @media(max-width:760px){.pt-shared-grid{grid-template-columns:1fr}.pt-shared-card{grid-template-columns:1fr 1fr}.pt-shared-card>.btn{grid-column:1/-1}}
  `;
  css.textContent += `
  .pt-quick-picks{display:grid;gap:8px;padding:12px 0}.pt-quick-picks h3{font-size:18px}.pt-pick-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.pt-pick{display:grid;gap:6px;padding:12px;min-width:0;border:1px solid var(--border);border-radius:12px;background:var(--card)}.pt-pick h4,.pt-pick strong{color:var(--text);font-size:16px;margin:0}.pt-pick strong{font-size:21px;color:var(--gold-l)}.pt-pick .btn{width:100%;justify-self:stretch;margin-top:auto;white-space:normal}.pt-pick small{font-size:12px;color:var(--dim)}.pt-pick .pt-pick-route{display:grid;gap:4px;min-width:0;font-size:12px;overflow-wrap:anywhere}.pt-pick.selected{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}.pt-shared-compare{padding:10px 12px}.pt-shared-compare summary{cursor:pointer;font-weight:700}.pt-shared-grid{margin-top:8px}.pt-booking-group .pt-bag-info{display:grid;gap:4px}.pt-bag-pill{display:inline-block;background:var(--card2);border:1px solid var(--border);border-radius:6px;padding:3px 6px;font-size:12px;color:var(--text)}.pt-booking-total{position:sticky;top:0;z-index:5;background:var(--card);border-color:var(--gold)}.pt-booking-total .pt-live-price{color:var(--gold-l)}
  @media(max-width:1050px){.pt-pick-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:480px){.pt-pick{padding:9px}.pt-pick strong{font-size:18px}.pt-booking-total{position:static}}
  `;
  css.textContent += `
  /* Compact, brand-specific flight comparison. */
  #resultsPage .pt-compare-nav{display:flex;gap:6px;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:5px;margin:8px 0}
  #resultsPage .pt-compare-nav .btn{font-size:13px;min-height:39px;border-radius:8px;white-space:normal;flex:1 1 140px}
  #resultsPage .pt-compare-intro{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:5px 0}
  .pt-compare-intro h2{font-size:20px;margin:0;color:var(--text)}.pt-compare-intro small{color:var(--dim);font-size:12px}
  .pt-compare-info{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;padding:8px 12px;background:var(--card2);border-radius:8px;color:var(--dim);font-size:12px}.pt-compare-info .btn{font-size:12px;padding:7px 10px}
  .pt-compare-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(150px,185px);gap:0;border:1px solid var(--border);border-radius:15px;background:var(--card);overflow:hidden;box-shadow:0 3px 12px #00000009;transition:border-color .18s,box-shadow .18s}
  .pt-compare-card:hover,.pt-compare-card:focus-within{border-color:var(--gold);box-shadow:0 4px 16px #86632320}
  .pt-compare-body{padding:10px 16px;min-width:0;display:grid;gap:0}.pt-compare-card-head{min-height:21px;display:flex;align-items:center}
  .pt-compare-tag{font-size:11px;font-weight:700;color:var(--gold-l);background:var(--card2);border-radius:5px;padding:3px 8px}
  .pt-compare-leg{display:grid;grid-template-columns:minmax(110px,1.1fr) minmax(150px,1.5fr) minmax(100px,.78fr);gap:10px;align-items:center;padding:12px 0;min-width:0}
  .pt-compare-leg+.pt-compare-leg{border-top:1px solid var(--border)}
  .pt-compare-carrier{display:flex;gap:8px;align-items:center;min-width:0}.pt-compare-carrier img{width:34px;height:34px;border-radius:6px;object-fit:contain;background:white;padding:3px}.pt-compare-carrier>div{min-width:0;display:grid;gap:3px}.pt-compare-carrier b{font-size:13px;line-height:1.35;overflow-wrap:anywhere}.pt-compare-carrier small,.pt-compare-point small,.pt-compare-fare small{font-size:10px;color:var(--dim);line-height:1.4}
  .pt-compare-route{display:grid;grid-template-columns:1fr minmax(55px,.95fr) 1fr;gap:5px;direction:ltr;text-align:center;align-items:center}.pt-compare-point{display:grid;gap:3px}.pt-compare-point strong{font-size:19px;font-variant-numeric:tabular-nums;line-height:1.2}.pt-compare-point span{font-size:12px;color:var(--text)}.pt-compare-mid{display:grid;gap:4px;font-size:10px;color:var(--dim)}.pt-compare-mid small{font-size:10px}.pt-compare-track{height:2px;background:var(--border);position:relative}.pt-compare-track:before,.pt-compare-track:after{content:'';width:6px;height:6px;position:absolute;top:-2px;background:var(--gold);border-radius:50%}.pt-compare-track:before{left:0}.pt-compare-track:after{right:0}
  .pt-compare-fare{display:grid;gap:3px;text-align:end}.pt-compare-fare strong{font-size:15px;color:var(--text);white-space:nowrap}.pt-compare-total{display:grid;align-content:center;gap:7px;background:var(--card2);border-inline-start:1px solid var(--border);padding:15px;text-align:center}.pt-compare-total>small,.pt-compare-total>span{font-size:11px;color:var(--dim)}.pt-compare-total>strong{font-size:clamp(19px,2vw,25px);color:var(--gold-l);line-height:1.2}.pt-compare-total .btn{font-size:13px;min-height:42px;white-space:normal;width:100%}.pt-compare-details{font-size:11px;color:var(--dim)}.pt-compare-details summary{cursor:pointer;padding:4px 0}.pt-compare-details>div{display:grid;gap:5px;padding:6px 0}.pt-compare-details small{font-size:11px;overflow-wrap:anywhere}
  .pt-builder-directions{display:none}.pt-builder-columns{align-items:start}
  :root[data-pt-theme="sand"] .pt-compare-card{border-color:#c99436;animation:ptGoldGlow 3.8s ease-in-out infinite}
  @media(prefers-reduced-motion:reduce){:root[data-pt-theme="sand"] .pt-compare-card{animation:none}}
  @media(max-width:1050px){.pt-compare-card{grid-template-columns:minmax(0,1fr) 150px}.pt-compare-leg{grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:5px}.pt-compare-fare{grid-column:1/-1;display:flex;align-items:baseline;gap:7px;justify-content:flex-end}.pt-compare-body{padding:10px}}
  @media(max-width:760px){.pt-compare-card{grid-template-columns:minmax(0,1fr)}.pt-compare-total{border-inline-start:0;border-top:1px solid var(--border);grid-template-columns:1fr 1fr;text-align:start;align-items:center;padding:12px;gap:5px 10px}.pt-compare-total .btn{grid-column:2;grid-row:1/4}.pt-compare-total .btn-ghost{grid-column:1/-1;grid-row:auto}.pt-compare-total>small:last-child{grid-column:1/-1}.pt-compare-intro h2{font-size:17px}.pt-builder-directions{display:flex;gap:6px}.pt-builder-directions .btn{flex:1}.pt-builder-columns>.pt-split-column:not(.pt-builder-active){display:none}.pt-builder-columns{grid-template-columns:1fr}}
  @media(max-width:380px){.pt-compare-leg{grid-template-columns:minmax(0,1fr)}.pt-compare-fare{justify-content:space-between}.pt-compare-route{margin:5px 0}}
`;
  css.textContent += `
  /* Results-first layout: preserve homepage features, remove redundant result chrome. */
  body:has(#resultsPage.open) .ticker-bar{display:none}
  html:has(#resultsPage.open)>div:has(>a[href='javascript:location.reload()']){display:none!important}
  body:has(#resultsPage.open) #siteMaintenanceBanner{font-size:11px!important;padding:4px 30px!important}
  body:has(#resultsPage.open) .flight-tools-col{display:none!important}
  #resultsPage .results-head{padding:5px 0 5px;margin-bottom:8px;border-bottom:0}
  #resultsPage .results-head-top{margin:0 0 5px;gap:4px}
  #resultsPage .results-head-top .back-link{padding:5px 10px;font-size:11px;line-height:1.4;box-shadow:none}
  #resultsPage #btnHomeFromResults{display:none}
  #resultsPage .results-summary{display:none}
  #resultsPage .pt-search-bar{margin:0 0 4px;padding:8px;gap:6px}
  #resultsPage #resultsFlightsDisclaimer{margin:0;padding:3px 6px;font-size:10px;border:0;background:transparent;color:var(--dim)}
  #resultsPage .results-layout{align-items:start;gap:12px}
  #resultsPage .sort-tabs{gap:5px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:0 0 5px}
  #resultsPage .sort-tab{padding:5px 8px;min-width:0;font-size:12px;border-radius:7px}
  #resultsPage .sort-tab-price{font-size:12px}
  #resultsPage .pt-compare-nav{margin:0 0 4px;padding:3px}
  #resultsPage .pt-compare-nav .btn{min-height:33px;padding:5px 8px}
  #resultsPage .flight-group-title{margin:5px 0}
  #resultsPage:has(.pt-compare-intro) .flight-group-title{display:none}
  #resultsPage .pt-compare-intro{padding:0 0 2px}.pt-compare-intro>div{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
  #resultsPage .pt-compare-intro h2{font-size:17px}
  #resultsPage .pt-compare-info{padding:5px 8px}
  #resultsPage .pt-compare-card{border-radius:12px}
  #resultsPage .pt-compare-body{padding:6px 12px}
  #resultsPage .pt-compare-leg{padding:8px 0}
  #resultsPage .pt-compare-total{padding:10px}
  #resultsPage .filters h4{margin-bottom:5px}
  #resultsPage .filters .pt-baggage-filter{padding:5px 0}
  @media(max-width:760px){#resultsPage .pt-search-bar{gap:5px;padding:7px}#resultsPage .results-layout{grid-template-columns:minmax(0,1fr)}#resultsPage .pt-compare-nav .btn{flex:1 1 90px;font-size:11px}#resultsPage .pt-compare-intro>div{display:grid;gap:2px}}
`;
  css.textContent += `
  /* Select a specific flight in either row, independently from the containing pair. */
  .pt-compare-carrier:has(.pt-leg-check){cursor:pointer;gap:7px}
  .pt-leg-check{appearance:auto!important;display:inline-block;flex:0 0 19px;width:19px;height:19px;min-width:19px;margin:0;accent-color:var(--blue-l);cursor:pointer}
  .pt-leg-check:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
  #resultsPage .pt-compare-leg.pt-leg-selected{background:var(--card2);box-shadow:inset 3px 0 var(--gold);border-radius:8px;padding-inline:7px}
  .pt-manual-selection{position:sticky;top:0;z-index:12;background:var(--card);border:1px solid var(--gold);border-radius:12px;padding:8px 10px;box-shadow:0 3px 12px #00000012;display:grid;gap:6px}
  .pt-choice-head{display:flex;gap:8px;align-items:center;justify-content:flex-start}.pt-choice-head b{font-size:14px}.pt-choice-count{font-size:11px;background:var(--card2);border-radius:8px;padding:3px 8px;color:var(--dim)}
  .pt-manual-selection .pt-choice-clear{margin-inline-start:auto;font-size:11px;padding:3px 7px}
  .pt-choice-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1.1fr)) minmax(105px,.8fr) minmax(140px,1fr);align-items:stretch;gap:6px}
  .pt-choice-leg,.pt-choice-amount,.pt-choice-action{display:grid;align-content:center;gap:3px;min-width:0}
  .pt-choice-leg{background:var(--card2);border-radius:7px;padding:6px 8px;border:1px dashed var(--border);position:relative}
  .pt-choice-leg.chosen{border:1px solid var(--gold)}.pt-choice-leg b{font-size:12px;overflow-wrap:anywhere;padding-inline-end:25px}.pt-choice-leg span,.pt-choice-leg small,.pt-choice-amount small,.pt-choice-action small,.pt-choice-joint small{font-size:11px;color:var(--dim);line-height:1.4}
  .pt-choice-leg strong{font-size:14px;color:var(--text)}.pt-choice-amount strong{font-size:20px;color:var(--gold-l);overflow-wrap:anywhere}.pt-choice-amount{padding:5px;text-align:center}
  .pt-choice-action{text-align:center}.pt-choice-action>.btn{width:100%;justify-self:stretch;white-space:normal;font-size:12px;padding:9px 6px;min-height:39px}.pt-choice-action>.btn:disabled{opacity:.48;cursor:not-allowed}
  .pt-choice-remove{position:absolute;inset-inline-end:4px;top:4px;font-size:9px;padding:3px 4px!important}
  .pt-choice-joint{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;font-size:12px}.pt-choice-joint .btn{font-size:11px;padding:5px 8px}
  .pt-manual-selection:not(:has(.pt-choice-leg.chosen)){position:static}
  @media(max-width:760px){.pt-manual-selection{top:0;gap:5px;padding:7px}.pt-choice-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.pt-choice-amount{text-align:start}.pt-choice-amount strong{font-size:17px}.pt-choice-leg{padding:5px}.pt-choice-leg b{font-size:11px}.pt-choice-action>.btn{font-size:11px}.pt-choice-joint{font-size:11px}.pt-compare-carrier:has(.pt-leg-check) img{width:27px;height:27px}}
  @media(max-height:650px) and (max-width:760px){.pt-manual-selection{position:static}}
  /* The filter column has its own scroll viewport; page scrolling is unchanged. */
  @media(min-width:901px){#resultsPage .results-layout>.filters{position:sticky;top:12px;max-height:var(--pt-filter-height,calc(100vh - 24px));max-height:var(--pt-filter-height,calc(100dvh - 24px));box-sizing:border-box;overflow-y:auto;overflow-x:hidden;overscroll-behavior-y:contain;scrollbar-gutter:stable;scrollbar-width:thin}}
  @media(max-width:900px){#resultsPage .results-layout>.filters{position:static;top:auto;max-height:none;overflow:visible}}
  .pt-carrier-overview{display:grid;gap:8px;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:12px;min-width:0}
  .pt-carrier-overview>h3{font-size:15px;color:var(--text);margin:0}
  .pt-carrier-overview>small{color:var(--dim);font-size:11px}
  .pt-carrier-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
  .pt-carrier-column{display:grid;gap:5px;min-width:0}.pt-carrier-column h4{font-size:13px;color:var(--text);margin:0 0 2px}
  .pt-carrier-option{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;align-items:center;gap:6px;min-width:0;padding:7px;border:1px solid var(--border);border-radius:8px;background:var(--card2);cursor:pointer}
  .pt-carrier-option.pt-leg-selected{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}
  .pt-carrier-option img{width:26px;height:26px;object-fit:contain;background:white;border-radius:5px}.pt-carrier-option .pt-carrier-icon{width:26px;text-align:center;color:var(--dim)}
  .pt-carrier-name,.pt-carrier-fare{display:grid;gap:2px;min-width:0}.pt-carrier-name b{font-size:12px;overflow-wrap:anywhere;color:var(--text)}.pt-carrier-name small,.pt-carrier-fare small{font-size:10px;color:var(--dim)}.pt-carrier-fare{text-align:end;white-space:nowrap}.pt-carrier-fare strong{font-size:13px;color:var(--gold-l)}
  @media(max-width:760px){.pt-carrier-columns{grid-template-columns:minmax(0,1fr)}.pt-carrier-overview{padding:8px}}
`;
  css.textContent += `
  .pt-booking-nav{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}.pt-booking-nav>.btn{border-color:var(--border);font-size:13px}
  .pt-unified-summary{display:grid;gap:8px;background:var(--card);border:1px solid var(--gold);border-radius:14px;padding:14px}
  .pt-unified-heading{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.pt-unified-heading h2{font-size:20px;margin:0}.pt-unified-heading small,.pt-unified-total small{font-size:12px;color:var(--dim)}
  .pt-unified-legs{display:grid;gap:0}.pt-unified-legs .pt-compare-leg{grid-template-columns:minmax(110px,1fr) minmax(170px,1.5fr) minmax(100px,.6fr)}
  .pt-unified-total{display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:var(--card2);border-radius:7px;padding:10px}.pt-unified-total strong{font-size:22px;color:var(--gold-l)}
  .pt-unified-no-offer{padding:14px;background:var(--card2);border:1px solid var(--border);border-radius:12px;display:grid;gap:8px}.pt-unified-no-offer h3{font-size:15px}.pt-unified-no-offer p{font-size:13px;color:var(--dim)}
  #resultsPage .pt-stage:empty{display:none}
  @media(max-width:760px){.pt-unified-legs .pt-compare-leg{grid-template-columns:minmax(0,1fr) minmax(0,1.3fr)}.pt-unified-summary{padding:8px}.pt-unified-heading h2{font-size:17px}.pt-unified-total strong{font-size:19px}}
`;
  css.textContent += `
  /* Accessible PrimeTravel365 palette — text roles never reuse decorative gold. */
  :root[data-pt-theme="white"]{--bg:#f7f9fc;--bg2:#edf2f7;--card:#ffffff;--card2:#f0f4f8;--border:#a9bacb;--text:#172c40;--dim:#425970;--blue:#174a7b;--blue-l:#245e95;--gold:#a87524;--gold-l:#754b0d;--green:#16643e;--red:#a62b39;--orange:#98500d;--purple:#66429c;--pt-heading:#173b5b;--pt-ring-base:#b48743;--pt-ring-light:#ffda71;--pt-gold-surface:#eac46a;background:var(--bg);color-scheme:light}
  :root[data-pt-theme="sand"]{--bg:#f5ecdf;--bg2:#e9d9c4;--card:#fffaf2;--card2:#f0e4d4;--border:#b79a76;--text:#382315;--dim:#61452f;--blue:#694226;--blue-l:#79502f;--gold:#a36a17;--gold-l:#704008;--green:#215d3a;--red:#9d2935;--orange:#8b4814;--purple:#68418a;--pt-heading:#4a2815;--pt-ring-base:#b77a28;--pt-ring-light:#ffe9a1;--pt-gold-surface:#e9b95c;background:var(--bg);color-scheme:light}
  :root[data-pt-theme="navy"]{--text:#f3f7ff;--dim:#b9cbe0;--blue:#1c56c0;--blue-l:#275fc9;--gold-l:#ffda82;--green:#5ee09a;--pt-heading:#f3f7ff;--pt-ring-base:#ac8138;--pt-ring-light:#fff1b8;--pt-gold-surface:#edbd60;color-scheme:dark}
  :root[data-pt-theme] :is(.hero-search-shell,.flag-dd,.trip-details-page){--bg:inherit;--bg2:inherit;--card:inherit;--card2:inherit;--border:inherit;--text:inherit;--dim:inherit}
  :root[data-pt-theme] .pt-home-main .hero-search-shell,:root[data-pt-theme] .trip-details-page{background:var(--card);color:var(--text)}
  :root[data-pt-theme] .flag-dd{background:var(--card);color:var(--text)}
  :root[data-pt-theme] .flag-dd :is(.fo-city,.flag-opt){color:var(--text)}
  :root[data-pt-theme] .flag-dd :is(.flag-country-head,.fo-airport,.fo-sub,.fo-empty){color:var(--dim)}
  :root[data-pt-theme] :is(.field,.popover,.pt-pax-panel,.pt-compare-card,.pt-manual-selection,.pt-booking-offers,.pt-unified-no-offer,.filters,.hotel-card){color:var(--text)}
  :root[data-pt-theme] :is(input,select,textarea){color:var(--text)}
  :root[data-pt-theme] :is(input,textarea)::placeholder{color:var(--dim);opacity:1}
  :root[data-pt-theme] select option{background:var(--card);color:var(--text)}
  :root[data-pt-theme] :is(.section-head .sub,.pt-compare-intro small,.pt-panel-title){color:var(--dim);text-shadow:none}
  :root[data-pt-theme] :is(.btn-gold,.back-link,.book-now,.wego-price-book-btn,.hotel-provider-row button,.room-type-card .rt-price button){background:linear-gradient(135deg,#ffe2a0,var(--pt-gold-surface));color:#382315}
  :root[data-pt-theme] .deal-badge.cheapest{background:var(--pt-gold-surface);color:#382315}
  :root[data-pt-theme] .country-imgs .cell span{background:rgba(24,20,16,.85);color:#fff}
  :root[data-pt-theme] .wego-price-badge.cheapest,:root[data-pt-theme] .tdp-point .ovn-badge{background:var(--green);color:var(--card)}
  :root[data-pt-theme] :is(.btn-primary,.search-btn,.trip-tabs button.active,.sort-tab.active,.sched-mode-btn.active){color:#fff}
  :root[data-pt-theme] .sort-tab.active{background:var(--blue)}
  :root[data-pt-theme] .sort-tab.active .sort-tab-price{color:#fff}
  :root[data-pt-theme] .hero-search-shell :is(.hs-tab,.hs-tab.active){color:var(--text);background:var(--card2)}
  :root[data-pt-theme] .hero-search-shell .hs-tab.active{background:var(--card);border-color:var(--gold)}
  :root[data-pt-theme] :is(.nav-row select,.pt-theme-picker){background:var(--card);color:var(--text)}
  :root[data-pt-theme="navy"] .pt-home-main .hero :is(p,.eyebrow),:root[data-pt-theme="navy"] .section-head .sub,:root[data-pt-theme="navy"] .pt-compare-intro small{background:var(--card);border-radius:8px;padding:5px 8px;color:var(--text);text-shadow:none}
  :root[data-pt-theme] :is(.field,select,input,button,a,summary):focus-visible{outline:2px solid var(--blue-l);outline-offset:3px}
  /* Only major headings animate. The opaque inner layer protects every glyph. */
  @property --pt-ring-angle{syntax:'<angle>';initial-value:0deg;inherits:false}
  @keyframes ptHeadingOrbit{to{--pt-ring-angle:360deg}}
  :root[data-pt-theme] :is(.pt-home-main .hero h1,.section-head h2,.pt-compare-intro h2,.flight-group-title #flightGroupLabel,.pt-unified-heading h2,.pt-split-heading h3,.tdp-head h2,.pt-booking-offers>h3,.filters>h4,.footer-col h4){
    display:inline-block;max-width:100%;width:fit-content;box-sizing:border-box;line-height:1.45;padding:7px 14px;border:2px solid transparent;border-radius:10px;color:var(--pt-heading);text-shadow:none;
    background:linear-gradient(var(--card),var(--card)) padding-box,conic-gradient(from var(--pt-ring-angle,0deg),var(--pt-ring-base) 0deg 275deg,var(--pt-ring-light) 315deg,#fff1bb 330deg,var(--pt-ring-base) 360deg) border-box;
    box-shadow:0 2px 9px #a86e2224;animation:ptHeadingOrbit 5s linear infinite;
  }
  :root[data-pt-theme] .pt-home-main .hero h1{margin-bottom:8px}
  :root[data-pt-theme] :is(.section-head,.pt-compare-intro,.pt-unified-heading){gap:10px;flex-wrap:wrap}
  :root[data-pt-theme="sand"] :is(.pt-home-main .hero-search-shell,#resultsPage .pt-pair,#resultsPage .pt-search-bar,.pt-booking-offers,.pt-split-summary,.pt-split-card.selected,.pt-compare-card){animation:none;border-color:var(--border)}
  :root[data-pt-theme="sand"] :is(.pt-split-card.selected,.pt-manual-selection,.pt-unified-summary){border-color:var(--gold)}
  @media(prefers-reduced-motion:reduce){:root[data-pt-theme] :is(.pt-home-main .hero h1,.section-head h2,.pt-compare-intro h2,.flight-group-title #flightGroupLabel,.pt-unified-heading h2,.pt-split-heading h3,.tdp-head h2,.pt-booking-offers>h3,.filters>h4,.footer-col h4){animation:none}}
  @media(max-width:760px){:root[data-pt-theme] :is(.section-head h2,.pt-compare-intro h2,.pt-unified-heading h2,.pt-home-main .hero h1){padding:6px 10px}}
`;
  css.textContent += '.pt-filter-select{width:100%;min-width:0;margin:6px 0 10px;padding:8px;border:1px solid var(--border);border-radius:8px;color:var(--text);background:var(--card);font:inherit;font-size:12px}#compareStrip + .price-disclaimer{display:none!important}:root[data-pt-theme] input[type=range]{accent-color:var(--blue)}';
  document.head.append(css);
  // Use the visible space below the results header even before the column becomes sticky.
  let filterFrame=0;
  function fitFilterViewport(){
    if(filterFrame)return;
    filterFrame=requestAnimationFrame(()=>{
      filterFrame=0;
      if(!flightAside.getClientRects().length||window.innerWidth<=900)return;
      const top=Math.max(12,flightAside.parentElement.getBoundingClientRect().top);
      const height=Math.max(100,Math.floor(window.innerHeight-top-12));
      flightAside.style.setProperty('--pt-filter-height',height+'px');
    });
  }
  window.addEventListener('scroll',fitFilterViewport,{passive:true});
  window.addEventListener('resize',fitFilterViewport,{passive:true});
  if(typeof ResizeObserver==='function')new ResizeObserver(fitFilterViewport).observe(flightAside);

  // Cached calendar values are recorded provider fares, never synthesized. No data is shown as a dash.
  const calendarNotice=$('compareStrip')?.nextElementSibling;
  if(calendarNotice?.classList.contains('price-disclaimer'))calendarNotice.remove();
  const maintenance={ar:'⚠️ الموقع حاليًا في مرحلة التطوير التجريبي',en:'⚠️ This site is currently in preview development',tr:'⚠️ Site şu anda geliştirme aşamasındadır',fr:'⚠️ Ce site est actuellement en phase de développement',ur:'⚠️ یہ سائٹ فی الحال آزمائشی ترقی کے مرحلے میں ہے'};
  for(const [lang,notice] of Object.entries(maintenance))if(I18N[lang])I18N[lang].maintenance_notice=notice;
  const maintenanceLabel=$('siteMaintenanceBanner')?.querySelector('[data-i18n="maintenance_notice"]');if(maintenanceLabel)maintenanceLabel.textContent=t('maintenance_notice');
  // Public legal wording: communicate commercial relationship without operational revenue details.
  LEGAL_CONTENT.terms.body.ar=LEGAL_CONTENT.terms.body.ar.replace(/<p><b>3\. الروابط الخارجية:<\/b>[\s\S]*?<\/p>/,'<p><b>3. الروابط الخارجية:</b> قد تكون بعض روابط الحجز ضمن شراكات تجارية يستفيد منها الموقع. تُستكمل إجراءات الحجز والدفع لدى مزود الخدمة، وفقًا لشروطه وأسعاره.</p>');
  LEGAL_CONTENT.terms.body.en=LEGAL_CONTENT.terms.body.en.replace(/<p><b>3\. External links:<\/b>[\s\S]*?<\/p>/,'<p><b>3. External links:</b> Some booking links may be part of commercial partnerships that benefit this site. Booking and payment are completed with the provider under its own terms and prices.</p>');
  LEGAL_CONTENT.help.body.ar=LEGAL_CONTENT.help.body.ar.replace('الأسعار تقديرية وقت العرض، والسعر النهائي المؤكد يظهر لك عند إتمام الحجز على موقع الشريك نفسه.','نعرض الأسعار المتاحة من مصادر البحث؛ يمكن أن تتغير حتى تأكيد الحجز لدى مزود الخدمة.');
  LEGAL_CONTENT.help.body.en=LEGAL_CONTENT.help.body.en.replace('Prices shown are estimates at browse time; the final confirmed price appears when you complete the booking on the partner\'s site.','We display available prices from search sources; fares may change until the booking is confirmed by the provider.');
  LEGAL_CONTENT.terms.body.ar=LEGAL_CONTENT.terms.body.ar.replace('نبذل جهدًا لعرض أسعار قريبة من الواقع','نعرض الأسعار المتاحة من مصادر البحث عند العرض');
  LEGAL_CONTENT.terms.body.en=LEGAL_CONTENT.terms.body.en.replace('We aim to show prices close to real market rates','We display available fares from search sources at the time of display');
  const searchBar=node('form',null,'pt-search-bar');searchBar.setAttribute('aria-label','Flight search');
  $('resultsFlightsDisclaimer').before(searchBar);
  const filterToggle=btn(label('تصفية النتائج','Filters'),()=>{const collapsed=flightAside.classList.toggle('pt-mobile-collapsed');filterToggle.setAttribute('aria-expanded',String(!collapsed));});
  filterToggle.classList.add('pt-filter-toggle');flightAside.before(filterToggle);flightAside.classList.add('pt-mobile-collapsed');filterToggle.setAttribute('aria-expanded','false');
  // Keep the original layout grid: the mobile toggle lives above the results grid.
  flightAside.parentElement.before(filterToggle);
  const baggageFilter=node('section',null,'pt-baggage-filter');
  const bagLabel=node('label',label('حقائب المقصورة في البحث','Carry-on bags in search'));const bagSelect=node('select');bagSelect.id='pt-search-bags';
  bagLabel.append(bagSelect);baggageFilter.append(bagLabel,btn(label('تطبيق الأمتعة','Apply baggage'),()=>startSearch({...query,bags:bagSelect.value})),node('small',label('أسعار الحقائب المشحونة تظهر عند توفر بيانات جهات الحجز.','Checked-bag information is shown where supplied by booking sites.'),'pt-live-note'));
  flightAside.querySelector('h4').after(baggageFilter);
  function syncBags(){bagSelect.replaceChildren();for(let i=0;i<=+query.adults + +query.children;i++){const o=node('option',i?String(i):label('بدون تحديد','Any'));o.value=String(i);bagSelect.append(o);}bagSelect.value=query.bags||'0';}
  const reset=btn(label('إعادة ضبط','Reset'),()=>{if(bookingMode==='split'&&split){setupFlightFilters([...split.out,...split.ret]);paint();}else if(data?.flights){setupFlightFilters(data.flights);paint();}});reset.className='btn btn-ghost';flightAside.querySelector('h4').after(reset);

  const banner=node('div',null,'pt-stage');$('flightGroupLabel').closest('.flight-group-title').before(banner);
  let query=null, data=null, outbound=null, first=null, sourceError='', stage='idle', generation=0, abort=null, sort=PrimeTravelRank.DEFAULT_SORT, filterData=null, outboundData=null, returnData=null, chosenReturn=null;
  const money=v=>new Intl.NumberFormat(currentLang==='ur'?'ur-PK':currentLang,{style:'currency',currency:query.currency,maximumFractionDigits:2}).format(v);
  function cancel(){generation++;abort?.abort();abort=null;}
  let splitView='list', pairLimit=12, builderDirection='out';
  let bookingMode='shared', split=null, sharedPreview=null, sharedCtrl=null, exactCtrl=null, exactQuote=null, sharedExpanded=false;
  const travelers=()=>+query.adults + +query.children + +query.infants;
  const perPerson=v=>label('متوسط للفرد: ','Average per traveler: ')+money(v/travelers());
  function priceDetail(element,v){element.append(node('small',perPerson(v),'pt-live-note'));}
  function paint(){
    fitFilterViewport();
    banner.replaceChildren();
    if(query?.return_date){if(!(bookingMode==='split'&&split?.offers))renderModeTabs();if(bookingMode==='split'){paintSplit();return;}}
    if(query&&!query.return_date){
      const steps=query.return_date?[['outbound',label('الذهاب','Outbound')],['return',label('العودة','Return')],['booking',label('الحجز','Booking')]]:[['one-way',label('الرحلة','Flight')],['booking',label('الحجز','Booking')]];
      const active=stage==='loading'?(first?'booking':outbound?'return':steps[0][0]):stage;
      for(const [key,title] of steps){const el=node('span',title,key===active?'active':'');if(key===active)el.setAttribute('aria-current','step');banner.append(el);}
    }
    $('resultsFlightsDisclaimer').removeAttribute('data-i18n');$('resultsFlightsDisclaimer').textContent=w(13);
    if(!query)return;
    root.replaceChildren();combo.replaceChildren();
    $('fSameAirline').closest('label').hidden=true;
    $('priceRange').closest('details').hidden=false;
    const isChoices=!!data&&Array.isArray(data.flights);
    flightAside.hidden=!isChoices;flightTabs.hidden=!isChoices;filterToggle.style.display=isChoices?'':'none';
    flightAside.style.display=isChoices?'':'none';flightTabs.style.display=isChoices?'':'none';
    flightAside.parentElement.style.gridTemplateColumns=isChoices?'':'minmax(0,1fr)';
    $('flightGroupLabel').removeAttribute('data-i18n');
    $('flightGroupLabel').textContent=stage==='return'?label('رحلات الذهاب والعودة — اختر أو عدّل','Outbound and return — choose or change'):stage==='outbound'?label('اختر رحلة الذهاب أولاً','Choose outbound flight first'):stage==='booking'?w(7):query.return_date?w(4):label('رحلات الذهاب','Outbound flights');
    $('pairCount').textContent='';
    if((stage==='booking'||(stage==='loading'&&first))&&first){
      combo.append(pairCard(outbound||first,outbound?first:null,{complete:true}));
    }else if(outbound&&!first&&(stage==='loading'||stage==='error'||stage==='quota'||stage==='disabled')){
      combo.append(pairCard(outbound,null,{waiting:stage==='loading',back:true}));
    }
    const stateText=stage==='loading'?w(1):stage==='disabled'?w(3):stage==='error'?(sourceError==='provider_timeout'?label('انتهت مهلة مصدر الأسعار. حاول مرة أخرى.','The fare provider timed out. Try again.'):sourceError==='provider_currency_mismatch'||sourceError==='provider_passengers_mismatch'?label('تعذر تأكيد تطابق السعر مع العملة أو عدد المسافرين.','Could not confirm the requested currency or passenger count.'):label('مصدر الأسعار غير متاح حاليًا. يمكنك البحث لدى شركات الطيران أدناه.','The fare provider is unavailable. Search the airline sites below.')):stage==='quota'?label('خدمة البحث مشغولة مؤقتًا. حاول لاحقًا.','Search is temporarily busy. Please try later.'):null;
    if(stateText&&first){bookingNav(root,query.return_date?backReturn:backOutbound);root.append(node('p',stage==='loading'?label('جارٍ تحديث عروض الحجز…','Updating booking offers…'):label('تحقق من السعر لدى جهة الحجز.','Check the price with the booking site.'),'pt-live-note'));renderBookingOffers(root,[outbound,first],[],label('اختر جهة الحجز','Choose where to book'));return;}
    if(stateText){if(first)bookingNav(root,query.return_date?backReturn:backOutbound);root.append(node('p',stateText,'pt-live-status'));if(stage!=='loading'){if(outboundData)root.append(btn(label('العودة إلى نتائج الذهاب','Back to outbound choices'),backOutbound));appendPending(root,'flight');}return;}
    if(!data)return;
    root.append(node('p',label('أسعار من مصدر البحث • ','Search provider prices • ')+new Date(data.retrievedAt).toLocaleString(),'pt-origin-note'));
    if(stage==='booking'){
      bookingNav(root,query.return_date?backReturn:backOutbound);
      renderBookingOffers(root,[outbound,first],data.options,query.return_date?label('اختر جهة حجز الذهاب والعودة معًا','Choose a provider for the round trip'):label('اختر جهة الحجز','Choose where to book'));

      root.append(btn(query.return_date?w(12):w(4),backOutbound));
      return;
    }
    if(!isChoices)return;
    if(filterData!==data){setupFlightFilters(data.flights);filterData=data;}
    const stops=checked('.fStops'),times=checked('.fTime'),airlines=checked('.fAirline');
    const maxPrice=Number($('priceRange').value),maxDur=Number($('durRange').value)*60;
    $('priceVal').textContent=label('حتى ','Up to ')+money(maxPrice);
    $('durVal').textContent=$('durRange').value+label(' ساعة',' h');
    const list=data.flights.filter(f=>{
      const names=f.segments.map(s=>s.airline).filter(Boolean);
      const hour=Number(f.segments[0].depart.slice(11,13));
      const time=hour>=6&&hour<18?'morning':'night';
      return stops.includes(String(Math.min(f.segments.length-1,2)))&&times.includes(time)&&
        (!airlines.length||names.some(n=>airlines.includes(n)))&&f.price<=maxPrice&&
        (f.duration==null||f.duration<=maxDur)&&(!$('fSameAirline').checked||new Set([...names,...(outbound?.segments||[]).map(s=>s.airline)].filter(Boolean)).size===1);
    });
    const byPrice=(a,b)=>a.price-b.price,byDuration=(a,b)=>(a.duration??Infinity)-(b.duration??Infinity)||byPrice(a,b);
    const ordered=PrimeTravelRank.order(list,sort);list.splice(0,list.length,...ordered);
    $('pairCount').textContent=String(list.length);
    for(const [id,arr] of [['stPriceRecommended',PrimeTravelRank.order(list,'recommended')],['stPriceCheapest',[...list].sort(byPrice)],['stPriceFastest',[...list].sort(byDuration)]])$(id).textContent=arr.length?money(arr[0].price):'';
    if(!list.length)root.append(node('p',label('لا توجد رحلات تطابق الفلاتر الحالية. جرّب تعديلها.','No flights match these filters. Adjust the filters.'),'pt-live-status'));
    if(stage==='return'&&outbound){
      if(chosenReturn&&!list.includes(chosenReturn))chosenReturn=null;
      const card=pairCard(outbound,chosenReturn,{returns:list,back:true});root.append(card);
    }else{
      for(const f of list)root.append(pairCard(f,null,{outbound:stage==='outbound'}));
    }
    appendPending(root,'flight');
  }
  function renderBookingOffers(container,legs,options,heading){
    const wrap=node('section',null,'pt-booking-offers');
    wrap.append(node('h3',heading));
    const filter=node('select');filter.setAttribute('aria-label',heading+' — '+label('الأمتعة','Baggage'));
    for(const [v,t] of [['all',label('جميع العروض','All offers')],['carry',label('حقيبة مقصورة مشمولة','Carry-on included')],['checked',label('حقيبة مشحونة مشمولة','Checked bag included')],['both',label('مقصورة ومشحونة مشمولتان','Carry-on and checked included')],...[[20,'kg20'],[23,'kg23'],[30,'kg30']].map(([kg,v])=>[v,label('مشحونة مشمولة ≥ '+kg+' كجم','Checked bag ≥ '+kg+' kg')])]){const o=node('option',t);o.value=v;filter.append(o);}
    const filterRow=node('label',label('الأمتعة: ','Baggage: '),'pt-booking-bags');filterRow.append(filter);wrap.append(filterRow);
    const grid=node('div',null,'pt-provider-grid');wrap.append(grid);container.append(wrap);
    const hrefFor=p=>{try{let href=p.url;const registry=PARTNERS.find(x=>pending.match('flight',x.name)?.url===p.url||x.name===p.name);
      if(p.name==='EaseMyTrip')href=pending.easeTestLink(query)||href;
      if(p.name==='MakeMyTrip'&&query.cabin==='1'&&registry?.urlFn)href=registry.urlFn(query.origin,query.destination,query.departure_date,query.return_date,{adults:+query.adults,children:+query.children,infants:+query.infants});
      const u=new URL(href);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}};
    function renderRow(panel,name,offer,url,official=false){
      const row=node('article',null,'pt-offer-row'+(official?' pt-airline-offer':''));
      const info=node('div',null,'pt-offer-info'),action=node('div',null,'pt-offer-action');
      info.append(node('b',official?displayCarrier(name):name));
      const direct=offer?.referralStatus==='selected_offer'&&offer?.action?.kind==='selected_offer_redirect';
      if(offer){action.append(node('strong',money(offer.price),'pt-live-price'));priceDetail(action,offer.price);action.append(node('small',direct?label('إجمالي جميع المسافرين','Total for all travelers'):label('سعر مرجعي من المصدر','Reference quote'),'pt-live-note'));if(offer.baggage?.details?.length){const bag=node('div',null,'pt-bag-info');for(const line of offer.baggage.details)bag.append(node('div',line));info.append(bag);}}
      else action.append(node('small',label('تحقق من السعر لدى الموقع','Check price on website'),'pt-live-note'));
      if(direct)action.append(btn(query.return_date?label('احجز الذهاب والعودة','Book round trip'):label('احجز الآن','Book now'),()=>openAction(offer.action,offer.agent,offer.price)));
      else if(url){const hasExactSearch=name==='EaseMyTrip'&&pending.easeTestLink(query)===url;const a=node('a',hasExactSearch?label('فتح نتائج البحث — تحقق من الرحلات والعملة','Open search results — verify flights and currency'):label('البحث لدى الموقع','Search on website'),'btn btn-ghost');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.addEventListener('click',()=>trackClick(name,0,official?'airline':'flight'));action.append(a);}
      else info.append(node('small',label('لا يوجد رابط مباشر لهذا السعر','No direct link for this fare'),'pt-live-note'));
      row.append(info,action);panel.append(row);
    }
    function show(){
      grid.replaceChildren();
      const selected=(options||[]).filter(o=>PrimeTravelRank.baggageMatches(o,filter.value));
      const {carriers}=pending.carrierOffers(legs,selected);
      const keys=new Set(carriers.map(c=>c.key));
      const airline=node('section',null,'pt-provider-column pt-provider-airlines'),partners=node('section',null,'pt-provider-column pt-provider-partners');
      airline.append(node('h4',label('شركة الطيران الأم','Official airline')));partners.append(node('h4',label('مواقع الحجز والمقارنة','Booking and comparison sites')));
      grid.append(airline,partners);
      for(const c of carriers){
        const quotes=selected.filter(o=>pending.carrierInfo(o.agent).key===c.key);
        if(quotes.length){for(const row of pending.bookingRows(quotes,[]))renderRow(airline,row.name,row.offer,c.url,true);}
        else if(filter.value==='all')renderRow(airline,c.names[0],null,c.url,true);
      }
      if(query.return_date&&carriers.length>1)airline.append(node('p',label('رحلتك تشمل أكثر من ناقل. اختر عرضًا مشتركًا إن توفر أو تحقق من الرحلتين لدى موقع الحجز.','Your trip includes multiple airlines. Choose a combined offer if available or verify both flights with the booking site.'),'pt-live-note'));
      const registry=[...pending.getPartners('flight'),...PARTNERS.filter(p=>p.type==='ota').map(p=>({name:p.name,url:p.site})).filter(p=>!pending.match('flight',p.name))].filter(p=>!keys.has(pending.carrierInfo(p.name).key));
      const other=selected.filter(o=>!keys.has(pending.carrierInfo(o.agent).key));
      const rows=pending.bookingRows(other,filter.value==='all'?registry:[]);
      const cards=new Map();for(const r of rows){renderRow(partners,r.name,r.offer,hrefFor(r));cards.set(r.name,partners.lastElementChild);}
      if(rows.length)fetch('/api/booking-priority',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rows:rows.map(r=>({name:r.name,price:r.offer?.price??null}))})}).then(r=>r.ok?r.json():null).then(j=>{if(partners.isConnected&&Array.isArray(j?.names)&&j.names.length===cards.size&&new Set(j.names).size===cards.size&&j.names.every(n=>cards.has(n)))for(const n of j.names)partners.append(cards.get(n));}).catch(()=>{});
      if(filter.value!=='all'&&!selected.length)partners.append(node('p',label('لا توجد عروض تؤكد هذه الأمتعة. اختر جميع العروض.','No offers confirm this baggage allowance. Choose all offers.'),'pt-live-note'));
    }
    filter.onchange=show;show();

  }
  function renderModeTabs(){
    banner.classList.add('pt-mode-tabs','pt-compare-nav');
    for(const [key,title] of [['list',label('الرحلات المقترحة','Suggested flights')],['builder',label('اختر الذهاب والعودة','Choose outbound and return')],['shared',label('تذكرة واحدة','Single round-trip ticket')]]){
      const selected=key==='shared'?bookingMode==='shared'||(bookingMode==='split'&&splitView==='joint'):bookingMode==='split'&&splitView===key;
      const b=btn(title,()=>{if(key==='shared'){if(bookingMode==='shared')return;splitView='joint';if(split?.offers){cancel();split.offers=null;}if(split?.state==='ready'&&!sharedPreview){loadSharedPreview();}else paint();return;}splitView=key;pairLimit=12;if(split?.offers){cancel();split.offers=null;}if(bookingMode!=='split')switchMode('split');else paint();});
      b.className='btn '+(selected?'btn-primary':'btn-ghost');b.setAttribute('aria-pressed',String(selected));banner.append(b);
    }
  }
  function switchMode(next){
    if(bookingMode===next)return;
    cancel();exactCtrl?.abort();exactQuote=null;bookingMode=next;data=null;outbound=first=chosenReturn=null;outboundData=returnData=null;filterData=null;independent=null;
    if(next==='split'){if(split?.state==='ready'){setupFlightFilters([...split.out,...split.ret]);paint();}else loadSplit();}
    else if(sharedPreview?.outbound){data=outboundData=sharedPreview.outbound;stage='outbound';paint();}else request({});
  }
  function legQuery(kind){
    const out=kind==='out';
    return {...query,origin:out?query.origin:query.destination,destination:out?query.destination:query.origin,departure_date:out?query.departure_date:query.return_date,return_date:''};
  }
  async function loadQuote(q,expected,signal){
    const deadline=Date.now()+65000;let token=null;
    while(true){
      const r=await fetch('/api/live-flights?'+new URLSearchParams(token?{...q,poll_token:token}:q),{signal}),j=await r.json();
      if(r.status===202&&expected==='booking'&&j.stage==='waiting'&&j.currency===q.currency&&typeof j.poll_token==='string'&&j.poll_token.length<=130&&Date.now()<deadline){
        token=j.poll_token;
        await new Promise((resolve,reject)=>{
          if(signal.aborted){reject(new DOMException('Aborted','AbortError'));return;}
          const done=()=>{signal.removeEventListener('abort',stop);resolve();};
          const stop=()=>{clearTimeout(timer);signal.removeEventListener('abort',stop);reject(new DOMException('Aborted','AbortError'));};
          const timer=setTimeout(done,2500);signal.addEventListener('abort',stop,{once:true});
        });
        continue;
      }
      if(!r.ok||j.currency!==q.currency||j.stage!==expected)throw new Error(j.error||(r.status===202?'provider_timeout':'unavailable'));
      return j;
    }
  }
  async function loadSplit(){
    cancel();const id=generation;abort=new AbortController();const signal=abort.signal;
    split={state:'loading',out:[],ret:[],selected:{out:null,ret:null},errors:{},offers:null,qatar:{}};paint();
    // Sequential requests respect the existing provider quota check.
    for(const kind of ['out','ret']){
      try{const j=await loadQuote(legQuery(kind),'one-way',signal);if(id!==generation)return;split[kind]=j.flights||[];}
      catch(e){if(id!==generation)return;split.errors[kind]=e.message;}
    }
    if(id!==generation)return;
    split.state='ready';setupFlightFilters([...split.out,...split.ret]);paint();if(splitView==='joint'&&!sharedPreview)loadSharedPreview();
  }
  function bookShared(pair){
    if(bookingMode==='split'&&split?.state==='ready'){loadUnifiedBooking(pair);return;}
    cancel();sharedCtrl?.abort();if(sharedPreview?.status==='loading')sharedPreview.status='ready';exactCtrl?.abort();bookingMode='shared';outbound=pair.out;first=chosenReturn=pair.ret;outboundData=sharedPreview?.outbound||null;returnData=pair.data||null;filterData=null;independent=null;request({booking_token:pair.ret.booking_token});
  }
  async function loadSharedPreview(){
    const q=query,ctrl=new AbortController();sharedCtrl=ctrl;
    const state={status:'loading',pairs:[],outbound:null,returns:new Map()};sharedPreview=state;
    const valid=()=>query===q&&!ctrl.signal.aborted&&sharedPreview===state;
    const update=()=>{if(valid()&&bookingMode==='split'&&!split?.offers)paint();};
    update();
    try{
      const j=await loadQuote(q,'outbound',ctrl.signal);if(!valid())return;state.outbound=j;
      const diverse=[],seen=new Set();
      for(const f of j.flights||[]){const carrier=f.segments[0].airline;if(!seen.has(carrier)){seen.add(carrier);diverse.push(f);}if(diverse.length===3)break;}
      for(const f of diverse){
        try{const returns=await loadQuote({...q,departure_token:f.departure_token},'return',ctrl.signal);if(!valid())return;state.returns.set(f.departure_token,returns);const ret=returns.flights?.slice().sort((a,b)=>a.price-b.price)[0];if(ret)state.pairs.push({out:f,ret,data:returns});}
        catch{if(!valid())return;}
        update();
      }
      state.status='ready';
    }catch{if(!valid())return;state.status='error';}
    update();
  }
  function splitFilter(f,ignorePrice=false){
    return PrimeTravelRank.matchesFilters(f,{stops:checked('.fStops'),times:checked('.fTime'),airlines:checked('.fAirline'),maxPrice:ignorePrice?Infinity:Number($('priceRange').value),maxDuration:Number($('durRange').value)*60});
  }
  function filteredJoint(mode=sort){return PrimeTravelRank.jointOrder((sharedPreview?.pairs||[]).filter(p=>splitFilter(p.out,true)&&splitFilter(p.ret,true)),mode);}
  const legControls=new WeakMap();
  function selectionName(f){return [...new Set(f.segments.map(s=>displayCarrier(s.airline)))].join(' / ');}
  function applyLegSelection(kind,f,checked){
    split.selected=PrimeTravelRank.selectLeg(split.selected,kind,f,checked);
    exactCtrl?.abort();exactQuote=null;
    refreshSelection();
  }
  function refreshSelection(){
    for(const input of root.querySelectorAll('.pt-leg-check')){
      const choice=legControls.get(input);
      if(!choice)continue;
      input.checked=split.selected[choice.kind]===choice.f;
      input.closest('.pt-compare-leg,.pt-carrier-option')?.classList.toggle('pt-leg-selected',input.checked);
    }
    const panel=root.querySelector('.pt-manual-selection');
    if(panel)paintManualSelection(panel);
  }
  function paintManualSelection(panel){
    panel.replaceChildren();
    const selected=split.selected,total=PrimeTravelRank.selectionTotal(selected);
    const n=Number(!!selected.out)+Number(!!selected.ret);
    const head=node('div',null,'pt-choice-head');
    head.append(node('b',label('رحلتك المختارة','Your selected trip')),node('span',label(n+' من 2',''+n+' of 2'),'pt-choice-count'));
    if(n){const reset=btn(label('إلغاء الاختيار','Clear selection'),()=>{split.selected={out:null,ret:null};exactCtrl?.abort();exactQuote=null;refreshSelection();});reset.className='btn btn-ghost pt-choice-clear';head.append(reset);}
    const grid=node('div',null,'pt-choice-grid');
    for(const kind of ['out','ret']){
      const f=selected[kind],leg=node('div',null,'pt-choice-leg'+(f?' chosen':''));
      leg.append(node('small',kind==='out'?label('الذهاب','Outbound'):label('العودة','Return')));
      if(f){
        leg.append(node('b',selectionName(f)),Object.assign(node('span',f.segments[0].from+' '+timeText(f.segments[0].depart)+' → '+f.segments.at(-1).to+' '+timeText(f.segments.at(-1).arrive)),{dir:'ltr'}),node('strong',money(f.price)));
        if(!splitFilter(f))leg.append(node('small',label('خارج الفلاتر الحالية','Outside current filters')));
        const remove=btn(label('إلغاء','Remove'),()=>applyLegSelection(kind,f,false));remove.className='btn btn-ghost pt-choice-remove';remove.setAttribute('aria-label',(kind==='out'?label('إلغاء رحلة الذهاب','Remove outbound'):label('إلغاء رحلة العودة','Remove return')));leg.append(remove);
      }else leg.append(node('span',kind==='out'?label('حدد مربع رحلة الذهاب','Tick an outbound flight'):label('حدد مربع رحلة العودة','Tick a return flight')));
      grid.append(leg);
    }
    const amount=node('div',null,'pt-choice-amount');
    amount.append(node('small',label('مجموع السعرين المرجعيين','Reference fare total')),node('strong',total===null?'—':money(total)));
    if(total!==null)amount.append(node('small',perPerson(total)));
    grid.append(amount);
    const action=node('div',null,'pt-choice-action');
    const book=btn(label('متابعة إلى جهات الحجز','Continue to booking providers'),()=>loadUnifiedBooking());
    book.disabled=total===null;action.append(book);
    action.append(node('small',total===null?label('اختر رحلة في كل اتجاه','Select one flight each way'):label('الأسعار مرجعية؛ سنبحث عن حجز الرحلتين معًا','Reference fares; we will check a combined booking')));
    grid.append(action);panel.append(head,grid);
  }
  function compactLeg(f,kind,shared=false){
    const row=node('div',null,'pt-compare-leg'),a=f.segments[0],b=f.segments.at(-1);
    const carrier=node(shared?'div':'label',null,'pt-compare-carrier'),logo=a.logo;
    if(!shared){
      const input=node('input',null,'pt-leg-check');input.type='checkbox';
      input.setAttribute('aria-label',(kind==='out'?label('اختيار الذهاب: ','Select outbound: '):label('اختيار العودة: ','Select return: '))+selectionName(f)+' · '+f.segments.map(t=>t.number).filter(Boolean).join(' / ')+' · '+timeText(a.depart));
      input.checked=split.selected[kind]===f;row.classList.toggle('pt-leg-selected',input.checked);
      legControls.set(input,{kind,f});input.onchange=()=>applyLegSelection(kind,f,input.checked);
      carrier.append(input);
    }
    if(typeof logo==='string'&&/^https:\/\/www\.gstatic\.com\/flights\/airline_logos\/[0-9]+px\/[A-Za-z0-9_-]+\.png$/.test(logo)){const img=node('img');img.src=logo;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();carrier.append(img);}
    const names=node('div');names.append(node('small',kind==='out'?label('الذهاب','OUTBOUND'):label('العودة','RETURN')),node('b',[...new Set(f.segments.map(t=>displayCarrier(t.airline)))].join(' / ')),node('small',f.segments.map(t=>t.number).filter(Boolean).join(' · ')));carrier.append(names);
    const route=node('div',null,'pt-compare-route');
    function point(code,at){const x=node('div',null,'pt-compare-point');x.append(node('strong',timeText(at)),node('span',code),node('small',shortDate(at)));return x;}
    const mid=node('div',null,'pt-compare-mid');mid.append(node('span',durationText(f.duration)||'—'),node('div',null,'pt-compare-track'),node('small',f.segments.length===1?label('مباشرة','Nonstop'):f.segments.slice(0,-1).map(t=>t.to).join(' · ')+' / '+(f.segments.length-1)+' '+label('توقف','stop(s)')));
    route.append(point(a.from,a.depart),mid,point(b.to,b.arrive));
    const fare=node('div',null,'pt-compare-fare');if(shared===true)fare.append(node('small',label('ضمن سعر التذكرة','Included in ticket')));else fare.append(node('small',label('سعر الاتجاه المرجعي','Reference leg fare')),node('strong',money(f.price)),node('small',perPerson(f.price)));
    row.append(carrier,route,fare);return row;
  }
  const isQatar=f=>f.segments.some(s=>pending.carrierInfo(s.airline).key==='qatarairways'||/^QR\s?\d/i.test(s.number||''));
  async function searchQatar(kind){
    const state=split,q=query,id=generation,signal=abort?.signal;
    if(!state||state.state!=='ready'||state.qatar[kind]==='loading')return;
    state.qatar[kind]='loading';paint();
    try{
      const j=await loadQuote({...legQuery(kind),include_airlines:'QR'},'one-way',signal);
      if(id!==generation||split!==state||query!==q){if(split===state&&query===q)state.qatar[kind]='error';return;}
      const known=new Set(state[kind].map(legKey).filter(Boolean));
      const extra=(j.flights||[]).filter(isQatar).filter(f=>{const key=legKey(f);if(key&&known.has(key))return false;if(key)known.add(key);return true;});
      state[kind].push(...extra);
      state.qatar[kind]=state[kind].some(isQatar)?'found':'empty';
      if(extra.length)setupFlightFilters([...state.out,...state.ret],true);
    }catch(e){if(split!==state||query!==q)return;state.qatar[kind]='error';if(id!==generation)return;}
    paint();
  }
  function qatarChoice(col,kind){
    if(split[kind].some(isQatar))return;
    const status=split.qatar[kind],row=node('div',null,'pt-compare-info');
    row.append(node('b',label('الخطوط الجوية القطرية','Qatar Airways')));
    if(status==='empty')row.append(node('small',label('لم يُرجع المصدر عرضًا لهذه التواريخ.','No fare returned for these dates.'),'pt-live-note'));
    else{
      const b=btn(status==='loading'?label('جارٍ البحث عن القطرية…','Searching Qatar Airways…'):status==='error'?label('إعادة البحث عن القطرية','Retry Qatar Airways'):label('بحث عن رحلات القطرية','Search Qatar Airways'),()=>searchQatar(kind));
      b.className='btn btn-ghost';b.disabled=status==='loading';row.append(b);
    }
    const link=node('a',label('الموقع الرسمي','Official website'),'btn btn-ghost');
    link.href=pending.carrierInfo('Qatar Airways').url;link.target='_blank';link.rel='noopener noreferrer';link.addEventListener('click',()=>trackClick('Qatar Airways',0,'airline'));row.append(link);
    col.append(row);
  }
  function renderCarrierChoices(container,lists){
    const section=node('section',null,'pt-carrier-overview');
    section.setAttribute('aria-label',label('أرخص رحلة لكل شركة طيران','Lowest fare by airline'));
    section.append(node('h3',label('أرخص رحلة لكل شركة طيران','Lowest fare by airline')),node('small',label('اختر الذهاب والعودة مباشرةً؛ جميع الأسعار المعروضة هنا من نتائج البحث الحالية.','Select either direction directly; all fares here come from the current search.')));
    const columns=node('div',null,'pt-carrier-columns');
    for(const kind of ['out','ret']){
      const choices=PrimeTravelRank.carrierChoices(lists[kind],name=>pending.carrierInfo(name).key);
      const col=node('div',null,'pt-carrier-column');
      col.append(node('h4',(kind==='out'?label('شركات طيران الذهاب','Outbound airlines'):label('شركات طيران العودة','Return airlines'))+' ('+choices.length+')'));
      if(!choices.length)col.append(node('small',label('لا توجد نتائج مطابقة','No matching results'),'pt-live-note'));
      for(const f of choices){
        const a=f.segments[0],b=f.segments.at(-1),row=node('label',null,'pt-carrier-option'),input=node('input',null,'pt-leg-check');
        input.type='checkbox';input.checked=split.selected[kind]===f;row.classList.toggle('pt-leg-selected',input.checked);
        input.setAttribute('aria-label',(kind==='out'?label('اختيار أرخص ذهاب: ','Select lowest outbound: '):label('اختيار أرخص عودة: ','Select lowest return: '))+selectionName(f)+' · '+timeText(a.depart));
        legControls.set(input,{kind,f});input.onchange=()=>applyLegSelection(kind,f,input.checked);row.append(input);
        const logo=a.logo;
        if(typeof logo==='string'&&/^https:\/\/www\.gstatic\.com\/flights\/airline_logos\/[0-9]+px\/[A-Za-z0-9_-]+\.png$/.test(logo)){const img=node('img');img.src=logo;img.alt='';img.loading='lazy';const fallback=node('span','✈','pt-carrier-icon');img.onerror=()=>img.replaceWith(fallback);row.append(img);}else row.append(node('span','✈','pt-carrier-icon'));
        const names=node('span',null,'pt-carrier-name');names.append(node('b',selectionName(f)),node('small',timeText(a.depart)+' → '+timeText(b.arrive)+' · '+(f.segments.length===1?label('مباشرة','Nonstop'):(f.segments.length-1)+' '+label('توقف','stop(s)'))));
        const fare=node('span',null,'pt-carrier-fare');fare.append(node('strong',money(f.price)),node('small',perPerson(f.price)));row.append(names,fare);col.append(row);
      }
      qatarChoice(col,kind);columns.append(col);
    }
    section.append(columns);container.append(section);
  }
  function renderPairList(container,lists,ranked){
    const pairs=PrimeTravelRank.comparisonList(lists.out,lists.ret,sort,name=>pending.carrierInfo(name).key);
    const intro=node('div',null,'pt-compare-intro'),stats=node('div');
    stats.append(node('h2',cityName(query.origin)+' ⇄ '+cityName(query.destination)),node('small',lists.out.length+' '+label('رحلة ذهاب','outbound flights')+' · '+lists.ret.length+' '+label('رحلة عودة','return flights')+' · '+pairs.length+' '+label('تركيبة ممكنة','possible combinations')));
    intro.append(stats);container.append(intro);
    const note=node('div',null,'pt-compare-info');note.append(node('span',label('اختر رحلتين أو تابع للحجز من أي بطاقة.','Choose two flights or continue to booking from any card.')));
    const joint=filteredJoint('cheapest')[0];
    const j=btn(joint?label('تذكرة واحدة من ','Single ticket from ')+money(joint.ret.price):label('مقارنة تذاكر الذهاب والعودة','Compare round-trip tickets'),()=>{splitView='joint';if(!sharedPreview)loadSharedPreview();else paint();});j.className='btn btn-ghost';note.append(j);
    container.append(note);
    if(lists.out.length||lists.ret.length||split.selected.out||split.selected.ret){
      const selected=node('section',null,'pt-manual-selection');selected.setAttribute('aria-label',label('ملخص رحلتك المختارة','Selected itinerary'));selected.setAttribute('aria-live','polite');container.append(selected);paintManualSelection(selected);
    }
    renderCarrierChoices(container,lists);
    if(!pairs.length){container.append(node('p',label('لا توجد تركيبات مطابقة. غيّر الفلاتر أو اختر كل اتجاه على حدة.','No matching combinations. Adjust filters or choose each direction separately.'),'pt-live-status'));if(Object.keys(split.errors).length)container.append(btn(label('إعادة البحث','Try again'),loadSplit));appendPending(container,'flight');return;}
    for(const pair of pairs.slice(0,pairLimit)){
      const card=node('article',null,'pt-compare-card');card.tabIndex=-1;const body=node('div',null,'pt-compare-body'),head=node('div',null,'pt-compare-card-head');
      const badges=[];
      for(const [k,title] of [['recommended',label('أفضل قيمة','Best value')],['cheapest',label('الأرخص','Cheapest')],['fastest',label('الأسرع','Fastest')]])if(ranked[k]?.out===pair.out&&ranked[k]?.ret===pair.ret)badges.push(title);
      head.append(node('span',badges.join(' · ')||(pair.mixed?label('شركتان مختلفتان','Mixed airlines'):label('رحلتان للمقارنة','Flight combination')),'pt-compare-tag'));
      const details=node('details',null,'pt-compare-details');details.append(node('summary',label('تفاصيل الرحلتين','Flight details')));
      for(const [f,k] of [[pair.out,'out'],[pair.ret,'ret']]){const sec=node('div');sec.append(node('b',k==='out'?label('الذهاب','Outbound'):label('العودة','Return')));for(const t of f.segments)sec.append(node('small',[t.airline,t.number,t.from+' → '+t.to,t.depart+' → '+t.arrive].filter(Boolean).join(' · ')));details.append(sec);}
      body.append(head,compactLeg(pair.out,'out'),compactLeg(pair.ret,'ret'),details);
      const total=node('div',null,'pt-compare-total');total.append(node('small',label('مجموع سعري الاتجاهين','Reference fare total')),node('strong',money(pair.total)),node('span',perPerson(pair.total)),btn(label('متابعة للحجز','Continue to booking'),()=>{split.selected={out:pair.out,ret:pair.ret};exactCtrl?.abort();exactQuote=null;loadUnifiedBooking();}));
      const joint=sharedPreview?.pairs?.find(p=>legKey(pair.out)&&legKey(pair.ret)&&legKey(p.out)===legKey(pair.out)&&legKey(p.ret)===legKey(pair.ret));
      if(joint){const other=btn(label('تذكرة واحدة: ','Single ticket: ')+money(joint.ret.price),()=>bookShared(joint));other.className='btn btn-ghost';total.append(other);}
      card.append(body,total);container.append(card);
    }
    if(pairs.length>pairLimit)container.append(btn(label('عرض المزيد من الرحلات','Show more flights')+' ('+(pairs.length-pairLimit)+')',()=>{const old=pairLimit;pairLimit+=12;paint();root.querySelectorAll('.pt-compare-card')[old]?.focus();}));
    appendPending(container,'flight');
  }
  function renderJointResults(container){
    const quotes=filteredJoint();
    for(const [id,mode] of [['stPriceRecommended','recommended'],['stPriceCheapest','cheapest'],['stPriceFastest','fastest']]){const p=filteredJoint(mode)[0];$(id).textContent=p?money(p.ret.price):'';}
    container.append(node('h2',label('تذاكر الذهاب والعودة المشتركة','Round-trip tickets')),node('small',label('عروض مشتركة تم فحصها؛ لا يحدد المصدر سعر كل اتجاه داخل التذكرة الواحدة.','Checked round-trip alternatives; the source does not price each leg within the single ticket.'),'pt-live-note'));
    for(const p of quotes){
      const card=node('article',null,'pt-compare-card'),body=node('div',null,'pt-compare-body'),total=node('div',null,'pt-compare-total');
      body.append(node('span',label('تذكرة واحدة','Single ticket'),'pt-compare-tag'),compactLeg(p.out,'out',true),compactLeg(p.ret,'ret',true));
      total.append(node('small',label('إجمالي التذكرة لكل المسافرين','Total for all travelers')),node('strong',money(p.ret.price)),node('span',perPerson(p.ret.price)),btn(label('عرض جهات الحجز','Compare booking sites'),()=>bookShared(p)));
      card.append(body,total);container.append(card);
    }
    if(!quotes.length)container.append(node('p',sharedPreview?.status==='loading'?label('جارٍ البحث عن تذاكر مشتركة…','Searching round-trip tickets…'):label('لا تتوفر تذاكر مشتركة تطابق الفلاتر الحالية','No shared tickets match the current filters'),'pt-live-status'));
    container.append(btn(label('البحث في جميع عروض التذاكر المشتركة','Explore all round-trip offers'),()=>switchMode('shared')));
  }
  function paintSplit(){
    root.replaceChildren();combo.replaceChildren();
    const heading=$('flightGroupLabel');heading.removeAttribute('data-i18n');heading.textContent=splitView==='list'?label('نتائج رحلات الذهاب والعودة','Round-trip flight results'):label('اختر رحلتي الذهاب والعودة','Choose your outbound and return');
    $('resultsFlightsDisclaimer').removeAttribute('data-i18n');$('resultsFlightsDisclaimer').textContent=w(13);
    $('pairCount').textContent='';const ready=split?.state==='ready'&&!split.offers;
    $('priceRange').closest('details').hidden=splitView==='joint';
    flightAside.hidden=!ready;flightAside.style.display=ready?'':'none';flightTabs.hidden=!ready;flightTabs.style.display=ready?'':'none';filterToggle.style.display=ready?'':'none';flightAside.parentElement.style.gridTemplateColumns=ready?'':'minmax(0,1fr)';
    $('fSameAirline').closest('label').hidden=true;
    if(!split||split.state==='loading'){root.append(node('p',w(1),'pt-live-status'));return;}
    if(split.offers){renderUnifiedBooking(root);return;}
    const count=+query.adults + +query.children + +query.infants;
    const summary=node('section',null,'pt-split-summary');
    const out=split.selected.out,ret=split.selected.ret;
    function amount(f,title){const el=node('div');el.append(node('small',title),node('b',f?money(f.price):'—'));if(f)priceDetail(el,f.price);if(f?.segments)el.append(node('small',[...new Set(f.segments.map(s=>displayCarrier(s.airline)))].join(' / ')));return el;}
    summary.append(amount(out,label('الذهاب','Outbound')),amount(ret,label('العودة','Return')),amount(out&&ret?{price:out.price+ret.price}:null,label('الإجمالي • '+count+' مسافر','Total • '+count+' travelers')));
    if(out&&ret){
      const compare=btn(label('متابعة إلى جهات الحجز','Continue to booking providers'),()=>loadUnifiedBooking());summary.append(compare);
    }else summary.append(node('small',label('اختر رحلة من كل قائمة','Choose a flight in each list'),'pt-live-note'));
    if(splitView==='builder')root.append(summary,node('small',label('مجموع السعرين مرجعي حتى التحقق من عرض حجز الرحلتين معًا.','Reference total until a combined booking offer is checked.'),'pt-live-note'));
    $('priceVal').textContent=label('لكل اتجاه حتى ','Per direction up to ')+money(Number($('priceRange').value));$('durVal').textContent=$('durRange').value+label(' ساعة',' h');
    const lists={out:PrimeTravelRank.order(split.out.filter(f=>splitFilter(f)),sort),ret:PrimeTravelRank.order(split.ret.filter(f=>splitFilter(f)),sort)};
    const ranked=PrimeTravelRank.pairs(lists.out,lists.ret,name=>pending.carrierInfo(name).key);
    for(const [id,key] of [['stPriceRecommended','recommended'],['stPriceCheapest','cheapest'],['stPriceFastest','fastest']])$(id).textContent=ranked[key]?money(ranked[key].total):'';
    $('pairCount').textContent=String(lists.out.length+lists.ret.length);
    if(splitView==='list'){renderPairList(root,lists,ranked);return;}
    if(splitView==='joint'){renderJointResults(root);return;}
    const directions=node('div',null,'pt-builder-directions');
    for(const k of ['out','ret']){const b=btn((k==='out'?label('اختيار الذهاب','Choose outbound'):label('اختيار العودة','Choose return'))+' ('+lists[k].length+')',()=>{builderDirection=k;paint();});b.className='btn '+(builderDirection===k?'btn-primary':'btn-ghost');directions.append(b);}
    root.append(directions);
    const columns=node('div',null,'pt-split-columns pt-builder-columns');
    for(const kind of ['out','ret']){
      const outLeg=kind==='out',col=node('section',null,'pt-split-column'+(kind===builderDirection?' pt-builder-active':''));
      const top=node('div',null,'pt-split-heading');top.append(node('h3',(outLeg?label('الذهاب','Outbound'):label('العودة','Return'))+' · '+lists[kind].length),node('small',cityName(outLeg?query.origin:query.destination)+' → '+cityName(outLeg?query.destination:query.origin)+' · '+(outLeg?query.departure_date:query.return_date)));col.append(top);
      if(split.selected[kind]&&!lists[kind].includes(split.selected[kind]))col.append(node('small',label('الرحلة المختارة خارج الفلاتر الحالية','Selected flight is outside current filters'),'pt-live-note'));
      if(split.errors[kind])col.append(node('p',label('تعذر تحميل الأسعار لهذا الاتجاه.','Unable to load fares in this direction.'),'pt-live-status'));
      else if(!lists[kind].length)col.append(node('p',label('لا توجد رحلات مطابقة','No matching flights'),'pt-live-status'));
      for(const f of lists[kind]){
        const card=node('article',null,'pt-split-card'+(split.selected[kind]===f?' selected':''));
        card.append(legSummary(f,kind));
        const action=btn(split.selected[kind]===f?label('تم الاختيار ✓','Selected ✓'):label('اختيار','Select'),()=>{split.selected[kind]=f;if(kind==='out')builderDirection='ret';exactCtrl?.abort();exactQuote=null;paint();});
        action.setAttribute('aria-pressed',String(split.selected[kind]===f));action.className='btn '+(split.selected[kind]===f?'btn-primary':'btn-ghost');card.append(action);col.append(card);
      }qatarChoice(col,kind);columns.append(col);
    }
    root.append(columns);if(Object.keys(split.errors).length)root.append(btn(label('إعادة المحاولة','Try again'),loadSplit));appendPending(root,'flight');
  }
  function editCurrentSearch(){
    window.scrollTo({top:0,behavior:'smooth'});
    searchBar.querySelector('input')?.focus({preventScroll:true});
  }
  function backToSelectedResults(){
    cancel();if(split)split.offers=null;paint();window.scrollTo({top:0,behavior:'smooth'});
  }
  function bookingNav(container,back){
    const nav=node('div',null,'pt-booking-nav');
    const prev=btn(label('رجوع إلى نتائج البحث','Back to search results'),back);prev.className='btn btn-ghost';
    const edit=btn(label('تعديل البحث','Edit search'),editCurrentSearch);edit.className='btn btn-ghost';
    nav.append(prev,edit);container.append(nav);
  }
  async function findExactCombined(q,out,ret,signal){
    return PrimeTravelRank.exactCombined(q,out,ret,(params,expected)=>loadQuote(params,expected,signal),sharedPreview||{});
  }
  async function loadUnifiedBooking(knownPair=null){
    if(!split||split.offers)return;
    const out=knownPair?.out||split.selected.out,ret=knownPair?.ret||split.selected.ret;
    if(!out||!ret||!query.return_date)return;
    const requestQuery=query;
    exactCtrl?.abort();if(sharedPreview?.status==='loading'){sharedCtrl?.abort();sharedPreview.status='ready';}
    cancel();const id=generation;abort=new AbortController();const signal=abort.signal;
    const state={status:'loading',out,ret,pair:knownPair,reference:knownPair?null:PrimeTravelRank.selectionTotal({out,ret}),options:[]};
    split.offers=state;paint();window.scrollTo({top:0,behavior:'smooth'});
    try{
      // Reuse an exact combined token already available; otherwise pin the selected
      // flights first, instead of walking multiple unrelated result pages.
      let pair=knownPair||(sharedPreview?.pairs||[]).find(p=>PrimeTravelRank.roundTripBookingQuery(requestQuery,out,ret,p));
      let quotes=null;
      const available=j=>j?.options?.some(o=>o.referralStatus==='selected_offer'&&o.action?.kind==='selected_offer_redirect');
      async function attempt(params){if(!params)return null;try{return await loadQuote(params,'booking',signal);}catch(e){if(signal.aborted)throw e;return null;}}
      const initial=PrimeTravelRank.roundTripBookingQuery(requestQuery,out,ret,pair);
      if(initial)quotes=await attempt(initial);
      if(!available(quotes)){const fresh=await attempt(PrimeTravelRank.pinnedBookingQuery(requestQuery,out,ret));if(available(fresh)||!quotes)quotes=fresh;}
      // If pinned retrieval fails, one bounded exact search can still recover an existing token.
      if(!available(quotes)&&!initial){
        try{pair=await findExactCombined(requestQuery,out,ret,signal);}catch(e){if(signal.aborted)throw e;}
        const fresh=await attempt(PrimeTravelRank.roundTripBookingQuery(requestQuery,out,ret,pair));
        if(available(fresh)||!quotes)quotes=fresh;
      }
      if(id!==generation||split?.offers!==state)return;
      state.pair=pair||null;
      if(id!==generation||split?.offers!==state)return;
      state.options=quotes?.options||[];
      state.status=state.options.some(o=>o.referralStatus==='selected_offer'&&o.action?.kind==='selected_offer_redirect')?'ready':'unavailable';
    }catch(e){if(id!==generation||split?.offers!==state)return;state.status='error';}
    paint();
  }
  function renderUnifiedBooking(container){
    const o=split.offers;
    $('flightGroupLabel').textContent=label('حجز الذهاب والعودة','Book round trip');
    bookingNav(container,backToSelectedResults);
    const head=node('section',null,'pt-unified-summary');
    const header=node('div',null,'pt-unified-heading');header.append(node('h2',label('رحلتك • الذهاب والعودة','Your round trip')),node('small',travelers()+' '+label('مسافر','travelers')+' · '+query.currency));head.append(header);
    const legs=node('div',null,'pt-unified-legs');legs.append(compactLeg(o.out,'out',o.pair?true:'reference'),compactLeg(o.ret,'ret',o.pair?true:'reference'));head.append(legs);
    const amount=node('div',null,'pt-unified-total');
    if(o.pair){amount.append(node('span',label('آخر إجمالي للرحلتين معًا من البحث','Latest combined search quote')),node('strong',money(o.pair.ret.price)));priceDetail(amount,o.pair.ret.price);}
    else if(o.reference!==null){amount.append(node('span',label('مجموع السعرين المرجعيين — ليس سعر حجز مؤكد','Reference total — not a confirmed combined booking fare')),node('strong',money(o.reference)));priceDetail(amount,o.reference);}
    head.append(amount);container.append(head);
    if(o.status==='loading')container.append(node('p',label('جارٍ تحديث عروض الحجز… يمكنك تصفح المواقع أدناه.','Updating booking offers… You can browse the sites below.'),'pt-live-note'));
    else if(o.status!=='ready'){
      const status=node('div',null,'pt-booking-nav');
      status.append(node('small',label('لم يصل سعر مشترك مطابق من مصدرنا بعد. تحقق من السعر والرحلتين لدى جهة الحجز.','No matching combined price from our source yet. Verify both flights and price with the booking site.'),'pt-live-note'));
      const alt=btn(label('عرض بدائل الرحلات','View flight alternatives'),()=>{cancel();split.offers=null;splitView='joint';paint();window.scrollTo(0,0);});alt.className='btn btn-ghost';status.append(alt);
      container.append(status);
    }
    renderBookingOffers(container,[o.out,o.ret],o.options,label('اختر جهة حجز الذهاب والعودة معًا','Choose a provider for the round trip'));
    container.append(node('small',label('تفتح جهة الحجز في علامة تبويب جديدة. يمكنك العودة هنا دون فقدان اختياراتك.','The booking site opens in a new tab; return here without losing your selection.'),'pt-live-note'));
  }
  function checked(selector){return [...document.querySelectorAll(selector+':checked')].map(e=>e.value);}
  function setupFlightFilters(flights,preserve=false){
    const selectedNames=preserve?checked('.fAirline'):[];
    const stops=preserve?checked('.fStops'):null,times=preserve?checked('.fTime'):null;
    const prior={};for(const id of ['priceRange','durRange']){const r=$(id);prior[id]=Number(r.value)<Number(r.max)?r.value:null;}
    $('priceRange').closest('details').hidden=false;
    if(airlineSearch)airlineSearch.value='';
    const names=[...new Set(flights.flatMap(f=>f.segments.map(s=>s.airline)).filter(Boolean))].sort();
    $('airlineFilters').replaceChildren();
    for(const name of names){const l=node('label',null,'filter-opt'),c=node('input');c.type='checkbox';c.className='fAirline';c.value=name;c.checked=selectedNames.includes(name);c.onchange=()=>{pairLimit=12;paint();};l.append(c,node('span',displayCarrier(name)));$('airlineFilters').append(l);}
    document.querySelectorAll('.fStops,.fTime').forEach(c=>{c.checked=!preserve||(c.classList.contains('fStops')?stops:times).includes(c.value);c.onchange=()=>{pairLimit=12;syncStopMode();paint();};});syncStopMode();
    $('fSameAirline').checked=false;$('fSameAirline').onchange=paint;
    for(const [id,max] of [['priceRange',Math.max(1,...flights.map(f=>Math.ceil(f.price)))],['durRange',Math.max(1,...flights.map(f=>Math.ceil((f.duration||0)/60)))]]){const r=$(id);r.min=0;r.max=max;r.step=1;r.value=preserve&&prior[id]!=null?Math.min(max,Number(prior[id])):max;r.oninput=paint;}
  }
  function syncSortTabs(){flightTabs.querySelectorAll('.sort-tab').forEach(b=>{const active=b.dataset.sort===sort;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
  flightTabs.prepend(flightTabs.querySelector('[data-sort="cheapest"]'));syncSortTabs();
  flightTabs.querySelectorAll('.sort-tab').forEach(b=>b.onclick=()=>{sort=b.dataset.sort;pairLimit=12;syncSortTabs();paint();});
  const stopMode=node('select',null,'pt-filter-select');stopMode.setAttribute('aria-label',label('نوع التوقفات','Stops preference'));
  for(const [v,t] of [['all',label('جميع الرحلات','All flights')],['direct',label('مباشرة فقط','Nonstop only')],['transit',label('ترانزيت فقط','Connections only')],['custom',label('تحديد مخصص','Custom selection')]]){const o=node('option',t);o.value=v;if(v==='custom')o.disabled=true;stopMode.append(o);}
  flightAside.querySelector('.fStops').closest('details').querySelector('summary').after(stopMode);
  function syncStopMode(){const v=checked('.fStops').sort().join(',');stopMode.value=v==='0,1,2'?'all':v==='0'?'direct':v==='1,2'?'transit':'custom';}
  stopMode.onchange=()=>{flightAside.querySelectorAll('.fStops').forEach(c=>c.checked=stopMode.value==='all'||(stopMode.value==='direct'?c.value==='0':c.value!=='0'));pairLimit=12;syncStopMode();paint();};
  const airlineSearch=node('input',null,'pt-filter-select');airlineSearch.type='search';airlineSearch.placeholder=label('ابحث باسم شركة الطيران','Search airline name');airlineSearch.setAttribute('aria-label',airlineSearch.placeholder);
  $('airlineFilters').before(airlineSearch);
  airlineSearch.oninput=()=>{const term=airlineSearch.value.trim().toLocaleLowerCase();$('airlineFilters').querySelectorAll('label').forEach(l=>{l.style.display=l.textContent.toLocaleLowerCase().includes(term)?'':'none';});};
  $('langSel')?.addEventListener('change',()=>{airlineSearch.placeholder=label('ابحث باسم شركة الطيران','Search airline name');airlineSearch.setAttribute('aria-label',airlineSearch.placeholder);stopMode.setAttribute('aria-label',label('نوع التوقفات','Stops preference'));['all','direct','transit','custom'].forEach((v,i)=>{const o=stopMode.querySelector('option[value="'+v+'"]');o.textContent=[label('جميع الرحلات','All flights'),label('مباشرة فقط','Nonstop only'),label('ترانزيت فقط','Connections only'),label('تحديد مخصص','Custom selection')][i];});});
  const arabicAirlines={'Air Arabia':'العربية للطيران','Air Arabia Abu Dhabi':'العربية للطيران أبوظبي','EgyptAir':'مصر للطيران','Egypt Air':'مصر للطيران','EGYPTAIR':'مصر للطيران','Etihad Airways':'الاتحاد للطيران','Emirates':'طيران الإمارات','Qatar Airways':'الخطوط القطرية','flydubai':'فلاي دبي','Saudia':'الخطوط السعودية','Jazeera Airways':'طيران الجزيرة','Turkish Airlines':'الخطوط التركية','Royal Jordanian':'الملكية الأردنية','Air India':'طيران الهند'};
  const displayCarrier=name=>currentLang==='ar'&&arabicAirlines[name]?arabicAirlines[name]+' · '+name:name;
  function durationText(m){return m==null?'':Math.floor(m/60)+label(' س ','h ')+(m%60)+label(' د','m');}
  function airportInfo(code){
    for(const country of COUNTRIES){const airport=country.airports?.find(a=>a.code===code);if(airport)return {country,airport};}
    return null;
  }
  function cityName(code){const a=airportInfo(code)?.airport;return (currentLang==='ar'?a?.city_ar:a?.city_en)||code;}
  function shortDate(at){const d=at.slice(0,10);try{return new Date(d+'T12:00:00').toLocaleDateString(currentLang,{day:'numeric',month:'short'});}catch{return d;}}
  function timeText(at){return at.slice(11,16)||at;}
  function legSummary(f,kind){
    const wrap=node('div',null,'pt-leg-summary'),air=node('div',null,'pt-leg-air'),info=node('div');
    const names=[...new Set(f.segments.map(s=>s.airline).filter(Boolean))];
    const logo=f.segments[0].logo;
    if(typeof logo==='string'&&/^https:\/\/www\.gstatic\.com\/flights\/airline_logos\/[0-9]+px\/[A-Za-z0-9_-]+\.png$/.test(logo)){const img=node('img');img.src=logo;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();air.append(img);}
    info.append(node('b',names.map(displayCarrier).join(' / ')||label('شركة الطيران غير محددة','Airline not specified')),node('small',f.segments.map(s=>s.number).filter(Boolean).join(' · ')));air.append(info);wrap.append(air);
    const timeline=node('div',null,'pt-leg-time'),a=f.segments[0],b=f.segments.at(-1);
    function point(code,at){const c=node('div',null,'pt-leg-city');c.append(node('b',timeText(at)),node('span',cityName(code)+' ('+code+')'),node('small',shortDate(at)));return c;}
    const mid=node('div',null,'pt-leg-middle');mid.append(node('span',durationText(f.duration)),node('div',null,'pt-leg-line'),node('span',f.segments.length===1?label('مباشرة','Nonstop'):label('توقفات: ','Stops: ')+(f.segments.length-1)));
    timeline.append(point(a.from,a.depart),mid,point(b.to,b.arrive));wrap.append(timeline);
    const details=node('details',null,'pt-flight-details');details.append(node('summary',label('تفاصيل الرحلة','Flight details')));
    for(const s of f.segments){details.append(node('div',[s.airline,s.number,s.from+' → '+s.to,s.depart+' → '+s.arrive].filter(Boolean).join(' · ')));}
    wrap.append(details);
    if(kind){
      const fare=node('div',null,'pt-fare-leg');
      fare.append(node('span',kind==='out'?label('سعر الذهاب','Outbound fare'):label('سعر العودة','Return fare')));
      if(!query.return_date||bookingMode==='split'){const values=node('div');values.append(node('strong',money(f.price)));priceDetail(values,f.price);fare.append(values);}
      else {
        const key=outbound?.departure_token+'|'+(chosenReturn||first)?.booking_token;
        const q=independent?.selection===key&&independent?.status==='done'?independent:null;
        const separate=kind==='out'&&f===outbound?q?.outPrice:kind==='ret'&&f===(chosenReturn||first)?q?.retPrice:null;
        fare.append(node('strong',separate==null?label('ضمن الإجمالي','Included in total'):money(separate)+' '+label('(مستقل)','(one-way)')));
      }
      wrap.append(fare);
    }
    return wrap;
  }
  function backOutbound(){
    cancel();outbound=first=chosenReturn=null;returnData=null;filterData=null;
    if(outboundData){data=outboundData;stage=data.stage;paint();}else request({});
  }
  function backReturn(){
    cancel();first=null;filterData=null;
    if(returnData){data=returnData;stage='return';paint();}else if(outbound)request({departure_token:outbound.departure_token});
  }
  let independent=null, independentBusy=false;
  const legKey=PrimeTravelRank.itineraryKey;
  async function checkIndependent(out,ret){
    if(independentBusy||!query||!ret)return;
    const marker=generation, selection=out.departure_token+'|'+ret.booking_token;independentBusy=true;
    independent={selection,status:'loading'};paint();
    try{
      const separate=async(f,origin,destination,departure_date)=>{
        const q={...query,origin,destination,departure_date,return_date:''};
        const response=await fetch('/api/live-flights?'+new URLSearchParams(q));const j=await response.json();
        if(!response.ok||j.stage!=='one-way'||j.currency!==q.currency)return null;
        const match=j.flights?.find(x=>legKey(x)===legKey(f));
        return Number.isFinite(match?.price)&&match.price>0?match.price:null;
      };
      const outPrice=await separate(out,query.origin,query.destination,query.departure_date);
      if(marker!==generation)return;
      const retPrice=await separate(ret,query.destination,query.origin,query.return_date);
      if(marker===generation)independent={selection,status:'done',outPrice,retPrice};
    }catch{if(marker===generation)independent={selection,status:'done',outPrice:null,retPrice:null};}
    finally{independentBusy=false;if(query&&stage!=='idle')paint();}
  }
  function pairCard(out,ret,opts={}){
    const round=!!query.return_date, card=node('article',null,'pt-pair'+(!round?' pt-one-way':opts.outbound?' pt-outbound-only':opts.returns?' pt-return-stage':''));
    const left=node('div',null,'pt-pair-leg'),lt=node('div',label('الذهاب','Outbound'),'pt-panel-title');
    left.append(lt,legSummary(out,'out'));card.append(left);
    if(opts.back||opts.complete){
      left.append(btn(label('تغيير رحلة الذهاب','Change outbound flight'),backOutbound));
      if(opts.returns&&outboundData?.flights?.length>1){
        const alternatives=node('details',null,'pt-outbound-alts');
        alternatives.append(node('summary',label('عرض رحلات الذهاب الأخرى','Other outbound flights')));
        for(const f of outboundData.flights){
          if(f===out)continue;
          const alternative=btn(displayCarrier(f.segments[0].airline)+' · '+timeText(f.segments[0].depart)+' · '+money(f.price)+' '+label('ذهاب وعودة من','round trip from'),()=>{outbound=f;first=chosenReturn=null;returnData=null;independent=null;request({departure_token:f.departure_token});});
          alternative.className='btn btn-ghost';alternatives.append(alternative);
        }
        left.append(alternatives);
      }
    }
    if(round&&!opts.outbound){
      const right=node('div',null,'pt-pair-leg');right.append(node('div',label('العودة','Return'),'pt-panel-title'));
      if(opts.returns){
        right.append(node('small',label('اختر العودة المناسبة؛ يتحدث الإجمالي حسب اختيارك.','Choose a return; the total updates with your selection.'),'pt-live-note'));
        const choices=node('div',null,'pt-pair-leg');
        for(const f of opts.returns){
          const item=node('div',null,'pt-return-option'+(f===chosenReturn?' selected':''));
          const row=node('label',null,'pt-return-summary'),radio=node('input');
          radio.type='radio';radio.name='pt-return-choice';radio.checked=f===chosenReturn;
          radio.setAttribute('aria-label',label('اختيار العودة ','Select return ')+timeText(f.segments[0].depart)+' '+f.segments[0].airline);
          radio.onchange=()=>{chosenReturn=f;paint();};
          row.append(radio,node('span',label('إجمالي الذهاب والعودة مع هذا الاختيار','Total with this return')),node('strong',money(f.price)),node('small',perPerson(f.price),'pt-live-note'));
          item.append(row,legSummary(f,'ret'));item.onclick=e=>{if(!e.target.closest('details')&&e.target!==radio){chosenReturn=f;paint();}};choices.append(item);
        }
        if(!opts.returns.length)right.append(node('p',label('لا توجد رحلة عودة مطابقة للفلاتر.','No return flights match your filters.'),'pt-live-note'));
        right.append(choices);
      }else if(ret){right.append(legSummary(ret,'ret'));if(opts.complete)right.append(btn(label('تغيير العودة','Change return'),backReturn));}
      else right.append(node('div',opts.waiting?label('جارٍ تحميل رحلات العودة…','Loading matching returns…'):label('تظهر الرحلات المتوافقة بعد اختيار الذهاب','Select outbound to view matching returns'),'pt-return-placeholder'));
      card.append(right);
    }
    const price=node('div',null,'pt-pair-price');
    const travelers=+query.adults + +query.children + +query.infants;
    const scope=label('لـ '+travelers+' مسافر • '+query.currency,'For '+travelers+' traveler(s) • '+query.currency);
    if(round){
      price.append(node('p',label('المصدر يعرض تذكرة مشتركة ولا يفصل قيمة كل اتجاه.','The provider does not split this round-trip fare by direction.'),'pt-fare-explain'));
    }
    if(opts.complete){
      priceDetail(price,(ret||out).price);price.append(node('strong',money((ret||out).price)),node('small',label('آخر إجمالي من البحث','Last search total'),'pt-live-note'),node('small',scope,'pt-live-note'),node('small',label('السعر المحدّث ظاهر بجوار كل جهة حجز أدناه','Updated quotes are listed by booking provider below'),'pt-live-note'));
    }else if((opts.returns&&!ret)||opts.waiting){
      price.append(node('small',label('اختر رحلة العودة لمعرفة إجمالي الرحلتين','Choose a return to see the round-trip price'),'pt-live-note'));
    }else{
      const value=ret?ret.price:out.price;
      priceDetail(price,value);price.append(node('strong',money(value)),node('small',round&&!ret?label('ابتداءً من — تذكرة ذهاب وعودة','Round-trip fare from'):label(round?'إجمالي الذهاب والعودة من المصدر':'سعر الذهاب من المصدر',round?'Provider round-trip quote':'Provider one-way quote'),'pt-live-note'),node('small',scope,'pt-live-note'));
    }
    if(!opts.complete){
      let action;
      if(opts.returns){action=btn(label('مقارنة جهات الحجز','Compare booking providers'),()=>{if(chosenReturn){first=chosenReturn;request({booking_token:first.booking_token});}});action.disabled=!chosenReturn;}
      else if(opts.outbound){action=btn(label('عرض رحلات العودة المتاحة','View available returns'),()=>{outbound=out;first=chosenReturn=null;returnData=null;independent=null;request({departure_token:out.departure_token});});}
      else if(!round){action=btn(label('مقارنة جهات الحجز','Compare booking providers'),()=>{first=out;request({booking_token:out.booking_token});});}
      if(action)price.append(action);
    }
    card.append(price);return card;
  }
  function openAction(a,partner,price){
    if(a?.kind!=='selected_offer_redirect')return;
    let u;try{u=new URL(a.url);}catch{return;}
    if(u.protocol!=='https:'||u.hostname!=='www.google.com'||u.port||u.username||u.password||u.pathname!=='/travel/clk/f')return;
    if(!a.post_data&&!u.search)return;
    trackClick(partner,price,'agent');
    if(!a.post_data){window.open(u.href,'_blank','noopener,noreferrer');return;}
    const f=node('form');f.method='POST';f.action=u.href;f.target='_blank';f.rel='noopener noreferrer';
    for(const [k,v] of new URLSearchParams(a.post_data)){const input=node('input');input.type='hidden';input.name=k;input.value=v;f.append(input);}
    document.body.append(f);f.submit();f.remove();
  }
  async function request(extra){
    cancel();const id=generation;abort=new AbortController();sourceError='';stage='loading';data=null;paint();
    try{
      const response=await fetch('/api/live-flights?'+new URLSearchParams({...query,...extra}),{signal:abort.signal});
      const json=await response.json();
      if(id!==generation)return;
      if(!response.ok){sourceError=json.error;stage=json.error==='quota_paused'?'quota': ['preview_disabled','provider_not_configured'].includes(json.error)?'disabled':'error';paint();return;}
      if(json.currency!==query.currency){stage='error';paint();return;}
      data=json;stage=json.stage;if(stage==='outbound'||stage==='one-way')outboundData=json;
      if(stage==='return'){returnData=json;chosenReturn=json.flights?.slice().sort((a,b)=>a.price-b.price)[0]||null;}paint();
    }catch(e){if(id===generation){stage='error';paint();}}
  }
  function search(){
    if(tripType==='multi'){showToast(w(26));return;}
    if(fromIdx===null||toIdx===null){showToast(w(14));return;}
    const a=selAirport(fromIdx,fromApIdx),b=selAirport(toIdx,toApIdx),dep=$('depDate').value,ret=tripType==='one'?'':$('retDate').value;
    const total=paxState.adults+paxState.children+paxState.infants;
    if(!a||!b||a.code===b.code||!dep||dep<$('depDate').min||(tripType!=='one'&&(!ret||ret<dep))||total>9||paxState.adults<1||paxState.infants>paxState.adults){showToast(w(14));return;}
    query={origin:a.code,destination:b.code,departure_date:dep,return_date:ret,adults:String(paxState.adults),children:String(paxState.children),infants:String(paxState.infants),cabin:['1','3','4'][$('classSel').selectedIndex]||'1',currency:currentCurrency,lang:currentLang};
    startSearch(query);
  }
  function startSearch(next){
    sharedCtrl?.abort();exactCtrl?.abort();sharedPreview=null;exactQuote=null;sharedExpanded=false;splitView='list';pairLimit=12;builderDirection='out';query={...next,bags:String(Math.min(+next.bags||0,+next.adults + +next.children))};syncBags();bookingMode=query.return_date?'split':'shared';split=null;independent=null;outbound=first=chosenReturn=null;outboundData=returnData=null;sort=PrimeTravelRank.DEFAULT_SORT;filterData=null;syncSortTabs();
    const city=x=>cityName(x)+' ('+x+')';
    $('resRoute').textContent=city(query.origin)+(query.return_date?' ⇄ ':' → ')+city(query.destination);
    $('resMeta').textContent=[query.departure_date,query.return_date].filter(Boolean).join(' · ');
    $('homePage').classList.add('hidden');$('resultsPage').classList.add('open');renderSearchBar();window.scrollTo(0,0);if(bookingMode==='split')loadSplit();else request({});
  }
  function renderSearchBar(){
    searchBar.replaceChildren();
    const field=(title,el)=>{const l=node('label',title,'pt-field');l.append(el);searchBar.append(l);return el;};
    const select=(options,value)=>{const s=node('select');for(const [v,t] of options){const o=node('option',t);o.value=v;s.append(o);}s.value=value;return s;};
    const mode=field(label('نوع الرحلة','Trip type'),select([['round',label('ذهاب وعودة','Round trip')],['one',label('ذهاب فقط','One way')]],query.return_date?'round':'one'));
    const routes=COUNTRIES.flatMap(c=>(c.airports||[]).map(a=>[a.code,((currentLang==='ar'?a.city_ar:a.city_en)||a.code)+' ('+a.code+')']));
    function airportPicker(id,value){
      const holder=node('div',null,'pt-result-airport'),input=node('input'),list=node('datalist');list.id=id;
      input.setAttribute('list',id);input.autocomplete='off';input.value=routes.find(r=>r[0]===value)?.[1]||value;
      for(const [code,name] of routes){const o=node('option');o.value=name;o.label=code;list.append(o);}
      holder.append(input,list);return {holder,input,code:()=>routes.find(([c,n])=>n===input.value||c.toLowerCase()===input.value.trim().toLowerCase())?.[0]||''};
    }
    const from=airportPicker('pt-from-places',query.origin),to=airportPicker('pt-to-places',query.destination);
    field(label('من','From'),from.holder);field(label('إلى','To'),to.holder);
    const date=(value,min)=>{const d=node('input');d.type='date';d.value=value;d.min=min;return d;};
    const dep=field(label('المغادرة','Departure'),date(query.departure_date,$('depDate').min)),ret=field(label('العودة','Return'),date(query.return_date,query.departure_date));
    function syncDates(){ret.disabled=mode.value==='one';ret.min=dep.value;if(ret.value&&ret.value<dep.value)ret.value='';}mode.onchange=syncDates;dep.onchange=syncDates;syncDates();
    const paxField=node('div',null,'pt-field');paxField.append(node('span',label('المسافرون','Travelers')));
    const pax=node('details',null,'pt-pax-details'),summary=node('summary',null,'pt-pax-summary'),panel=node('div',null,'pt-pax-panel'),paxInputs={};
    for(const [k,title,min] of [['adults',label('بالغون','Adults'),1],['children',label('أطفال','Children'),0],['infants',label('رضّع','Infants'),0]]){
      const l=node('label',title),i=node('input');i.type='number';i.min=min;i.max=9;i.step=1;i.value=query[k];i.oninput=updatePax;l.append(i);panel.append(l);paxInputs[k]=i;
    }
    function updatePax(){const n=Object.values(paxInputs).reduce((sum,i)=>sum+Number(i.value||0),0);summary.textContent=n+' '+label('مسافر','travelers');}
    updatePax();panel.append(btn(label('تم','Done'),()=>{pax.open=false;}));pax.append(summary,panel);paxField.append(pax);searchBar.append(paxField);
    const cabin=field(label('الدرجة','Cabin'),select([['1',label('اقتصادية','Economy')],['2',label('اقتصادية مميزة','Premium economy')],['3',label('أعمال','Business')],['4',label('أولى','First')]],query.cabin));
    const submit=node('button',label('بحث','Search'),'btn btn-primary');submit.type='submit';searchBar.append(submit);
    searchBar.onsubmit=e=>{
      e.preventDefault();
      const adults=paxInputs.adults.value,children=paxInputs.children.value,infants=paxInputs.infants.value;
      if(!from.code()||!to.code()||from.code()===to.code()||!dep.value||dep.value<dep.min||(mode.value==='round'&&(!ret.value||ret.value<dep.value))||![adults,children,infants].every(v=>/^[0-9]$/.test(v))||+adults<1||+infants>+adults||+adults + +children + +infants>9){showToast(w(14));return;}
      const next={...query,origin:from.code(),destination:to.code(),departure_date:dep.value,return_date:mode.value==='one'?'':ret.value,adults,children,infants,cabin:cabin.value,currency:currentCurrency,lang:currentLang};
      startSearch(next);
    };
  }
  const originalHome=goHome;goHome=()=>{cancel();sharedCtrl?.abort();exactCtrl?.abort();originalHome();};
  goResults=search;renderFlightLists=paint;
  $('searchBtn').onclick=search;['backHome','btnHomeFromResults','btnHomeFromTrip','logoMark'].forEach(id=>{if($(id))$(id).onclick=goHome;});

  let hotelQuery=null,hotelData=null,hotelState='idle',hotelSeq=0,hotelAbort=null;
  const hroot=$('hotelResultsList'), hotelWrap=$('hotelResultsWrap');
  document.querySelectorAll('.hAmenity').forEach(c=>{c.disabled=true;c.closest('label').hidden=true;});
  document.querySelector('.hAmenity')?.closest('.filter-group')?.setAttribute('hidden','');
  // Star categories are not consistently returned; price and rating sorting are available.
  document.querySelectorAll('.hStars').forEach(c=>{c.disabled=true;c.closest('label').hidden=true;});
  document.querySelector('.hStars')?.closest('.filter-group')?.setAttribute('hidden','');
  $('hotelPriceRange').oninput=()=>paintHotel();
  hroot.classList.add('pt-live-root');
  function paintHotel(){
    hroot.replaceChildren();
    const disclaimer=$('hotelResultsDisclaimer');disclaimer.removeAttribute('data-i18n');
    disclaimer.textContent=label('أسعار مرجعية من مصدر البحث؛ السعر النهائي والتوافر والضرائب لدى جهة الحجز.','Reference quotes from the search provider; final price, availability and taxes are confirmed by the booking site.');
    $('hotelResultsCount').textContent=hotelData?hotelData.properties.length+label(' نتيجة من المصدر',' provider results'):'';
    if(hotelState==='loading'){hroot.append(node('p',w(1),'pt-live-status'));return;}
    if(hotelState==='multi')hroot.append(node('p',label('الأسعار الحية تدعم غرفة واحدة حاليًا. ابحث لدى الشريك لعدة غرف.','Live quotes currently support one room. Search with partners for multiple rooms.'),'pt-live-status'));
    else if(hotelState==='quota')hroot.append(node('p',label('خدمة البحث مشغولة مؤقتًا. حاول لاحقًا.','Search is temporarily busy. Please try later.'),'pt-live-status'));
    else if(hotelState==='disabled')hroot.append(node('p',w(3),'pt-live-status'));
    else if(!hotelData?.properties?.length)hroot.append(node('p',w(2),'pt-live-status'));
    if(hotelData?.properties?.length){
      hroot.append(node('small',hotelData.source+' · '+new Date(hotelData.retrievedAt).toLocaleString(),'pt-live-note'));
      $('hotelPriceVal').textContent=label('حتى ','Up to ')+new Intl.NumberFormat(currentLang,{style:'currency',currency:hotelData.currency}).format(Number($('hotelPriceRange').value));
      const sorted=hotelData.properties.filter(h=>h.nightly<=Number($('hotelPriceRange').value)).sort((a,b)=>currentHotelSort==='rating'?(b.rating??-1)-(a.rating??-1):a.nightly-b.nightly);
      $('hotelResultsCount').textContent=sorted.length+label(' نتيجة من المصدر',' provider results');
      if(!sorted.length)hroot.append(node('p',label('لا توجد فنادق ضمن نطاق السعر المحدد.','No hotels in the selected price range.'),'pt-live-status'));
      for(const h of sorted){
        const card=node('article',null,'hotel-card'),info=node('div',null,'hotel-info'),price=node('div',null,'hotel-price-box');
        const value=new Intl.NumberFormat(currentLang==='ur'?'ur-PK':currentLang,{style:'currency',currency:hotelData.currency}).format(h.nightly);
        info.append(node('b',h.name));price.append(node('strong',value),node('span',label('لليلة','per night')));
        const format=v=>new Intl.NumberFormat(currentLang==='ur'?'ur-PK':currentLang,{style:'currency',currency:hotelData.currency}).format(v);
        const total=h.totalAfterTax??h.total;
        if(Number.isFinite(total)&&total>0)price.append(node('small',(h.totalAfterTax!=null?label('إجمالي الإقامة شامل الضرائب والرسوم حسب المصدر: ','Stay total incl. taxes and fees per provider: '):label('إجمالي الإقامة من المصدر: ','Stay total from provider: '))+format(total),'pt-live-note'));
        if(h.rating!=null)info.append(node('small',label('التقييم من المصدر: ','Provider rating: ')+h.rating,'pt-live-note'));
        if(h.hotelClass)info.append(node('small',h.hotelClass,'pt-live-note'));
        if(h.website){const a=node('a',label('زيارة الموقع — تحقق من السعر والتوافر','Visit website — verify price and availability'),'btn btn-ghost');a.href=h.website;a.addEventListener('click',()=>trackClick(h.name,h.nightly,'hotel'));a.target='_blank';a.rel='noopener noreferrer';price.append(a);}
        card.append(info,price);hroot.append(card);
      }
    }
    appendPending(hroot,'hotel');
  }
  async function hotelSearch(){
    const raw=$('hotelDest').value, dest=raw===''?null:HOTEL_CITIES[Number(raw)],checkin=$('hotelCheckin').value,checkout=$('hotelCheckout').value,occ=getHotelOccupancy();
    if(!dest||!checkin||!checkout||checkin<$('hotelCheckin').min||checkout<=checkin){showToast(label('اختر الوجهة والتواريخ الصحيحة','Choose a destination and valid dates'));return;}
    hotelAbort?.abort();hotelAbort=new AbortController();const seq=++hotelSeq;
    hotelQuery={city:dest.cityEn+(dest.countryEn?' '+dest.countryEn:''),cityName:dest.cityEn,checkin,checkout,adults:String(occ.adults),rooms:String(occ.rooms),currency:currentCurrency,lang:currentLang};
    hotelData=null;hotelState=occ.rooms===1?'loading':'multi';hotelWrap.style.display='block';paintHotel();hotelWrap.scrollIntoView({behavior:'smooth'});
    if(occ.rooms!==1)return;
    try{
      const response=await fetch('/api/live-hotels?'+new URLSearchParams(hotelQuery),{signal:hotelAbort.signal});const result=await response.json();if(seq!==hotelSeq)return;
      if(!response.ok){hotelState=result.error==='quota_paused'?'quota':['preview_disabled','provider_not_configured'].includes(result.error)?'disabled':'error';}
      else if(result.currency===hotelQuery.currency&&Array.isArray(result.properties)){hotelData=result;hotelState='ready';const r=$('hotelPriceRange');r.min=0;r.step=1;r.max=Math.max(1,...result.properties.map(h=>Math.ceil(h.nightly)));r.value=r.max;}else hotelState='error';
    }catch{if(seq!==hotelSeq)return;hotelState='error';}
    paintHotel();
  }
  $('hotelSearchBtn').onclick=hotelSearch;runHotelSearch=hotelSearch;renderHotelResults=paintHotel;
  const oldDeals=buildDeals;buildDeals=()=>{oldDeals();document.querySelectorAll('#dealsTrack .prices').forEach(el=>el.textContent=label('تحقق من السعر','Check price'));document.querySelectorAll('#dealsTrack .deal-badge').forEach(el=>el.remove());};
  const oldTicker=buildTicker;buildTicker=()=>{oldTicker();document.querySelectorAll('#tickerTrack .price').forEach(el=>el.textContent=label('تحقق من السعر','Check price'));};
  const accurateCopy={
    ar:['ابحث عن رحلات الطيران والفنادق وقارن الأسعار المتاحة لدى جهات الحجز.','خدمات الأعمال والمناسبات — قريبًا'],
    en:['Search flights and hotels and compare available booking prices.','Business and event services — coming soon'],
    fr:['Recherchez des vols et hôtels et comparez les tarifs disponibles.','Services aux entreprises et événements — bientôt'],
    tr:['Uçuş ve otel arayın, mevcut rezervasyon fiyatlarını karşılaştırın.','İş ve etkinlik hizmetleri — yakında'],
    ur:['پروازیں اور ہوٹل تلاش کریں اور دستیاب قیمتوں کا موازنہ کریں۔','کاروباری اور تقریبات کی خدمات — جلد دستیاب']
  };
  if(typeof I18N==='object'){
    for(const [lang,copy] of Object.entries(accurateCopy)){if(I18N[lang]){I18N[lang].hero_p=copy[0];I18N[lang].corp_sub=copy[1];}}
    for(const [key,copy] of [['hero_p',label(accurateCopy.ar[0],accurateCopy.en[0])],['corp_sub',label(accurateCopy.ar[1],accurateCopy.en[1])]])document.querySelectorAll('[data-i18n="'+key+'"]').forEach(el=>el.textContent=copy);
  }
  buildDeals();buildTicker();
  openCorpModal=()=>showToast(label('هذه الخدمة غير مفعلة في الاختبار','Not enabled in this preview'));
  document.querySelectorAll('.corp-card').forEach(c=>c.onclick=()=>openCorpModal());
  if(!IS_PUBLIC_SITE){openAdminApp=()=>showToast(w(25));$('adminApp')?.classList.remove('open');openAuthModal=()=>showToast(w(25));}
  document.querySelectorAll('#resultsPage .results-quicknav .rqn-btn:not(:first-child)').forEach(b=>b.onclick=()=>{goHome();showToast(label('استخدم بحث الفنادق أو الطيران','Use the hotel or flight search'));});
})();
