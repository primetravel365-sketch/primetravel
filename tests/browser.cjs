const {chromium}=require('playwright'),http=require('node:http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
(async()=>{const root=path.resolve(__dirname,'..');let mode='disabled';
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/live-')){
 res.setHeader('Content-Type','application/json');
 if(mode==='disabled'){res.statusCode=503;return res.end('{"error":"preview_disabled"}');}
 const q=new URL(req.url,'http://local').searchParams;
 if(req.url.startsWith('/api/live-hotels'))return res.end(JSON.stringify({source:'Test fixture',currency:'AED',retrievedAt:new Date().toISOString(),properties:[{name:'Fixture Hotel',nightly:321,rating:4.2,website:'https://example.com'}]}));
 const base={source:'Test fixture',currency:'AED',retrievedAt:new Date().toISOString()};
 if(q.has('booking_token'))return res.end(JSON.stringify({...base,stage:'booking',options:[{agent:'Air Arabia',price:1400,referralStatus:'selected_offer',action:{kind:'selected_offer_redirect',url:'https://www.google.com/travel/clk/f',post_data:'a=b'}},{agent:'Mytrip',price:1410,referralStatus:'selected_offer',action:{kind:'selected_offer_redirect',url:'https://www.google.com/travel/clk/f',post_data:'a=b'}}]}));
 if(!q.get('return_date')){const out=q.get('origin')==='AUH';return res.end(JSON.stringify({...base,stage:'one-way',flights:[{price:out?650:700,duration:200,booking_token:'one',segments:[out?{from:'AUH',to:'CAI',depart:'2027-07-04 12:00',arrive:'2027-07-04 14:00',airline:'Air Arabia',number:'G9 1',minutes:210}:{from:'CAI',to:'AUH',depart:'2027-09-01 12:00',arrive:'2027-09-01 16:20',airline:'Air Arabia',number:'G9 2',minutes:200}]}]}));}
 if(q.has('departure_token'))return res.end(JSON.stringify({...base,stage:'return',flights:[{price:1400,duration:200,booking_token:'ret',segments:[{from:'CAI',to:'AUH',depart:'2027-09-01 12:00',arrive:'2027-09-01 16:20',airline:'Air Arabia',number:'G9 2',minutes:200}]}]}));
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
});await page.locator('#searchBtn').click();await page.getByText('خدمة الأسعار التجريبية غير مفعّلة بعد.',{exact:true}).waitFor();await page.locator('#resultsPage .pt-more-partners summary').click();await page.getByRole('link',{name:'فتح نتائج الرحلة لدى EaseMyTrip'}).waitFor();
assert.equal(await page.locator('#resultsPage .pt-live-root').getByText('MakeMyTrip',{exact:true}).count(),1);
mode='live';await page.locator('#backHome').click();await page.locator('#searchBtn').click();
await page.locator('.pt-return-option input').waitFor();assert.equal(await page.locator('.pt-return-option input').isChecked(),true);
assert.equal(await page.locator('#pairedFlights .pt-pair > .pt-pair-leg').count(),2);
assert.match(await page.locator('#pairedFlights .pt-pair-price').innerText(),/1,400|١٬٤٠٠/);
assert.equal(await page.locator('#pairedFlights').getByText('ضمن الإجمالي',{exact:true}).count(),2);
await page.getByRole('button',{name:'فحص سعر كل اتجاه منفردًا'}).click();
await page.getByText(/مجموع التذكرتين المستقلتين/).waitFor();
assert.match(await page.locator('.pt-fare-breakdown').innerText(),/1,350|١٬٣٥٠/);
assert.match(await page.locator('#pairedFlights .pt-pair-price').innerText(),/1,400|١٬٤٠٠/);
await page.getByRole('button',{name:'مقارنة جهات الحجز'}).click();
await page.locator('.pt-airline-offer').getByText('العربية للطيران · Air Arabia',{exact:true}).waitFor();assert.equal(await page.locator('.pt-booking-offers').getByText('Mytrip',{exact:true}).count(),1);
assert.equal(await page.locator('#customComboSlot .pt-pair .pt-pair-leg').count(),2);
assert.match(await page.locator('#customComboSlot .pt-pair-price').innerText(),/آخر إجمالي من البحث/);
assert.match(await page.locator('.pt-airline-offer').innerText(),/1400|1,400|١٬٤٠٠/);
assert.match(await page.locator('.pt-airline-offer').innerText(),/2 مسافر/);
await page.locator('#backHome').click();await page.locator('.hs-tab[data-hs="hotels"]').click();
await page.evaluate(()=>{const sel=document.getElementById('hotelDest');sel.value=String(HOTEL_CITIES.findIndex(c=>c.cityEn==='Cairo'));document.getElementById('hotelCheckin').value='2027-07-04';document.getElementById('hotelCheckout').value='2027-07-08';document.getElementById('hotelGuests').value='1-2';});
await page.locator('#hotelSearchBtn').click();await page.getByText('Fixture Hotel',{exact:true}).waitFor();assert.equal(await page.locator('#hotelResultsList').getByText('EaseMyTrip',{exact:true}).count(),1);
assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: flight disabled fallback, fixture flight price, hotel quote, partner links, no browser errors');
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
