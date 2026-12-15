const RATES = {
  US: [ {v:6,label:'6% — official published table (categories with no high-value promotion, incl. Collectibles > Cultural Items, Entertainment)'}, {v:6,k:'6t3000',over:3000,overRate:2.9,label:'6% — Sports Collectibles, new Trading Cards, Fashion Watches & Accessories, Luggage & Bags, Phones & Electronics, Computers & Office Equipment, Toys & Hobbies, Fashion Accessories, Tools & Hardware, Shoes, Sports Footwear (2.9% on the portion over $3,000, promotion through Dec 31, 2026)'}, {v:6,k:'6t4500',over:4500,overRate:2.9,label:'6% — other Jewelry Accessories & Derivatives (2.9% on the portion over $4,500, promotion through Dec 31, 2026)'}, {v:5,over:4500,overRate:2.9,label:'5% — Diamond, Gold, Jade, Platinum/Carat Gold, Ruby/Sapphire/Emerald jewelry (2.9% on the portion over $4,500, promotion through Dec 31, 2026)'}, {v:5,k:'5po4500',over:4500,overRate:2.9,label:'5% — Pre-Owned Collectible Trading Cards, Watches, Luggage & Bags, Refurbished Phones & Electronics, Footwear excl. Sneakers (2.9% on the portion over $4,500, promotion through Dec 31, 2026)'}, {v:5,k:'5sn',over:3000,overRate:2.9,label:'5% — Pre-Owned Sneakers (2.9% on the portion over $3,000, promotion through Dec 31, 2026)'}, {v:5,k:'5flat',label:'5% — other Pre-Owned categories (no high-value promotion)'}, {v:3,label:'3% — US new seller promo (30 days after first order placed within 60 days of onboarding; no published end date)'} ],
  UK: [ {v:9,label:'9% — UK standard'}, {v:5,label:'5% — listed Electronics / Beauty & Personal Care device categories'} ],
  EU: [ {v:9,label:'9% — EU standard (VAT included)'}, {v:7,label:'7% — listed Electronics (incl. Beauty & Personal Care Electronics) when properly categorized (Poland: 5% from Oct 1, 2026)'}, {v:5,label:'5% — Poland ONLY: listed Electronics (incl. Beauty & Personal Care Electronics) from Oct 1, 2026'}, {v:4,label:'4% — EU new seller promo (60 days: FR, DE, ES, IT, IE; first-time EU sellers since Jun 15, 2026 after accepting Seller Center mission & listing 5+ in-stock products within 15 days)'}, {v:2,label:'2% — EU new seller promo (90 days: PL, NL, BE, CZ, AT, GR, PT, HU; first-time EU sellers since Jun 15, 2026 after accepting Seller Center mission & listing 5+ in-stock products within 15 days)'} ]
};
let region='US';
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
let stateReady=false;
function saveState(v){
  if(!stateReady) return;
  const h='#m='+region+'&p='+v.price+'&r='+v.key+'&c='+v.cogs+'&s='+v.ship+'&a='+v.aff+'&ad='+v.ads+'&rt='+v.ret+'&f='+v.fbt+'&o='+v.orders+'&bs='+v.bs;
  try{ history.replaceState(null,'',h); }catch(e){}
}
function calc(){
  const v=inputs(), r=netFor(v.price,v.rate,v.cogs,v.ship,v.aff,v.ads,v.ret,v.fbt,v.bs,v.over,v.overRate);
  $('rPrice').textContent=fmt(v.price); $('rRateLabel').textContent=v.rate+'%';
  $('rBship').textContent=fmt(v.bs);
  $('rReferral').textContent=fmt(-r.refKept); $('rAff').textContent=fmt(-r.affExp);
  $('rCogs').textContent=fmt(-(1-r.frac)*v.cogs); $('rShip').textContent=fmt(-v.ship);
  $('rAds').textContent=fmt(-r.adsAmt); $('rFbt').textContent=fmt(-v.fbt);
  $('rAdmin').textContent=fmt(-r.adminExp); $('rPayout').textContent=fmt(r.payout);
  const np=$('netProfit'); np.textContent=fmt(r.net); np.className='big '+(r.net>=0?'pos':'neg');
  const mg=v.price>0?(r.net/v.price*100):0;
  $('margin').textContent='Margin '+mg.toFixed(1)+'%';
  const mo=r.net*v.orders, mp=$('monthly'); mp.textContent=fmt(mo); mp.className='big '+(mo>=0?'pos':'neg');
  $('monthlyNote').textContent='At '+v.orders+' orders/month · referral fees alone: '+fmt(r.referralExp*v.orders)+'/mo';
  // Where the money goes
  const pct=x=>(v.price+v.bs)>0?Math.max(0,Math.min(100,x/(v.price+v.bs)*100)):0;
  $('barProfit').style.width=pct(r.net)+'%'; $('barReferral').style.width=pct(r.referralExp)+'%';
  $('barCreator').style.width=pct(r.affExp)+'%'; $('barAds').style.width=pct(r.adsAmt)+'%';
  $('barCosts').style.width=pct((1-r.frac)*v.cogs+v.ship+v.fbt)+'%';
  const pc=x=>(v.price+v.bs)>0?(x/(v.price+v.bs)*100).toFixed(1):'0.0';
  $('lgProfit').textContent='You keep '+fmt(r.net)+' · '+pc(r.net)+'%';
  $('lgReferral').textContent='Referral (+ refund admin) '+fmt(r.referralExp)+' · '+pc(r.referralExp)+'%';
  $('lgCreator').textContent='Creator '+fmt(r.affExp)+' · '+pc(r.affExp)+'%';
  $('lgAds').textContent='Ads '+fmt(r.adsAmt)+' · '+pc(r.adsAmt)+'%';
  $('lgCosts').textContent='Product + shipping + FBT '+fmt((1-r.frac)*v.cogs+v.ship+v.fbt)+' · '+pc((1-r.frac)*v.cogs+v.ship+v.fbt)+'%';
  const rn=$('retNote');
  if(v.ret>0){ rn.style.display=''; rn.textContent='Return rate '+v.ret+'% is applied as an expected value: a returned order reverses the sale and the creator commission; '+(region==='US'?'TikTok keeps the refund administration fee (20% of the referral fee, capped at $5 per SKU).':'the commission fee is refunded in full (official UK and EU policy: no refund administration fee).')+' Ad spend and shipping are still spent, returned items are assumed resellable (product cost recovered), and return shipping is not modeled.'; }
  else rn.style.display='none';
  const mbn=$('mbNet'); mbn.textContent=fmt(r.net); mbn.style.color=r.net>=0?'#7ee2a8':'#ff8fa5';
  $('mbMargin').textContent='Margin '+mg.toFixed(1)+'%';
  // Scenario comparison: current rate vs +2 points
  const altRate = v.rate+2;
  const alt=netFor(v.price,altRate,v.cogs,v.ship,v.aff,v.ads,v.ret,v.fbt,v.bs,v.over,v.overRate);
  const dSale=alt.net-r.net, dMo=dSale*v.orders, dYr=dMo*12;
  $('scenarioBox').innerHTML='<strong>Scenario check (hypothetical) — if the rate were '+altRate+'% instead of '+v.rate+'%:</strong> net profit per sale would be <strong>'+fmt(alt.net)+'</strong> ('+(dSale>=0?'+':'')+fmt(dSale)+' per sale), <strong>'+fmt(dMo)+'/month</strong> difference and <strong>'+fmt(dYr)+'/year</strong> at your current volume. This is a what-if at your selected rate + 2 points, not a fee change TikTok Shop has published or announced for your category.';
  saveState(v);
}
/* Settlement Checker and Batch SKU tools live on their own pages:
   /tiktok-shop-settlement-checker/ and /tiktok-shop-batch-sku-check/ */
