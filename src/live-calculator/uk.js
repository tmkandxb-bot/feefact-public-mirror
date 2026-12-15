const RATES = {
  US: [ {v:6,label:'6% — official published table (categories with no high-value promotion, incl. Collectibles > Cultural Items, Entertainment)'}, {v:6,k:'6t3000',over:3000,overRate:2.9,label:'6% — Sports Collectibles, new Trading Cards, Fashion Watches & Accessories, Luggage & Bags, Phones & Electronics, Computers & Office Equipment, Toys & Hobbies, Fashion Accessories, Tools & Hardware, Shoes, Sports Footwear (2.9% on the portion over $3,000, promotion through Dec 31, 2026)'}, {v:6,k:'6t4500',over:4500,overRate:2.9,label:'6% — other Jewelry Accessories & Derivatives (2.9% on the portion over $4,500, promotion through Dec 31, 2026)'}, {v:5,over:4500,overRate:2.9,label:'5% — Diamond, Gold, Jade, Platinum/Carat Gold, Ruby/Sapphire/Emerald jewelry (2.9% on the portion over $4,500, promotion through Dec 31, 2026)'}, {v:5,k:'5po4500',over:4500,overRate:2.9,label:'5% — Pre-Owned Collectible Trading Cards, Watches, Luggage & Bags, Refurbished Phones & Electronics, Footwear excl. Sneakers (2.9% on the portion over $4,500, promotion through Dec 31, 2026)'}, {v:5,k:'5sn',over:3000,overRate:2.9,label:'5% — Pre-Owned Sneakers (2.9% on the portion over $3,000, promotion through Dec 31, 2026)'}, {v:5,k:'5flat',label:'5% — other Pre-Owned categories (no high-value promotion)'}, {v:3,label:'3% — US new seller promo (30 days after first order placed within 60 days of onboarding; no published end date)'} ],
  UK: [ {v:9,label:'9% — UK standard'}, {v:5,label:'5% — listed Electronics / Beauty & Personal Care device categories'} ],
  EU: [ {v:9,label:'9% — EU standard (VAT included)'}, {v:7,label:'7% — listed Electronics (incl. Beauty & Personal Care Electronics) when properly categorized (Poland: 5% from Oct 1, 2026)'}, {v:5,label:'5% — Poland ONLY: listed Electronics (incl. Beauty & Personal Care Electronics) from Oct 1, 2026'}, {v:4,label:'4% — EU new seller promo (60 days: FR, DE, ES, IT, IE; first-time EU sellers since Jun 15, 2026 after accepting Seller Center mission & listing 5+ in-stock products within 15 days)'}, {v:2,label:'2% — EU new seller promo (90 days: PL, NL, BE, CZ, AT, GR, PT, HU; first-time EU sellers since Jun 15, 2026 after accepting Seller Center mission & listing 5+ in-stock products within 15 days)'} ]
};
let region='UK';
const $=id=>document.getElementById(id);
const CUR={US:'$',UK:'£',EU:'€'};
const fmt=n=>(n<0?'-':'')+(CUR[region]||'$')+Math.abs(n).toFixed(2);
function fillRates(){ const s=$('rateSelect'); s.innerHTML=''; RATES[region].forEach(r=>{const o=document.createElement('option');o.value=r.k||r.v;o.textContent=r.label;s.appendChild(o);}); }
function tier(){ return RATES[region][$('rateSelect').selectedIndex]||{}; }
function inputs(){ const t=tier(); return { price:+$('price').value||0, rate:t.v||0, key:String(t.k||t.v||''), over:t.over||0, overRate:t.overRate||0, cogs:+$('cogs').value||0, ship:+$('ship').value||0, aff:+$('aff').value||0, ads:+$('ads').value||0, ret:+$('ret').value||0, fbt:+$('fbt').value||0, orders:+$('orders').value||0, bs:+$('bship').value||0 }; }
function netFor(price,rate,cogs,ship,aff,ads,ret,fbt,bship,over,overRate){
  const base=price+(+bship||0);
  const referral=(over>0&&base>over)?(over*rate+(base-over)*overRate)/100:base*rate/100, affAmt=price*aff/100, adsAmt=price*ads/100;
  const adminPer=(region==='US')?Math.min(referral*0.20,5):0;
  const r=Math.min(Math.max(+ret||0,0),100)/100;
  const kept=base-referral-affAmt-cogs-ship-adsAmt-fbt;
  const returned=-adminPer-adsAmt-ship-fbt;
  const net=(1-r)*kept+r*returned;
  const refKept=(1-r)*referral, adminExp=r*adminPer, affExp=(1-r)*affAmt;
  const referralExp=refKept+adminExp, revAdj=r*(referral-adminPer);
  const payout=(1-r)*(base-referral-affAmt-fbt)+r*(-adminPer-fbt);
  return { referral, adminPer, adminExp, affAmt, affExp, adsAmt, refKept, referralExp, revAdj, payout, net, kept, returned, frac:r };
}
function calc(){
  const v=inputs(), r=netFor(v.price,v.rate,v.cogs,v.ship,v.aff,v.ads,v.ret,v.fbt,v.bs,v.over,v.overRate);
  $('rPrice').textContent=fmt(v.price); $('rRateLabel').textContent=v.rate+'%';
  $('rBship').textContent=fmt(v.bs);
  $('rReferral').textContent=fmt(-r.referral); $('rAff').textContent=fmt(-r.affExp);
  $('rCogs').textContent=fmt(-(1-r.frac)*v.cogs); $('rShip').textContent=fmt(-v.ship);
  $('rAds').textContent=fmt(-r.adsAmt); $('rFbt').textContent=fmt(-v.fbt);
  $('rAdmin').textContent=fmt(r.revAdj); $('rPayout').textContent=fmt(r.payout);
  const np=$('netProfit'); np.textContent=fmt(r.net); np.className='big '+(r.net>=0?'pos':'neg');
  $('margin').textContent='Margin '+(v.price>0?(r.net/v.price*100).toFixed(1):'0')+'%';
  const mo=r.net*v.orders, mp=$('monthly'); mp.textContent=fmt(mo); mp.className='big '+(mo>=0?'pos':'neg');
  $('monthlyNote').textContent='At '+v.orders+' orders/month · referral fees alone: '+fmt(r.referralExp*v.orders)+'/mo';
  // Scenario comparison: current rate vs +2 points
  const altRate = v.rate+2;
  const alt=netFor(v.price,altRate,v.cogs,v.ship,v.aff,v.ads,v.ret,v.fbt,v.bs,v.over,v.overRate);
  const dSale=alt.net-r.net, dMo=dSale*v.orders, dYr=dMo*12;
  const rn=$('retNote');
  if(v.ret>0){ rn.style.display=''; rn.textContent='Return rate '+v.ret+'% is applied as an expected value: a returned order reverses the sale and the creator commission; '+(region==='US'?'TikTok keeps the refund administration fee (20% of the referral fee, capped at $5 per SKU).':'the commission fee is refunded in full (official UK and EU policy: no refund administration fee).')+' Ad spend and shipping are still spent, returned items are assumed resellable (product cost recovered), and return shipping is not modeled.'; }
  else rn.style.display='none';
  $('scenarioBox').innerHTML='<strong>Scenario check (hypothetical) — if the rate were '+altRate+'% instead of '+v.rate+'%:</strong> net profit per sale would be <strong>'+fmt(alt.net)+'</strong> ('+(dSale>=0?'+':'')+fmt(dSale)+' per sale), <strong>'+fmt(dMo)+'/month</strong> difference and <strong>'+fmt(dYr)+'/year</strong> at your current volume. This is a what-if at your selected rate + 2 points, not a fee change TikTok Shop has published or announced for your category.';
}
/* Settlement checker */
function parseCSV(text){
  const rows=[]; let cur=[''],inQ=false,field='',row=[];
  const push=()=>{row.push(field);field='';};
  for(let i=0;i<text.length;i++){ const c=text[i];
    if(inQ){ if(c==='"'){ if(text[i+1]==='"'){field+='"';i++;} else inQ=false; } else field+=c; }
    else if(c==='"') inQ=true;
    else if(c===',') push();
    else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n')i++; push(); rows.push(row); row=[]; }
    else field+=c;
  }
  if(field!==''||row.length){ push(); rows.push(row); }
  return rows.filter(r=>r.length>1|| (r[0]&&r[0].trim()!==''));
}
function audit(text){
  const rows=parseCSV(text); if(rows.length<2){ $('auditOut').innerHTML='<p class="flag">Not enough rows — need a header plus at least one data line.</p>'; return; }
  const head=rows[0].map(h=>h.toLowerCase());
  let baseCol=head.findIndex(h=>/base|price|amount|subtotal/.test(h));
  let feeCol=head.findIndex(h=>/referral|commission|platform fee/.test(h));
  let idCol=head.findIndex(h=>/order|sku|id/.test(h));
  let start=1;
  if(baseCol<0||feeCol<0){ baseCol=1; feeCol=2; idCol=0; if(isNaN(parseFloat(rows[0][1]))) start=1; else start=0; }
  if(idCol<0) idCol=0;
  const exp=+$('expRate').value||0; let checked=0, flagged=[];
  let totalOver=0;
  for(let i=start;i<rows.length;i++){ const r=rows[i];
    const base=parseFloat((r[baseCol]||'').replace(/[^0-9.\-]/g,'')), fee=parseFloat((r[feeCol]||'').replace(/[^0-9.\-]/g,''));
    if(!base||isNaN(fee)||base<=0) continue;
    checked++; const actual=fee/base*100;
    if(Math.abs(actual-exp)>0.3){ const over=Math.max(0,(actual-exp)/100*base); totalOver+=over; flagged.push({id:r[idCol]||('row '+(i+1)), base, fee, actual, over}); }
  }
  let html='<p><strong>'+checked+' lines checked · <span class="flag">'+flagged.length+' flagged</span> · estimated difference above the expected rate: '+fmt(totalOver)+'</strong></p>';
  if(flagged.length){ html+='<table><tr><th>Order / SKU</th><th class="n">Fee base</th><th class="n">Fee charged</th><th class="n">Actual rate</th><th class="n">Expected</th><th class="n">Above expected</th></tr>';
    flagged.slice(0,50).forEach(f=>{ html+='<tr><td>'+String(f.id).slice(0,40)+'</td><td class="n">'+fmt(f.base)+'</td><td class="n">'+fmt(f.fee)+'</td><td class="n flag">'+f.actual.toFixed(2)+'%</td><td class="n">'+exp.toFixed(1)+'%</td><td class="n">'+fmt(f.over)+'</td></tr>'; });
    html+='</table><p class="note">A flagged line is a difference to verify, not proof of an error — a different category, a promo window or a different fee base can all cause it. If it still looks wrong after checking, download this summary and open a Seller Center ticket with the math attached.</p>';
  } else html+='<p class="note">No lines deviate from the expected rate beyond rounding. Your settlement matches your category rate.</p>';
  $('auditOut').innerHTML=html;
}
$('csvFile').addEventListener('change',e=>{ const f=e.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>audit(String(rd.result)); rd.readAsText(f); });
$('pasteBtn').addEventListener('click',()=>{ const w=$('pasteWrap'); w.style.display=w.style.display==='none'?'block':'none'; });
$('runPaste').addEventListener('click',()=>audit($('csvText').value));
$('demoBtn').addEventListener('click',()=>{
  let csv='order_id,fee_base,referral_fee\n'; const prices=[29.99,35,19.99,49.99,15.5,39.99,24.99,59.99,12.99,44.99,27.5,33.33];
  prices.forEach((p,i)=>{ const charged=(i%4===2)? p*0.11 : p*0.09; csv+=(9001+i)+','+p.toFixed(2)+','+charged.toFixed(2)+'\n'; });
  audit(csv);
});
/* Batch SKU */
$('batchBtn').addEventListener('click',()=>{
  const v=inputs(); const lines=$('batchText').value.split('\n').map(s=>s.trim()).filter(Boolean);
  const out=[];
  lines.forEach(l=>{ const p=l.split(',').map(s=>s.trim()); if(p.length<4) return;
    const name=p[0], price=parseFloat(p[1]), cogs=parseFloat(p[2]), ship=parseFloat(p[3]); if(isNaN(price)) return;
    const r=netFor(price,v.rate,cogs,ship,v.aff,v.ads,0,0,0,v.over,v.overRate); out.push({name,price,net:r.net,margin:price>0?r.net/price*100:0});
  });
  out.sort((a,b)=>a.net-b.net);
  let html='<table><tr><th>SKU</th><th class="n">Price</th><th class="n">Net / sale</th><th class="n">Margin</th><th>Verdict</th></tr>';
  out.forEach(o=>{ html+='<tr><td>'+o.name+'</td><td class="n">'+fmt(o.price)+'</td><td class="n '+(o.net>=0?'pos':'neg')+'">'+fmt(o.net)+'</td><td class="n">'+o.margin.toFixed(1)+'%</td><td>'+(o.net<0?'<span class="flag">Losing money</span>':(o.margin<15?'Thin — reprice or cut ads':'Healthy'))+'</td></tr>'; });
  $('batchOut').innerHTML=html+'</table>';
});
document.querySelectorAll('#regionSeg button').forEach(b=>{ b.addEventListener('click',()=>{ document.querySelectorAll('#regionSeg button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); region=b.dataset.region; fillRates(); $('expRate').value=(region==='US'?6:9); calc(); }); });
['price','cogs','ship','bship','aff','ads','ret','fbt','orders','rateSelect'].forEach(id=>{ $(id).addEventListener('input',calc); $(id).addEventListener('change',calc); });
fillRates(); calc();
