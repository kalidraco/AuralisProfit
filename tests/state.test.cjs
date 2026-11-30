"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Model = require("../model.js");
const source = fs.readFileSync(path.join(__dirname, "../state.js"), "utf8");
function openTab(memory = new Map()) {
  const localStorage = {
    getItem: k => memory.get(k) ?? null,
    setItem: (k, v) => memory.set(k, v)
  };
  return vm.runInNewContext(source + "\nStorage", {
    Model, structuredClone, localStorage, atob, btoa, crypto: require("node:crypto").webcrypto
  });
}
test("Partage intégral et identique des hypothèses sur les neuf canaux", () => {
  const tab = openTab(), s = Model.create();
  s.start = "2031-06"; s.channel = "phone"; s.mix = [15, 25, 30, 30];
  s.horizon = 60; s.costMode = "margin"; s.cadence = "once";
  for (const [i, channel] of Object.keys(Model.channels).entries()) {
    Object.assign(s.profiles[channel], { volume: i * 102, trialCost: i * 9, churn: 0, commissionOn: true });
  }
  const encoded = tab.encode(s);
  assert.deepEqual(structuredClone(tab.decode(encoded)), s);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/);
});
test("Le fragment exclut les champs libres et refuse les entrées invalides", () => {
  const tab = openTab(), s = Model.create();
  s.customerName = "nom privé"; s.internalKey = "valeur privée";
  s.profiles.trial.comment = "commentaire privé";
  const encoded = tab.encode(s), bytes = Buffer.from(encoded, "base64url").toString();
  assert.doesNotMatch(bytes, /priv|comment|customerName|internalKey/);
  assert.throws(() => tab.decode("??"));
  assert.throws(() => tab.decode(Buffer.from(JSON.stringify({ v:2, d:{ horizon:99 } })).toString("base64url")));
});
test("Deux onglets peuvent enregistrer deux scénarios indépendants", () => {
  const memory = new Map(), first = openTab(memory), second = openTab(memory);
  const sender = first.load(); assert.equal(first.save(sender), true);
  const recipient = second.load();
  recipient.scenarios.push({ id:"copy1", name:"Copie", s:structuredClone(recipient.scenarios[1].s) });
  recipient.scenarios.at(-1).s.profiles.trial.conversion = 17;
  second.save(recipient);
  sender.scenarios[1].s.profiles.trial.trialCost = 18;
  first.save(sender);
  const saved = openTab(memory).load().scenarios;
  assert.equal(saved.length, 4);
  assert.equal(saved.find(x=>x.id==="copy1").s.profiles.trial.conversion, 17);
  assert.equal(saved.find(x=>x.id==="copy1").s.profiles.trial.trialCost, 12.5);
  assert.equal(saved.find(x=>x.id==="base1").s.profiles.trial.trialCost, 18);
});
test("Import atomique et nouvelles identités pour chaque copie", () => {
  const tab = openTab(), original = Model.seeds()[0];
  const copies = tab.importJSON({ v:2, scenarios:[original, original] });
  assert.notEqual(copies[0].id, copies[1].id);
  assert.throws(() => tab.importJSON({ v:2, scenarios:[original, { name:"", s:original.s }] }));
  copies[1].s.profiles.trial.volume = 77;
  assert.equal(original.s.profiles.trial.volume, 100);
});
test("Échec de sauvegarde signalé lorsque le stockage est indisponible", () => {
  const state = vm.runInNewContext(source + "\nStorage", {
    Model, structuredClone, atob, btoa, localStorage:{ getItem(){throw Error()}, setItem(){throw Error()} }
  });
  const s = state.load(); assert.equal(s.scenarios.length, 3); assert.equal(state.save(s), false);
});
