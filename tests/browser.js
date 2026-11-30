"use strict";
window.qaSession=Date.now().toString(36);window.qaErrors=[];
const $=s=>document.querySelector(s), wait=()=>new Promise(resolve=>setTimeout(resolve,30));
const assert=(x,msg)=>{if(!x)throw Error(msg||"Écart de résultat")};
let frame,w,d,count=0;
async function until(fn){
  for(let i=0;i<150;i++){if(fn())return;await wait()}
  throw Error("Délai dépassé")
}
async function openFrame(hash=""){
  frame?.remove();
  frame=document.createElement("iframe");
  frame.style.width="1280px";
  frame.title="Application de test";
  frame.src="./frame.html"+hash;
  $("#framewrap").append(frame);
  await until(()=>frame.contentDocument?.querySelector("#q-volume"));
  w=frame.contentWindow;
  d=frame.contentDocument;
  await wait();
}
function q(s){
  const el=d.querySelector(s);
  assert(el,"Élément introuvable : "+s);
  return el
}
function click(s){q(s).click()}
function set(s,value,type="change"){
  const el=q(s);
  el.value=String(value);
  el.dispatchEvent(new w.Event(type,{bubbles:true}));
  return el
}
const nav=id=>click('[data-nav="'+id+'"]');
const act=id=>click('[data-action="'+id+'"]');
const blobCapture=()=>{
  let blob,name;
  w.URL.createObjectURL=b=>{blob=b;return "blob:qa"};
  w.URL.revokeObjectURL=()=>{};
  w.HTMLAnchorElement.prototype.click=function(){name=this.download};
  return ()=>({blob,name})
};
async function check(label,fn){
  await fn();
  count++;
  const li=document.createElement("li");
  li.textContent=label;
  li.className="pass";
  $("#results").append(li)
}
async function run(){
  $("#run").disabled=true;
  $("#results").replaceChildren();
  $("#summary").textContent="Contrôles en cours…";
  count=0;
  window.qaErrors=[];
  const key="qa-"+window.qaSession+"-auralis.simulator.v2";
  localStorage.removeItem(key);
  try{
    await openFrame();
    let shared,exported;
    await check("Chargement du scénario intermédiaire et des ressources locales",()=>{
      assert(q(".tileval").textContent.includes("41"));
      assert(q(".brand img").naturalWidth>0);
      assert(q("#q-conversion").value==="25");
      assert(q("#q-trialCost").value==="12.5");
      assert(q(".plot svg path").isConnected);
    });
    await check("Saisie, curseurs, conversion nulle, stress à 100 € et churn nul",()=>{
      set("#q-conversion",0,"input");
      assert(d.querySelectorAll(".tileval")[2].textContent==="n.d.");
      set("#q-trialCost",100,"input");
      assert(q(".insights").textContent.includes("Plafond technique dépassé"));
      set('[type=range][data-field="conversion"]',50,"input");
      assert(q("#q-conversion").value==="50");
      set("#q-churn",0,"input");
      nav("unit");
      assert(q(".statlist").textContent.includes("∞"));
      nav("overview");
      click("[data-horizon='60']");
    });
    await check("Rechargement et restauration réelle depuis le stockage local isolé",async()=>{
      await openFrame();
      assert(q("#q-conversion").value==="50");
      assert(q("#q-trialCost").value==="100");
      assert(q(".segments .on").textContent==="60 M");
    });
    await check("Indépendance des scénarios et des paramètres de canaux",()=>{
      set('[data-action=active]',"base0");
      assert(q("#q-trialCost").value==="25");
      set('[data-action=active]',"base1");
      assert(q("#q-trialCost").value==="100");
      nav("acquisition");
      set("[data-setting=channel]","sale");
      assert(!d.querySelector("#f-trialCost"));
      set("#f-volume",9,"input");
      set("[data-setting=channel]","trial");
      assert(q("#f-volume").value==="100");
      set("[data-setting=entry]","funnel");
      assert(q("#f-leads"));
      assert(!d.querySelector("#f-volume"));
      set("[data-setting=entry]","direct");
    });
    await check("Création, duplication, renommage, plafond des cinq comparaisons et suppression",()=>{
      nav("compare");
      act("duplicate");
      set("#scenarioName","QA privée","input");
      act("name-duplicate");
      act("rename");
      set("#scenarioName","QA confidentiel","input");
      act("name-rename");
      act("new");
      set("#scenarioName","QA A","input");
      act("name-new");
      act("new");
      set("#scenarioName","QA B","input");
      act("name-new");
      const unchecked=[...d.querySelectorAll("[data-compare]")].find(x=>!x.checked);
      unchecked.click();
      assert(!unchecked.checked);
      assert(d.querySelectorAll("[data-compare]:checked").length===5);
      assert(d.querySelectorAll("table")[0].querySelectorAll("thead th").length===6);
      set('[data-view=cmpMetric]',"cash");
      assert(q(".legend").textContent.length>0);
      assert(d.querySelectorAll("table")[1].querySelectorAll("tbody tr").length===9);
      act("delete");
      act("confirm-delete");
      assert(d.querySelectorAll("[data-action=active] option").length===5);
    });
    await check("Répartition exacte, coût détaillé et marge saisie",()=>{
      set('[data-action=active]',"base1");
      nav("settings");
      act("mix-dialog");
      [40,30,20,5].forEach((v,i)=>set('[data-exactmix="'+i+'"]',v,"input"));
      act("applymix");
      assert(q("#dialog").open&&q("#mixError").textContent);
      set('[data-exactmix="3"]',10,"input");
      act("applymix");
      assert(!q("#dialog").open);
      assert([...d.querySelectorAll("[data-mix]")].map(x=>Number(x.value)).join(",")==="40,30,20,10");
      set("[data-setting=costMode]","margin");
      assert(q("#f-margin"));
      assert(!d.querySelector("#f-tech"));
      set("[data-setting=costMode]","detail");
    });
    await check("Mois de lancement, campagne ponctuelle, journal mensuel et cohortes",()=>{
      set("[data-start]","2027-01");
      set("[data-setting=cadence]","once");
      nav("cash");
      assert(q("tbody").rows.length===60);
      nav("revenue");
      assert(q(".cohort-table tbody").rows.length===1);
      assert(q(".cohort-table .pre").textContent==="Essai");
    });
    await check("Cinq matrices × cinq indicateurs, sélection de cellule et seuils critiques",()=>{
      nav("sensitivity");
      for(const k of ["costConv","convChurn","arpuCac","volumeCost","marginRet"])for(const m of ["roi","cac","profit","mrr","payback"]){
        set("[data-view=matrixKey]",k);
        set("[data-view=matrixMetric]",m);
        assert(d.querySelectorAll("[data-cell]").length===49);
        click('[data-cell="1,2"]');
        assert(q(".cell-detail").textContent.includes("Résultat"));
      }
    });
    await check("Exports CSV et JSON produits depuis leurs commandes",async()=>{
      nav("settings");
      const take=blobCapture();
      act("csv");
      let file=take();
      assert(file.name.endsWith(".csv"));
      const text=await file.blob.text();
      assert(text.includes("CAC cohorte initiale EUR")&&text.trim().split(/\r?\n/).length===61);
      act("json");
      file=take();
      exported=await file.blob.text();
      assert(file.name.endsWith(".json")&&JSON.parse(exported).scenarios.length===5);
    });
    await check("Export PDF autonome, signature du fichier et quatre pages sur 60 mois",async()=>{
      const take=blobCapture();
      act("pdf");
      await until(()=>take().blob);
      const file=take(),bytes=new Uint8Array(await file.blob.arrayBuffer());
      assert(file.name==="Auralis-rapport.pdf"&&new TextDecoder().decode(bytes.slice(0,5))==="%PDF-");
      const pdf=await w.PDFLib.PDFDocument.load(new w.Uint8Array(bytes));
      assert(pdf.getPageCount()===4);
    });
    await check("Copie des métriques et du lien depuis leurs boutons",async()=>{
      let copied="";
      Object.defineProperty(w.navigator,"clipboard",{configurable:true,value:{writeText:async text=>{copied=text}}});
      act("copy");
      await wait();
      assert(copied.includes("CAC")&&copied.includes("Trésorerie"));
      act("share");
      act("copylink");
      await wait();
      assert(new URL(copied).hash.startsWith("#s="));
    });
    await check("Import JSON refusé sans mutation puis import valide",async()=>{
      const count=()=>d.querySelectorAll("[data-action=active] option").length;
      async function upload(data){
        const el=q("#jsonFile"),dt=new w.DataTransfer();
        dt.items.add(new w.File([data],"scenarios.json",{type:"application/json"}));
        el.files=dt.files;
        el.dispatchEvent(new w.Event("change",{bubbles:true}));
        await wait()
      }
      const n=count();
      await upload('{"v":2,"scenarios":[{}]}');
      assert(count()===n);
      await upload(exported);
      await until(()=>count()===n*2);
    });
    await check("Préparation du rapport imprimable avec les 60 clôtures",()=>{
      set('[data-action=active]',"base1");
      let printed=false;
      w.print=()=>{printed=true};
      act("print");
      assert(printed&&q("#printReport").textContent.includes("Projection mensuelle"));
      assert([...d.querySelectorAll("#printReport table")].at(-1).tBodies[0].rows.length===60);
    });
    await check("Partage par URL, restauration et indépendance de la copie",async()=>{
      act("share");
      shared=q("#shareUrl").value;
      const u=new URL(shared);
      assert(!u.search&&u.hash.startsWith("#s="));
      assert(!atob(u.hash.slice(3).replace(/-/g,"+").replace(/_/g,"/")).includes("confidentiel"));
      await openFrame(u.hash);
      assert(q("[data-action=active] option:checked").textContent==="Scénario partagé");
      assert(q("#q-conversion").value==="50");
      set("#q-conversion",13,"input");
      set('[data-action=active]',"base1");
      assert(q("#q-conversion").value==="50");
      assert(!w.location.hash);
    });
    await check("Mode clair, mode sombre et navigation rétractable",()=>{
      act("theme");
      assert(d.documentElement.dataset.theme==="light");
      act("theme");
      assert(d.documentElement.dataset.theme==="dark");
      act("side");
      assert(d.body.classList.contains("collapsed"));
      act("side");
      assert(!d.body.classList.contains("collapsed"));
    });
    await check("Navigation aux largeurs 320, 390, 768 et 1440 px, sans débordement global",async()=>{
      for(const width of [320,390,768,1440]){
        frame.style.width=width+"px";
        await wait();
        for(const id of ["overview","acquisition","unit","revenue","compare","sensitivity","cash","settings"]){
          if(width<=900){
            act("side");
            assert(d.body.classList.contains("mobile-open"))
          }
          nav(id);
          await wait();
          assert(d.documentElement.scrollWidth<=d.documentElement.clientWidth+1,"Débordement "+id+" à "+width+" px");
          assert(q("h1").textContent.length>0);
        }
      }
    });
    await check("Réinitialisation du scénario actif et absence d’erreurs JavaScript",()=>{
      nav("settings");
      act("reset");
      act("confirm-reset");
      nav("overview");
      assert(q("#q-trialCost").value==="12.5");
      assert(q("#q-churn").value==="4");
      assert(!window.qaErrors.length,window.qaErrors.join(" | "));
    });
    $("#summary").textContent=count+" contrôles réussis.";
    $("#summary").className="pass";
  }catch(err){
    const li=document.createElement("li");
    li.className="fail";
    li.textContent=String(err.stack||err);
    $("#results").append(li);
    $("#summary").textContent="Échec après "+count+" contrôles.";
    $("#summary").className="fail"
  }
  finally{$("#run").disabled=false;localStorage.removeItem(key)}
}
$("#run").addEventListener("click",run);
