"use strict";
const View = (() => {
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const paths={
    overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    acquisition:'<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
    unit:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    revenue:'<path d="M3 19h18M5 15l5-6 4 3 6-8M15 4h5v5"/>',
    compare:'<rect x="3" y="5" width="7" height="15" rx="1.5"/><rect x="14" y="3" width="7" height="17" rx="1.5"/>',
    sensitivity:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18m6-18v18"/>',
    cash:'<path d="M20 8V5H5a2 2 0 0 0 0 4h16v11H5a2 2 0 0 1-2-2V7"/><path d="M21 13h-5v3h5"/>',
    settings:'<path d="M4 6h6m4 0h6M4 12h10m4 0h2M4 18h2m4 0h10"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
    panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    share:'<path d="M12 15V3m-4 4 4-4 4 4M5 12v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
    calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    trend:'<path d="m3 16 6-7 4 4 7-8m-5 0h5v5"/>',
    users:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    wave:'<path d="M2 13h5l3-8 4 14 3-9 2 3h3"/>',
    layers:'<path d="m3 8 9-5 9 5-9 5zM3 13l9 5 9-5"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    moon:'<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/>',
    insight:'<path d="M8 15a6 6 0 1 1 8 0l-1 2H9zM10 21h4"/>',
    dot:'<circle cx="12" cy="12" r="4"/>',
    chev:'<path d="m9 5 7 7-7 7"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
    close:'<path d="m5 5 14 14m0-14L5 19"/>',
    plus:'<path d="M12 4v16M4 12h16"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    pin:'<circle cx="12" cy="12" r="3"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
    book:'<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15"/>'
  };
  const icon=(k,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[k]||paths.dot)+'</svg>';
  const clr=["#608dff","#46d8da","#b397ff","#ffb774","#61d8a3"];
  const formats=new Map();
  function num(n,d=1,compact=false){
    if(n===null||n===undefined||Number.isNaN(n))return "n.d.";
    if(!Number.isFinite(n))return n<0?"−∞":"∞";
    const abs=Math.abs(n),key=d+"-"+compact;
    if(!formats.has(key))formats.set(key,new Intl.NumberFormat("fr-FR",{maximumFractionDigits:d,notation:compact?"compact":"standard"}));
    if(abs>0&&abs<10**(-d)/2)return n<0?"≈ 0":"≈ 0";
    return formats.get(key).format(n);
  }
  function fmt(n,u="",d=1,compact=false){
    if(n==null||Number.isNaN(n))return "n.d.";
    return num(n,d,compact)+(u?(u==="×"?"":" ")+u:"");
  }
  function money(n){return fmt(n,"€",Math.abs(n)<100?2:0,Math.abs(n)>=1e7)}
  function date(s,m){
    const [y,mm]=s.start.split("-").map(Number);
    return new Intl.DateTimeFormat("fr-FR",{month:"short",year:"numeric"}).format(new Date(y,mm+m-2,1)).replace(".","")
  }
  const defs={
    mrr:"Revenu récurrent mensuel des clients actifs, après remises et options. Les installations et dépassements sont exclus.",
    arr:"MRR de fin de période multiplié par douze. C’est un rythme annualisé.",
    active:"Clients encore abonnés après attrition et ajout des nouveaux payants.",
    cac:"Investissement complet d’une campagne initiale, commissions comprises, divisé par les payants attendus de cette cohorte après conversion.",
    techCac:"Coût technique des essais divisé par les clients attendus de la campagne initiale.",
    cash:"Trésorerie initiale augmentée des encaissements et diminuée des décaissements cumulés.",
    ltv:"ARPU contractuel × taux de marge brute récurrente ÷ churn mensuel, soit la marge brute récurrente unitaire divisée par le churn.",
    ratio:"LTV simplifiée divisée par le CAC complet de la première cohorte.",
    payback:"CAC complet divisé par la contribution récurrente mensuelle par client. Délai après conversion, hors attrition.",
    roi:"(Contribution cumulée avant acquisition − acquisition décaissée) ÷ acquisition décaissée. Hors frais fixes.",
    roas:"CA cumulé attribué à la publicité selon la part saisie, divisé par les dépenses publicitaires cumulées.",
    gross:"CA diminué des coûts techniques et d’encaissement, ou CA multiplié par la marge brute saisie.",
    contribution:"Marge brute diminuée du support variable. Les frais d’acquisition et les coûts fixes sont ensuite imputés au résultat.",
    profit:"Contribution après acquisition et charges fixes sur la période indiquée.",
    burn:"Décaissements moins encaissements du dernier mois, ramenés à zéro en cas d’excédent.",
    runway:"Nombre de mois finançables avec la trésorerie finale au rythme du burn net du dernier mois. Sans burn, le ratio est indéfini.",
    arpu:"MRR divisé par le nombre de clients actifs. Indéfini tant que personne ne paie.",
    minConversion:"Conversion minimale de la première campagne pour couvrir son investissement à l’horizon choisi, hors charges fixes.",
    minClients:"Clients nécessaires pour couvrir les coûts fixes et l’acquisition du dernier mois avec la contribution courante par abonné, hors installation.",
    exposure:"Budget technique de la première campagne si chaque essai atteint le plafond saisi. Le coût moyen peut dépasser ce budget dans un stress test.",
    need:"Financement minimal pour que la trésorerie de fin de mois reste positive ou nulle sur toute la projection.",
    firstBreak:"Premier mois où le résultat cumulé atteint zéro ou devient positif après le premier revenu.",
    life:"Espérance de vie géométrique d’un abonnement, calculée comme l’inverse du churn mensuel.",
    newMrr:"Nouveaux abonnés du mois multipliés par le tarif récurrent moyen.",
    lostMrr:"MRR perdu sur les abonnés présents au début du mois et résiliant ce mois.",
    netMrr:"Nouveau MRR diminué du MRR perdu sur le mois.",
    totalWon:"Total des conversions effectivement intervenues à l’intérieur de l’horizon.",
    revenue:"Abonnements, options, dépassements et frais d’installation encaissés dans la période."
  };
  function tip(label,definition){
    return '<span class="defined" tabindex="0" data-tip="'+esc(defs[definition]||definition)+'">'+esc(label)+'</span>'
  }
  function help(definition){
    return '<button type="button" class="info" aria-label="Définition" data-tip="'+esc(defs[definition]||definition)+'">'+icon("info",14)+'</button>'
  }
  function spark(values,color){
    const a=values.filter(Number.isFinite);
    if(!a.length)return "";
    let lo=Math.min(...a),hi=Math.max(...a);
    let pts=a.map((v,i)=>[i*76/Math.max(1,a.length-1),20-(v-lo)/(hi-lo||1)*14]);
    return '<svg class="spark" viewBox="0 0 76 24" aria-hidden="true"><polyline fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="'+pts.map(p=>p.join(",")).join(" ")+'"/></svg>';
  }
  let serial=0;
  const charts=new Map();
  const reset=()=>{charts.clear();serial=0};
  function curve(series,{unit="€",labels,axis="Mois",height=230,area=true,width=800,fixedId}={}){
    const id=fixedId||"g"+(++serial),n=Math.max(1,...series.map(s=>s.values.length)),xs=labels||Array.from({length:n},(_,i)=>"M"+(i+1));
    const W=width,H=height,L=width<420?43:54,R=17,T=18,B=32,P=W-L-R,Q=H-T-B;
    const numbers=series.flatMap(s=>s.values).filter(Number.isFinite);
    if(!numbers.length)return '<div class="empty">Courbe indéfinie avec ces hypothèses.</div>';
    let hi=Math.max(0,...numbers),lo=Math.min(0,...numbers);
    if(lo===hi)hi=lo+1;
    const rough=(hi-lo)/5,base=10**Math.floor(Math.log10(rough)),step=[1,2,2.5,5,10].map(v=>v*base).find(v=>v>=rough)||base*10;
    hi=Math.ceil(hi/step)*step;
    lo=Math.floor(lo/step)*step;
    const x=i=>L+i*P/Math.max(n-1,1),y=v=>T+(hi-v)/(hi-lo)*Q;
    const grid=[];
    for(let v=lo,j=0;v<=hi+step/100&&j<10;v+=step,j++)grid.push('<line class="gridline" x1="'+L+'" y1="'+y(v)+'" x2="'+(W-R)+'" y2="'+y(v)+'"/><text x="'+(L-10)+'" y="'+(y(v)+4)+'" text-anchor="end">'+esc(num(v,1,true))+'</text>');
    const ticks=Math.min(n,Math.max(3,Math.min(7,Math.floor(W/58))));
    const indices=[...new Set(Array.from({length:ticks},(_,i)=>Math.round(i*(n-1)/Math.max(1,ticks-1))))];
    const xlabels=indices.map(i=>'<text x="'+x(i)+'" y="'+(H-8)+'" text-anchor="middle">'+esc(xs[i])+'</text>').join("");
    const lines=series.map((s,k)=>{
      let paths=[],seg=[];
      const flush=()=>{if(seg.length)paths.push(seg);seg=[]};
      s.values.forEach((v,i)=>{if(Number.isFinite(v))seg.push([x(i),y(v)]);else flush()});
      flush();
      return paths.map(points=>{
        const d="M"+points.map(p=>p.map(v=>v.toFixed(2)).join(",")).join(" L");
        const first=points[0],last=points.at(-1);
        return (area&&k===0?'<path fill="url(#'+id+'fill)" d="'+d+' L'+last[0]+','+y(0)+' L'+first[0]+','+y(0)+'Z"/>':'')+
        '<path d="'+d+'" fill="none" stroke="'+s.color+'" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" '+(s.dash?'stroke-dasharray="5 5"':'')+'/>'+
        (points.length===1?'<circle cx="'+first[0]+'" cy="'+first[1]+'" r="3" fill="'+s.color+'"/>':'');
      }).join("");
    }).join("");
    charts.set(id,{series,xs,W,L,R,n,unit,x,y,options:{unit,labels,axis,height,area}});
    const legend='<div class="legend">'+series.map(s=>'<span><i style="--series:'+s.color+'"></i>'+esc(s.name)+'</span>').join("")+'</div>';
    return '<div class="plot" data-chart="'+id+'" tabindex="0" aria-label="'+esc(axis+', '+series.map(s=>s.name).join(", ")+'. Utiliser les flèches pour explorer.')+'"><div class="plot-unit">'+esc(unit||"Nombre")+'</div><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="'+esc(series.map(s=>s.name).join(", "))+'"><defs><linearGradient id="'+id+'fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+series[0].color+'" stop-opacity=".34"/><stop offset="1" stop-color="'+series[0].color+'" stop-opacity=".012"/></linearGradient></defs>'+grid.join("")+xlabels+lines+'<g class="cross"></g></svg></div>'+legend;
  }
  function bars(items,unit="€"){
    const max=Math.max(1,...items.map(a=>a.value??0));
    return '<div class="bars">'+items.map((a,i)=>'<div class="barrow" tabindex="0" data-tip="'+esc(a.name+" · "+fmt(a.value,unit,2))+'"><div><span>'+esc(a.name)+'</span><b>'+fmt(a.value,unit,1)+'</b></div><div class="rail"><i style="width:'+Math.max(0,(a.value||0)/max*100)+'%;background:'+(a.color||clr[i%5])+'"></i></div></div>').join("")+'</div>';
  }
  function donut(mix){
    let at=0;
    const stops=mix.map((v,i)=>{let start=at;at+=v;return clr[i]+" "+start+"% "+at+"%"}).join(",");
    return '<div class="donut-wrap"><div class="donut" style="background:conic-gradient('+stops+')"><div><b>100<span> %</span></b><small>du portefeuille</small></div></div><div class="donut-list">'+mix.map((v,i)=>'<div tabindex="0" data-tip="'+esc(Model.plans[i]+" · "+num(v)+" % des clients")+'"><i style="background:'+clr[i]+'"></i><span>'+Model.plans[i]+'</span><b>'+num(v)+' %</b></div>').join("")+'</div></div>';
  }
  return {esc,icon,clr,num,fmt,money,date,defs,tip,help,spark,curve,bars,donut,charts,reset};
})();
