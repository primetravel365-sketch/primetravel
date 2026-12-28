/* PrimeTravel365 V2 preview — actual provider data only, no direct ticket sale. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const words={
    ar:['نسخة تجريبية — مقارنة الطيران فقط','جارٍ البحث عن الأسعار…','لا تتوفر نتائج مؤكدة حاليًا. حاول مجددًا.','خدمة الأسعار التجريبية غير مفعّلة بعد.','اختر رحلة الذهاب','اختر رحلة العودة','عرض خيارات الحجز','خيارات الحجز من المصدر','السعر الإجمالي للمسافرين','إجمالي ذهاب وعودة (قبل اختيار رحلة العودة)','الانتقال إلى جهة الحجز','لا يتوفر رابط مؤكّد لهذا العرض','تغيير رحلة الذهاب','الأسعار قابلة للتغيير لدى المزود. لا يتم الحجز أو الدفع داخل PrimeTravel365.','اختر مطارين مختلفين وتواريخ صحيحة. الحد الأقصى تسعة مسافرين.','الفنادق والخدمات الأخرى قيد التطوير','قارن دون حجز مباشر','ظهرت النتائج من SerpApi / Google Flights','لا توجد خيارات قابلة للعرض','السعر','الأسرع','مباشرة فقط','دقيقة','افحص السعر لدى الشريك','لا تتوفر أسعار مؤكدة للعروض الآن','الحسابات والإدارة غير مفعلة في النسخة التجريبية','لا يدعم هذا الإصدار البحث متعدد المدن.'],
    en:['Preview — flight comparison only','Searching for fares…','No verified results available. Please try again.','Preview pricing service is not enabled yet.','Select outbound flight','Select return flight','View booking options','Provider booking options','Total for all travelers','Round-trip total before selecting return','Continue to booking provider','No verified link for this offer','Change outbound flight','Prices may change at the provider. No booking or payment on PrimeTravel365.','Choose different airports and valid dates. Maximum nine travelers.','Hotels and other services are under development','Compare without booking directly','Results from SerpApi / Google Flights','No displayable options','Price','Fastest','Nonstop only','min','Check price with partner','No verified featured fares right now','Accounts and admin are disabled in preview','Multi-city is not supported in this preview.'],
    fr:['Version test — comparaison des vols','Recherche des tarifs…','Aucun résultat confirmé. Réessayez.','Service de tarifs non activé.','Choisir le vol aller','Choisir le vol retour','Voir les options de réservation','Options des prestataires','Total pour tous les voyageurs','Total aller-retour avant sélection du retour','Continuer vers le prestataire','Aucun lien vérifié','Modifier le vol aller','Tarifs modifiables chez le prestataire. Aucun paiement sur PrimeTravel365.','Choisissez des aéroports différents, des dates valides et neuf voyageurs maximum.','Hôtels et autres services en développement','Comparer sans réserver directement','Résultats de SerpApi / Google Flights','Aucune option affichable','Prix','Le plus rapide','Sans escale','min','Vérifier auprès du partenaire','Aucun tarif vedette confirmé','Comptes et administration désactivés','Multi-destinations non disponible.'],
    tr:['Önizleme — uçuş karşılaştırma','Fiyatlar aranıyor…','Doğrulanmış sonuç yok. Tekrar deneyin.','Fiyat hizmeti henüz etkin değil.','Gidiş uçuşunu seçin','Dönüş uçuşunu seçin','Rezervasyon seçenekleri','Sağlayıcı seçenekleri','Tüm yolcular için toplam','Dönüş seçilmeden gidiş-dönüş toplamı','Rezervasyon sağlayıcısına git','Doğrulanmış bağlantı yok','Gidişi değiştir','Fiyatlar değişebilir. PrimeTravel365 ödeme veya rezervasyon almaz.','Farklı havaalanları, geçerli tarihler ve en fazla dokuz yolcu seçin.','Oteller ve diğer hizmetler geliştiriliyor','Doğrudan rezervasyonsuz karşılaştırma','SerpApi / Google Flights sonuçları','Gösterilebilir seçenek yok','Fiyat','En hızlı','Sadece aktarmasız','dk','Sağlayıcıdan fiyatı kontrol edin','Doğrulanmış kampanya yok','Hesap ve yönetim devre dışı','Çok şehirli arama desteklenmiyor.'],
    ur:['آزمائشی ورژن — صرف پروازوں کا موازنہ','قیمتیں تلاش ہو رہی ہیں…','تصدیق شدہ نتائج نہیں ملے۔ دوبارہ کوشش کریں۔','قیمتوں کی سروس ابھی فعال نہیں۔','روانگی کی پرواز منتخب کریں','واپسی کی پرواز منتخب کریں','بکنگ کے اختیارات','فراہم کنندہ کے اختیارات','تمام مسافروں کی کل قیمت','واپسی منتخب کرنے سے پہلے دو طرفہ قیمت','بکنگ فراہم کنندہ پر جائیں','تصدیق شدہ لنک موجود نہیں','روانگی تبدیل کریں','قیمت بدل سکتی ہے۔ PrimeTravel365 پر بکنگ یا ادائیگی نہیں ہوتی۔','مختلف ہوائی اڈے، درست تاریخیں اور زیادہ سے زیادہ نو مسافر منتخب کریں۔','ہوٹل اور دیگر خدمات زیرِ ترقی ہیں','براہ راست بکنگ کے بغیر موازنہ','SerpApi / Google Flights کے نتائج','کوئی قابلِ نمایش اختیار نہیں','قیمت','تیز ترین','صرف براہ راست','منٹ','پارٹنر سے قیمت معلوم کریں','تصدیق شدہ پیشکش نہیں','اکاؤنٹس اور انتظامیہ غیر فعال','متعدد شہر کی تلاش دستیاب نہیں۔']
  };
  // Referral labels distinguish an actual provider action from an affiliate conversion claim.
  const referralWords={
    ar:['إحالة إلى العرض المختار','رابط من مصدر الأسعار • العمولة غير مؤكدة','لا توجد إحالات مباشرة لهذا العرض حاليًا','عروض بدون رابط حجز','إظهار الأسعار المرجعية','إخفاء الأسعار المرجعية'],
    en:['Continue to selected offer','Provider redirect • affiliate attribution unverified','No direct referrals available for this selection','Offers without a booking link','Show reference quotes','Hide reference quotes'],
    fr:['Accéder à l’offre sélectionnée','Lien du fournisseur • attribution non vérifiée','Aucun lien direct pour cette sélection','Offres sans lien de réservation','Afficher les prix indicatifs','Masquer les prix indicatifs'],
    tr:['Seçilen teklife git','Sağlayıcı bağlantısı • satış ortaklığı doğrulanmadı','Bu seçim için doğrudan bağlantı yok','Rezervasyon bağlantısı olmayan teklifler','Referans fiyatları göster','Referans fiyatları gizle'],
    ur:['منتخب پیشکش پر جائیں','فراہم کنندہ کا لنک • کمیشن کی تصدیق نہیں','اس انتخاب کے لیے براہ راست لنک نہیں','بکنگ لنک کے بغیر پیشکشیں','حوالہ جاتی قیمتیں دکھائیں','حوالہ جاتی قیمتیں چھپائیں']
  };
  const pendingWords={
    ar:{title:'إحالات إضافية — قيد المتابعة',manual:'زيارة موقع الشريك (بحث يدوي)',intro:'هذه مواقع للمقارنة الإضافية؛ لم يثبت توفر العرض المختار أو حفظ تفاصيل البحث. لا أسعار مؤكدة ولا عمولة مضمونة.',awin:'البرنامج مقبول؛ رابط العرض المباشر قيد التأكيد',verify:'الرابط المباشر وتتبع العمولة قيد التحقق',pending:'في انتظار موافقة الشريك على الإحالة المباشرة',paused:'حملة العمولة غير مفعّلة أو قيد إعادة التأكيد',noDeep:'الإحالة المباشرة غير مدعومة حاليًا؛ طلب الموافقة قائم',hotel:'أسعار الفنادق الحية غير متاحة في النسخة التجريبية.',noQuote:'لا يوجد سعر مؤكد لهذا العرض'},
    en:{title:'Additional referrals — pending review',manual:'Visit partner (manual search)',intro:'These are additional comparison sites; selected-offer availability and search details are not verified. No confirmed price or guaranteed commission.',awin:'Affiliate program approved; direct offer link pending',verify:'Direct link and attribution under review',pending:'Awaiting partner approval for direct referral',paused:'Affiliate campaign paused or pending reconfirmation',noDeep:'Deep linking currently unsupported; approval requested',hotel:'Live hotel prices are unavailable in this preview.',noQuote:'No verified quote for this offer'},
    fr:{title:'Autres partenaires — en attente',manual:'Visiter le partenaire (recherche manuelle)',intro:'Disponibilité et détails de recherche non vérifiés. Aucun prix ni commission garantis.',awin:'Programme approuvé; lien direct à confirmer',verify:'Lien direct et attribution à vérifier',pending:'Approbation du partenaire en attente',paused:'Campagne suspendue ou à reconfirmer',noDeep:'Lien profond non pris en charge; autorisation demandée',hotel:'Tarifs hôteliers en direct indisponibles.',noQuote:'Aucun tarif vérifié'},
    tr:{title:'Diğer yönlendirmeler — incelemede',manual:'Ortağı ziyaret et (manuel arama)',intro:'Seçilen teklif ve arama bilgileri doğrulanmadı. Fiyat veya komisyon garantisi yok.',awin:'Ortaklık onaylı; doğrudan bağlantı bekleniyor',verify:'Doğrudan bağlantı ve atıf inceleniyor',pending:'Doğrudan yönlendirme onayı bekleniyor',paused:'Kampanya askıda veya yeniden doğrulanacak',noDeep:'Derin bağlantı desteklenmiyor; onay istendi',hotel:'Canlı otel fiyatları mevcut değil.',noQuote:'Doğrulanmış fiyat yok'},
    ur:{title:'مزید پارٹنرز — زیرِ جائزہ',manual:'پارٹنر کی ویب سائٹ (دستی تلاش)',intro:'منتخب پیشکش اور تلاش کی تفصیلات کی تصدیق نہیں۔ قیمت یا کمیشن کی ضمانت نہیں۔',awin:'پروگرام منظور؛ براہ راست لنک زیرِ انتظار',verify:'براہ راست لنک اور کمیشن زیرِ جائزہ',pending:'براہ راست ریفرل کی منظوری کا انتظار',paused:'مہم معطل یا دوبارہ تصدیق کی منتظر',noDeep:'براہ راست لنک دستیاب نہیں؛ منظوری طلب کی گئی',hotel:'ہوٹل کی لائیو قیمت دستیاب نہیں۔',noQuote:'تصدیق شدہ قیمت دستیاب نہیں'}
  };
  const pw=key=>(pendingWords[currentLang]||pendingWords.en)[key];
  const pending=window.PrimeTravelPending;
  function appendPending(container,kind,options=[]){
    const registry=kind==='hotel'?HOTEL_PROVIDERS:PARTNERS.filter(p=>!['travel_extra','extra'].includes(p.type));
    const known=pending.getPartners(kind), canon=x=>String(x).toLowerCase().replace(/[^a-z0-9]/g,'').replace(/com$/,'');
    const all=[...registry.map(p=>({...known.find(k=>canon(k.name)===canon(p.name)),name:p.name,registry:p,status:known.find(k=>canon(k.name)===canon(p.name))?.status||(p.commission?.real?'verify':'pending')})),...known.filter(k=>!registry.some(p=>canon(k.name)===canon(p.name)))];
    const list=all.filter(p=>!options.some(o=>canon(o.agent||o.name)===canon(p.name)&&o.action)).sort((a,b)=>Number(Boolean(b.registry?.commission?.real))-Number(Boolean(a.registry?.commission?.real)));

    if(!list.length)return;
    const details=node('details',null,'pt-more-partners');details.append(node('summary',pw('title')+' ('+list.length+')'),node('p',pw('intro'),'pt-live-note'));container.append(details);
    const partnerList=node('div',null,'pt-partner-list');details.append(partnerList);
    for(const p of list){
      const c=node('article',null,'pt-live-card');
      const info=node('div',null,'pt-partner-info');info.append(node('b',p.name),node('small',pw(p.status),'pt-live-note'));c.append(info);
      if(p.name==='EaseMyTrip')c.append(node('small',label('برنامج Admitad الحالي للهند فقط ولا يقبل مواقع المحتوى؛ بانتظار شراكة مباشرة للإمارات.','Admitad program is India-only and excludes content sites; UAE direct partnership pending.'),'pt-live-note'));
      const a=node('a',pw('manual'),'btn btn-ghost');let href=p.url||p.registry?.site;
      try{
        if(kind==='flight'&&query&&p.registry?.urlFn)href=p.registry.urlFn(query.origin,query.destination,query.departure_date,query.return_date,{adults:+query.adults,children:+query.children,infants:+query.infants});
        if(kind==='hotel'&&hotelQuery&&p.registry?.urlFn)href=p.registry.urlFn(hotelQuery.cityName,hotelQuery.checkin,hotelQuery.checkout,null,{adults:+hotelQuery.adults,rooms:+hotelQuery.rooms});
        const parsed=new URL(href); if(parsed.protocol!=='https:'||parsed.username||parsed.password)throw Error();
        a.href=parsed.href;
      }catch{partnerList.append(c);continue;}
      a.textContent=label('البحث لدى الشريك — تحقق من التفاصيل','Search partner — verify details');a.target='_blank';a.rel='noopener noreferrer';
      const exact=kind==='flight'&&p.name==='EaseMyTrip'&&container===root?pending.easeTestLink(query):null;
      if(exact){a.href=exact;a.textContent=label('فتح نتائج الرحلة لدى EaseMyTrip','Open this search on EaseMyTrip');c.append(node('small',label('رابط بحث عام — غير متتبع؛ تحقق من السعر والعملة لدى الموقع','Public search link — untracked; verify fare and currency on provider'),'pt-live-note'));}
      const actions=node('div',null,'pt-partner-actions');actions.append(a);c.append(actions);partnerList.append(c);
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
  flightAside.querySelectorAll('details.filter-group').forEach(d=>d.open=!!d.querySelector('.fStops,#airlineFilters'));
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
  .pt-airline-offer{border:1px solid var(--gold);background:var(--card2);border-radius:10px;margin:8px 0}
  .pt-stage{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:12px}.pt-stage span{flex:1;text-align:center;padding:8px;border-radius:8px;background:var(--card2);color:var(--dim);font-size:13px}.pt-stage span.active{background:var(--card);border:1px solid var(--gold);color:var(--text);font-weight:700}
  .pt-origin-note{font-size:11px;color:var(--dim);margin:0 0 4px}.pt-live-selected .wego-card{padding:12px}.pt-live-selected h3{font-size:14px;margin-bottom:4px}
  @media(max-width:680px){.pt-live-root .wego-air{flex:1 1 100%}.pt-live-root .wego-rows{min-width:0}.pt-live-root .wego-price{flex:1 1 100%}.pt-offer-action{min-width:0;flex:1 1 100%}.pt-stage span{font-size:11px;padding:6px}}
  `;
  document.head.append(css);
  const banner=node('div',null,'pt-stage');$('flightGroupLabel').closest('.flight-group-title').before(banner);
  let query=null, data=null, outbound=null, first=null, stage='idle', generation=0, abort=null, sort='recommended', filterData=null;
  const money=v=>new Intl.NumberFormat(currentLang==='ur'?'ur-PK':currentLang,{style:'currency',currency:query.currency,maximumFractionDigits:2}).format(v);
  function cancel(){generation++;abort?.abort();abort=null;}
  function paint(){
    banner.replaceChildren();
    if(query){
      const steps=query.return_date?[['outbound',label('الذهاب','Outbound')],['return',label('العودة','Return')],['booking',label('الحجز','Booking')]]:[['one-way',label('الرحلة','Flight')],['booking',label('الحجز','Booking')]];
      const active=stage==='loading'?(first?'booking':outbound?'return':steps[0][0]):stage;
      for(const [key,title] of steps){const el=node('span',title,key===active?'active':'');if(key===active)el.setAttribute('aria-current','step');banner.append(el);}
    }
    $('resultsFlightsDisclaimer').removeAttribute('data-i18n');$('resultsFlightsDisclaimer').textContent=w(13);
    if(!query)return;
    root.replaceChildren();combo.replaceChildren();
    const isChoices=!!data&&Array.isArray(data.flights);
    flightAside.hidden=!isChoices;flightTabs.hidden=!isChoices;
    flightAside.style.display=isChoices?'':'none';flightTabs.style.display=isChoices?'':'none';
    flightAside.parentElement.style.gridTemplateColumns=isChoices?'':'minmax(0,1fr)';
    $('flightGroupLabel').removeAttribute('data-i18n');
    $('flightGroupLabel').textContent=stage==='return'?w(5):stage==='outbound'?w(4):stage==='booking'?w(7):query.return_date?w(4):label('رحلات الذهاب','Outbound flights');
    $('pairCount').textContent='';
    if(outbound&&stage!=='outbound'){
      const selected=node('div',null,'pt-live-selected');selected.append(node('h3',label('رحلة الذهاب المختارة','Selected outbound')),legCard(outbound),btn(w(12),()=>{outbound=first=null;request({});}));combo.append(selected);
    }
    const stateText=stage==='loading'?w(1):stage==='disabled'?w(3):stage==='error'?w(2):stage==='quota'?label('توقف البحث مؤقتًا لحماية رصيد المصدر','Search paused to protect provider quota'):null;
    if(stateText){root.append(node('p',stateText,'pt-live-status'));if(stage!=='loading')appendPending(root,'flight');return;}
    if(!data)return;
    root.append(node('p',label('أسعار من مصدر البحث • ','Search provider prices • ')+new Date(data.retrievedAt).toLocaleString(),'pt-origin-note'));
    if(stage==='booking'){
      if(first){root.append(node('h3',query.return_date?label('رحلة العودة المختارة','Selected return'):label('الرحلة المختارة','Selected flight')),legCard(first));}
      const {carriers,other}=pending.carrierOffers([outbound,first],data.options||[]);
      const {direct,unlinked}=pending.partition(other);
      const panel=node('section',null,'pt-booking-offers');
      panel.append(node('h3',label('اختر جهة الحجز','Choose where to book')));
      root.append(panel);
      const renderOption=(o,isDirect,carrier=false)=>{
        const c=node('article',null,'pt-offer-row'+(carrier?' pt-airline-offer':''));
        const info=node('div',null,'pt-offer-info');
        info.append(node('b',carrier?displayCarrier(o.agent):o.agent),node('small',carrier?label('شركة الطيران • العرض المختار','Airline • selected offer'):label('موقع حجز','Booking website'),'pt-live-note'));
        const action=node('div',null,'pt-offer-action');action.append(node('strong',money(o.price),'pt-live-price'));
        if(isDirect){action.append(btn(label('احجز الآن','Book now'),()=>openAction(o.action)));info.append(node('small',rw(1),'pt-live-note'));}
        else info.append(node('small',w(11),'pt-live-note'));
        c.append(info,action);panel.append(c);
      };
      for(const c of carriers){
        if(c.offers.length){c.offers.forEach(o=>renderOption(o,true,true));continue;}
        const row=node('article',null,'pt-offer-row pt-airline-offer'),info=node('div',null,'pt-offer-info'),action=node('div',null,'pt-offer-action');
        info.append(node('b',c.names.map(displayCarrier).join(' / ')),node('small',label('الموقع الرسمي لشركة الطيران','Official airline website'),'pt-live-note'));
        if(c.url){
          info.append(node('small',label('أعد اختيار الرحلة والتواريخ لدى الشركة؛ لا يوجد سعر أو تتبع مؤكد لهذا الرابط.','Re-enter your itinerary on the airline site; no verified fare or tracking for this link.'),'pt-live-note'));
          const a=node('a',label('احجز من الشركة','Book with airline'),'btn btn-primary');a.href=c.url;a.target='_blank';a.rel='noopener noreferrer';action.append(a);
        }else{
          info.append(node('small',label('لم يصلنا رابط رسمي مؤكد لهذه الشركة بعد.','No verified official link for this airline yet.'),'pt-live-note'));
        }
        row.append(info,action);panel.append(row);
      }
      direct.forEach(o=>renderOption(o,true));
      if(!direct.length&&!carriers.some(c=>c.offers.length))panel.append(node('p',rw(2),'pt-live-note'));
      if(unlinked.length){
        const details=node('details',null,'pt-more-partners');details.append(node('summary',rw(3)+' ('+unlinked.length+')'));panel.append(details);
        for(const o of unlinked){
          const row=node('div',null,'pt-offer-row');row.append(node('b',o.agent),node('span',money(o.price)),node('small',w(11),'pt-live-note'));details.append(row);
        }
      }
      appendPending(root,'flight',data.options);
      root.append(btn(query.return_date?w(12):w(4),()=>request({})));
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
    if(sort==='fastest')list.sort(byDuration);else if(sort==='cheapest')list.sort(byPrice);
    $('pairCount').textContent=String(list.length);
    for(const [id,arr] of [['stPriceRecommended',list],['stPriceCheapest',[...list].sort(byPrice)],['stPriceFastest',[...list].sort(byDuration)]])$(id).textContent=arr.length?money(arr[0].price):'';
    if(!list.length)root.append(node('p',label('لا توجد رحلات تطابق الفلاتر الحالية. جرّب تعديلها.','No flights match these filters. Adjust the filters.'),'pt-live-status'));
    for(const f of list){
      const c=legCard(f);
      const price=node('div',null,'wego-price');price.append(node('b',money(f.price)),node('span',stage==='outbound'?w(9):w(8)));
      const action=btn(stage==='outbound'?w(4):w(6),()=>{if(stage==='outbound'){outbound=f;first=null;request({departure_token:f.departure_token});}else{first=f;request({booking_token:f.booking_token});}});action.className='wego-price-book-btn';price.append(action);c.append(price);root.append(c);
    }
    appendPending(root,'flight');
  }
  function checked(selector){return [...document.querySelectorAll(selector+':checked')].map(e=>e.value);}
  function setupFlightFilters(flights){
    const names=[...new Set(flights.flatMap(f=>f.segments.map(s=>s.airline)).filter(Boolean))].sort();
    $('airlineFilters').replaceChildren();
    for(const name of names){const l=node('label',null,'filter-opt'),c=node('input');c.type='checkbox';c.className='fAirline';c.value=name;c.onchange=paint;l.append(c,node('span',displayCarrier(name)));$('airlineFilters').append(l);}
    document.querySelectorAll('.fStops,.fTime').forEach(c=>{c.checked=true;c.onchange=paint;});
    $('fSameAirline').checked=false;$('fSameAirline').onchange=paint;
    for(const [id,max] of [['priceRange',Math.max(1,...flights.map(f=>Math.ceil(f.price)))],['durRange',Math.max(1,...flights.map(f=>Math.ceil((f.duration||0)/60)))]]){const r=$(id);r.min=0;r.max=max;r.step=1;r.value=max;r.oninput=paint;}
  }
  flightTabs.querySelectorAll('.sort-tab').forEach(b=>b.onclick=()=>{sort=b.dataset.sort;flightTabs.querySelectorAll('.sort-tab').forEach(x=>x.classList.toggle('active',x===b));paint();});
  const arabicAirlines={'Air Arabia':'العربية للطيران','Air Arabia Abu Dhabi':'العربية للطيران أبوظبي','EgyptAir':'مصر للطيران','Etihad Airways':'الاتحاد للطيران','Emirates':'طيران الإمارات','Qatar Airways':'الخطوط القطرية','flydubai':'فلاي دبي','Saudia':'الخطوط السعودية','Jazeera Airways':'طيران الجزيرة','Turkish Airlines':'الخطوط التركية','Royal Jordanian':'الملكية الأردنية','Air India':'طيران الهند'};
  const displayCarrier=name=>currentLang==='ar'&&arabicAirlines[name]?arabicAirlines[name]+' · '+name:name;
  function durationText(m){return m==null?'':Math.floor(m/60)+label(' س ','h ')+(m%60)+label(' د','m');}
  function legCard(f){
    const c=node('article',null,'wego-card'),rows=node('div',null,'wego-rows');
    const head=node('div',null,'pt-live-note');head.textContent=[f.segments.length===1?label('رحلة مباشرة','Nonstop'):label('عدد التوقفات: ','Stops: ')+(f.segments.length-1),durationText(f.duration)].filter(Boolean).join(' · ');rows.append(head);
    for(const s of f.segments){
      const leg=node('div',null,'wego-row'),air=node('div',null,'wego-air'),info=node('div');
      info.append(node('b',displayCarrier(s.airline)||label('شركة الطيران غير محددة','Airline not specified')),node('span',s.number));air.append(info);leg.append(air);
      const time=node('div',null,'fc-time');
      const endpoint=(code,at)=>{const x=node('div',null,'t');x.append(node('b',at.slice(11)||at),node('span',code),node('small',at.slice(0,10),'pt-live-note'));x.dir='ltr';return x;};
      const mid=node('div',null,'mid');mid.append(node('div',null,'line'),node('span',durationText(s.minutes)));
      time.append(endpoint(s.from,s.depart),mid,endpoint(s.to,s.arrive));leg.append(time);rows.append(leg);
    }
    c.append(rows);return c;
  }
  function openAction(a){
    if(a?.kind!=='selected_offer_redirect')return;
    let u;try{u=new URL(a.url);}catch{return;}
    if(u.protocol!=='https:'||u.hostname!=='www.google.com'||u.port||u.username||u.password||u.pathname!=='/travel/clk/f')return;
    if(!a.post_data&&!u.search)return;
    if(!a.post_data){window.open(u.href,'_blank','noopener,noreferrer');return;}
    const f=node('form');f.method='POST';f.action=u.href;f.target='_blank';f.rel='noopener noreferrer';
    for(const [k,v] of new URLSearchParams(a.post_data)){const input=node('input');input.type='hidden';input.name=k;input.value=v;f.append(input);}
    document.body.append(f);f.submit();f.remove();
  }
  async function request(extra){
    cancel();const id=generation;abort=new AbortController();stage='loading';data=null;paint();
    try{
      const response=await fetch('/api/live-flights?'+new URLSearchParams({...query,...extra}),{signal:abort.signal});
      const json=await response.json();
      if(id!==generation)return;
      if(!response.ok){stage=json.error==='quota_paused'?'quota': ['preview_disabled','provider_not_configured'].includes(json.error)?'disabled':'error';paint();return;}
      data=json;stage=json.stage;paint();
    }catch(e){if(id===generation){stage='error';paint();}}
  }
  function search(){
    if(tripType==='multi'){showToast(w(26));return;}
    if(fromIdx===null||toIdx===null){showToast(w(14));return;}
    const a=selAirport(fromIdx,fromApIdx),b=selAirport(toIdx,toApIdx),dep=$('depDate').value,ret=tripType==='one'?'':$('retDate').value;
    const total=paxState.adults+paxState.children+paxState.infants;
    if(!a||!b||a.code===b.code||!dep||dep<$('depDate').min||(tripType!=='one'&&(!ret||ret<dep))||total>9||paxState.adults<1||paxState.infants>paxState.adults){showToast(w(14));return;}
    query={origin:a.code,destination:b.code,departure_date:dep,return_date:ret,adults:String(paxState.adults),children:String(paxState.children),infants:String(paxState.infants),cabin:['1','3','4'][$('classSel').selectedIndex]||'1',currency:currentCurrency,lang:currentLang};
    outbound=first=null;sort='recommended';filterData=null;flightTabs.querySelectorAll('.sort-tab').forEach(b=>b.classList.toggle('active',b.dataset.sort===sort));
    const city=x=>(currentLang==='ar'?x.city_ar:x.city_en)||x.code;
    $('resRoute').textContent=city(a)+' ('+a.code+') '+(ret?'⇄':'→')+' '+city(b)+' ('+b.code+')';
    const date=v=>new Date(v+'T12:00:00').toLocaleDateString(currentLang,{day:'numeric',month:'long',year:'numeric'});
    $('resMeta').textContent=[label('الذهاب: ','Outbound: ')+date(dep),ret?label('العودة: ','Return: ')+date(ret):'',paxSummaryLabel()].filter(Boolean).join(' · ');
    $('homePage').classList.add('hidden');$('resultsPage').classList.add('open');window.scrollTo(0,0);request({});
  }
  const originalHome=goHome;goHome=()=>{cancel();originalHome();};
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
    else if(hotelState==='quota')hroot.append(node('p',label('توقف البحث لحماية رصيد المصدر','Search paused to protect provider quota'),'pt-live-status'));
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
        if(h.rating!=null)info.append(node('small',label('التقييم من المصدر: ','Provider rating: ')+h.rating,'pt-live-note'));
        if(h.hotelClass)info.append(node('small',h.hotelClass,'pt-live-note'));
        if(h.website){const a=node('a',label('موقع الفندق — تحقق من التوافر','Hotel website — verify availability'),'btn btn-ghost');a.href=h.website;a.target='_blank';a.rel='noopener noreferrer';price.append(a);}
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
      else if(Array.isArray(result.properties)){hotelData=result;hotelState='ready';const r=$('hotelPriceRange');r.min=0;r.step=1;r.max=Math.max(1,...result.properties.map(h=>Math.ceil(h.nightly)));r.value=r.max;}else hotelState='error';
    }catch{if(seq!==hotelSeq)return;hotelState='error';}
    paintHotel();
  }
  $('hotelSearchBtn').onclick=hotelSearch;runHotelSearch=hotelSearch;renderHotelResults=paintHotel;
  const oldDeals=buildDeals;buildDeals=()=>{oldDeals();document.querySelectorAll('#dealsTrack .prices').forEach(el=>el.textContent=label('تحقق من السعر','Check price'));document.querySelectorAll('#dealsTrack .deal-badge').forEach(el=>el.remove());};
  const oldTicker=buildTicker;buildTicker=()=>{oldTicker();document.querySelectorAll('#tickerTrack .price').forEach(el=>el.textContent=label('تحقق من السعر','Check price'));};
  buildDeals();buildTicker();
  openCorpModal=()=>showToast(label('هذه الخدمة غير مفعلة في الاختبار','Not enabled in this preview'));
  document.querySelectorAll('.corp-card').forEach(c=>c.onclick=()=>openCorpModal());
  openAdminApp=()=>showToast(w(25));$('adminApp')?.classList.remove('open');
  openAuthModal=()=>showToast(w(25));
  document.querySelectorAll('#resultsPage .results-quicknav .rqn-btn:not(:first-child)').forEach(b=>b.onclick=()=>{goHome();showToast(label('استخدم بحث الفنادق أو الطيران','Use the hotel or flight search'));});
})();
