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
    const all=[...registry.map(p=>({...known.find(k=>canon(k.name)===canon(p.name)),name:p.name,registry:p,status:p.commission?.real?'verify':'pending'})),...known.filter(k=>!registry.some(p=>canon(k.name)===canon(p.name)))];
    const list=all.filter(p=>!options.some(o=>canon(o.agent||o.name)===canon(p.name)&&o.action)).sort((a,b)=>Number(Boolean(b.registry?.commission?.real))-Number(Boolean(a.registry?.commission?.real)));

    if(!list.length)return;
    container.append(node('h3',pw('title')),node('p',pw('intro'),'pt-live-note'));
    for(const p of list){
      const c=node('article',null,'pt-live-card');
      c.append(node('b',p.name),node('small',pw(p.status),'pt-live-note'),node('small',pw('noQuote'),'pt-live-note'));
      if(p.name==='EaseMyTrip')c.append(node('small',label('برنامج Admitad الحالي للهند فقط ولا يقبل مواقع المحتوى؛ بانتظار شراكة مباشرة للإمارات.','Admitad program is India-only and excludes content sites; UAE direct partnership pending.'),'pt-live-note'));
      const a=node('a',pw('manual'),'btn btn-ghost');let href=p.url||p.registry?.site;
      try{
        if(kind==='flight'&&query&&p.registry?.urlFn)href=p.registry.urlFn(query.origin,query.destination,query.departure_date,query.return_date,{adults:+query.adults,children:+query.children,infants:+query.infants});
        if(kind==='hotel'&&hotelQuery&&p.registry?.urlFn)href=p.registry.urlFn(hotelQuery.cityName,hotelQuery.checkin,hotelQuery.checkout,null,{adults:+hotelQuery.adults,rooms:+hotelQuery.rooms});
        const parsed=new URL(href); if(parsed.protocol!=='https:'||parsed.username||parsed.password)throw Error();
        a.href=parsed.href;
      }catch{container.append(c);continue;}
      a.textContent=label('البحث لدى الشريك — تحقق من التفاصيل','Search partner — verify details');a.target='_blank';a.rel='noopener noreferrer';
      const exact=kind==='flight'&&p.name==='EaseMyTrip'&&container===root?pending.easeTestLink(query):null;
      if(exact){a.href=exact;a.textContent=label('فتح نتائج الرحلة لدى EaseMyTrip','Open this search on EaseMyTrip');c.append(node('small',label('رابط بحث عام — غير متتبع؛ تحقق من السعر والعملة لدى الموقع','Public search link — untracked; verify fare and currency on provider'),'pt-live-note'));}
      const actions=node('div',null,'pt-partner-actions');actions.append(a);c.append(actions);container.append(c);
    }
  }
  const label=(ar,en)=>currentLang==='ar'?ar:en;
  const rw=i=>(referralWords[currentLang]||referralWords.en)[i];
  const w=i=>(words[currentLang]||words.en)[i];
  const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
  const btn=(txt,fn)=>{const n=node('button',txt,'btn btn-primary');n.type='button';n.onclick=fn;return n;};
  const root=node('section',null,'pt-live-root');
  document.querySelector('#resultsPage .results-layout').hidden=true;
  document.querySelector('#resultsPage .results-layout').style.display='none';
  document.querySelector('#resultsPage .container').append(root);
  const css=node('style');
  css.textContent='.pt-live-root{display:grid;gap:14px;padding:16px 0 40px}.pt-live-card{border:1px solid var(--border);border-radius:14px;background:var(--card);padding:16px;display:grid;gap:10px}.pt-live-leg{border-top:1px solid var(--border);padding-top:10px;display:grid;gap:4px}.pt-live-leg small,.pt-live-note{color:var(--dim);font-size:12px}.pt-live-price{font-size:22px;font-weight:800;color:var(--gold-l)}.pt-live-controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pt-live-root .btn{width:auto;justify-self:start}.pt-live-controls select{padding:9px;border:1px solid var(--border);background:var(--card);color:var(--text);border-radius:8px}.pt-live-status{padding:24px;border:1px dashed var(--border);border-radius:12px}.pt-preview-banner{padding:10px;text-align:center;background:var(--card2);color:var(--gold-l);font-weight:700}';
  document.head.append(css);
  const banner=node('div',null,'pt-preview-banner');root.before(banner);
  let query=null, data=null, outbound=null, first=null, stage='idle', generation=0, abort=null, sort='price', nonstop=false, showUnlinked=true;
  const money=v=>new Intl.NumberFormat(currentLang==='ur'?'ur-PK':currentLang,{style:'currency',currency:query.currency,maximumFractionDigits:2}).format(v);
  function cancel(){generation++;abort?.abort();abort=null;}
  function paint(){
    banner.textContent=label('نسخة اختبار — أسعار الطيران والفنادق','Preview — live flight and hotel prices');
    $('resultsFlightsDisclaimer').removeAttribute('data-i18n');$('resultsFlightsDisclaimer').textContent=w(13);
    if(!query)return;
    root.replaceChildren();
    const stateText=stage==='loading'?w(1):stage==='disabled'?w(3):stage==='error'?w(2):stage==='quota'?label('توقف البحث مؤقتًا لحماية رصيد المصدر','Search paused to protect provider quota'):null;
    if(stateText){root.append(node('p',stateText,'pt-live-status'));if(stage!=='loading')appendPending(root,'flight');return;}
    if(!data)return;
    root.append(node('p',w(17)+' · '+new Date(data.retrievedAt).toLocaleString(),'pt-live-note'));
    if(stage==='booking'){
      root.append(node('h3',w(7)));
      if(outbound) root.append(legCard(outbound));
      if(first) root.append(legCard(first));
      const {direct,unlinked}=pending.partition(data.options);
      if(!direct.length)root.append(node('p',rw(2),'pt-live-status'));
      const renderOption=(o,isDirect)=>{
        const c=node('article',null,'pt-live-card');
        c.append(node('b',o.agent),node('strong',money(o.price),'pt-live-price'),node('small',w(8),'pt-live-note'));
        if(isDirect)c.append(node('small',rw(1),'pt-live-note'),btn(rw(0),()=>openAction(o.action)));
        else { c.append(node('small',w(11),'pt-live-note')); const p=pending.match('flight',o.agent); if(p)c.append(node('small',pw(p.status),'pt-live-note')); }
        root.append(c);
      };
      direct.forEach(o=>renderOption(o,true));
      if(unlinked.length){
        const toggle=btn((showUnlinked?rw(5):rw(4))+' ('+unlinked.length+')',()=>{showUnlinked=!showUnlinked;paint();});
        toggle.setAttribute('aria-expanded',String(showUnlinked));root.append(toggle);
        if(showUnlinked){root.append(node('h3',rw(3)));unlinked.forEach(o=>renderOption(o,false));}
      }
      appendPending(root,'flight',data.options);
      root.append(btn(query.return_date?w(12):w(4),()=>request({})));
      return;
    }
    root.append(node('h3',stage==='return'?w(5):stage==='outbound'?w(4):w(6)));
    if(stage==='return'&&outbound){root.append(legCard(outbound),btn(w(12),()=>{outbound=null;request({});}));}
    const controls=node('div',null,'pt-live-controls');
    const sel=node('select');for(const [v,t] of [['price',w(19)],['fastest',w(20)]]){const opt=node('option',t);opt.value=v;sel.append(opt);}sel.value=sort;sel.onchange=()=>{sort=sel.value;paint();};
    const lab=node('label');const ck=node('input');ck.type='checkbox';ck.checked=nonstop;ck.onchange=()=>{nonstop=ck.checked;paint();};lab.append(ck,document.createTextNode(' '+w(21)));controls.append(sel,lab);root.append(controls);
    const list=data.flights.filter(f=>!nonstop||f.segments.length===1).sort((a,b)=>sort==='fastest'?(a.duration??Infinity)-(b.duration??Infinity):a.price-b.price);
    if(!list.length)root.append(node('p',w(2),'pt-live-status'));
    for(const f of list){
      const c=legCard(f);
      c.append(node('strong',money(f.price),'pt-live-price'),node('small',stage==='outbound'?w(9):w(8),'pt-live-note'));
      c.append(btn(stage==='outbound'?w(4):w(6),()=>{if(stage==='outbound'){outbound=f;request({departure_token:f.departure_token});}else{first=f;request({booking_token:f.booking_token});}}));root.append(c);
    }
    appendPending(root,'flight');
  }
  function legCard(f){
    const c=node('article',null,'pt-live-card');
    for(const s of f.segments){
      const leg=node('div',null,'pt-live-leg');
      leg.append(node('b',s.from+' → '+s.to),node('span',s.depart+' → '+s.arrive),node('small',[s.airline,s.number,s.minutes==null?'':s.minutes+' '+w(22)].filter(Boolean).join(' · ')));c.append(leg);
    }
    return c;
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
    cancel();const id=generation;abort=new AbortController();stage='loading';data=null;showUnlinked=true;paint();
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
    outbound=first=null;sort='price';nonstop=false;
    $('resRoute').textContent=a.code+' → '+b.code;$('resMeta').textContent=[dep,ret,paxSummaryLabel()].filter(Boolean).join(' · ');
    $('homePage').classList.add('hidden');$('resultsPage').classList.add('open');window.scrollTo(0,0);request({});
  }
  const originalHome=goHome;goHome=()=>{cancel();originalHome();};
  goResults=search;renderFlightLists=paint;
  $('searchBtn').onclick=search;['backHome','btnHomeFromResults','btnHomeFromTrip','logoMark'].forEach(id=>{if($(id))$(id).onclick=goHome;});

  let hotelQuery=null,hotelData=null,hotelState='idle',hotelSeq=0,hotelAbort=null;
  const hroot=$('hotelResultsList'), hotelWrap=$('hotelResultsWrap');
  const aside=hotelWrap.querySelector('.filters-card');if(aside)aside.style.display='none';
  const layout=hotelWrap.querySelector('.results-layout');if(layout)layout.style.display='block';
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
      const sorted=[...hotelData.properties].sort((a,b)=>currentHotelSort==='rating'?(b.rating??-1)-(a.rating??-1):a.nightly-b.nightly);
      for(const h of sorted){
        const card=node('article',null,'pt-live-card');
        const value=new Intl.NumberFormat(currentLang==='ur'?'ur-PK':currentLang,{style:'currency',currency:hotelData.currency}).format(h.nightly);
        card.append(node('b',h.name),node('strong',value+' '+label('لليلة','per night'),'pt-live-price'));
        if(h.rating!=null)card.append(node('small',label('التقييم من المصدر: ','Provider rating: ')+h.rating,'pt-live-note'));
        if(h.hotelClass)card.append(node('small',h.hotelClass,'pt-live-note'));
        if(h.website){const a=node('a',label('موقع الفندق — تحقق من التوافر','Hotel website — verify availability'),'btn btn-ghost');a.href=h.website;a.target='_blank';a.rel='noopener noreferrer';card.append(a);}
        hroot.append(card);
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
      else if(Array.isArray(result.properties)){hotelData=result;hotelState='ready';}else hotelState='error';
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
