const {chromium}=require('playwright'),http=require('node:http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
(async()=>{const root=path.resolve(__dirname,'..');let mode='disabled',bookingRequests=[],roundTripRequests=0;
const server=http.createServer((req,res)=>{
 if(req.url==='/api/booking-priority'){res.statusCode=404;return res.end();}
 if(req.url.startsWith('/api/live-')){
 res.setHeader('Content-Type','application/json');
 if(mode==='disabled'){res.statusCode=503;return res.end('{"error":"preview_disabled"}');}
 const q=new URL(req.url,'http://local').searchParams;
 if(req.url.startsWith('/api/live-hotels'))return res.end(JSON.stringify({source:'Test fixture',currency:'AED',retrievedAt:new Date().toISOString(),properties:[{name:'Fixture Hotel',nightly:321,rating:4.2,website:'https://example.com'}]}));
 const base={source:'Test fixture',currency:'AED',retrievedAt:new Date().toISOString()};
 if(q.get('return_date'))roundTripRequests++;
 if(q.has('selected_flights_json'))return res.end(JSON.stringify({...base,stage:'booking',options:[]}));
 if(q.has('booking_token')){bookingRequests.push([q.get('origin'),q.get('destination'),q.get('return_date'),q.get('booking_token')]);return res.end(JSON.stringify({...base,stage:'booking',options:[{agent:'Air Arabia',price:1400,baggage:{details:['1 free carry-on'],carryIncluded:true,checkedIncluded:false},referralStatus:'selected_offer',action:{kind:'selected_offer_redirect',url:'https://www.google.com/travel/clk/f',post_data:'a=b'}},{agent:'Mytrip',price:1410,baggage:{details:['1 free checked bag (23 kg)'],carryIncluded:false,checkedIncluded:true,checkedKg:23},referralStatus:'selected_offer',action:{kind:'selected_offer_redirect',url:'https://www.google.com/travel/clk/f',post_data:'a=b'}}]}));}
 if(!q.get('return_date')){const out=q.get('origin')==='AUH';return res.end(JSON.stringify({...base,stage:'one-way',flights:[{price:out?650:700,duration:200,booking_token:out?'out-a':'ret-a',segments:[out?{from:'AUH',to:'CAI',depart:'2027-07-04 12:00',arrive:'2027-07-04 14:00',airline:'Air Arabia',number:'G9 1',minutes:210}:{from:'CAI',to:'AUH',depart:'2027-09-01 12:00',arrive:'2027-09-01 16:20',airline:'Air Arabia',number:'G9 2',minutes:200}]},{price:out?750:800,duration:220,booking_token:out?'out-b':'ret-b',segments:[out?{from:'AUH',to:'CAI',depart:'2027-07-04 15:00',arrive:'2027-07-04 17:00',airline:'EgyptAir',number:'MS 1'}:{from:'CAI',to:'AUH',depart:'2027-09-01 17:00',arrive:'2027-09-01 21:00',airline:'EgyptAir',number:'MS 2'}]}]}));}
 if(q.has('departure_token'))return res.end(JSON.stringify({...base,stage:'return',flights:[{price:1400,duration:200,booking_token:'ret',segments:[{from:'CAI',to:'AUH',depart:'2027-09-01 12:00',arrive:'2027-09-01 16:20',airline:'Air Arabia',number:'G9 2',minutes:200}]},{price:1450,duration:220,booking_token:'joint-mixed',segments:[{from:'CAI',to:'AUH',depart:'2027-09-01 17:00',arrive:'2027-09-01 21:00',airline:'EgyptAir',number:'MS 2'}]}]}));
 return res.end(JSON.stringify({...base,stage:'outbound',flights:[{price:1234,duration:210,departure_token:'abc',segments:[{from:'AUH',to:'CAI',depart:'2027-07-04 12:00',arrive:'2027-07-04 14:00',airline:'Air Arabia',number:'G9 1',minutes:210}]}]}));
 }
 const file=path.join(root,req.url==='/'?'index.html':req.url);if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':file.endsWith('.js')?'application/javascript':'text/html; charset=utf-8'});res.end(fs.readFileSync(file));
});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{const page=await b.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
await page.goto(base);
assert.equal(await page.locator('html').getAttribute('data-pt-theme'),'white');
await page.locator('.pt-theme-picker').selectOption('sand');assert.equal(await page.locator('html').getAttribute('data-pt-theme'),'sand');
const searchRect=await page.locator('.pt-home-main').boundingBox(),videoRect=await page.locator('.hero-top-row').boundingBox();assert.ok(videoRect.x<searchRect.x);assert.ok(Math.abs(videoRect.width-videoRect.height)<2);
await page.locator('.pt-theme-picker').selectOption('white');await page.evaluate(()=>{
 function locate(code){for(let ci=0;ci<COUNTRIES.length;ci++){const ai=COUNTRIES[ci].airports.findIndex(a=>a.code===code);if(ai>=0)return [ci,ai]}}
 [fromIdx,fromApIdx]=locate('AUH');[toIdx,toApIdx]=locate('CAI');renderFlagDisplays();document.querySelector('.trip-tabs [data-i18n="trip_round"]').click();document.getElementById('depDate').value='2027-07-04';document.getElementById('retDate').value='2027-09-01';setPaxValue('adults',2);
});await page.locator('#searchBtn').click();await page.getByText('لا توجد تركيبات مطابقة. غيّر الفلاتر أو اختر كل اتجاه على حدة.',{exact:true}).waitFor();await page.locator('#resultsPage .pt-more-partners summary').click();await page.getByRole('link',{name:'فتح نتائج الرحلة لدى EaseMyTrip'}).waitFor();
assert.equal(await page.locator('#resultsPage .pt-live-root').getByText('MakeMyTrip',{exact:true}).count(),1);
mode='live';await page.locator('#backHome').click();await page.locator('#searchBtn').click();
await page.locator('.pt-compare-card').first().waitFor();
assert.equal(roundTripRequests,0,'No speculative round-trip provider requests before user chooses them');
assert.doesNotMatch(await page.locator('[data-i18n=hero_p]').innerText(),/عشرات المصادر/);
// A separate airline overview exposes carriers even when repeated cheap pairs
// dominate the main list. Both directions still share the same selection.
const airlineOverview=page.locator('.pt-carrier-overview');
assert.equal(await airlineOverview.locator('.pt-carrier-column').first().locator('.pt-carrier-option').count(),2);
await airlineOverview.getByRole('checkbox',{name:/اختيار أرخص ذهاب.*EgyptAir/}).check();
assert.match(await page.locator('.pt-manual-selection').innerText(),/مصر للطيران/);
await airlineOverview.getByRole('checkbox',{name:/اختيار أرخص ذهاب.*EgyptAir/}).uncheck();
// The desktop filter can scroll independently even when results are tall.
await page.setViewportSize({width:1440,height:450});
const aside=page.locator('#resultsPage .filters');
await aside.scrollIntoViewIfNeeded();
const geometry=await aside.evaluate(el=>({height:el.clientHeight,contents:el.scrollHeight,overflow:getComputedStyle(el).overflowY}));
assert.equal(geometry.overflow,'auto');assert.ok(geometry.contents>geometry.height);
const asideBox=await aside.boundingBox();await page.mouse.move(asideBox.x+asideBox.width/2,Math.max(15,asideBox.y)+Math.min(100,asideBox.height/2));
const before=await page.evaluate(()=>window.scrollY);await page.mouse.wheel(0,180);await page.waitForTimeout(350);
assert.ok(await aside.evaluate(el=>el.scrollTop)>0);assert.equal(await page.evaluate(()=>window.scrollY),before);
await page.mouse.wheel(0,-180);await page.waitForTimeout(350);assert.equal(await aside.evaluate(el=>el.scrollTop),0);
await page.setViewportSize({width:1440,height:900});
assert.equal(await page.locator('.pt-compare-card').count(),4);
assert.equal(await page.locator('.pt-compare-leg').count(),8);
assert.equal(await page.locator('.pt-compare-card').filter({hasText:'مصر للطيران'}).filter({hasText:'العربية للطيران'}).count(),2);
assert.match(await page.locator('.pt-compare-card').first().innerText(),/متوسط للفرد/);
const cards=page.locator('.pt-compare-card');
const outbound=cards.filter({hasText:'العربية للطيران'}).filter({hasText:'G9 1'}).first().getByRole('checkbox',{name:/اختيار الذهاب.*Air Arabia/});
await outbound.check();
assert.equal(await page.locator('.pt-choice-leg.chosen').count(),1);
assert.equal(await page.getByRole('button',{name:'متابعة إلى جهات الحجز'}).isEnabled(),false);
const retCard=cards.filter({hasText:'MS 1'}).filter({hasText:'MS 2'}).first();
await retCard.getByRole('checkbox',{name:/اختيار العودة.*EgyptAir/}).check();
assert.equal(await page.locator('.pt-choice-leg.chosen').count(),2);
assert.match(await page.locator('.pt-manual-selection').innerText(),/1,450|١٬٤٥٠/);
assert.match(await page.locator('.pt-manual-selection').innerText(),/725/);
assert.equal(await page.getByRole('checkbox',{name:/اختيار الذهاب.*Air Arabia/}).filter({hasNotText:'unused'}).first().isChecked(),true);
await page.getByRole('button',{name:'الأرخص',exact:false}).first().click();
assert.equal(await page.locator('.pt-choice-leg.chosen').count(),2);
assert.match(await page.locator('.pt-manual-selection').innerText(),/1,450|١٬٤٥٠/);
await page.getByRole('button',{name:'متابعة إلى جهات الحجز'}).click();
await page.getByRole('heading',{name:'اختر جهة حجز الذهاب والعودة معًا'}).waitFor();
await page.getByRole('button',{name:'احجز الذهاب والعودة'}).first().waitFor();
assert.deepEqual(bookingRequests,[['AUH','CAI','2027-09-01','joint-mixed']]);
assert.equal(await page.locator('.pt-booking-offers').count(),1);
assert.equal(await page.getByRole('button',{name:'احجز الذهاب والعودة'}).count(),2);
assert.equal(await page.getByRole('heading',{name:'حجز رحلة الذهاب'}).count(),0);
assert.equal(await page.getByRole('heading',{name:'حجز رحلة العودة'}).count(),0);
await page.getByRole('combobox',{name:'اختر جهة حجز الذهاب والعودة معًا — الأمتعة'}).selectOption('kg23');
assert.equal(await page.getByRole('button',{name:'احجز الذهاب والعودة'}).count(),1);
await page.getByRole('button',{name:'رجوع إلى نتائج البحث'}).click();
assert.equal(await page.locator('.pt-choice-leg.chosen').count(),2);
assert.match(await page.locator('.pt-manual-selection').innerText(),/1,450|١٬٤٥٠/);
// Select an outbound not offered in round-trip inventory; no one-way booking call or fake combined link.
await page.getByRole('checkbox',{name:/اختيار الذهاب.*EgyptAir/}).first().check();
await page.getByRole('button',{name:'متابعة إلى جهات الحجز'}).click();
await page.getByText('لم يصل سعر مشترك مطابق من مصدرنا بعد. تحقق من السعر والرحلتين لدى جهة الحجز.',{exact:true}).waitFor();
assert.equal(await page.locator('.pt-provider-airlines').count(),1);
assert.equal(await page.locator('.pt-provider-partners').count(),1);
assert.ok(await page.locator('.pt-provider-partners a').count()>4);
assert.equal(await page.getByRole('button',{name:'احجز الذهاب والعودة'}).count(),0);
assert.equal(bookingRequests.length,1);
await page.getByRole('button',{name:'رجوع إلى نتائج البحث'}).click();
assert.equal(await page.locator('.pt-choice-leg.chosen').count(),2);
assert.doesNotMatch(await page.locator('#resultsPage').innerText(),/العمولة غير مؤكدة|قيد المتابعة|غير متتبع/);
await page.getByRole('button',{name:'تذكرة واحدة',exact:true}).click();
await page.getByRole('button',{name:'البحث في جميع عروض التذاكر المشتركة'}).click();
await page.getByRole('button',{name:'عرض رحلات العودة المتاحة'}).first().click();
await page.locator('.pt-return-option input').first().waitFor();
assert.equal(await page.locator('.pt-return-option input').first().isChecked(),true);
await page.getByRole('button',{name:'مقارنة جهات الحجز'}).click();
await page.locator('.pt-airline-offer').getByText('العربية للطيران · Air Arabia',{exact:true}).waitFor();
assert.match(await page.locator('#customComboSlot .pt-pair-price').innerText(),/آخر إجمالي من البحث/);
await page.locator('#backHome').click();await page.locator('.hs-tab[data-hs="hotels"]').click();
await page.evaluate(()=>{const sel=document.getElementById('hotelDest');sel.value=String(HOTEL_CITIES.findIndex(c=>c.cityEn==='Cairo'));document.getElementById('hotelCheckin').value='2027-07-04';document.getElementById('hotelCheckout').value='2027-07-08';document.getElementById('hotelGuests').value='1-2';});
await page.locator('#hotelSearchBtn').click();await page.getByText('Fixture Hotel',{exact:true}).waitFor();assert.equal(await page.locator('#hotelResultsList').getByText('EaseMyTrip',{exact:true}).count(),1);
assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: flight disabled fallback, fixture flight price, hotel quote, partner links, no browser errors');
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
