// Read-only release gate; no access to the private backend.
import assert from 'node:assert/strict';
const MAX_AGE=6*60*60*1000;
const context='backend/compatibility';
function approved(status,sha,now=Date.now()) {
  if(status.sha!==sha) return false;
  const s=status.statuses?.find(x=>x.context===context);
  if(!s || s.state!=='success' || s.creator?.login!=='matiz311') return false;
  const age=now-Date.parse(s.created_at);
  return Number.isFinite(age)&&age>=0&&age<=MAX_AGE;
}
if(process.argv.includes('--self-test')){
  const sha='a'.repeat(40), now=Date.now();
  const valid={context,state:'success',creator:{login:'matiz311'},created_at:new Date(now).toISOString()};
  assert(approved({sha,statuses:[valid]},sha,now));
  assert(!approved({sha,statuses:[]},sha,now));
  assert(!approved({sha,statuses:[{...valid,state:'pending'}]},sha,now));
  assert(!approved({sha,statuses:[{...valid,state:'failure'}]},sha,now));
  assert(!approved({sha,statuses:[{...valid,creator:{login:'other'}}]},sha,now));
  assert(!approved({sha,statuses:[valid]},'b'.repeat(40),now));
  assert(!approved({sha,statuses:[{...valid,created_at:new Date(now-MAX_AGE-1).toISOString()}]},sha,now));
  console.log('Release gate self-tests passed');
} else {
  const sha=process.env.GITHUB_SHA;
  if(!/^[a-f0-9]{40}$/.test(sha||'')||process.env.GITHUB_REPOSITORY!=='matiz311/FrontEndBalilla') throw Error('Invalid release context');
  const r=await fetch('https://api.github.com/repos/matiz311/FrontEndBalilla/commits/'+sha+'/status',{
    headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+process.env.GH_TOKEN,'X-GitHub-Api-Version':'2022-11-28'}});
  if(!r.ok||!approved(await r.json(),sha)) throw Error('Release blocked: backend/compatibility missing, negative, stale or not from the configured identity. Request integration owner review.');
  console.log('Backend compatibility approval present for exact release SHA');
}
