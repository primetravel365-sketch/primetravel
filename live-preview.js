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
  const banner=node('div',w(0),'pt-preview-banner');document.body.prepend(banner);
  let query=null, data=null, outbound=null, first=null, stage='idle', generation=0, abort=null, sort='price', nonstop=false;
  const money=v=>new Intl.NumberFormat(currentLang==='ur'?'ur-PK':currentLang,{style:'currency',currency:query.currency,maximumFractionDigits:2}).format(v);
  function cancel(){generation++;abort?.abort();abort=null;}
  function paint(){
    banner.textContent=w(0);
    $('resultsFlightsDisclaimer').removeAttribute('data-i18n');$('resultsFlightsDisclaimer').textContent=w(13);
    if(!query)return;
    root.replaceChildren();
    const stateText=stage==='loading'?w(1):stage==='disabled'?w(3):stage==='error'?w(2):null;
    if(stateText){root.append(node('p',stateText,'pt-live-status'));return;}
    if(!data)return;
    root.append(node('p',w(17)+' · '+new Date(data.retrievedAt).toLocaleString(),'pt-live-note'));
    if(stage==='booking'){
      root.append(node('h3',w(7)));
      if(outbound) root.append(legCard(outbound));
      if(first) root.append(legCard(first));
      if(!data.options.length)root.append(node('p',w(18),'pt-live-status'));
      for(const o of data.options){
        const c=node('article',null,'pt-live-card');
        c.append(node('b',o.agent),node('strong',money(o.price),'pt-live-price'),node('small',w(8),'pt-live-note'));
        if(o.action)c.append(btn(w(10),()=>openAction(o.action)));else c.append(node('small',w(11),'pt-live-note'));
        root.append(c);
      }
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
    let u;try{u=new URL(a.url);}catch{return;}
    if(u.protocol!=='https:'||u.hostname!=='www.google.com'||u.port||u.username||u.password||u.pathname!=='/travel/clk/f')return;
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
      if(!response.ok){stage=['preview_disabled','provider_not_configured'].includes(json.error)?'disabled':'error';paint();return;}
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
  $('searchBtn').onclick=search;['backHome','btnHomeFromResults','btnHomeFromTrip','logoMark'].forEach(id=>$(id).onclick=goHome);
  const originalRender=renderAll;renderAll=()=>{originalRender();banner.textContent=w(0);};
  // Explicitly prevent demo bookings or production-account writes in the preview.
  openCorpModal=()=>showToast(w(15));
  document.querySelectorAll('.corp-card').forEach(c=>c.onclick=()=>showToast(w(15)));
  $('openAdmin').onclick=()=>showToast(w(25));
  document.querySelectorAll('#resultsPage .results-quicknav .rqn-btn:not(:first-child)').forEach(b=>b.onclick=()=>{goHome();showToast(w(15));});
})();