document.querySelectorAll('#regionSeg button').forEach(b=>{ b.addEventListener('click',()=>{ document.querySelectorAll('#regionSeg button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); region=b.dataset.region; fillRates(); $('expRate').value=(region==='US'?6:9); calc(); }); });
['price','cogs','ship','bship','aff','ads','ret','fbt','orders','rateSelect'].forEach(id=>{ $(id).addEventListener('input',calc); $(id).addEventListener('change',calc); });
/* Presets */
function openMore(){ const d=$('moreOpts'); if(d&&!d.open) d.open=true; }
$('presetCreator').addEventListener('click',()=>{ $('aff').value=20; openMore(); calc(); });
$('presetFbt').addEventListener('click',()=>{ $('fbt').value='3.00'; $('ship').value='0'; openMore(); calc(); });
/* More options: remember open state */
try{ const saved=localStorage.getItem('ffMoreOpts'); if(saved==='1') $('moreOpts').open=true;
  $('moreOpts').addEventListener('toggle',()=>{ try{ localStorage.setItem('ffMoreOpts',$('moreOpts').open?'1':'0'); }catch(e){} });
}catch(e){}
/* Copy / print */
function fallbackCopy(t,done){ const ta=document.createElement('textarea'); ta.value=t; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); done(); }catch(e){} document.body.removeChild(ta); }
function copyText(t,btn){ const done=()=>{ const o=btn.textContent; btn.textContent='Copied ✓'; setTimeout(()=>{ btn.textContent=o; },1600); };
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(done).catch(()=>fallbackCopy(t,done)); } else fallbackCopy(t,done); }
$('copyLinkBtn').addEventListener('click',e=>{ calc(); copyText(location.href,e.currentTarget); });
$('copyBreakBtn').addEventListener('click',e=>{ const v=inputs(), r=netFor(v.price,v.rate,v.cogs,v.ship,v.aff,v.ads,v.ret,v.fbt,v.bs,v.over,v.overRate);
  const mg=v.price>0?(r.net/v.price*100).toFixed(1):'0';
  const txt='FeeFact — TikTok Shop profit breakdown ('+region+')\n'+
  'Sale price: '+fmt(v.price)+'\n'+
  'Referral fee ('+v.rate+'%): '+fmt(-r.referral)+'\n'+
  'Creator commission ('+v.aff+'%): '+fmt(-r.affAmt)+'\n'+
  'Product cost: '+fmt(-v.cogs)+'\n'+
  'Shipping: '+fmt(-v.ship)+'\n'+
  'Ad spend ('+v.ads+'%): '+fmt(-r.adsAmt)+'\n'+
  'FBT fulfillment: '+fmt(-v.fbt)+'\n'+
  'Expected refund admin fees: '+fmt(-r.adminExp)+'\n'+
  'TikTok payout before your costs: '+fmt(r.payout)+'\n'+
  'Net profit per sale: '+fmt(r.net)+' (margin '+mg+'%)\n'+
  'At '+v.orders+' orders/month: '+fmt(r.net*v.orders)+'\n'+
  'Rates verified Dec 6, 2026 — https://feefact.com/';
  copyText(txt,e.currentTarget); });
$('printBtn').addEventListener('click',()=>window.print());
/* Restore state from URL hash */
(function(){
  const h=location.hash.replace(/^#/,'');
  if(h.indexOf('p=')>-1){
    const q={}; h.split('&').forEach(kv=>{ const p=kv.split('='); q[p[0]]=p[1]; });
    if(q.m&&RATES[q.m]){ region=q.m; document.querySelectorAll('#regionSeg button').forEach(x=>x.classList.toggle('on',x.dataset.region===region)); }
    fillRates();
    if(q.r){ const s=$('rateSelect'); for(let i=0;i<s.options.length;i++){ if(s.options[i].value===q.r){ s.selectedIndex=i; break; } } }
    const map={p:'price',c:'cogs',s:'ship',a:'aff',ad:'ads',rt:'ret',f:'fbt',o:'orders',bs:'bship'};
    Object.keys(map).forEach(k=>{ if(q[k]!==undefined&&q[k]!==''&&!isNaN(parseFloat(q[k]))) $(map[k]).value=q[k]; });
    if(q.a!==undefined||q.ad!==undefined||q.rt!==undefined||q.f!==undefined||q.bs!==undefined) openMore();
  } else fillRates();
  stateReady=true; calc();
})();
