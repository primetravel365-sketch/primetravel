const {chromium}=require('playwright'),http=require('node:http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
(async()=>{const root=path.resolve(__dirname,'..');let mode='disabled';
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/live-')){
 res.setHeader('Content-Type','application/json');
 if(mode==='disabled'){res.statusCode=503;return res.end('{"error":"preview_disabled"}');}
 const q=new URL(req.url,'http://local').searchParams;
 if(req.url.startsWith('/api/live-hotels'))return res.end(JSON.stringify({source:'Test fixture',currency:'AED',retrievedAt:new Date().toISOString(),properties:[{name:'Fixture Hotel',nightly:321,rating:4.2,website:'https://example.com'}]}));
 return res.end(JSON.stringify({source:'Test fixture',currency:'AED',retrievedAt:new Date().toISOString(),stage:'outbound',flights:[{price:1234,duration:210,departure_token:'abc',segments:[{from:'AUH',to:'CAI',depart:'2027-07-04 12:00',arrive:'2027-07-04 14:00',airline:'Fixture Air',number:'XX1',minutes:210}]}]}));
 }
 const file=path.join(root,req.url==='/'?'index.html':req.url);if(!file.startsWith(root)||!fs.existsSync(file)){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':file.endsWith('.js')?'application/javascript':'text/html; charset=utf-8'});res.end(fs.readFileSync(file));
});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
try{const page=await b.newPage({viewport:{width:1440,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
await page.goto(base);await page.evaluate(()=>{
 function locate(code){for(let ci=0;ci<COUNTRIES.length;ci++){const ai=COUNTRIES[ci].airports.findIndex(a=>a.code===code);if(ai>=0)return [ci,ai]}}
 [fromIdx,fromApIdx]=locate('AUH');[toIdx,toApIdx]=locate('CAI');renderFlagDisplays();document.querySelector('.trip-tabs [data-i18n="trip_round"]').click();document.getElementById('depDate').value='2027-07-04';document.getElementById('retDate').value='2027-09-01';setPaxValue('adults',2);
});await page.locator('#searchBtn').click();await page.getByText('خدمة الأسعار التجريبية غير مفعّلة بعد.',{exact:true}).waitFor();await page.locator('#resultsPage .pt-more-partners summary').click();await page.getByRole('link',{name:'فتح نتائج الرحلة لدى EaseMyTrip'}).waitFor();
assert.equal(await page.locator('#resultsPage .pt-live-root').getByText('MakeMyTrip',{exact:true}).count(),1);
mode='live';await page.locator('#backHome').click();await page.locator('#searchBtn').click();await page.locator('.wego-air').getByText('Fixture Air',{exact:true}).waitFor();assert.match(await page.locator('#resultsPage .pt-live-root').innerText(),/1,234|١٬٢٣٤/);assert.equal(await page.locator('#resultsPage .filters').isVisible(),true);assert.equal(await page.locator('#airlineFilters input').count(),1);await page.locator('.fStops[value="0"]').uncheck();assert.equal(await page.locator('#pairedFlights .wego-card').count(),0);await page.locator('.fStops[value="0"]').check();assert.equal(await page.locator('#pairedFlights .wego-card').count(),1);
await page.locator('#backHome').click();await page.locator('.hs-tab[data-hs="hotels"]').click();
await page.evaluate(()=>{const sel=document.getElementById('hotelDest');sel.value=String(HOTEL_CITIES.findIndex(c=>c.cityEn==='Cairo'));document.getElementById('hotelCheckin').value='2027-07-04';document.getElementById('hotelCheckout').value='2027-07-08';document.getElementById('hotelGuests').value='1-2';});
await page.locator('#hotelSearchBtn').click();await page.getByText('Fixture Hotel',{exact:true}).waitFor();assert.equal(await page.locator('#hotelResultsList').getByText('EaseMyTrip',{exact:true}).count(),1);
assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: flight disabled fallback, fixture flight price, hotel quote, partner links, no browser errors');
}finally{await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
