const URL='https://pvspphmdonxvsgicmylp.supabase.co/rest/v1/';
function productionEnabled(flag){return process.env.VERCEL_ENV==='production'&&process.env.PUBLIC_LIVE_ENABLED==='true'&&process.env[flag]==='true';}
function searchEnabled(flag){return (process.env.VERCEL_ENV==='preview'&&process.env[flag]==='true')||productionEnabled(flag);}
async function rpc(name,args,fetcher=fetch){
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;if(!key)throw Error('missing_config');
 const r=await fetcher(URL+'rpc/'+name,{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error('database_unavailable');return r.json();
}
async function reserveSearch(){
 if(process.env.VERCEL_ENV!=='production')return true;
 const cap=Number(process.env.PUBLIC_DAILY_SEARCH_CAP);
 if(!Number.isSafeInteger(cap)||cap<1||cap>10000)return false;
 return (await rpc('reserve_public_search',{p_cap:cap}))===true;
}
module.exports={searchEnabled,productionEnabled,reserveSearch,rpc};
