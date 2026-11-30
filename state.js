"use strict";
const Storage = (() => {
  const key="auralis.simulator.v2", uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const fresh=()=>({v:2,scenarios:Model.seeds(),active:"base1",selected:["base1","base0","base2"],theme:"dark",collapsed:false});
  function readScenario(item){
    if(!item||typeof item.name!=="string"||!item.name.trim()||item.name.length>70)throw Error("Nom de scénario invalide.");
    return {id:uid(),name:item.name.trim(),s:Model.validate(item.s)};
  }
  let previous=null;
  function load(){
    try{
      const raw=JSON.parse(localStorage.getItem(key));
      if(!raw){previous=null;return fresh()}
      if(raw.v!==2||!Array.isArray(raw.scenarios)||!raw.scenarios.length)throw Error();
      const ids=new Set(),scenarios=raw.scenarios.map(item=>{
        const clean=readScenario(item);
        if(typeof item.id!=="string"||!/^[-a-zA-Z0-9]{1,64}$/.test(item.id)||ids.has(item.id))throw Error();
        ids.add(item.id);
        clean.id=item.id;
        return clean;
      });
      const state={
        v:2,
        scenarios,
        active:ids.has(raw.active)?raw.active:scenarios[0].id,
        selected:[...new Set((raw.selected||[]).filter(id=>ids.has(id)))].slice(0,5),
        theme:raw.theme==="light"?"light":"dark",
        collapsed:raw.collapsed===true
      };
      previous=structuredClone(state);
      return state;
    }catch{return fresh()}
  }
  function save(x){
    try{
      const serialized=JSON.stringify(x);
      if(previous&&serialized===JSON.stringify(previous))return true;
      const prior=previous,remote=localStorage.getItem(key);
      if(prior&&remote&&remote!==JSON.stringify(prior)){
        const latest=load(),localIds=new Set(x.scenarios.map(s=>s.id));
        const oldById=new Map(prior.scenarios.map(s=>[s.id,s]));
        const merged=new Map(latest.scenarios.map(s=>[s.id,s]));
        for(const id of oldById.keys())if(!localIds.has(id))merged.delete(id);
        for(const scenario of x.scenarios){
          if(JSON.stringify(scenario)!==JSON.stringify(oldById.get(scenario.id)))merged.set(scenario.id,scenario);
        }
        if(merged.size){
          x.scenarios=[...merged.values()];
          if(!merged.has(x.active))x.active=x.scenarios[0].id;
          x.selected=x.selected.filter(id=>merged.has(id));
          if(!x.selected.length)x.selected=[x.active];
        }
      }
      localStorage.setItem(key,JSON.stringify(x));
      previous=structuredClone(x);
      return true;
    }catch{return false}
  }
  function observeView(x){previous=structuredClone(x)}
  function encode(s){
    const clean=Model.validate(s),base=Model.create(),delta={start:clean.start};
    for(const k of [...Model.globalKeys,...Object.keys(Model.enumGlobal),"channel","mix"]){
      if(JSON.stringify(clean[k])!==JSON.stringify(base[k]))delta[k]=clean[k];
    }
    const profiles={};
    for(const id of Object.keys(Model.channels)){
      const changes={};
      for(const k of Object.keys(base.profiles[id]))if(clean.profiles[id][k]!==base.profiles[id][k])changes[k]=clean.profiles[id][k];
      if(Object.keys(changes).length)profiles[id]=changes;
    }
    if(Object.keys(profiles).length)delta.profiles=profiles;
    return btoa(JSON.stringify({v:2,d:delta})).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
  }
  function decode(encoded){
    if(encoded.length>40000||!/^[\w-]+$/.test(encoded))throw Error("Lien invalide.");
    const packet=JSON.parse(atob(encoded.replace(/-/g,"+").replace(/_/g,"/")));
    if(packet.v!==2||!packet.d||typeof packet.d!=="object")throw Error("Version de lien inconnue.");
    const s=Model.create(),d=packet.d;
    for(const k of [...Model.globalKeys,...Object.keys(Model.enumGlobal),"channel","mix","start"])if(Object.hasOwn(d,k))s[k]=d[k];
    for(const id of Object.keys(Model.channels))for(const k of Object.keys(s.profiles[id]))if(d.profiles?.[id]&&Object.hasOwn(d.profiles[id],k))s.profiles[id][k]=d.profiles[id][k];
    return Model.validate(s);
  }
  function restoreHash(store){
    if(!location.hash.startsWith("#s="))return "";
    try{
      const s=decode(location.hash.slice(3)),item={id:uid(),name:"Scénario partagé",s};
      store.scenarios.push(item);
      store.active=item.id;
      store.selected=[item.id,...store.selected].slice(0,5);
      history.replaceState(null,"",location.pathname+location.search);
      return "Une copie indépendante du scénario a été ouverte.";
    }catch{return "Ce lien de scénario est invalide ou incomplet."}
  }
  function importJSON(raw){
    if(raw.v!==2||!Array.isArray(raw.scenarios)||!raw.scenarios.length||raw.scenarios.length>500)throw Error("Fichier V2 attendu (1 à 500 scénarios).");
    return raw.scenarios.map(readScenario);
  }
  return {load,save,observeView,uid,encode,decode,restoreHash,importJSON};
})();
