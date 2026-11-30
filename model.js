/* Independent calculation engine. Monetary inputs are in EUR, percentages in points. */
"use strict";
const Model = (() => {
  const plans = ["Pro", "Scale", "Growth", "Enterprise"];
  const channels = {
    trial: "Essai gratuit",
    sale: "Vente directe",
    phone: "Cold calling",
    linkedin: "Prospection LinkedIn",
    email: "Cold emailing",
    ads: "Publicité payante",
    rep: "Commerciaux indépendants",
    referral: "Parrainage",
    organic: "Acquisition organique"
  };
  // label, minimum, maximum, precision step, unit, initial value
  const fields = {
    leads:["Prospects contactés",0,100000,1,"",1000],
    response:["Taux de réponse",0,100,0.1,"%",40],
    booking:["Réservation après réponse",0,100,0.1,"%",50],
    attendance:["Présence aux démos",0,100,0.1,"%",80],
    activation:["Activation après démo",0,100,0.1,"%",62.5],
    volume:["Entrées par campagne",0,10000,1,"",100],
    conversion:["Conversion en clients",0,100,0.1,"%",25],
    trialCost:["Coût moyen par essai",0,100,0.01,"€",12.5],
    cap:["Plafond technique par essai",0,100,0.01,"€",25],
    days:["Durée de l’essai",0,365,1,"j",30],
    minutes:["Onboarding par utilisateur",0,480,0.1,"min",10],
    wage:["Coût horaire chargé",0,1000,0.1,"€/h",30],
    ads:["Budget publicitaire",0,1000000,0.01,"€",0],
    software:["Logiciels de prospection",0,1000000,0.01,"€",0],
    mediaShare:["Part du CA attribuée à la publicité",0,100,0.1,"%",0],
    outbound:["Autres frais de campagne",0,1000000,0.01,"€",0],
    commission:["Commission unique",0,100,0.1,"%",30],
    churn:["Churn mensuel",0,100,0.1,"%",4],
    life:["Durée de vie moyenne",1,1200,0.1,"mois",25],
    growth:["Croissance mensuelle des entrées", -100,100,0.1,"%",0],
    pro:["Prix Pro",0,1000000,0.01,"€",89],
    scale:["Prix Scale",0,1000000,0.01,"€",349],
    growthPrice:["Prix Growth",0,1000000,0.01,"€",499],
    enterprise:["Prix Enterprise",0,1000000,0.01,"€",799],
    addon:["Options récurrentes par client",0,100000,0.01,"€",0],
    overage:["Dépassements par client et par mois",0,100000,0.01,"€",0],
    setup:["Installation par nouveau client",0,100000,0.01,"€",0],
    discount:["Remise sur l’abonnement",0,100,0.1,"%",0],
    tech:["Technique par client et par mois",0,100000,0.01,"€",25],
    support:["Support par client et par mois",0,100000,0.01,"€",5],
    processing:["Frais sur les encaissements",0,100,0.01,"%",2],
    margin:["Marge brute saisie",0,100,0.1,"%",80],
    fixed:["Coûts fixes mensuels",0,10000000,0.01,"€",1500],
    initial:["Trésorerie initiale",0,100000000,0.01,"€",25000],
    horizon:["Horizon de projection",1,60,1,"mois",12]
  };
  const channelKeys = "leads response booking attendance activation volume conversion trialCost cap days minutes wage ads software mediaShare outbound commission churn life growth".split(" ");
  const globalKeys = Object.keys(fields).filter(k=>!channelKeys.includes(k));
  const enumGlobal={costMode:["detail","margin"],cadence:["monthly","once"]};
  const enumChannel={entry:["direct","funnel"],retention:["churn","life"],commissionOn:[false,true],useTrial:[false,true]};
  const defaultMonth=()=>{
    const d=new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")
  };
  function profile(key){
    const p=Object.fromEntries(channelKeys.map(k=>[k,fields[k][5]]));
    Object.assign(p,{entry:"direct",retention:"churn",commissionOn:key==="rep",useTrial:key!=="sale"});
    if(key==="ads") Object.assign(p,{ads:1000,mediaShare:100});
    if(key==="phone") Object.assign(p,{entry:"funnel",outbound:300});
    if(key==="email") Object.assign(p,{entry:"funnel",software:80,response:12});
    if(key==="linkedin") Object.assign(p,{entry:"funnel",software:100,response:25});
    if(key==="referral") Object.assign(p,{outbound:150});
    return p;
  }
  function create(){
    return {
      ...Object.fromEntries(globalKeys.map(k=>[k,fields[k][5]])),
      channel:"trial",
      start:defaultMonth(),
      mix:[70,20,10,0],
      costMode:"detail",
      cadence:"monthly",
      profiles:Object.fromEntries(Object.keys(channels).map(k=>[k,profile(k)]))
    };
  }
  function validate(x){
    function numbers(obj,keys){
      return keys.every(k=>{
        const v=obj?.[k],f=fields[k];
        return Number.isFinite(v)&&v>=f[1]&&v<=f[2]&&(f[3]!==1||Number.isInteger(v));
      })
    }
    function enums(o,opts){
      return Object.entries(opts).every(([k,values])=>values.includes(o?.[k]))
    }
    if(!x||!Object.hasOwn(channels,x.channel)||!numbers(x,globalKeys)||!enums(x,enumGlobal)||
    typeof x.start!=="string"||!/^\d{4}-(0[1-9]|1[0-2])$/.test(x.start)||Number(x.start.slice(0,4))<1000||
    !Array.isArray(x.mix)||x.mix.length!==4||x.mix.some(n=>!Number.isFinite(n)||n<0||n>100)||Math.abs(x.mix.reduce((a,b)=>a+b,0)-100)>1e-7)
    throw Error("Hypothèses, période ou répartition invalides.");
    for(const k of Object.keys(channels)){
      if(!numbers(x.profiles?.[k],channelKeys)||!enums(x.profiles[k],enumChannel)||(k==="sale"&&x.profiles[k].useTrial))throw Error("Profil de canal invalide.");
    }
    // Copy only documented, typed parameters. Free text never enters share links.
    const out=create();
    for(const k of [...globalKeys,...Object.keys(enumGlobal),"channel","start"])out[k]=x[k];
    out.mix=x.mix.slice();
    for(const id of Object.keys(channels))for(const k of [...channelKeys,...Object.keys(enumChannel)])out.profiles[id][k]=x.profiles[id][k];
    return out;
  }
  function funnel(p){
    const direct=p.entry==="direct";
    const leads=direct?null:p.leads,answers=direct?null:leads*p.response/100;
    const booked=direct?null:answers*p.booking/100, demos=direct?null:booked*p.attendance/100;
    const entries=direct?p.volume:demos*p.activation/100;
    return {leads,answers,booked,demos,entries,trials:p.useTrial?entries:0,won:entries*p.conversion/100};
  }
  const divide=(n,d)=>d>0?n/d:null;
  const gross=(s,revenue,active)=>s.costMode==="margin"?revenue*s.margin/100:revenue*(1-s.processing/100)-active*s.tech;
  function simulate(s, options={}){
    const p=s.profiles[options.channel||s.channel], h=options.horizon??s.horizon;
    const f=funnel(p), churn=p.retention==="life"?1/p.life:p.churn/100;
    const prices=[s.pro,s.scale,s.growthPrice,s.enterprise].map(v=>v*(1-s.discount/100));
    const price=prices.reduce((a,b,i)=>a+b*s.mix[i]/100,0)+s.addon;
    const arpu=options.arpu??price, delay=p.useTrial?Math.ceil(p.days/30):0;
    const grossUnit=gross(s,arpu,1), unit=grossUnit-s.support;
    const commissionUnit=p.commissionOn?arpu*p.commission/100:0;
    const perEntry=p.useTrial?p.trialCost:0,hourCost=p.minutes*p.wage/60;
    const campaignHours=(p.useTrial?f.entries:f.won)*p.minutes/60;
    const trialBudget=f.entries*perEntry, acquisitionBase=trialBudget+(p.useTrial?f.entries*hourCost:0)+p.ads+p.software+p.outbound;
    const atConversion=commissionUnit+(p.useTrial?0:hourCost);
    const cohortSpend=acquisitionBase+f.won*atConversion;
    const cac=options.cac??divide(cohortSpend,f.won);
    const ltv=churn>0?grossUnit/churn:grossUnit>0?Infinity:grossUnit<0?-Infinity:0;
    const payback=cac===null?null:cac===0?0:unit>0?cac/unit:null;
    const rows=[], cohorts=[];
    let active=0,totalRevenue=0,totalCost=0,totalAcq=0,totalGross=0,totalContribution=0,totalWon=0;
    let cash=s.initial,low=cash,lowMonth=0,firstBreak=null,firstPositive=null,negative=[],totalEntries=0,totalAds=0,totalHours=0;
    for(let i=0;i<h;i++){
      const runs=i===0||s.cadence==="monthly", mult=runs?(1+p.growth/100)**i:0;
      const entries=f.entries*mult, prev=active;
      const matureEntries=delay===0?entries:(rows[i-delay]?.entries??0);
      const newPaid=matureEntries*p.conversion/100;
      const lost=prev*churn;
      active=prev-lost+newPaid;
      const mrr=active*arpu,revenue=mrr+active*s.overage+newPaid*s.setup;
      const marginGross=gross(s,revenue,active),contribution=marginGross-active*s.support;
      const trials=entries*perEntry, hours=(p.useTrial?entries:newPaid)*p.minutes/60;
      const commission=newPaid*commissionUnit, ads=runs?p.ads:0,software=runs?p.software:0,outbound=runs?p.outbound:0;
      const operatingCampaign=ads+software+outbound+trials+hours*p.wage+commission;
      const acquisition=options.cac===undefined?operatingCampaign:entries*p.conversion/100*options.cac;
      const cost=revenue-contribution+acquisition+s.fixed, profit=contribution-acquisition-s.fixed;
      totalRevenue+=revenue;
      totalCost+=cost;
      totalAcq+=acquisition;
      totalGross+=marginGross;
      totalContribution+=contribution;
      totalWon+=newPaid;
      totalEntries+=entries;
      totalHours+=hours;
      totalAds+=ads;
      cash+=profit;
      if(cash<low){low=cash;lowMonth=i+1}
      if(cash< -1e-8)negative.push(i+1);
      if(firstBreak===null&&totalRevenue>0&&totalRevenue-totalCost>=-1e-8)firstBreak=i+1;
      if(firstPositive===null&&revenue>0&&profit>=-1e-8)firstPositive=i+1;
      const grossCosts=revenue-marginGross;
      const row={
        month:i+1,
        entries,
        trials:p.useTrial?entries:0,
        newPaid,
        lost,
        active,
        mrr,
        arr:mrr*12,
        newMrr:newPaid*arpu,
        lostMrr:lost*arpu,
        netMrr:(newPaid-lost)*arpu,
        revenue,
        cost,
        profit,
        cash,
        totalRevenue,
        totalCost,
        cumulative:totalRevenue-totalCost,
        contribution,
        marginGross,
        acquisition,
        totalAcq,
        totalWon,
        roi:divide(totalContribution-totalAcq,totalAcq),
        totalHours,
        grossCosts,
        support:active*s.support,
        trialSpend:trials,
        staff:hours*p.wage,
        commission,
        ads,
        software,
        outbound,
        fixed:s.fixed,
        ltvToDate:churn===0?grossUnit*(i+1):grossUnit*(1-(1-churn)**(i+1))/churn
      };
      rows.push(row);
      cohorts.push({start:i+1,entries,payers:entries*p.conversion/100,first:i+1+delay});
    }
    const last=rows.at(-1),profit=last.cumulative,burn=Math.max(0,-last.profit);
    const commonCash={cash,low,lowMonth,need:Math.max(0,-low),negative,firstBreak,firstPositive,burn,runway:divide(Math.max(0,cash),burn)};
    // Campaign break-even at horizon for the first cohort, excluding company overhead.
    const months=Math.max(0,h-delay), annuity=churn===0?months:(1-(1-churn)**months)/churn;
    const firstContribution=months?gross(s,s.setup,0):0;
    const lifetimeWindow=annuity*(gross(s,arpu+s.overage,1)-s.support)+firstContribution-(months?atConversion:0);
    const minConversion=divide(acquisitionBase,f.entries*lifetimeWindow);
    const coverUnit=gross(s,arpu+s.overage,1)-s.support;
    const coverage=divide(s.fixed+last.acquisition,coverUnit);
    return {
      s,
      p,
      f,
      rows,
      cohorts,
      last,
      h,
      churn,
      delay,
      arpu,
      prices,
      grossUnit,
      unit,
      commissionUnit,
      cac,
      arpuReal:divide(last.mrr,last.active),
      periodCac:divide(totalAcq,totalWon),
      ltv,
      ratio:cac===null?null:divide(ltv,cac),
      payback,
      cohortSpend,
      trialBudget,
      techCac:divide(trialBudget,f.won),
      exposure:f.trials*p.cap,
      campaignHours,
      human:campaignHours*p.wage,
      globalConversion:divide(f.won,f.leads),
      life:churn===0?Infinity:1/churn,
      totalEntries,
      totalWon,
      totalRevenue,
      totalCost,
      totalAcq,
      totalGross,
      totalContribution,
      profit,
      roi:divide(totalContribution-totalAcq,totalAcq),
      roas:divide(totalRevenue*p.mediaShare/100,totalAds),
      minConversion,
      minClients:coverage===null?null:Math.ceil(Math.max(0,coverage)-1e-10),
      planMrr:s.mix.map((w,i)=>last.active*w/100*(prices[i]+s.addon)),
      ...commonCash
    };
  }
  function seeds(){
    return [["Pessimiste",25,10,8],["Intermédiaire",12.5,25,4],["Optimiste",5,40,2]].map(([name,cost,conv,churn],i)=>{
      const s=create();
      Object.assign(s.profiles.trial,{trialCost:cost,conversion:conv,churn});
      return {id:"base"+i,name,s};
    })
  }
  return {plans,channels,fields,channelKeys,globalKeys,enumChannel,enumGlobal,create,validate,profile,simulate,seeds,funnel,divide,gross};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=Model;
