"use strict";
const test=require("node:test"), assert=require("node:assert/strict"),M=require("../model.js");
const near=(actual,expected)=>assert.ok(Number.isFinite(actual)&&Math.abs(actual-expected)<=1e-8*Math.max(1,Math.abs(expected)),actual+" ≠ "+expected);
function fixture(){
  const s=M.create();
  Object.assign(s,{mix:[100,0,0,0],pro:100,tech:20,support:5,processing:0,fixed:500,initial:2000,horizon:3});
  Object.assign(s.profiles.trial,{volume:100,conversion:25,trialCost:10,minutes:0,wage:30,days:30,churn:10});
  return s;
}
test("Scénarios initiaux et données commerciales",()=>{
  const seeds=M.seeds(),s=seeds[1].s;
  assert.deepEqual(seeds.map(x=>M.simulate(x.s).cac),[300,70,25]);
  assert.deepEqual([s.pro,s.scale,s.growthPrice],[89,349,499]);
  assert.equal(s.profiles.trial.cap,25);
  assert.equal(s.profiles.trial.minutes,10);
  assert.equal(M.simulate(s).arpu,182);
  assert.equal(M.simulate(s).campaignHours,100/6);
});
test("Flux vérifiables à la main, renouvellement mensuel, mois offert",()=>{
  const r=M.simulate(fixture());
  assert.deepEqual(r.rows.map(x=>x.active),[0,25,47.5]);
  assert.deepEqual(r.rows.map(x=>x.mrr),[0,2500,4750]);
  assert.deepEqual(r.rows.map(x=>x.profit),[-1500,375,2062.5]);
  assert.deepEqual(r.rows.map(x=>x.cash),[500,875,2937.5]);
  near(r.profit,937.5);
  near(r.need,0);
  near(r.cac,40);
  near(r.ltv,800);
  near(r.ratio,20);
  near(r.payback,40/75);
  near(r.roi,(5437.5-3000)/3000);
  assert.equal(r.firstBreak,3);
  near(r.last.lostMrr,250);
  near(r.last.netMrr,2250);
  near(r.last.arr,57000);
});
test("Une campagne et une seule commission sur la mensualité nette",()=>{
  const s=fixture();
  s.cadence="once";
  Object.assign(s,{discount:10,addon:5,overage:12,setup:60});
  Object.assign(s.profiles.trial,{commissionOn:true,commission:30});
  const r=M.simulate(s);
  near(r.arpu,95);
  assert.deepEqual(r.rows.map(x=>x.commission),[0,712.5,0]);
  near(r.rows[1].mrr,2375);
  near(r.rows[1].revenue,4175);
  near(r.cohortSpend,1712.5);
  near(r.last.acquisition,0);
});
test("0 % de conversion et 100 € par essai",()=>{
  const s=fixture();
  Object.assign(s.profiles.trial,{conversion:0,trialCost:100});
  const r=M.simulate(s);
  assert.equal(r.cac,null);
  assert.equal(r.techCac,null);
  assert.equal(r.arpuReal,null);
  assert.equal(r.totalWon,0);
  assert.equal(r.totalRevenue,0);
  assert.equal(r.roi,-1);
  assert.equal(r.trialBudget,10000);
  assert.equal(r.exposure,2500);
  assert.equal(r.need,29500);
});
test("Churn nul et churn total",()=>{
  const s=fixture();
  s.horizon=60;
  s.profiles.trial.churn=0;
  let r=M.simulate(s);
  assert.equal(r.ltv,Infinity);
  assert.equal(r.life,Infinity);
  assert.equal(r.last.active,1475);
  near(r.last.ltvToDate,4800);
  s.profiles.trial.churn=100;
  r=M.simulate(s);
  assert.equal(r.last.active,25);
  near(r.ltv,80);
  near(r.last.ltvToDate,80);
});
test("Absence de prospects, de conversion et d’investissement",()=>{
  const s=fixture();
  s.profiles.trial.volume=0;
  s.fixed=0;
  const r=M.simulate(s);
  for(const k of ["roi","roas","cac","ratio","payback","minConversion","arpuReal","runway"])assert.equal(r[k],null,k);
  near(r.cash,2000);
  assert.equal(r.firstBreak,null);
});
test("Funnel complet sans cumul avec le nombre d’essais saisi",()=>{
  const s=fixture();
  Object.assign(s.profiles.trial,{entry:"funnel",leads:1000,response:40,booking:50,attendance:80,activation:50,volume:8000,conversion:25});
  const r=M.simulate(s);
  assert.deepEqual(r.f,{leads:1000,answers:400,booked:200,demos:160,entries:80,trials:80,won:20});
  near(r.globalConversion,.02);
  near(r.trialBudget,800);
});
test("Vente directe immédiate sans essai ni coût technique gratuit",()=>{
  const s=fixture();
  s.channel="sale";
  Object.assign(s.profiles.sale,{volume:10,conversion:50,trialCost:100,days:365,minutes:10,wage:30});
  const r=M.simulate(s);
  near(r.rows[0].newPaid,5);
  near(r.rows[0].mrr,500);
  near(r.rows[0].staff,25);
  near(r.rows[0].trialSpend,0);
  near(r.cac,5);
  near(r.exposure,0);
  near(r.f.trials,0);
});
test("Hypothèses de rétention équivalentes",()=>{
  const s=fixture();
  s.profiles.trial.retention="life";
  s.profiles.trial.life=10;
  near(M.simulate(s).last.active,47.5);
});
test("Marge saisie remplace technique et paiement, support déduit une fois",()=>{
  const s=fixture();
  s.costMode="margin";
  s.margin=80;
  s.tech=900;
  s.processing=100;
  const r=M.simulate(s);
  near(r.rows[1].marginGross,2000);
  near(r.rows[1].contribution,1875);
  near(r.rows[1].profit,375);
});
test("Cohortes à maturité selon la durée",()=>{
  for(const [days,first] of [[0,1],[1,2],[30,2],[31,3],[60,3],[365,14]]){
    const s=fixture();
    s.cadence="once";
    s.horizon=15;
    s.profiles.trial.days=days;
    const r=M.simulate(s);
    assert.equal(r.rows.find(x=>x.newPaid>0).month,first);
    near(r.totalWon,25);
  }
});
test("ROI et ROAS attribué, écarts entre dépenses et revenus",()=>{
  const s=fixture();
  s.profiles.trial.ads=200;
  s.profiles.trial.mediaShare=30;
  const r=M.simulate(s);
  near(r.roas,r.totalRevenue*.3/600);
  near(r.roi,(r.totalContribution-r.totalAcq)/r.totalAcq);
});
test("Conversion minimale recalculée au seuil, récupération du CAC et couverture",()=>{
  const s=fixture();
  s.cadence="once";
  const threshold=M.simulate(s).minConversion;
  s.profiles.trial.conversion=threshold*100;
  const r=M.simulate(s);
  near(r.roi,0);
  assert.equal(r.minClients,7);
  near(r.payback,r.cac/75);
});
test("Trésorerie entièrement financée au point bas",()=>{
  const s=fixture();
  s.initial=0;
  let r=M.simulate(s);
  near(r.need,1500);
  assert.deepEqual(r.negative,[1,2]);
  s.initial=r.need;
  r=M.simulate(s);
  near(r.low,0);
  near(r.need,0);
});
test("Frais récurrents, CA par formule, agrégation du mix",()=>{
  const s=fixture();
  Object.assign(s,{discount:25,addon:10,overage:15,setup:20,processing:5,mix:[25,25,25,25]});
  const r=M.simulate(s);
  near(r.last.revenue,r.last.mrr+15*r.last.active+20*r.last.newPaid);
  near(r.planMrr.reduce((a,b)=>a+b),r.last.mrr);
  near(r.last.marginGross,r.last.revenue*.95-r.last.active*20);
  near(r.arpuReal,r.arpu);
});
test("Financement non soutenable et marges négatives",()=>{
  const s=fixture();
  Object.assign(s,{pro:1,tech:20,fixed:10000});
  const r=M.simulate(s);
  assert.ok(r.ltv<0);
  assert.equal(r.payback,null);
  assert.equal(r.minClients,null);
  assert.equal(r.minConversion,null);
  near(r.runway,0);
});
test("Croissance mensuelle du volume, budgets fixes par campagne",()=>{
  const s=fixture();
  Object.assign(s.profiles.trial,{growth:100,ads:20});
  const r=M.simulate(s);
  assert.deepEqual(r.rows.map(x=>x.entries),[100,200,400]);
  assert.deepEqual(r.rows.map(x=>x.ads),[20,20,20]);
  s.profiles.trial.growth=-100;
  assert.deepEqual(M.simulate(s).rows.map(x=>x.entries),[100,0,0]);
});
test("Sensibilité ARPU × CAC, substitution de l’investissement",()=>{
  const s=fixture();
  const r=M.simulate(s,{arpu:150,cac:20});
  near(r.rows[0].acquisition,500);
  near(r.rows[1].mrr,3750);
  near(r.cac,20);
  near(r.payback,20/125);
});
test("Validation stricte du mix, des bornes et des canaux",()=>{
  const s=fixture();
  assert.deepEqual(M.validate(s),s);
  for(const mutate of [x=>x.mix=[70,20,20,0],x=>x.horizon=0,x=>x.profiles.trial.trialCost=101,x=>x.profiles.sale.useTrial=true,x=>x.start="2026-13",x=>x.channel="autre"]){
    const t=structuredClone(s);
    mutate(t);
    assert.throws(()=>M.validate(t));
  }
});
test("Bornes minimales et maximales des paramètres sur 1 et 60 mois",()=>{
  for(const side of [1,2])for(const h of [1,60])for(const entry of ["funnel","direct"]){
    const s=fixture();
    for(const k of M.globalKeys)s[k]=M.fields[k][side];
    const p=s.profiles.trial;
    for(const k of M.channelKeys)p[k]=M.fields[k][side];
    Object.assign(p,{entry,commissionOn:true});
    s.horizon=h;
    M.validate(s);
    const r=M.simulate(s);
    assert.equal(r.rows.length,h);
    for(const row of r.rows)for(const v of Object.values(row))assert.ok(v===null||Number.isFinite(v));
  }
});
test("Invariants de conservation sur 400 configurations reproductibles",()=>{
  let seed=20261130;
  const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  for(let n=0;n<400;n++){
    const s=fixture(),p=s.profiles.trial;
    s.horizon=1+Math.floor(rnd()*60);
    s.initial=rnd()*30000;
    s.setup=rnd()*400;
    s.overage=rnd()*42;
    s.cadence=rnd()<.5?"once":"monthly";
    s.costMode=rnd()<.5?"detail":"margin";
    Object.assign(p,{days:Math.floor(rnd()*120),conversion:rnd()*100,churn:rnd()*100,trialCost:rnd()*100,growth:rnd()*25-10,useTrial:rnd()<.7,commissionOn:rnd()<.5,ads:rnd()*1000});
    const r=M.simulate(s);
    let prev=0,lastMrr=0;
    for(const row of r.rows){
      near(row.active,prev+row.newPaid-row.lost);
      near(row.mrr-lastMrr,row.netMrr);
      near(row.cash,s.initial+row.cumulative);
      near(row.profit,row.revenue-row.cost);
      near(row.totalRevenue-row.totalCost,row.cumulative);
      const cohortSum=r.cohorts.filter(c=>c.first<=row.month).reduce((a,c)=>a+c.payers*(1-r.churn)**(row.month-c.first),0);
      near(row.active,cohortSum);
      prev=row.active;
      lastMrr=row.mrr;
    }
  }
});
