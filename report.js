"use strict";
const Report = (() => {
  let loading;
  function loadWriter() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "./assets/vendor/pdf-lib.min.js";
        script.onload = () => resolve(window.PDFLib);
        script.onerror = () => {
          loading = null;
          script.remove();
          reject(Error("Impossible de charger la ressource PDF locale."));
        };
        document.head.append(script);
      });
    }
    return loading;
  }

  async function build(name, r, observations, metrics) {
    const { PDFDocument, StandardFonts, rgb } = await loadWriter();
    const pdf = await PDFDocument.create();
    pdf.setTitle("Auralis · Rapport de simulation");
    pdf.setAuthor("Auralis Technologies");
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const navy = rgb(.075, .125, .22), muted = rgb(.30, .36, .46);
    const blue = rgb(.14, .36, .77), pale = rgb(.925, .95, .99), line = rgb(.83, .87, .92);
    const { money, num, fmt, date } = View;
    const width = 595, height = 842, left = 40, right = width - left;
    let page, y;

    function clean(value) {
      return String(value).replace(/[\u00a0\u202f]/g, " ").replace(/−/g, "-")
        .replace(/∞/g, "inf.").replace(/≈/g, "~");
    }
    function text(value, x, top, size = 10, font = regular, color = navy) {
      page.drawText(clean(value), { x, y: height - top, size, font, color });
    }
    function textRight(value, x, top, size = 10, font = regular, color = navy) {
      const str = clean(value);
      text(str, x - font.widthOfTextAtSize(str, size), top, size, font, color);
    }
    function rule(top) {
      page.drawLine({start:{x:left,y:height-top},end:{x:right,y:height-top},thickness:.65,color:line});
    }
    function newPage(label) {
      page = pdf.addPage([width, height]);
      text("Auralis Technologies", left, 37, 13, bold, blue);
      textRight(label, right, 37, 9, regular, muted);
      rule(47);
      y = 73;
    }
    function wrapped(value, size=10, limit=right-left, font=regular) {
      const result = [];
      let current = "";
      for (const word of clean(value).split(/\s+/)) {
        const trial = current ? current + " " + word : word;
        if (current && font.widthOfTextAtSize(trial, size) > limit) {
          result.push(current);
          current = word;
        } else {
          current = trial;
        }
      }
      if (current) result.push(current);
      return result;
    }
    function paragraph(value, color=muted) {
      for (const str of wrapped(value)) {
        text(str, left, y, 10, regular, color);
        y += 14;
      }
    }
    function heading(value) {
      y += 12;
      text(value, left, y, 15, bold);
      y += 21;
    }
    function row(label, value) {
      text(label, left+4, y, 10, regular, muted);
      textRight(value, right-4, y, 10, bold);
      rule(y+5);
      y += 19;
    }
    function chart() {
      heading("Trajectoire du revenu récurrent");
      const x0=left+42, x1=right-3, top=y+4, bottom=y+111;
      const max=Math.max(1,...r.rows.map(v=>v.mrr));
      for (let i=0; i<=2; i++) {
        const val=max*i/2, at=bottom-(bottom-top)*i/2;
        textRight(fmt(val,"€",1,true), x0-6, at+3, 8, regular, muted);
        page.drawLine({start:{x:x0,y:height-at},end:{x:x1,y:height-at},thickness:.6,color:line});
      }
      let prev;
      for(const v of r.rows) {
        const point={x:x0+(v.month-1)/Math.max(1,r.h-1)*(x1-x0),y:height-bottom+(bottom-top)*v.mrr/max};
        if(prev)page.drawLine({start:prev,end:point,color:blue,thickness:2});
        else page.drawCircle({...point,size:1.7,color:blue});
        prev=point;
      }
      text("M1",x0,bottom+14,8,regular,muted);
      if(r.h>1)textRight("M"+r.h,x1,bottom+14,8,regular,muted);
      y=bottom+31;
    }

    newPage("Simulation économique");
    text("Rapport de simulation", left, y, 24, bold);
    y+=26;
    // A scenario name may contain characters outside the PDF standard fonts.
    // In that case rasterize just the name using the browser's Unicode fonts.
    const title=clean(name);
    try {
      bold.encodeText(title);
      const size=Math.min(15,(right-left)*15/Math.max(1,bold.widthOfTextAtSize(title,15)));
      text(title,left,y,size,bold,blue);
    } catch {
      const canvas=document.createElement("canvas");
      canvas.width=1500;canvas.height=65;
      const ctx=canvas.getContext("2d");
      ctx.font="bold 40px sans-serif";ctx.fillStyle="#245ac3";
      ctx.fillText(name,0,47,1490);
      const img=await pdf.embedPng(canvas.toDataURL("image/png"));
      page.drawImage(img,{x:left,y:height-y-5,width:500,height:21.7});
    }
    y+=20;
    paragraph(Model.channels[r.s.channel]+" · "+date(r.s,1)+" – "+date(r.s,r.h)+" · "+(r.s.cadence==="once"?"Campagne ponctuelle":"Campagnes mensuelles"));
    paragraph("Hypothèses de travail en euros hors taxes. Les conversions et la rétention restent à mesurer.");
    heading("Première campagne");
    row(r.p.useTrial?"Essais activés":"Opportunités commerciales",num(r.f.entries,2));
    row("Conversion attendue",fmt(r.p.conversion,"%"));
    if(r.p.useTrial)row("Coût moyen / plafond technique par essai",money(r.p.trialCost)+" / "+money(r.p.cap));
    row("Rétention mensuelle",fmt((1-r.churn)*100,"%"));
    row("Budget complet de la cohorte",money(r.cohortSpend));
    row("Trésorerie initiale",money(r.s.initial));
    chart();
    heading("Indicateurs à M"+r.h);
    for (const [label, value] of [
      ["MRR",money(r.last.mrr)],["Clients actifs",num(r.last.active,2)],["CAC complet de cohorte",money(r.cac)],
      ["Résultat opérationnel cumulé",money(r.profit)],["Trésorerie finale",money(r.cash)],["Financement minimal",money(r.need)]
    ]) row(label,value);

    newPage("Analyse du scénario");
    heading("Économie et rentabilité");
    for(const [label,value] of metrics)row(label,value);
    heading("Observations calculées");
    for(const [,label,value] of observations){
      text(label,left,y,10,bold);y+=14;
      paragraph(value);y+=8;
    }
    heading("Conventions");
    paragraph("Le CAC de cohorte inclut les commissions attendues. Le CAC à l’horizon utilise les dépenses et conversions déjà intervenues dans la projection.");
    paragraph("Les abonnements sont encaissés à la conversion. Les essais sont comptabilisés par périodes entières de 30 jours. Les effectifs décimaux expriment une espérance.");
    paragraph("Le modèle exclut les impôts, la TVA, les délais de règlement et le financement externe.");

    const columns=[["Mois",left+3],["Actifs",144],["MRR",217],["CA",294],["Dépenses",375],["Résultat",452],["Trésorerie",right-3]];
    function journalHeader() {
      newPage("Journal mensuel");
      heading("Projection mensuelle");
      paragraph("Montants en euros. Le solde de trésorerie correspond à la clôture de chaque mois.");
      y+=6;
      page.drawRectangle({x:left,y:height-y-5,width:right-left,height:17,color:pale});
      columns.forEach(([label,x],i)=>i?textRight(label,x,y,8,bold):text(label,x,y,8,bold));
      y+=20;
    }
    journalHeader();
    for(const v of r.rows){
      if(y>height-62)journalHeader();
      text(date(r.s,v.month),columns[0][1],y,8);
      [num(v.active,1,v.active>=1e7),...["mrr","revenue","cost","profit","cash"].map(k=>num(v[k],0,Math.abs(v[k])>=1e7))]
        .forEach((str,i)=>textRight(str,columns[i+1][1],y,8));
      rule(y+5);y+=18;
    }
    const pages=pdf.getPages();
    pages.forEach((p,i)=>{
      page=p;rule(height-36);text("Auralis · Simulateur d’acquisition V2",left,height-21,8,regular,muted);
      textRight((i+1)+" / "+pages.length,right,height-21,8,regular,muted);
    });
    return pdf.save();
  }
  return { build };
})();
