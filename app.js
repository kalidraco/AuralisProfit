"use strict";
const {esc,icon,clr,num,fmt,money,date,tip,help,spark,curve,bars,donut}=View;
const {fields,channels,plans,simulate,divide}=Model;
const store=Storage.load(), restored=Storage.restoreHash(store);
let page="overview", chartMetric="mrr", cmpMetric="mrr", matrixKey="costConv", matrixMetric="roi", selectedCell=null, sideOpen=false, saved=true, focusChart=null;
const screens={
  overview:["Vue d’ensemble","Overview","Les indicateurs clés de votre stratégie d’acquisition."],
  acquisition:["Acquisition","Acquisition","Paramétrez le canal, le parcours commercial et le coût de chaque campagne."],
  unit:["Économie unitaire","Unit Economics","Mesurez la valeur d’un abonné et le temps nécessaire pour récupérer son coût d’acquisition."],
  revenue:["Prévisions de revenus","Revenue Forecast","Suivez les cohortes, les abonnements et la croissance du revenu récurrent."],
  compare:["Comparaison de scénarios","Scenario Comparison","Comparez vos hypothèses et vos canaux sur une durée commune."],
  sensitivity:["Analyse de sensibilité","Sensitivity Analysis","Croisez deux hypothèses pour repérer les seuils de viabilité."],
  cash:["Flux de trésorerie","Cash Flow","Suivez les encaissements, les décaissements et le besoin de financement."],
  settings:["Paramètres","Settings","Ajustez les hypothèses communes et gérez vos données locales."]
};
const item=()=>store.scenarios.find(s=>s.id===store.active)||store.scenarios[0], spec=()=>item().s, profile=()=>spec().profiles[spec().channel];
const findScenario=id=>store.scenarios.find(v=>v.id===id);
const opt=(v,label,selected)=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(label)+'</option>';
const button=(label,action,ic="",cls="btn")=>'<button type="button" class="'+cls+'" data-action="'+action+'">'+(ic?icon(ic,16):'')+'<span>'+esc(label)+'</span></button>';
const series=(name,values,index=0,dash=false)=>({name,values,color:clr[index],dash});
const plotSeries=(r,key,label,color=0,dash=false)=>series(label,r.rows.map(v=>v[key]),color,dash);
const section=(title,sub,body,extra="")=>'<section class="card"><div class="cardhead"><div><h2>'+esc(title)+'</h2>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+extra+'</div>'+body+'</section>';
const summaryLine=(label,value,definition)=>'<div class="statrow">'+tip(label,definition)+'<strong>'+esc(value)+'</strong></div>';
const fieldVal=k=>Model.channelKeys.includes(k)?profile()[k]:spec()[k];
const pct=x=>fmt(x==null?null:100*x,"%",1);
const monthLabel=(r,m)=>m===null?"Non atteint":date(r.s,m)+" · M"+m;
const fixedOptions=(k,label,values)=>'<label class="choice"><span>'+esc(label)+'</span><select data-setting="'+k+'">'+Object.entries(values).map(([v,label])=>opt(v,label,String(Model.channelKeys.includes(k)||Object.hasOwn(Model.enumChannel,k)?profile()[k]:spec()[k]))).join("")+'</select></label>';
function control(k,quick=false){
  const [label,min,max,step,unit]=fields[k],value=fieldVal(k);
  const actualLabel=k==="volume"?(profile().useTrial?"Essais par campagne":"Opportunités par campagne"):label;
  const quickMax={volume:500,trialCost:100,conversion:100,churn:30,life:120};
  const sliderMax=quick?Math.min(max,Math.max(quickMax[k]||max,value)):max;
  const id=(quick?"q-":"f-")+k;
  return '<div class="control"><div class="control-head"><label for="'+id+'">'+esc(actualLabel)+'</label><div class="numinput"><input id="'+id+'" data-field="'+k+'" type="number" step="'+step+'" min="'+min+'" max="'+max+'" value="'+value+'">'+(unit?'<span>'+esc(unit)+'</span>':'')+'</div></div><input aria-label="'+esc(actualLabel)+' · curseur" data-field="'+k+'" type="range" min="'+min+'" max="'+sliderMax+'" step="'+step+'" value="'+value+'" style="--pct:'+((value-min)/(sliderMax-min)*100)+'%"></div>';
}
const controls=keys=>'<div class="controls">'+keys.map(k=>control(k)).join("")+'</div>';
function selectChannel(){
  return '<label class="choice"><span>Canal actif</span><select data-setting="channel">'+Object.entries(channels).map(([id,name])=>opt(id,name,spec().channel)).join("")+'</select></label>'
}
function header(r){
  const dateText=date(r.s,1)+" – "+date(r.s,r.h);
  return '<div class="pagehead"><div><div class="eyebrow"><i></i> SIMULATEUR D’ACQUISITION</div><h1>'+screens[page][0]+'</h1><p>'+screens[page][2]+'</p></div><div class="period">'+icon("calendar",15)+'<span>'+esc(dateText)+'</span></div></div>';
}
function shell(){
  document.documentElement.dataset.theme=store.theme;
  document.body.classList.toggle("collapsed",store.collapsed);
  document.body.classList.toggle("mobile-open",sideOpen);
  const nav=keys=>keys.map(k=>'<button class="nav '+(k===page?'active':'')+'" data-nav="'+k+'" title="'+screens[k][1]+'" '+(k===page?'aria-current="page"':'')+'>'+icon(k,18)+'<span>'+screens[k][1]+'</span></button>').join("");
  document.querySelector("#sideContent").innerHTML='<div class="brand"><img src="./assets/auralis.png" alt=""><div><b>Auralis</b><small>TECHNOLOGIES</small></div></div><div class="navblock"><small>ESPACE DE TRAVAIL</small>'+nav(["overview","acquisition","unit","revenue"])+'</div><div class="navblock"><small>ANALYSE</small>'+nav(["compare","sensitivity","cash"])+'</div><div class="sidebottom"><div class="navblock"><small>PRÉFÉRENCES</small>'+nav(["settings"])+'</div><button class="theme" data-action="theme" title="Changer de thème">'+icon(store.theme==="dark"?"sun":"moon",17)+'<span>Mode '+(store.theme==="dark"?"clair":"sombre")+'</span></button><div class="version"><i></i><span>Simulateur financier</span><b>V2.0</b></div></div>';
  document.querySelector("#topbar").innerHTML='<div class="crumb"><button data-action="side" class="iconbtn" aria-label="Ouvrir ou réduire la navigation">'+icon("panel",18)+'</button><span class="divider"></span><span class="crumbroot">Workspace</span><span class="crumbslash">/</span><b>'+screens[page][0]+'</b></div><div class="topactions"><div class="scenario-select">'+icon("layers",16)+'<select aria-label="Scénario actif" data-action="active">'+store.scenarios.map(x=>opt(x.id,x.name,store.active)).join("")+'</select></div>'+button("Partager","share","share","btn primary")+'</div>';
}
function tile(label,value,definition,ic,color,detail,values){
  return '<div class="tile"><div class="tile-head"><span class="tileicon" style="--accent:'+color+'">'+icon(ic,16)+'</span>'+tip(label,definition)+'</div><div class="tileval">'+esc(value)+'</div><div class="tilefoot"><span>'+esc(detail)+'</span>'+spark(values,color)+'</div></div>';
}
function kpis(r){
  const l=r.last;
  return '<div class="tiles">'+tile("MRR projeté",money(l.mrr),"mrr","trend",clr[0],"À la fin de M"+r.h,r.rows.map(x=>x.mrr))+
  tile("Clients actifs",num(l.active),"active","users",clr[1],num(r.totalWon,1)+" acquis sur la période",r.rows.map(x=>x.active))+
  tile("CAC complet",money(r.cac),"cac","target",clr[2],"Première cohorte",[])+
  tile("Trésorerie finale",money(r.cash),"cash","cash",clr[4],"Départ à "+money(r.s.initial),[r.s.initial,...r.rows.map(x=>x.cash)])+'</div>';
}
function horizons(r){
  return '<div class="segments" aria-label="Horizon">'+[...new Set([12,24,36,60,r.h])].sort((a,b)=>a-b).map(h=>'<button data-horizon="'+h+'" aria-pressed="'+(h===r.h)+'" class="'+(h===r.h?'on':'')+'">'+h+' M</button>').join("")+'</div>';
}
function heroPlot(r){
  const mrr=chartMetric==="mrr", vals=r.rows.map(x=>mrr?x.mrr:x.active);
  const val=vals.at(-1),unit=mrr?"€":"clients";
  return '<section class="card hero"><div class="cardhead"><div class="chart-eyebrow"><i></i> PROJECTION</div>'+horizons(r)+'</div><div class="hero-title"><div><h2>'+(mrr?'Trajectoire du MRR':'Évolution des clients actifs')+'</h2><p>'+(mrr?'Revenu récurrent mensuel':'Portefeuille après attrition')+'</p></div><div class="heronum">'+(mrr?money(val):num(val))+'<small>en M'+r.h+'</small></div></div>'+
  curve([series(mrr?"MRR projeté":"Clients actifs",vals),...(mrr?[series("Marge brute récurrente",r.rows.map(x=>x.active*r.grossUnit),1,true)]:[])],{unit,height:222})+
  '<div class="herobottom"><div class="switchtabs"><button data-graph="mrr" class="'+(mrr?'on':'')+'">MRR</button><button data-graph="active" class="'+(!mrr?'on':'')+'">Clients actifs</button></div><span>'+icon("clock",13)+' Mensuel</span></div></section>';
}
function quickPanel(r){
  const p=r.p;
  const keys=[p.entry==="direct"?"volume":"leads","conversion",p.useTrial?"trialCost":"minutes",p.retention==="churn"?"churn":"life"];
  return '<section class="card quick"><div class="cardhead"><div class="inline-title"><span class="iconbox">'+icon("settings",17)+'</span><h2>Hypothèses clés</h2></div></div><div class="quickcontrols">'+keys.map(k=>control(k,true)).join("")+'</div><button class="panel-link" data-nav="acquisition">Tous les paramètres '+icon("chev",15)+'</button></section>';
}
function insights(r){
  const result=[];
  if(r.need>0)result.push(["cash","Trésorerie à renforcer",money(r.need)+" nécessaires pour couvrir le point bas en "+date(r.s,r.lowMonth)+"."]);
  else result.push(["cash","Trésorerie disponible","Le solde le plus bas atteint "+money(r.low)+" sur les "+r.h+" mois, ouverture comprise."]);
  if(r.cac===null)result.push(["target","Aucune conversion attendue","Le CAC est indéfini. Vérifiez le volume et les taux du parcours."]);
  else if(r.payback===null)result.push(["clock","Acquisition non amortie","La contribution mensuelle unitaire est nulle ou négative."]);
  else result.push(["clock","Récupération du CAC",fmt(r.payback,"mois",2)+" après conversion, avec "+money(r.unit)+" de contribution récurrente par client et par mois."]);
  if(r.p.useTrial&&r.p.trialCost>r.p.cap)result.unshift(["acquisition","Plafond technique dépassé","Le coût moyen excède le plafond de "+money(r.p.trialCost-r.p.cap)+" par essai."]);
  else if(r.minConversion!==null&&r.p.conversion/100<r.minConversion)result.push(["target","Conversion sous le seuil","La première cohorte exige "+pct(r.minConversion)+" de conversion à M"+r.h+" pour couvrir son acquisition."]);
  else if(r.p.useTrial&&r.f.won>0&&r.p.trialCost>0)result.push(["target","Sensibilité au coût d’essai","Réduire le coût moyen de 10 % diminue le CAC de "+money(r.trialBudget*.1/r.f.won)+" par client."]);
  if(r.churn>0&&r.last.lostMrr>0)result.push(["wave","Effet de l’attrition",money(r.last.lostMrr)+" de MRR perdus en M"+r.h+" au taux de churn de "+pct(r.churn)+"."]);
  return result;
}
function insightBox(r){
  return section("Strategic Insights","Observations calculées sur le scénario actif.",'<div class="insights">'+insights(r).map(([ic,t,d])=>'<div><i>'+icon(ic,17)+'</i><div><h3>'+esc(t)+'</h3><p>'+esc(d)+'</p></div></div>').join("")+'</div>')
}
function funnelBox(r){
  const f=r.f,p=r.p;
  return section("Parcours d’acquisition","Première campagne · "+(p.entry==="funnel"?"depuis les prospects":"volume saisi directement"),bars([
    ...(p.entry==="funnel"?[{name:"Prospects contactés",value:f.leads},{name:"Réponses",value:f.answers},{name:"Rendez-vous",value:f.booked},{name:"Démonstrations",value:f.demos}]:[]),
    {name:p.useTrial?"Essais activés":"Opportunités",value:f.entries},
    {name:"Clients payants attendus",value:f.won}
  ],""))
}
function overview(r){
  return kpis(r)+'<div class="overviewgrid">'+heroPlot(r)+quickPanel(r)+'</div><div class="twogrid">'+funnelBox(r)+insightBox(r)+'</div>'
}
function statsCard(title,sub,rows){
  return section(title,sub,'<div class="statlist">'+rows.map(args=>summaryLine(...args)).join("")+'</div>')
}
function acquisition(r){
  const p=r.p,f=r.f;
  const channelBlock=section("Stratégie commerciale","Chaque canal conserve ses propres hypothèses dans ce scénario.",selectChannel()+fixedOptions("entry","Point de départ",{direct:"Volume direct",funnel:"Funnel commercial complet"})+
  (r.s.channel!=="sale"?fixedOptions("useTrial","Parcours",{true:"Avec essai",false:"Sans essai"}):'')+fixedOptions("cadence","Fréquence",{monthly:"Campagne chaque mois",once:"Campagne ponctuelle"})+
  controls(p.entry==="direct"?["volume","conversion","growth"]:["leads","response","booking","attendance","activation","conversion","growth"]));
  const acqrows=[
    ["Conversion globale",pct(r.globalConversion),"Payants attendus divisés par les prospects contactés. Indéfinie en saisie directe."],
    ["Coût technique des essais",money(r.trialBudget),"Essais activés multipliés par leur consommation moyenne."],
    ["Exposition au plafond",money(r.exposure),"exposure"],
    ["Onboarding",fmt(r.campaignHours,"h",2),"Volume d’essais × durée individuelle, ou onboarding des seuls payants en vente sans essai."],
    ["Coût humain",money(r.human),"Heures d’onboarding × coût horaire."],
    ["Acquisition complète",money(r.cohortSpend),"Budget de la cohorte, onboarding et commissions attendues inclus."],
    ["CAC technique",money(r.techCac),"techCac"],
    ["CAC complet",money(r.cac),"cac"],
    ...[["prospect",f.leads],["rendez-vous",f.booked],["démonstration",f.demos],["essai activé",f.trials]].map(([label,n])=>["Coût par "+label,money(divide(r.cohortSpend,n)),"Dépenses complètes de la première campagne divisées par le nombre de "+label+" correspondants."])
  ];
  return '<div class="twogrid alignstart"><div class="stack">'+channelBlock+section("Coûts de campagne","Budgets par lancement. Le taux de croissance s’applique au volume.",controls([...(p.useTrial?["days","trialCost","cap"]:[]),"minutes","wage","ads",...(p.ads?["mediaShare"]:[]),"software","outbound"])+fixedOptions("commissionOn","Commission commerciale",{false:"Désactivée",true:"Activée"})+(p.commissionOn?controls(["commission"]):""))+'</div><div class="stack">'+funnelBox(r)+statsCard("Économie de la campagne","Cohorte initiale, après sa conversion attendue.",acqrows)+section("Rétention du canal","Une seule hypothèse détermine l’attrition.",retentionControls())+'</div></div>';
}
function retentionControls(){
  return fixedOptions("retention","Calcul de la rétention",{churn:"Churn mensuel saisi",life:"Durée de vie moyenne saisie"})+controls([profile().retention==="churn"?"churn":"life"])
}
function unitView(r){
  const ps=Array.from({length:21},(_,i)=>i*5);
  const baseCost=r.trialBudget+(r.p.useTrial?r.human:0)+r.p.ads+r.p.software+r.p.outbound;
  const costs=ps.map(v=>{
    const n=r.f.entries*v/100;
    return n>0?baseCost/n+r.commissionUnit+(r.p.useTrial?0:r.p.wage*r.p.minutes/60):null
  });
  const rows=[
    ["CAC complet de la cohorte",money(r.cac),"cac"],
    ["CAC à l’horizon",money(r.periodCac),"Dépenses d’acquisition décaissées sur la période divisées par toutes les conversions intervenues sur cette même période."],
    ["Taux de marge brute",pct(divide(r.totalGross,r.totalRevenue)),"Marge brute cumulée divisée par le CA cumulé."],
    ["Taux de marge contributive",pct(divide(r.totalContribution,r.totalRevenue)),"Contribution cumulée divisée par le CA cumulé."],
    ["ARPU réalisé",money(r.arpuReal),"arpu"],
    ["Marge brute unitaire",money(r.grossUnit),"Marge sur les seuls revenus récurrents d’un abonné."],
    ["Contribution unitaire",money(r.unit),"Marge brute récurrente unitaire diminuée du support."],
    ["Durée de vie moyenne",fmt(r.life,"mois"),"life"],
    ["LTV simplifiée",money(r.ltv),"ltv"],
    ["LTV / CAC",fmt(r.ratio,"×",2),"ratio"],
    ["Récupération du CAC",fmt(r.payback,"mois",2),"payback"],
    ["Conversion minimale",pct(r.minConversion),"minConversion"],
    ["Clients au seuil mensuel",num(r.minClients,0),"minClients"],
    ["ROI d’acquisition",pct(r.roi),"roi"],
    ["ROAS",fmt(r.roas,"×",2),"roas"]
  ];
  return '<div class="twogrid alignstart">'+statsCard("Indicateurs unitaires","Le CAC porte sur la première cohorte. L’ARPU réalisé porte sur le dernier mois.",rows)+
  '<div class="stack">'+section("CAC selon la conversion","Coût complet par client · conversion de 0 à 100 %.",curve([series("CAC complet",costs,2)],{labels:ps.map(v=>v+" %"),axis:"Conversion",height:190}))+section("Récupération de l’investissement","Contribution récurrente après conversion, hors attrition.",curve([series("Contribution cumulée",r.rows.map(x=>x.month*r.unit),1),series("CAC initial",r.rows.map(()=>r.cac),2,true)],{height:190}))+'</div></div><div class="twogrid">'+section("Valeur de la cohorte par abonné","Marge brute récurrente cumulée en tenant compte du churn. La LTV théorique correspond à la limite.",curve([plotSeries(r,"ltvToDate","Valeur acquise",2)]))+section("Coûts cumulés","Ensemble de la projection.",costBars(r))+'</div>';
}
function costBars(r){
  const groups=[
    ["Coûts de production","grossCosts"],
    ["Support","support"],
    ["Essais techniques","trialSpend"],
    ["Onboarding","staff"],
    ["Commissions","commission"],
    ["Publicité","ads"],
    ["Logiciels","software"],
    ["Autres frais de campagne","outbound"],
    ["Coûts fixes","fixed"]
  ];
  return bars(groups.map(([name,k])=>({name,value:r.rows.reduce((a,v)=>a+v[k],0)})));
}
function table(head,rows,cls=""){
  return '<div class="tablewrap" tabindex="0"><table class="'+cls+'"><thead><tr>'+head.map(x=>'<th scope="col">'+x+'</th>').join("")+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((x,i)=>i===0?'<th scope="row">'+x+'</th>':'<td>'+x+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>';
}
function cohortGrid(r){
  const months=r.rows.map(x=>x.month), body=r.cohorts.filter(c=>c.entries>0).map(c=>[
    'M'+c.start,
    ...months.map(m=>{
      if(m<c.start)return '·';
      if(m<c.first)return '<span class="pre" title="En attente de conversion">Essai</span>';
      const v=c.payers*(1-r.churn)**(m-c.first),share=c.entries?v/c.entries:0;
      return '<span class="cohortcell" tabindex="0" style="--alpha:'+(0.06+share*.84)+'" data-tip="'+esc("Cohorte M"+c.start+" · M"+m+" · "+num(v,2)+" payants actifs · "+pct(share)+" des entrées")+'">'+num(v,1)+'</span>';
    })
  ]);
  return body.length?table(["Cohorte",...months.map(m=>"M"+m)],body,"cohort-table"):'<div class="empty">Aucune entrée dans cette projection.</div>';
}
function revenues(r){
  const l=r.last,clone=structuredClone(r.s);
  const p=clone.profiles[clone.channel];
  p.retention="churn";
  p.churn=0;
  const noChurn=simulate(clone);
  return '<div class="twogrid">'+section("Revenu récurrent mensuel","Projection des abonnements actifs.",curve([plotSeries(r,"mrr","MRR")]),horizons(r))+
  statsCard("Revenus en M"+r.h,date(r.s,r.h),[
    ["MRR",money(l.mrr),"mrr"],
    ["ARR",money(l.arr),"arr"],
    ["ARPU",money(r.arpuReal),"arpu"],
    ["Nouveau MRR",money(l.newMrr),"newMrr"],
    ["MRR perdu",money(l.lostMrr),"lostMrr"],
    ["Variation nette du MRR",money(l.netMrr),"netMrr"],
    ["CA du mois",money(l.revenue),"revenue"],
    ["CA cumulé",money(r.totalRevenue),"revenue"]
  ])+
  section("Clients actifs","Abonnements en fin de mois.",curve([plotSeries(r,"active","Clients actifs",1)],{unit:"clients"}))+
  section("Impact du churn","Trajectoire du même scénario avec et sans résiliation.",curve([plotSeries(r,"mrr","Churn appliqué"),plotSeries(noChurn,"mrr","Sans churn",1,true)]))+
  section("Répartition des abonnements","Part des nouveaux clients par formule.",donut(r.s.mix))+
  section("MRR par abonnement","Après remise, options récurrentes réparties selon le mix.",bars(plans.map((name,i)=>({name,value:r.planMrr[i]}))))+'</div>'+
  section("Cohortes d’utilisateurs","Une ligne par campagne. Chaque case indique les payants encore actifs ce mois-là.",cohortGrid(r))+
  section("Offre et revenus","Les prix et le mix se règlent dans les paramètres du scénario.",button("Modifier l’offre","pricing","settings"));
}
function cashView(r){
  const rows=[
    ["Résultat cumulé",money(r.profit),"profit"],
    ["Premier équilibre cumulé",monthLabel(r,r.firstBreak),"firstBreak"],
    ["Premier mois rentable",monthLabel(r,r.firstPositive),"Premier mois avec des revenus et un résultat mensuel positif ou nul."],
    ["Burn net de fin de période",money(r.burn),"burn"],
    ["Runway à la clôture",fmt(r.runway,"mois",1),"runway"],
    ["Financement complémentaire",money(r.need),"need"],
    ["Mois à découvert",r.negative.length?r.negative.map(m=>"M"+m).join(", "):"Aucun","Clôtures mensuelles avec un solde négatif."]
  ];
  return '<div class="twogrid">'+section("Projection de trésorerie","Solde après encaissements et décaissements.",curve([plotSeries(r,"cash","Trésorerie",1)]),horizons(r))+
  statsCard("Risque de liquidité","Analyse des clôtures mensuelles.",rows)+section("Seuil de rentabilité","Croisement du CA cumulé et des dépenses cumulées.",curve([plotSeries(r,"totalRevenue","Revenus"),plotSeries(r,"totalCost","Coûts",3,true)]))+
  section("Résultat opérationnel","Après support, acquisition et coûts fixes.",curve([plotSeries(r,"profit","Mensuel",1),plotSeries(r,"cumulative","Cumulé",2)]))+'</div>'+
  section("Journal mensuel","Flux en euros, hors fiscalité et financement externe.",table(["Mois","Entrées","Sorties","Solde mensuel","Résultat cumulé","Trésorerie"],r.rows.map(x=>[date(r.s,x.month),money(x.revenue),money(x.cost),money(x.profit),money(x.cumulative),'<span class="'+(x.cash<0?'bad':'')+'">'+money(x.cash)+'</span>'])),button("Exporter","csv","download"));
}
const cmpKeys={mrr:["MRR","mrr","€"],cash:["Trésorerie","cash","€"],cumulative:["Résultat cumulé","cumulative","€"],active:["Clients actifs","active","clients"]};
const compareRows=[
  ["CAC complet par cohorte","cac",r=>r.cac,"€",-1],
  ["CAC à l’horizon","Acquisition cumulée décaissée divisée par les nouveaux payants cumulés.",r=>r.periodCac,"€",-1],
  ["MRR final","mrr",r=>r.last.mrr,"€",1],
  ["ARR final","arr",r=>r.last.arr,"€",1],
  ["LTV simplifiée","ltv",r=>r.ltv,"€",1],
  ["Marge brute cumulée","gross",r=>r.totalGross,"€",1],
  ["Contribution cumulée","contribution",r=>r.totalContribution,"€",1],
  ["ROI d’acquisition","roi",r=>r.roi===null?null:r.roi*100,"%",1],
  ["Payback","payback",r=>r.payback,"mois",-1],
  ["Trésorerie finale","cash",r=>r.cash,"€",1],
  ["Financement minimal","need",r=>r.need,"€",-1],
  ["Clients acquis","totalWon",r=>r.totalWon,"",1],
  ["Résultat cumulé","profit",r=>r.profit,"€",1],
  ["Onboarding cumulé","Heures de travail attendues sur l’ensemble des campagnes lancées à l’horizon.",r=>r.last.totalHours,"h",-1]
];
const metricFormat=(n,u)=>u==="€"?money(n):fmt(n,u,2);
function rankValues(items,get,dir){
  const valid=items.map(o=>[o.name,get(o.r)]).filter(([,n])=>n!=null&&!Number.isNaN(n));
  if(!valid.length)return "n.d.";
  const best=dir===1?Math.max(...valid.map(x=>x[1])):Math.min(...valid.map(x=>x[1]));
  const wins=valid.filter(x=>x[1]===best||Math.abs(x[1]-best)<1e-8).map(x=>x[0]);
  return wins.length===valid.length&&wins.length>1?"Égalité":wins.join(" / ");
}
function scenarioActions(){
  return '<div class="btnrow">'+[["Créer","new","plus"],["Dupliquer","duplicate","copy"],["Renommer","rename",""],["Supprimer","delete",""]].map(x=>button(...x)).join("")+'</div>'
}
function comparison(r){
  const all=store.selected.map(findScenario).filter(Boolean).map(x=>({...x,r:simulate(x.s,{horizon:r.h})})),base=all[0], [metric,key,unit]=cmpKeys[cmpMetric];
  const choose='<div class="checks">'+store.scenarios.map(x=>'<label><input type="checkbox" data-compare="'+esc(x.id)+'" '+(store.selected.includes(x.id)?'checked':'')+'>'+esc(x.name)+'</label>').join("")+'</div>';
  const scenarioRows=compareRows.map(([label,def,get,u,dir])=>{
    const ref=get(base.r);
    return [
      tip(label,def),
      ...all.map((x,i)=>{
        const n=get(x.r),delta=Number.isFinite(n)&&Number.isFinite(ref)?n-ref:null;
        const relative=delta!==null&&ref!==0?delta/Math.abs(ref):null;
        return '<b>'+esc(metricFormat(n,u))+'</b>'+(i?'<small class="delta '+(delta*dir>0?'good':delta*dir<0?'bad':'')+'">'+(delta>0?'+':'')+esc(metricFormat(delta,u==="%"?"pts":u))+' · '+(relative>0?'+':'')+pct(relative)+'</small>':'<small class="delta">Référence</small>');
      })
    ];
  });
  const channelsTable=Object.entries(channels).map(([id,name])=>{
    const rs=[3,12,36].map(h=>simulate(r.s,{channel:id,horizon:h}));
    return [esc(name),...rs.map(v=>pct(v.roi)),money(rs[1].cac),money(rs[1].need),'<button class="smallbtn" data-channel="'+id+'">Configurer</button>']
  });
  const channelRanks=[3,12,36].map(h=>{
    const sims=Object.entries(channels).map(([id,name])=>({name,r:simulate(r.s,{channel:id,horizon:h})}));
    return '<span><small>M'+h+' · ROI maximal</small><b>'+esc(rankValues(sims,v=>v.roi,1))+'</b></span>'
  }).join("");
  return section("Scénarios comparés","Sélectionnez jusqu’à cinq scénarios. Le premier sélectionné sert de référence.",choose+scenarioActions())+
  section("Trajectoires comparées","Même horizon pour tous les scénarios, alignement par mois relatif.",curve(all.map((x,i)=>series(x.name,x.r.rows.map(row=>row[key]),i)),{unit})+
  '<div class="rankstrip">'+[["Résultat maximal",v=>v.profit,1],["Financement minimal",v=>v.need,-1],["ROI maximal",v=>v.roi,1]].map(([l,g,d])=>'<span><small>'+l+'</small><b>'+esc(rankValues(all,g,d))+'</b></span>').join("")+'</div>',
  '<select aria-label="Courbe à comparer" data-view="cmpMetric">'+Object.entries(cmpKeys).map(([k,v])=>opt(k,v[0],cmpMetric)).join("")+'</select>')+
  section("Comparatif financier","Écarts absolus et relatifs à la référence · horizon "+r.h+" mois.",table(["Indicateur",...all.map(x=>esc(x.name))],scenarioRows),horizons(r))+
  section("Stratégies commerciales","Chaque ligne simule un canal isolé avec le prix et les charges du scénario actif. Les horizons sont indépendants.",table(["Canal","ROI · M3","ROI · M12","ROI · M36","CAC","Financement · M12","Paramètres"],channelsTable)+'<div class="rankstrip">'+channelRanks+'</div>');
}
const matrices={
  costConv:["Coût par essai × conversion","trialCost","conversion"],
  convChurn:["Conversion × churn","conversion","churn"],
  arpuCac:["ARPU × CAC","arpu","cac"],
  volumeCost:["Nombre d’essais × coût moyen","volume","trialCost"],
  marginRet:["Marge contributive × rétention","contrib","retain"]
};
const heatMetrics={
  roi:["ROI d’acquisition",r=>r.roi==null?null:r.roi*100,"%"],
  cac:["CAC complet",r=>r.cac,"€"],
  profit:["Résultat cumulé",r=>r.profit,"€"],
  mrr:["MRR final",r=>r.last.mrr,"€"],
  payback:["Délai de récupération",r=>r.payback,"mois"]
};
const axisNames={
  trialCost:["Coût par essai","€"],
  conversion:["Conversion","%"],
  churn:["Churn","%"],
  arpu:["ARPU","€"],
  cac:["CAC","€"],
  volume:["Essais par campagne",""],
  contrib:["Marge contributive","%"],
  retain:["Rétention mensuelle","%"]
};
function axisValues(k,r){
  if(k==="conversion")return [0,10,20,25,40,60,100];
  if(k==="trialCost")return [0,5,12.5,25,50,75,100];
  if(k==="churn")return [0,2,4,8,12,20,40];
  if(k==="retain")return [50,70,80,90,95,98,100];
  if(k==="contrib")return [-20,0,20,40,60,80,100];
  if(k==="volume")return [0,25,50,100,250,1000,10000];
  const base=Math.max(1,(k==="arpu"?r.arpu:r.cac)||100);
  return [0,.25,.5,1,1.5,2,3].map(x=>Math.round(x*base*100)/100);
}
function scenarioAt(r,a,x,b,y){
  const s=structuredClone(r.s),p=s.profiles[s.channel],opts={};
  for(const [k,v] of [[a,x],[b,y]]){
    if(k==="arpu"||k==="cac")opts[k]=v;
    else if(k==="contrib"){
      s.costMode="margin";
      s.margin=100;
      s.support=r.arpu*(1-v/100)
    }
    else if(k==="retain"||k==="churn"){p.retention="churn";p.churn=k==="retain"?100-v:v}
    else {
      p[k]=v;
      if(k==="volume"){p.entry="direct";p.useTrial=true}
      if(k==="trialCost")p.useTrial=true;
    }
  }
  return simulate(s,opts);
}
function sensitivity(r){
  const [label,a,b]=matrices[matrixKey],[metric,get,u]=heatMetrics[matrixMetric];
  const xs=axisValues(a,r),ys=axisValues(b,r).reverse(),values=ys.map(y=>xs.map(x=>scenarioAt(r,a,x,b,y)));
  const profits=values.flat().map(v=>v.profit),scale=Math.max(1,...profits.map(Math.abs));
  const axisFmt=(k,n)=>fmt(n,axisNames[k][1],2,n>=1e5);
  const body=ys.map((y,i)=>[
    axisFmt(b,y),
    ...xs.map((x,j)=>{
      const v=values[i][j],isSelected=selectedCell?.[0]===i&&selectedCell?.[1]===j;
      const alpha=.10+.53*Math.sqrt(Math.abs(v.profit)/scale);
      const tone=v.profit>0.005?"46,186,153":v.profit<-.005?"238,103,120":"135,143,161";
      const desc=axisNames[a][0]+" "+axisFmt(a,x)+" · "+axisNames[b][0]+" "+axisFmt(b,y)+" · "+metric+" "+metricFormat(get(v),u)+" · résultat "+money(v.profit);
      return '<button class="heatcell '+(isSelected?'sel':'')+'" style="--heat:rgba('+tone+','+alpha+')" data-cell="'+i+','+j+'" data-tip="'+esc(desc)+'">'+esc(metricFormat(get(v),u))+'</button>';
    })
  ]);
  const thresholds=ys.map((y,i)=>{
    const viable=xs.filter((x,j)=>values[i][j].profit>=-1e-8);
    return [axisFmt(b,y),viable.length?viable.map(x=>axisFmt(a,x)).join(' · '):"Aucune"]
  });
  let detail="Sélectionnez une case pour examiner ses résultats.";
  if(selectedCell){
    const [i,j]=selectedCell,v=values[i][j];
    detail=axisNames[a][0]+" "+axisFmt(a,xs[j])+" · "+axisNames[b][0]+" "+axisFmt(b,ys[i])+" — Résultat "+money(v.profit)+" · CAC "+money(v.cac)+" · MRR "+money(v.last.mrr)+" · ROI "+pct(v.roi)+"."
  }
  const note={
    costConv:"Le parcours avec essai est imposé pour cette matrice.",
    volumeCost:"Le volume direct et le parcours avec essai sont imposés.",
    arpuCac:"L’ARPU remplace le panier contractuel. Le CAC remplace tout le budget d’acquisition et se décaisse au lancement pour les conversions attendues.",
    marginRet:"Le support implicite est ajusté pour obtenir la marge contributive récurrente choisie. La rétention détermine le churn.",
    convChurn:"Le churn indiqué sur l’axe remplace l’hypothèse de durée de vie."
  }[matrixKey];
  return section("Matrice de sensibilité","Les valeurs affichent l’indicateur choisi. La couleur représente le signe et l’ampleur du résultat cumulé.",'<div class="filterrow"><label>Matrice<select data-view="matrixKey">'+Object.entries(matrices).map(([k,v])=>opt(k,v[0],matrixKey)).join("")+'</select></label><label>Indicateur<select data-view="matrixMetric">'+Object.entries(heatMetrics).map(([k,v])=>opt(k,v[0],matrixMetric)).join("")+'</select></label></div><h3 class="matrixaxis">'+axisNames[b][0]+' en lignes · '+axisNames[a][0]+' en colonnes</h3>'+table([axisNames[b][0],...xs.map(x=>axisFmt(a,x))],body,"heat-table")+'<div class="heatkey"><span>Déficit</span><i></i><span>Équilibre</span><i></i><span>Excédent</span></div><div class="cell-detail">'+esc(detail)+'</div><p class="note">'+esc(note)+'</p>')+
  section("Seuils critiques","Valeurs testées de l’axe horizontal qui couvrent les dépenses cumulées à M"+r.h+".",table([axisNames[b][0],axisNames[a][0]+" compatible avec l’équilibre"],thresholds));
}
function settings(r){
  const pricing=section("Abonnements et revenus","Prix mensuels en euros, avant remise.",controls(["pro","scale","growthPrice","enterprise"])+
  '<div class="subsection"><h3>Répartition des nouveaux clients</h3><p>Le solde est réparti au prorata des autres formules pour maintenir 100 %.</p><div class="mixgrid">'+plans.map((name,i)=>'<label>'+name+'<span><input type="number" min="0" max="100" step=".1" data-mix="'+i+'" value="'+Number(r.s.mix[i].toFixed(4))+'"> %</span></label>').join("")+'</div>'+button("Saisir la répartition exacte","mix-dialog")+'</div>'+controls(["discount","addon","overage","setup"]));
  const costs=section("Coûts et marges","Le support est déduit une seule fois, après la marge brute.",fixedOptions("costMode","Modèle de marge",{detail:"Coûts détaillés",margin:"Marge brute saisie"})+controls([...(r.s.costMode==="detail"?["tech","processing"]:["margin"]),"support","fixed"]));
  return '<div class="twogrid alignstart"><div class="stack"><div id="pricing">'+pricing+'</div>'+costs+'</div><div class="stack">'+section("Projection financière","Calendrier de lancement et financement de départ.",'<label class="choice">Premier mois<input type="month" min="1000-01" max="9999-12" data-start value="'+r.s.start+'"></label>'+fixedOptions("cadence","Rythme d’acquisition",{monthly:"Mensuel",once:"Ponctuel"})+controls(["horizon","initial"]))+
  section("Données et partage","La sauvegarde automatique conserve vos scénarios dans ce navigateur.",'<div class="btnrow">'+[
    ["Exporter les scénarios JSON","json","download"],
    ["Importer un fichier JSON","import","plus"],
    ["Exporter les résultats CSV","csv","download"],
    ["Télécharger le rapport PDF","pdf","download"],
    ["Imprimer le rapport","print","book"],
    ["Copier les métriques","copy","copy"],
    ["Partager le scénario","share","share"],
    ["Réinitialiser ce scénario","reset","settings"]
  ].map(x=>button(...x)).join("")+'</div>')+
  section("Méthode de calcul","Conventions, définitions et limites du modèle.",'<a class="textlink" href="./docs/FORMULES.html" target="_blank" rel="noopener">Lire la documentation financière</a>')+'</div></div>';
}
const renderPage={overview,acquisition,unit:unitView,revenue:revenues,compare:comparison,sensitivity,cash:cashView,settings};
function save(){
  saved=Storage.save(store);
  const status=document.querySelector("#footer");
  status.innerHTML='<span><i class="saveDot '+(saved?'':'failed')+'"></i>'+(saved?'Sauvegarde locale active':'Sauvegarde locale indisponible · exportez en JSON')+'</span><span>Projections fondées sur des hypothèses</span>'
}
function morph(old,node){
  if(!old){return}
  if(old.nodeType!==node.nodeType||old.nodeName!==node.nodeName){old.replaceWith(node.cloneNode(true));return}
  if(node.nodeType===3){if(old.data!==node.data)old.data=node.data;return}
  if(node.nodeType!==1)return;
  for(const a of [...old.attributes])if(!node.hasAttribute(a.name))old.removeAttribute(a.name);
  for(const a of node.attributes)if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
  for(let i=0;i<node.childNodes.length;i++){
    const next=node.childNodes[i];
    if(!old.childNodes[i])old.appendChild(next.cloneNode(true));else morph(old.childNodes[i],next);
  }
  while(old.childNodes.length>node.childNodes.length)old.lastChild.remove();
  if(node.tagName==="INPUT"){
    if(node.type==="checkbox")old.checked=node.checked;
    else if(old!==document.activeElement||node.type==="range")old.value=node.value;
  }
  if(node.tagName==="SELECT"&&old.value!==node.value)old.value=node.value;
}
function fitCharts(){
  for(const el of document.querySelectorAll("#main .plot")){
    const old=View.charts.get(el.dataset.chart),svg=el.querySelector("svg");
    if(!old||!svg)continue;
    const box=svg.getBoundingClientRect(),width=Math.round(box.width),height=Math.round(box.height);
    if(width<=0||height<=0||old.W===width&&old.options.height===height)continue;
    const temp=document.createElement("div");
    temp.innerHTML=curve(old.series,{...old.options,width,height,fixedId:el.dataset.chart});
    const next=temp.querySelector("svg");
    if(next)svg.replaceWith(next);
  }
}
let fitHandle;
function scheduleFit(){
  cancelAnimationFrame(fitHandle);
  fitHandle=requestAnimationFrame(fitCharts)
}
window.addEventListener("resize",scheduleFit);
function render(refreshShell=false){
  if(refreshShell)shell();
  if(!store.selected.length)store.selected=[item().id];
  const r=simulate(spec());
  View.reset();
  hideTip();
  const target=document.querySelector("#main"),tmp=document.createElement("main");
  tmp.id="main";
  tmp.tabIndex=-1;
  tmp.innerHTML=header(r)+renderPage[page](r);
  morph(target,tmp);
  fitCharts();
  save();
}
function navigate(k){
  if(!screens[k])return;
  page=k;
  sideOpen=false;
  selectedCell=null;
  render(true);
  window.scrollTo(0,0);
  document.querySelector("#main").focus({preventScroll:true})
}
let timer;
function toast(msg){
  const t=document.querySelector("#toast");
  t.textContent=msg;
  t.classList.add("shown");
  clearTimeout(timer);
  timer=setTimeout(()=>t.classList.remove("shown"),4000)
}
function showDialog(title,body,actions){
  const dialog=document.querySelector("#dialog");
  document.querySelector("#dialogBody").innerHTML='<div class="modalhead"><h2>'+esc(title)+'</h2><button type="button" data-action="cancel" class="iconbtn" aria-label="Fermer">'+icon("close")+'</button></div>'+body+'<div class="modalactions">'+actions+'</div>';
  if(!dialog.open)dialog.showModal();
  const input=dialog.querySelector('input:not([type=checkbox]),textarea');
  if(input){input.focus();input.select()}
}
const cancel=()=>document.querySelector("#dialog").close();
function mutateDone(text){cancel();render(true);if(text)toast(text)}
function nameDialog(mode){
  const names={new:["Créer un scénario","Nouveau scénario"],duplicate:["Dupliquer le scénario",item().name+" (copie)"],rename:["Renommer le scénario",item().name]};
  const [title,value]=names[mode];
  showDialog(title,'<label class="formfield">Nom du scénario<input id="scenarioName" maxlength="70" required value="'+esc(value.slice(0,70))+'"></label>',button("Annuler","cancel")+button("Enregistrer","name-"+mode,"check","btn primary"));
}
function nameAction(mode){
  const input=document.querySelector("#scenarioName"),name=input.value.trim();
  if(!name){
    input.setCustomValidity("Saisissez un nom.");
    input.reportValidity();
    return
  }
  if(mode==="rename")item().name=name;
  else{
    const n={id:Storage.uid(),name,s:mode==="duplicate"?structuredClone(spec()):Model.create()};
    store.scenarios.push(n);
    store.active=n.id;
    if(store.selected.length<5)store.selected.push(n.id)
  }
  mutateDone("Scénario enregistré.");
}
function exportFile(name,contents,type){
  const link=document.createElement("a"),url=URL.createObjectURL(new Blob([contents],{type}));
  link.href=url;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500)
}
function csv(r){
  const cols={
    month:"Mois",
    entries:"Entrées campagne",
    trials:"Essais",
    newPaid:"Nouveaux payants",
    lost:"Clients perdus",
    active:"Clients actifs",
    mrr:"MRR EUR",
    arr:"ARR EUR",
    newMrr:"Nouveau MRR EUR",
    lostMrr:"MRR perdu EUR",
    netMrr:"Variation MRR EUR",
    revenue:"CA EUR",
    grossCosts:"Coûts bruts EUR",
    marginGross:"Marge brute EUR",
    contribution:"Contribution EUR",
    trialSpend:"Essais EUR",
    staff:"Onboarding EUR",
    ads:"Publicité EUR",
    software:"Logiciels EUR",
    outbound:"Autres frais EUR",
    commission:"Commission EUR",
    acquisition:"Acquisition EUR",
    support:"Support EUR",
    fixed:"Charges fixes EUR",
    cost:"Sorties EUR",
    profit:"Résultat mensuel EUR",
    cumulative:"Résultat cumulé EUR",
    cash:"Trésorerie EUR",
    totalRevenue:"CA cumulé EUR",
    totalCost:"Coûts cumulés EUR",
    roi:"ROI cumulé %"
  };
  const csvNum=n=>n==null?"n.d.":!Number.isFinite(n)?(n<0?"-Inf":"+Inf"):String(Number(n.toFixed(6))).replace(".",",");
  const extra={
    "ARPU réalisé EUR":x=>divide(x.mrr,x.active),
    "CAC cohorte initiale EUR":()=>r.cac,
    "CAC à date EUR":x=>divide(x.totalAcq,x.totalWon),
    "LTV EUR":()=>r.ltv,
    "LTV/CAC":()=>r.ratio,
    "Payback mois":()=>r.payback,
    "Burn net EUR":x=>Math.max(0,-x.profit),
    "Runway mois":x=>divide(Math.max(0,x.cash),Math.max(0,-x.profit))
  };
  const lines=[
    ["Période",...Object.values(cols),...Object.keys(extra)].join(";"),
    ...r.rows.map(x=>[date(r.s,x.month),...Object.keys(cols).map(k=>csvNum(k==="roi"&&x[k]!==null?x[k]*100:x[k])),...Object.values(extra).map(fn=>csvNum(fn(x)))].join(";"))
  ];
  exportFile("Auralis-projection.csv","\ufeff"+lines.join("\r\n"),"text/csv;charset=utf-8");
  toast("Projection mensuelle exportée.");
}
function printable(r){
  const root=document.querySelector("#printReport");
  root.innerHTML='<div class="printbrand"><img src="./assets/auralis.png" alt=""> Auralis Technologies</div><h1>Rapport de simulation</h1><h2>'+esc(item().name)+'</h2><p>'+esc(channels[r.s.channel])+' · '+date(r.s,1)+' à '+date(r.s,r.h)+' · '+(r.s.cadence==="once"?'Campagne ponctuelle':'Campagnes mensuelles')+'</p><p>Hypothèses de travail. Projection hors fiscalité, encaissement immédiat.</p>'+
  '<h2>Hypothèses de la campagne initiale</h2>'+table(["Entrées","Conversion","Coût par essai","Plafond","Churn","Délai"],[[num(r.f.entries),fmt(r.p.conversion,"%"),money(r.p.useTrial?r.p.trialCost:0),money(r.p.cap),pct(r.churn),fmt(r.delay,"mois")]])+
  '<h2>Indicateurs financiers</h2>'+table(["Indicateur","Valeur"],compareRows.map(([name,,get,u])=>[name,metricFormat(get(r),u)]))+
  '<h2>Observations</h2>'+insights(r).map(x=>'<p><b>'+esc(x[1])+'</b> · '+esc(x[2])+'</p>').join("")+'<h2>Projection mensuelle</h2>'+table(["Mois","Clients","MRR","CA","Dépenses","Résultat","Trésorerie"],r.rows.map(x=>[date(r.s,x.month),num(x.active),money(x.mrr),money(x.revenue),money(x.cost),money(x.profit),money(x.cash)]));
}
async function copyText(value,msg){
  try{await navigator.clipboard.writeText(value);toast(msg)}
  catch{
    showDialog("Copie manuelle",'<p>Sélectionnez le texte et utilisez la commande Copier de votre appareil.</p><textarea readonly rows="5">'+esc(value)+'</textarea>',button("Fermer","cancel"))
  }
}
function share(){
  const local=location.protocol==="file:";
  const body='<p>'+(local?'Pour obtenir un lien utilisable sur un autre appareil, indiquez l’adresse publique de votre copie déployée.':'Le lien crée une copie indépendante. Il contient les hypothèses financières, lisibles par tout destinataire. Le nom du scénario est exclu.')+'</p>'+
  (local?'<label class="formfield">Adresse publique de l’application<input id="publicBase" type="url" placeholder="https://votre-site.netlify.app/"></label>':'<label class="formfield">Lien du scénario<input id="shareUrl" readonly></label>');
  showDialog("Partager le scénario",body,button("Fermer","cancel")+button("Copier le lien","copylink","copy","btn primary"));
  if(!local){
    const out=document.querySelector("#shareUrl");
    out.value=location.origin+location.pathname+"#s="+Storage.encode(spec());
    out.select()
  }
}
function changeField(k,value){
  const f=fields[k];
  if(!Number.isFinite(value)||value<f[1]||value>f[2]||(f[3]===1&&!Number.isInteger(value)))return false;
  if(Model.channelKeys.includes(k))profile()[k]=value;else spec()[k]=value;
  return true;
}
function changeMix(i,value){
  if(!Number.isFinite(value)||value<0||value>100)return false;
  const prev=spec().mix,others=[0,1,2,3].filter(x=>x!==i),total=others.reduce((a,j)=>a+prev[j],0);
  const next=[...prev];
  next[i]=value;
  let left=100-value;
  others.forEach((j,idx)=>{
    const part=idx===2?left:Math.min(left,Math.round((100-value)*(total>0?prev[j]/total:1/3)*1e6)/1e6);
    next[j]=Math.max(0,part);
    left-=part
  });
  spec().mix=next;
  return true;
}
document.addEventListener("input",e=>{
  const el=e.target;
  if(el.id==="scenarioName"){el.setCustomValidity("");return}
  if(el.matches("[data-field],[data-mix]")&&el.value!==""){
    const v=el.valueAsNumber;
    if(el.dataset.field?changeField(el.dataset.field,v):changeMix(Number(el.dataset.mix),v))render();
  }
});
document.addEventListener("focusout",e=>{
  const el=e.target;
  if(el.matches('input[type=number][data-field],input[data-mix]')){
    const val=el.dataset.field?fieldVal(el.dataset.field):spec().mix[Number(el.dataset.mix)];
    el.value=String(Number(val.toFixed(6)));
  }
  if(el.closest("[data-tip],.plot"))hideTip();
});
document.addEventListener("change",async e=>{
  const el=e.target,k=el.dataset.setting;
  if(k){
    if(k==="channel")spec().channel=el.value;
    else if(Object.hasOwn(Model.enumChannel,k))profile()[k]=["commissionOn","useTrial"].includes(k)?el.value==="true":el.value;
    else spec()[k]=el.value;
    render();
    return
  }
  if(el.dataset.action==="active"){
    store.active=el.value;
    selectedCell=null;
    render(true);
    return
  }
  if(el.dataset.compare){
    const id=el.dataset.compare;
    if(el.checked){
      if(store.selected.length>=5){
        el.checked=false;
        toast("Cinq scénarios au maximum.");
        return
      }
      store.selected.push(id);
    }else{
      if(store.selected.length===1){
        el.checked=true;
        toast("Conservez une référence à comparer.");
        return
      }
      store.selected=store.selected.filter(x=>x!==id)
    }
    render();
    return
  }
  if(el.dataset.view){
    if(el.dataset.view==="cmpMetric")cmpMetric=el.value;
    if(el.dataset.view==="matrixKey")matrixKey=el.value;
    if(el.dataset.view==="matrixMetric")matrixMetric=el.value;
    selectedCell=null;
    render();
    return
  }
  if(el.hasAttribute("data-start")){
    if(el.validity.valid&&/^\d{4}-\d{2}$/.test(el.value)&&+el.value.slice(0,4)>=1000)spec().start=el.value;else el.value=spec().start;
    render();
    return
  }
  if(el.id==="jsonFile"){
    try{
      const file=el.files[0];
      if(!file)return;
      if(file.size>10000000)throw Error("Fichier limité à 10 Mo.");
      const imported=Storage.importJSON(JSON.parse(await file.text()));
      store.scenarios.push(...imported);
      store.active=imported[0].id;
      store.selected=imported.slice(0,5).map(x=>x.id);
      render(true);
      toast(imported.length+" scénario(s) importé(s).");
    }catch(err){toast("Import refusé. "+err.message)}finally{el.value=""}
  }
});
document.addEventListener("click",async e=>{
  const t=e.target.closest("button,[data-action],#shade");
  if(!t)return;
  if(t.id==="shade"){sideOpen=false;shell();return}
  if(t.dataset.nav){navigate(t.dataset.nav);return}
  if(t.dataset.channel){
    spec().channel=t.dataset.channel;
    navigate("acquisition");
    return
  }
  if(t.dataset.horizon){spec().horizon=Number(t.dataset.horizon);render();return}
  if(t.dataset.graph){chartMetric=t.dataset.graph;render();return}
  if(t.dataset.cell){
    selectedCell=t.dataset.cell.split(",").map(Number);
    render();
    return
  }
  const a=t.dataset.action;
  if(!a||a==="active")return;
  if(a==="side"){
    if(matchMedia("(max-width: 900px)").matches)sideOpen=!sideOpen;else store.collapsed=!store.collapsed;
    shell();
    scheduleFit();
    save();
    return
  }
  if(a==="theme"){
    store.theme=store.theme==="dark"?"light":"dark";
    shell();
    save();
    return
  }
  if(a==="pricing"){
    navigate("settings");
    document.querySelector("#pricing").scrollIntoView();
    return
  }
  if(a==="cancel"){cancel();return}
  if(["new","duplicate","rename"].includes(a)){nameDialog(a);return}
  if(a.startsWith("name-")){nameAction(a.slice(5));return}
  if(a==="delete"||a==="reset"){
    if(a==="delete"&&store.scenarios.length===1){toast("Conservez au moins un scénario.");return}
    showDialog(a==="delete"?"Supprimer le scénario ?":"Réinitialiser ce scénario ?",'<p>'+esc(item().name)+' · '+(a==="delete"?'Cette copie locale sera supprimée.':'Les valeurs initiales de ce modèle seront restaurées.')+'</p>',button("Annuler","cancel")+button("Confirmer","confirm-"+a,"","btn danger"));
    return;
  }
  if(a==="confirm-delete"){
    const id=store.active;
    store.scenarios=store.scenarios.filter(x=>x.id!==id);
    store.active=store.scenarios[0].id;
    store.selected=store.selected.filter(x=>x!==id);
    mutateDone("Scénario supprimé.");
    return
  }
  if(a==="confirm-reset"){
    item().s=Model.seeds().find(v=>v.id===item().id)?.s||Model.create();
    mutateDone("Paramètres réinitialisés.");
    return
  }
  if(a==="mix-dialog"){
    showDialog("Répartition exacte",'<p>Indiquez les quatre pourcentages. Le total doit atteindre 100 %.</p><div class="mixgrid">'+plans.map((label,i)=>'<label>'+label+'<span><input type="number" min="0" max="100" step="any" data-exactmix="'+i+'" value="'+spec().mix[i]+'"> %</span></label>').join("")+'</div><p id="mixError" role="status"></p>',button("Annuler","cancel")+button("Appliquer","applymix","","btn primary"));
    return
  }
  if(a==="applymix"){
    const mix=[...document.querySelectorAll("[data-exactmix]")].map(el=>el.valueAsNumber);
    if(mix.some(v=>!Number.isFinite(v)||v<0||v>100)||Math.abs(mix.reduce((a,b)=>a+b,0)-100)>1e-7){
      document.querySelector("#mixError").textContent="Le total doit être égal à 100 %, avec quatre valeurs entre 0 et 100.";
      return
    }
    spec().mix=mix;
    mutateDone("Répartition mise à jour.");
    return;
  }
  if(a==="share"){share();return}
  if(a==="copylink"){
    let url=document.querySelector("#shareUrl")?.value;
    if(!url){
      try{
        const u=new URL(document.querySelector("#publicBase").value);
        if(!/^https?:$/.test(u.protocol)||u.username||u.password)throw Error();
        url=u.origin+u.pathname+"#s="+Storage.encode(spec())
      }catch{
        toast("Saisissez une adresse publique HTTP ou HTTPS valide.");
        return
      }
    }
    cancel();
    await copyText(url,"Lien de partage copié.");
    return;
  }
  if(a==="json"){
    exportFile("Auralis-scenarios.json",JSON.stringify({v:2,scenarios:store.scenarios.map(({name,s})=>({name,s}))},null,2),"application/json");
    toast("Scénarios exportés.");
    return
  }
  if(a==="import"){document.querySelector("#jsonFile").click();return}
  const r=simulate(spec());
  if(a==="csv")csv(r);
  if(a==="pdf"){
    t.disabled=true;
    try{
      const metrics=compareRows.map(([label,,get,u])=>[label,metricFormat(get(r),u)]);
      const bytes=await Report.build(item().name,r,insights(r),metrics);
      exportFile("Auralis-rapport.pdf",bytes,"application/pdf");
      toast("Rapport PDF exporté.");
    }catch(err){toast("Échec de l’export PDF. "+err.message)}
    finally{t.disabled=false}
  }
  if(a==="print"){printable(r);window.print()}
  if(a==="copy")await copyText([item().name+" · M"+r.h,...compareRows.map(([name,,get,u])=>name+" · "+metricFormat(get(r),u))].join("\n"),"Métriques copiées.");
});
document.querySelector("#dialogForm").addEventListener("submit",e=>{
  e.preventDefault();
  const action=document.querySelector('#dialog button[data-action^="name-"]');
  if(action)action.click()
});
document.querySelector("#dialog").addEventListener("keydown",e=>{
  if(e.key==="Enter"&&e.target.id==="scenarioName"){
    e.preventDefault();
    document.querySelector('#dialog button[data-action^="name-"]').click()
  }
});
document.querySelector("#dialog").addEventListener("click",e=>{if(e.target===e.currentTarget)cancel()});
window.addEventListener("beforeprint",()=>printable(simulate(spec())));
function hideTip(){
  const tipEl=document.querySelector("#tooltip");
  tipEl.hidden=true;
  if(focusChart){
    focusChart.querySelector(".cross")?.replaceChildren();
    focusChart=null
  }
}
function popup(html,x,y){
  const t=document.querySelector("#tooltip");
  t.innerHTML=html;
  t.hidden=false;
  const rect=t.getBoundingClientRect();
  t.style.left=Math.max(6,Math.min(innerWidth-rect.width-7,x+12))+"px";
  t.style.top=Math.max(6,Math.min(innerHeight-rect.height-7,y+12))+"px";
}
function inspectPlot(el,idx,ev){
  const chart=View.charts.get(el.dataset.chart);
  if(!chart)return;
  focusChart=el;
  const rect=el.querySelector("svg").getBoundingClientRect();
  let i=idx;
  if(i===null)i=Math.round(((ev.clientX-rect.left)/rect.width*chart.W-chart.L)/(chart.W-chart.L-chart.R)*(chart.n-1));
  i=Math.max(0,Math.min(chart.n-1,i));
  el.dataset.index=i;
  const x=chart.x(i),rows=chart.series.map(s=>'<span><i style="background:'+s.color+'"></i>'+esc(s.name)+' <b>'+esc(fmt(s.values[i],chart.unit,2))+'</b></span>').join("");
  el.querySelector(".cross").innerHTML='<line x1="'+x+'" x2="'+x+'" y1="12" y2="88%" stroke="var(--muted)" stroke-dasharray="3 4"/>'+chart.series.filter(s=>Number.isFinite(s.values[i])).map(s=>'<circle cx="'+x+'" cy="'+chart.y(s.values[i])+'" r="4.5" fill="'+s.color+'" stroke="var(--panel)" stroke-width="2"/>').join("");
  popup('<b>'+esc(chart.xs[i])+'</b>'+rows,ev?.clientX??(rect.left+x/chart.W*rect.width),ev?.clientY??(rect.top+30));
}
function inspect(e){
  const d=e.target.closest?.("[data-tip]"),p=e.target.closest?.(".plot");
  if(d){
    const box=d.getBoundingClientRect();
    popup(esc(d.dataset.tip),e.clientX??box.left,e.clientY??box.bottom)
  }
  else if(p)inspectPlot(p,e.type==="focusin"?0:null,e);else hideTip();
}
document.addEventListener("pointermove",inspect);document.addEventListener("focusin",inspect);
document.addEventListener("pointerout",e=>{if(!e.relatedTarget)hideTip()});
document.addEventListener("scroll",hideTip,true);
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"){
    sideOpen=false;
    document.body.classList.remove("mobile-open");
    hideTip()
  }
  const p=e.target.closest?.(".plot");
  if(p&&["ArrowLeft","ArrowRight"].includes(e.key)){
    e.preventDefault();
    inspectPlot(p,Number(p.dataset.index||0)+(e.key==="ArrowRight"?1:-1))
  }
});
window.addEventListener("hashchange",()=>{
  const message=Storage.restoreHash(store);
  if(message){render(true);toast(message)}
});
window.addEventListener("storage",e=>{
  if(e.key!=="auralis.simulator.v2"||!e.newValue)return;
  const incoming=Storage.load();
  const active=incoming.scenarios.some(x=>x.id===store.active)?store.active:incoming.active;
  const selected=store.selected.filter(id=>incoming.scenarios.some(x=>x.id===id));
  Object.assign(store,incoming,{active,selected:selected.length?selected:[active]});
  Storage.observeView(store);
  render(true);
});
render(true);if(restored)toast(restored);
