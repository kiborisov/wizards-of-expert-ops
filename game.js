/* The Wizards of Expert Ops: the game itself (content, choices, metrics, panels, sound), carried over from v3.
   The 3D world plugs in through `world`: good(), bad(), cast(), start(), reset(), focus(), hud(G). */
export function initGame(world){
const CFG={
 author:'Kirill Borisov',
 role:'Internal Strategic Projects Lead',
 auditUrl:'https://github.com/kiborisov/financebench-audit',
 contact:'https://www.linkedin.com/in/kiborisov',
 hello:"Welcome, wizard. A spell is only as good as its measure. Help me gather the experts who check the benchmark itself."
};

const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- content ---------- */
const CHM={ref:{n:10,rr:.6,cpc:0,days:5,hire:250},reg:{n:120,rr:.15,cpc:5,days:7,hire:0},alum:{n:80,rr:.2,cpc:4,days:6,hire:0},ven:{n:15,rr:.8,cpc:0,days:2,hire:1200},cold:{n:340,rr:.012,cpc:9,days:9,hire:0}};
const CH=[
 {id:'ref',t:'Referrals from current experts',d:'A slow trickle, the highest yield, nearly free.',good:1,r:'Two replies, both strong. Referrals convert best and cost almost nothing.'},
 {id:'reg',t:'CFA societies and state CPA boards',d:'Credentials you can verify at the source.',good:1,r:'Senior people whose licences you can check at the source: CPAverify, FINRA BrokerCheck, the CFA Institute lookup.'},
 {id:'alum',t:'Big Four and banking alumni networks',d:'Warm introductions to senior people.',good:1,r:'Warm introductions. Slower to start, but these experts stay.'},
 {id:'ven',t:'Expert-network vendor',d:'Fast, at several times the hourly cost.',good:0,r:'Fast, but several times the cost, and the contract limits working with experts directly. Good for a surge, not as your base.'},
 {id:'cold',t:'Cold LinkedIn blast',d:'Hundreds of messages at once.',good:0,r:'340 messages, 4 replies. Probably the most expensive way to onboard an expert.'}
];
const CANDS=[
 {n:'Morgan R.',h:'CPA, 12 years in audit',reg:['CPAverify: active licence',1],ws:['Work sample: 92/100. Clean model, every number cited',1],ok:'admit',animal:'fox',
  why:'Verified licence and a strong paid work sample. Morgan joins, and Morgan\'s spirit guardian is a fox.'},
 {n:'Dex V.',h:'"Former hedge-fund PM", dazzling CV',reg:['FINRA BrokerCheck: record found',1],ws:['Work sample: 58/100. Flipped the sign on a tax rate',0],ok:'decline',
  why:'An impressive CV predicts less than a paid work sample does. Weight the vetting by what actually predicts delivered quality.'},
 {n:'Priya G.',h:'CFA charterholder, a short and quiet CV',reg:['CFA Institute lookup: charterholder',1],ws:['Work sample: 95/100. Spotted an ambiguity in the brief',1],ok:'admit',animal:'heron',
  why:'A quiet CV can hide a strong analyst, and the work sample shows it. Priya\'s spirit guardian is a heron.'},
 {n:'Alex T.',h:'"Licensed CPA", available today',reg:['CPAverify: no licence found',0],ws:['Work sample: 88/100',1],ok:'decline',
  why:'A good sample doesn\'t fix a credential that can\'t be verified. Check before onboarding: if the licence lapsed, Alex can reapply once it\'s renewed.'}
];
/* the experts you admitted at the Registry Hall, and what each is best at */
const EXP={m:{n:'Morgan',t:'CPA',s:'redoes the math'},p:{n:'Priya',t:'CFA',s:'reads what the filing really says'}};
const REV=[
 {id:'04672',who:'m',find:'8,738 million is 8.738 billion, which rounds to $8.74B. The answer says $8.70, so it\'s off.',off:'This is arithmetic on a single number. Morgan will be quicker.',hint:'8,738 million is 8.738 billion. Round that to two decimals. Does it match $8.70?',co:'3M · FY2018 10-K',q:'Year-end FY2018 net PP&E for 3M, in USD billions?',a:'$8.70',ev:'Property, plant and equipment, net: 8,738 (USD millions)',bad:1,
  x:'8,738 million is $8.74B. Every "USD billions" answer in the sample was rounded to one decimal place and then padded with a zero. An automated re-rounding check against the source value would catch it.'},
 {id:'02419',who:'p',find:'The filing only mentions leftover costs. Upjohn actually left Pfizer in November 2020, when it merged with Mylan to form Viatris. Nothing is being spun off in 2023.',off:'There\'s no calculation here. The question is whether an event is still happening, and Priya reads filings closely.',hint:'The filing only mentions costs that are 90% spent. In fact, Upjohn left Pfizer in November 2020 (it merged with Mylan to form Viatris). Is a spin-off still under way in 2023?',co:'Pfizer · Q2 2023 10-Q',q:'As of Q2 2023, is Pfizer spinning off any large business segments?',a:'Yes, it\'s spinning off Upjohn.',ev:'"…costs of approximately $700 million in connection with separating Upjohn, of which approximately 90% has been incurred…"',bad:1,
  x:'The Upjohn separation closed in November 2020, when Upjohn combined with Mylan to form Viatris. The filing describes leftover costs, not an ongoing spin-off.'},
 {id:'03031',who:'m',find:'19,815 − 13,997 = 5,818. It matches. This one is good to approve.',off:'It\'s a subtraction from the balance sheet: Morgan\'s area.',hint:'Work out 19,815 − 13,997. Does it match the answer?',co:'Lockheed Martin · FY2021 10-K',q:'FY2021 net working capital (current assets minus current liabilities), in USD millions?',a:'$5,818',ev:'Total current assets 19,815 · Total current liabilities 13,997 (USD millions)',bad:0,
  x:'19,815 − 13,997 = 5,818. Correct. Good work should be approved quickly too, because approval is what gets an expert paid.'},
 {id:'00585',who:'m',find:'Boeing lost money in both years. Paying 31 in tax on a loss of 5,022 is a rate of about −0.6%. Getting 743 back on a loss of 5,033 is about +14.8%. The answer has both signs reversed.',off:'The reading is fine here; it\'s the tax-rate arithmetic that needs checking. Ask Morgan.',hint:'Tax rate = tax ÷ profit. Paying tax while losing money gives a <b>negative</b> rate; getting tax back while losing money gives a <b>positive</b> one. Check the sign of each year in the answer.',co:'Boeing · FY2022 10-K',q:'How does Boeing\'s effective tax rate in FY2022 compare to FY2021?',a:'0.62% in FY2022 vs −14.76% in FY2021',ev:'FY2022: loss before tax of 5,022, and Boeing paid 31 in tax. FY2021: loss before tax of 5,033, and Boeing got 743 back in tax. (USD millions)',bad:1,
  x:'A tax expense on a loss gives a negative rate, and a tax benefit on a loss gives a positive one. The answer should be about −0.6% vs +14.8%: the signs are flipped.'},
 {id:'00283',who:'p',find:'Read the sentence again: $700M is the total, and 90% of it is already spent. So about 10%, roughly $70M, is left. The answer divides 700 by 9, as if $700M were the 90%.',off:'700 ÷ 9 is fine as arithmetic. What\'s wrong is which number means what in the sentence. That\'s one for Priya.',hint:'If $700M is the total and 90% is already spent, 10% is left. What is 10% of 700? Does it match 77.78?',co:'Pfizer · Q2 2023 10-Q',q:'How much does Pfizer still expect to pay for separating Upjohn, in USD millions?',a:'77.78 (700 ÷ 9)',ev:'"We expect to incur costs of approximately $700 million… approximately 90% has been incurred"',bad:1,
  x:'$700M is the total, so the 10% still to come is about $70M. Dividing 700 by 9 treats the $700M as the 90% already spent.'},
 {id:'09724',who:'m',find:'15,357 ÷ 38,655 = 39.7%. It matches. This one is good to approve.',off:'It\'s one division from the income statement: Morgan\'s area.',hint:'Work out 15,357 ÷ 38,655 as a percentage. Does it match 39.7%?',co:'Coca-Cola · FY2021 10-K',q:'FY2021 cost of goods sold as a % of revenue?',a:'39.7%',ev:'Revenue 38,655 · Cost of goods sold 15,357 (USD millions)',bad:0,
  x:'15,357 ÷ 38,655 = 39.7%. Correct.'}
];
/* the Observatory: each mistake that reached the review is a piece of the Murk; the safeguard that would have stopped it breaks it */
const FR=[
 {k:'fmt',t:'Rounding drift',ex:'3M: $8.70B reported for 8,738 million'},
 {k:'rev',t:'Flipped signs',ex:'Boeing: tax rates of 0.62% and −14.76%, with both signs reversed'},
 {k:'date',t:'Stale fact',ex:'Pfizer: a spin-off that finished in 2020 reported as still happening'},
 {k:'cite',t:'Misread source',ex:'Pfizer: a $700M total treated as the 90% already spent'}
];
const SP={
 fmt:{t:'An automatic check re-rounds every answer from the exact number in the filing',why:'Software catches a formatting slip on every item, at no cost to anyone.'},
 rev:{t:'A second expert recomputes every calculation',why:'A fresh pair of eyes redoing the math spots a reversed sign straight away.'},
 date:{t:'Every event is checked against the filing date',why:'The filing is from 2023; the spin-off closed in 2020. A date check flags it.'},
 cite:{t:'Every number must quote the exact sentence it comes from',why:'Quoting "approximately $700 million… 90% has been incurred" makes it clear $700M is the total.'}
};
const KEYS=Object.keys(SP);
/* the audit's headline numbers, each with the exact items behind it (verified by financebench-audit/audit.py) */
/* each cited item's row in the Hugging Face viewer, so a reader can open it in one click */
const HFROW={'00216':144,'00222':31,'00283':133,'00494':65,'00585':66,'00799':23,'00807':5,'01077':51,'02419':135,'03031':101,'04672':1,'04980':119,'05718':45,'09724':68};
const hf=id=>HFROW[id]!=null?`<a href="https://huggingface.co/datasets/PatronusAI/financebench/viewer/default/train?p=${Math.floor(HFROW[id]/100)}&row=${HFROW[id]}" target="_blank" rel="noopener">${id}</a>`:id;
const AUDIT=[
 ['3 / 50','template-generated answers are wrong, and all 3 come from one rounding bug.',[
  '<b>04672 · 3M</b>: answer $8.70B; filing 8,738 million → <b>$8.74B</b>',
  '<b>05718 · American Water</b>: answer $0.40B; filing 389 million → <b>$0.39B</b>',
  '<b>04980 · PepsiCo</b>: answer $4.60B; filing 4,625 million → <b>$4.63B</b>',
  'These are the only three template questions that ask for USD billions, and all three were rounded to one decimal and printed with two.']],
 ['8','gold answers contradict their own evidence: those 3, plus 5 written by hand.',[
  '<b>00585 · Boeing</b>: tax rates 0.62% and −14.76%; a tax expense on a loss and a refund on a loss → <b>about −0.6% and +14.8%</b>, both signs reversed',
  '<b>02419 · Pfizer</b>: "Yes, it\'s spinning off Upjohn" (Q2 2023); the filing only shows leftover costs, and the separation closed on 16 Nov 2020 (<a href="https://www.pfizer.com/news/press-release/press-release-detail/pfizer-completes-transaction-combine-its-upjohn-business" target="_blank" rel="noopener">Pfizer press release</a>) → <b>no</b>',
  '<b>00283 · Pfizer</b>: 77.78 still to pay (700 ÷ 9); $700M is the total and 90% is spent → <b>about $70M</b>',
  '<b>01077 · Best Buy</b>: the acquired companies "were already partially owned"; the filing says "we acquired all of the outstanding shares" → <b>unsupported</b>',
  '<b>00494 · Boeing</b>: rate increases for the 737, 777X and 787; the filing says 777X production "is currently paused and is expected to resume" → <b>not an increase</b>']],
 ['3','different definitions of "quick ratio" across the 4 questions that ask for it.',[
  '<b>00807 · 3M</b> and <b>00799 · Amcor</b>: (current assets − inventory) ÷ current liabilities',
  '<b>00216 · Verizon</b>: also subtracts prepaid expenses',
  '<b>00222 · AMD</b>: (cash + short-term investments + receivables) ÷ current liabilities',
  'The same question is graded against a different formula depending on who wrote it.']],
 ['50 / 100','hand-written items have no justification, so there is no audit trail.',[
  'Half of the expert-written answers give no working at all, so a reviewer can\'t see how they were reached.',
  'That includes two of the five wrong answers above: <b>02419 · Pfizer</b> and <b>01077 · Best Buy</b>.',
  'For comparison, all 50 template answers name the line item they came from.']]
];
/* three choices for mistake i: the right safeguard plus two others, in a fixed shuffled order */
const choices=i=>{const k=FR[i].k,o=KEYS.filter(x=>x!==k);return [[k,o[i%3],o[(i+1)%3]],[o[i%3],k,o[(i+1)%3]],[o[i%3],o[(i+1)%3],k],[o[(i+1)%3],k,o[i%3]]][i%4]};
const AN={
 octopus:'M50 8 C74 8 84 28 80 48 C78 58 72 62 70 64 C74 74 86 78 92 92 C82 90 74 82 66 74 C66 84 70 92 66 100 C60 92 58 82 56 74 C54 84 52 92 46 100 C42 92 44 82 44 74 C38 84 30 92 22 96 C26 86 32 78 34 70 C26 76 16 80 8 78 C16 70 26 64 30 60 C22 52 18 40 22 30 C28 14 40 8 50 8Z',
 fox:'M30 100 C24 84 26 66 34 56 L30 40 C28 30 30 22 32 12 L42 28 C46 27 50 27 54 28 L64 12 C66 22 68 30 66 40 L70 46 L84 50 L68 56 C74 66 74 84 68 100 Z M66 98 C82 100 98 92 96 74 C92 86 82 90 70 88Z',
 heron:'M46 100 L48 70 L44 70 L42 100 Z M58 100 L56 70 L52 70 L54 100Z M30 66 C30 52 44 44 60 46 C66 40 62 30 54 26 C48 22 50 10 60 8 C66 6 70 10 70 14 L92 18 L70 20 C66 22 60 24 62 30 C68 38 74 44 72 54 C70 66 58 72 44 72 C36 72 30 70 30 66Z'
};

const OBJ=['Walk to the Outreach Post to source experts','Visit the Registry Hall to vet the candidates','Onboard your experts at the Contract House','Review submissions in the Review Lab','Face the Murk at the Observatory','The village is safe. Well done.'];
const BLD=['source','vet','onboard','review','boss'];

/* ---------- state ---------- */
const fresh=()=>({scr:'intro',stage:0,light:8,murk:30,team:['octopus'],picks:[],src:0,vi:0,vrev:{},vdone:null,vet:0,ri:0,rdone:null,rev:0,caught:0,bi:0,bpick:null,hint:false,looks:0,first:0,wrong:null,asked:false,offMsg:null,boss:0,tries:{},msg:'',vetted:0,admitted:0,goodAdm:0,sentBack:0,shipped:0,px:805,py:925,dawn:0});
let G=fresh();

/* ---------- metrics ---------- */
const SAMPLE=150,SCREEN=60;
const fmt$=x=>x==null?'–':'$'+Math.round(x).toLocaleString('en-US');
const pct=x=>x==null?'–':(x<.1&&x>0?(x*100).toFixed(1):Math.round(x*100))+'%';
const M=()=>{
 const p=G.picks.map(id=>CHM[id]);
 const contacted=p.reduce((s,c)=>s+c.n,0),replied=p.reduce((s,c)=>s+Math.round(c.n*c.rr),0);
 let cost=p.reduce((s,c)=>s+c.n*c.cpc,0)+G.vetted*(SAMPLE+SCREEN);
 for(const c of p)cost+=c.hire*G.admitted/p.length;
 const days=p.length?Math.max(...p.map(c=>c.days))+5:null;
 return{contacted,replied,vetted:G.vetted,onb:G.admitted,cost,cpo:G.admitted?cost/G.admitted:null,days,goodAdm:G.goodAdm,
  looks:G.looks,first:G.first};
};
const ops=()=>{
 const el=$('ops');if(!G.picks.length||G.scr==='source'){el.innerHTML='<span>Live ops metrics appear once you send outreach.</span>';return}
 const m=M(),ar='<span class="ar">→</span>';
 let h=`<span><b>${m.contacted}</b> contacted</span>${ar}<span><b>${m.replied}</b> replied</span>`;
 if(G.stage>=1)h+=`${ar}<span><b>${m.vetted}</b> vetted</span>${ar}<span><b>${m.onb}</b> onboarded</span>`;
 if(G.stage>=2)h+=`<span>Cost per expert <b>${fmt$(m.cpo)}</b></span><span>Days to onboard <b>${m.days}</b></span>`;
 if(G.stage>=3||G.ri>0||G.rdone)h+=`<span>Errors caught <b>${G.caught}/4</b></span><span>Second looks <b>${G.looks}</b></span>`;
 el.innerHTML=h;
};

/* ---------- sheet screens ---------- */
const fx={good:()=>{SFX.good();world.good()},bad:()=>{SFX.bad();world.bad()}};
const good=()=>{G.light+=6;fx.good()};
const bad=()=>{G.murk=Math.min(100,G.murk+14);fx.bad()};
const V={
 intro:()=>`
  <h1>The Wizards of Expert Ops</h1>
  <p class="lede">In this village, the magic is AI, and every spell is learned from answers that experts write and check. Good answers make good magic. But it's Christmas Eve, and the Murk is creeping in: it feeds on bad data, and every flawed answer it swallows makes the magic a little worse. Recruit and vet experts, review their work, and bring enough light to clear it.</p>
  <div class="say"><b>${esc(CFG.author.split(' ')[0])}:</b> ${esc(CFG.hello)}</div>
  <div class="row"><button class="btn" data-a="start">Take the wand</button><span class="small">About 5 minutes · works on a phone · every decision is scored</span></div>
  <p class="small" style="margin-top:16px">A game by ${esc(CFG.author)}, sworn protector of high-quality data.</p>`,
 source:()=>`
  <h2>Outreach Post</h2>
  <p>A brief from research: <b>a financial-analysis environment needs senior experts by Friday.</b> Pick the three channels you'd use first.</p>
  <div class="grid">${CH.map(c=>{const m=CHM[c.id];return `<button class="pick" data-a="pick" data-id="${c.id}" aria-pressed="${G.picks.includes(c.id)}"><b>${c.t}</b><span>${c.d}</span><br><span>${m.n} contacts · ${(m.rr*100).toFixed(m.rr<.05?1:0)}% reply · $${m.cpc} per contact${m.hire?` · $${m.hire.toLocaleString('en-US')} per hire`:''}</span></button>`}).join('')}</div>
  <p class="small">Channel numbers are illustrative assumptions. The ops strip below tracks what your picks cost.</p>
  <div class="row"><button class="btn" data-a="sourceGo" ${G.picks.length===3?'':'disabled'}>Send outreach (${G.picks.length}/3)</button></div>`,
 sourceDone:()=>`
  <h2>Replies are coming in</h2>
  ${G.picks.map(id=>{const c=CH.find(x=>x.id===id);return `<div class="fb ${c.good?'good':'bad'}" style="margin-bottom:8px"><b>${c.t}.</b> ${c.r}</div>`}).join('')}
  <p style="margin-top:10px"><span class="ok">${G.src} of 3</span> high-yield channels. Referrals, registries and alumni networks bring in the cheapest experts who stay.</p>
  <div class="row">${G.src<3?'<button class="btn alt" data-a="resource">Rethink my picks</button>':''}<button class="btn" data-a="done">Back to the village</button></div>`,
 vet:()=>{const c=CANDS[G.vi],rv=G.vrev[G.vi]||{},d=G.vdone;
  return `<h2>Registry Hall <span class="small">· candidate ${G.vi+1} of ${CANDS.length}</span></h2>
  <p>Check both signals, then decide who works with the research team.</p>
  <div class="card"><div class="who">${c.n}</div><div class="tag">${c.h}</div>
   <div class="sig">
    <button data-a="rv" data-k="reg" class="${rv.reg?'shown':''}">${rv.reg?`<span class="${c.reg[1]?'ok':'no'}">${c.reg[1]?'✓':'✗'}</span> ${c.reg[0]}`:'Check the licence registry'}</button>
    <button data-a="rv" data-k="ws" class="${rv.ws?'shown':''}">${rv.ws?`<span class="${c.ws[1]?'ok':'no'}">${c.ws[1]?'✓':'✗'}</span> ${c.ws[0]}`:'Grade the paid work sample'}</button>
   </div>
   ${G.wrong&&!d?`<div class="fb bad"><b class="no">Take another look.</b> Weigh both signals again: is either one a red flag?</div>`:''}
   ${d?`<div class="fb good"><b class="ok">${G.wrong?'Right, on a second look.':'Good call.'}</b> ${c.why}</div>
     <div class="row"><button class="btn" data-a="vnext">${G.vi<CANDS.length-1?'Next candidate':'Back to the village'}</button></div>`
    :`<div class="row"><button class="btn" data-a="vd" data-v="admit" ${rv.reg&&rv.ws?'':'disabled'}>Admit</button><button class="btn alt" data-a="vd" data-v="decline" ${rv.reg&&rv.ws?'':'disabled'}>Decline</button></div>`}
  </div><p class="small">The candidates are fictional.</p>`},
 onboard:()=>{const n=G.team.length-1;
  return `<h2>Contract House</h2>
  <div class="ob">
   <div><b>✓</b> Contract signed from a standard template, with conflicts cleared up front</div>
   <div><b>✓</b> A calibration call and a worked example before the first task</div>
   <div><b>✓</b> Paid within 48 hours of each accepted task</div>
  </div>
  <p>${n?`${n===1?'One expert is':'Two experts are'} following you now, each with a glowing spirit guardian. Kirill's is the octopus, because this role has a lot of arms.`:'Nobody made it through vetting, so Kirill\'s octopus guardian will have to do the work alone.'}</p>
  <div class="row"><button class="btn" data-a="done">Back to the village</button></div>`},
 review:()=>{const r=REV[G.ri],d=G.rdone,X=EXP[r.who];
  return `<h2>Review Lab <span class="small">· answer ${G.ri+1} of ${REV.length}</span></h2>
  ${G.ri===0?`<p>These answers came in from a benchmark's first round of contributors, and they are <b>real items</b> from FinanceBench's public sample (Patronus AI, 2023). A wrong one would grade an AI model as right when it's wrong.</p>
  <p><b>You're the ops lead.</b> Send each answer to the expert best placed to check it, then act on what she finds. Morgan (CPA) redoes the math. Priya (CFA) reads what the filing really says.</p>`:''}
  <div class="card">
   <div class="tag">${r.co} · financebench_id_${hf(r.id)}</div>
   <p class="q" style="margin-top:6px">${esc(r.q)}</p>
   <div class="cmp"><div><div class="tag">Submitted answer</div><b>${esc(r.a)}</b></div><div><div class="tag">Evidence in the filing</div>${esc(r.ev)}</div></div>
   ${!G.asked?`${G.offMsg?`<div class="fb bad"><b class="no">${G.offMsg[0]}:</b> "${esc(G.offMsg[1])}"</div>`:''}
     <p style="margin:8px 0 2px"><b>Who should check it?</b> Does this answer need math redone, or a sentence read carefully?</p>
     <div class="row">${['m','p'].map(k=>`<button class="btn exp-${k}" data-a="ask" data-k="${k}">Ask ${EXP[k].n}<span class="sub">${EXP[k].t} · ${EXP[k].s}</span></button>`).join('')}</div>`
   :`<div class="say"><b>${X.n}, ${X.t}:</b> "${esc(r.find)}"</div>
     ${d?`<div class="fb good"><b class="ok">${r.bad?'Sent back':'Approved'}${G.wrong?', on a second look.':'.'}</b> ${r.x}</div>
       <div class="row"><button class="btn" data-a="rnext">${G.ri<REV.length-1?'Next answer':'Back to the village'}</button></div>`
     :`${G.wrong?`<div class="fb bad"><b class="no">Take another look.</b> Read what ${X.n} found.</div>`:''}
       <div class="row"><button class="btn" data-a="rd" data-v="ok">Approve</button><button class="btn bad" data-a="rd" data-v="back">Send back</button></div>`}`}
  </div>`},
 boss:()=>{const f=FR[G.bi],p=G.bpick,ok=p===f.k;
  return `<h2>Observatory <span class="small">· piece ${G.bi+1} of ${FR.length}</span></h2>
  ${G.bi===0?`<p>Catching mistakes one by one never ends. The Murk is built from the <b>kinds</b> of mistake you met in the Review Lab. Break each piece by choosing the <b>safeguard</b> that would stop that kind of mistake for good.</p>`:''}
  <div class="card">
   <div class="tag">A piece of the Murk</div>
   <p class="q" style="margin:4px 0">${f.t}</p><p class="small" style="margin:0">${esc(f.ex)}</p>
  </div>
  <p style="margin:8px 0 4px"><b>Which safeguard stops it?</b></p>
  ${choices(G.bi).map(k=>`<button class="spell ${p===k?(k===f.k?'hit':'miss'):''}" data-a="sp" data-k="${k}" ${ok||(G.tries[f.k+k])?'disabled':''}>${SP[k].t}</button>`).join('')}
  ${p?(ok?`<div class="fb good"><b class="ok">Direct hit. The piece shatters.</b> ${SP[f.k].why}</div><div class="row"><button class="btn" data-a="bnext">${G.bi<FR.length-1?'Next piece':'Face the Murk'}</button></div>`
     :`<div class="fb bad"><b class="no">The Murk shrugs it off.</b> That safeguard is useful, but it wouldn't stop this kind of mistake. Try another.</div>`):''}`},
 finale:()=>`
  <h2>The Murk is cornered</h2>
  <p>Every error type now has a protocol aimed at it. Time to bring the light.</p>
  <div class="row"><button class="btn" data-a="cast" style="font-size:20px;padding:14px 28px">Summon the spirit guardians</button></div>`,
 win:()=>{const parts=[['Sourcing',G.src,3],['Vetting',G.vet,CANDS.length],['Review',G.rev,REV.length],['Safeguards',G.boss,FR.length]],
  tot=parts.reduce((t,p)=>t+p[2],0),q=Math.round(100*parts.reduce((t,p)=>t+p[1],0)/tot),m=M(),rows=[['Contacted',m.contacted],['Replied',m.replied],['Vetted',m.vetted],['Onboarded',m.onb]],mx=Math.sqrt(Math.max(1,m.contacted)),
  grade=q>=90?'Gold standard':q>=75?'Certified':q>=55?'Provisional':'Needs another pass';
  return `<h2>Credible environment delivered</h2>
  <div class="stamp">${grade} · quality ${q}%</div>
  <div class="parts">${parts.map(([l,v,n])=>`<div><span>${l}</span><i><em style="width:${100*v/n}%"></em></i><b>${v}/${n}</b></div>`).join('')}</div>
  <div class="win2">
  <section>
  <h2 style="font-size:21px">Your ops scorecard</h2>
  <div class="fun">${rows.map(([l,v])=>`<div><span>${l}</span><i style="width:${Math.max(2,Math.sqrt(v)/mx*100)}%"></i><span>${v}</span></div>`).join('')}</div>
  <div class="tiles">${[
    [pct(m.contacted?m.onb/m.contacted:null),'Contact to onboarded','The funnel\'s yield. It shows which channels deserve the next dollar.'],
    [fmt$(m.cpo),'Cost per onboarded expert','Outreach, screening calls, $150 work samples, vendor fees and referral bonuses.'],
    [(m.days??'–')+' days','Outreach to onboarded','The slowest channel you picked sets the pace.'],
    [pct(m.onb?m.goodAdm/m.onb:null),'Vetting precision','Of the experts admitted, the share who meet the quality bar.'],
    [G.caught+' of 4','Real errors caught','Flawed FinanceBench answers stopped before they reached the benchmark.'],
    [String(m.looks),'Second looks','Calls you rechecked and corrected. In real review that is the process working, not a failure.']
   ].map(([b,l,w])=>`<div><b>${b}</b><div class="l">${l}</div><div class="w">${w}</div></div>`).join('')}</div>
  <p class="small">The funnel and cost numbers come from illustrative channel assumptions. The review items and their errors are real.</p>
  </section>
  <section class="audit">
   <h2 style="font-size:21px">The audit behind the Review Lab</h2>
   <p class="small" style="margin-top:0">FinanceBench public sample (Patronus AI, 2023): all 150 questions checked against the evidence each one cites. Every item below is re-checked against the dataset by a script.</p>
   <div class="astat">${AUDIT.map(([n,t,items])=>`<details><summary><b>${n}</b><span>${t} <u>Show the items</u></span></summary>
     <ul>${items.map(i=>`<li>${i.replace(/<b>(\d{5})/g,(_,id)=>'<b>'+hf(id))}</li>`).join('')}</ul></details>`).join('')}</div>
   <p class="small" style="margin:6px 0 0">Click any item's ID to open that exact row in the <a href="https://huggingface.co/datasets/PatronusAI/financebench" target="_blank" rel="noopener">public dataset</a>.</p>
   <p style="margin:10px 0 4px"><b>What would have caught them</b></p>
   <ul class="small" style="margin:0;padding-left:18px">
    <li>Automated format checks against the source value: the rounding bug</li>
    <li>A second expert recomputing every number: flipped signs and misread totals</li>
    <li>A rule that every claim quotes its evidence: stale and unsupported claims</li>
    <li>Shared metric definitions and calibration: three "quick ratio" formulas</li>
    <li>Schema checks at submission: empty justifications</li>
   </ul>
   <p class="small">FinanceBench was published in 2023; Patronus AI's current process may already catch all of these.</p>
  </section>
  </div>
  <div class="row">${CFG.auditUrl?`<a class="btn" href="${esc(CFG.auditUrl)}" target="_blank" rel="noopener">Read the full audit write-up</a>`:''}<button class="btn alt" data-a="walk">Walk the village at dawn</button><button class="btn alt" data-a="again">Play again</button></div>
  <p class="small" style="margin-top:14px">A game by ${esc(CFG.author)}, sworn protector of high-quality data${CFG.contact?` · <a href="${esc(CFG.contact)}" target="_blank" rel="noopener">LinkedIn</a>`:''}<br>An independent, non-commercial personal project. Not affiliated with or endorsed by Patronus AI.</p>`}
};

/* ---------- ui ---------- */
const sheet=$('sheet');
const hud=()=>{$('obj').textContent=G.scr==='intro'?'':OBJ[Math.min(G.stage,5)];$('lm').style.width=Math.min(100,G.light)+'%';ops();save();world.hud(G)};
const open=scr=>{G.scr=scr;sheet.hidden=false;sheet.classList.toggle('wide',scr==='win');sheet.innerHTML=V[scr]();sheet.scrollTop=0;hud();sheet.querySelector('button')?.focus({preventScroll:true})};
const close=()=>{G.scr=null;sheet.hidden=true;sheet.innerHTML='';hud();world.focus()};
const rerender=()=>{const t=sheet.scrollTop;sheet.innerHTML=V[G.scr]();sheet.scrollTop=t;hud()};
let toastT;const toast=t=>{const el=$('toast');el.textContent=t;el.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>el.style.opacity=0,3200)};
const save=()=>window.claude?.hot?.snapshot?.(()=>S);

sheet.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
 if(a==='start'){au();SFX.pop();close();world.start();toast('Head for the glowing beacon: the Outreach Post')}
 else if(a==='pick'){const id=b.dataset.id,i=G.picks.indexOf(id);if(i>=0)G.picks.splice(i,1);else if(G.picks.length<3)G.picks.push(id);rerender()}
 else if(a==='resource'){G.looks++;G.light-=G.src*5;G.murk-=(3-G.src)*6;open('source')}
 else if(a==='sourceGo'){G.src=G.picks.filter(id=>CH.find(c=>c.id===id).good).length;G.light+=G.src*5;G.murk+=(3-G.src)*6;if(G.src)fx.good();open('sourceDone')}
 else if(a==='done'){G.stage++;close();toast(G.stage===1?'Four candidates replied. On to the Registry Hall.':G.stage===3?'The first submissions are waiting in the Review Lab.':'Follow the beacon to your next stop.')}
 else if(a==='rv'){(G.vrev[G.vi]=G.vrev[G.vi]||{})[b.dataset.k]=1;rerender()}
 else if(a==='vd'){const c=CANDS[G.vi],v=b.dataset.v;
  if(v!==c.ok){G.wrong='v'+G.vi;G.looks++;fx.bad();rerender();return}
  G.vdone=v;G.vetted++;G.vet++;if(G.wrong!=='v'+G.vi)G.first++;if(v==='admit')G.admitted++;good();if(c.animal){G.team.push(c.animal);G.goodAdm++}rerender()}
 else if(a==='vnext'){G.vdone=null;G.wrong=null;if(G.vi<CANDS.length-1){G.vi++;rerender()}else{G.stage++;close();toast(G.team.length>1?'Your new experts are following you. Next: the Contract House.':'Next: the Contract House.')}}
 else if(a==='rhint'){G.hint=true;rerender()}
 else if(a==='ask'){const r=REV[G.ri],k=b.dataset.k;
  if(k===r.who){G.asked=true;G.offMsg=null;SFX.good()}else{G.offMsg=[EXP[k].n,r.off];G.wrong='r'+G.ri;G.looks++;fx.bad()}rerender()}
 else if(a==='rd'){const r=REV[G.ri],v=b.dataset.v,right=(v==='back')===!!r.bad;
  if(!right){G.wrong='r'+G.ri;G.looks++;fx.bad();rerender();return}
  G.rdone=v;G.rev++;if(G.wrong!=='r'+G.ri)G.first++;if(v==='back'){G.sentBack++;G.caught++}good();rerender()}
 else if(a==='rnext'){G.rdone=null;G.wrong=null;G.asked=false;G.offMsg=null;if(G.ri<REV.length-1){G.ri++;rerender()}else{G.stage++;close();toast('The Murk is gathering by the Observatory.')}}
 else if(a==='sp'){const k=b.dataset.k,f=FR[G.bi];G.bpick=k;
  if(k===f.k){G.boss++;if(!Object.keys(G.tries).some(t=>t.startsWith(f.k)))G.first++;G.murk=Math.max(8,G.murk-18);good()}
  else{G.tries[f.k+k]=1;G.looks++;fx.bad()}
  rerender()}
 else if(a==='bnext'){G.bpick=null;if(G.bi<FR.length-1){G.bi++;rerender()}else open('finale')}
 else if(a==='cast'){close();world.cast();SFX.cast()}
 else if(a==='walk'){close()}
 else if(a==='again'){G=fresh();world.reset();open('intro')}
});

/* ---------- sound ---------- */
let AC=null,muted=false;
const au=()=>{if(muted)return null;try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){return null}return AC};
const tone=(f,t0,dur,type,vol)=>{const a=au();if(!a)return;const t=a.currentTime+t0,o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol||.08,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+.05)};
const SFX={
 good:()=>[784,988,1175].forEach((f,i)=>tone(f,i*.06,.45,'triangle',.07)),
 bad:()=>{tone(147,0,.45,'sawtooth',.03);tone(110,.04,.55,'sine',.08)},
 open:()=>{tone(523,0,.35,'sine',.06);tone(784,.08,.4,'sine',.05)},
 pop:()=>tone(1319,0,.18,'triangle',.05),
 cast:()=>[262,330,392,523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.08,1.8,'triangle',.055)),
 /* the first line of Jingle Bells (a public-domain tune) on bells, with a sparkle on top */
 jingle:()=>{const E=659,G=784,C=523,D=587,b=.16;[[E,0],[E,1],[E,2],[E,4],[E,5],[E,6],[E,8],[G,9],[C,10],[D,11],[E,12]].forEach(([f,n])=>{tone(f,n*b,n===12?1.4:.5,'triangle',.07);tone(f*2,n*b,.25,'sine',.02)});
  [1568,2093,2637,3136].forEach((f,i)=>tone(f,12*b+.1+i*.05,.6,'sine',.025))}
};
$('mute').addEventListener('click',()=>{muted=!muted;$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',String(!muted));if(!muted)SFX.pop()});



/* Kirill reached the door of building i (0 source .. 4 boss) */
const arrive=(i,name)=>{
 if(!sheet.hidden)return;
 if(G.stage<5&&i===G.stage){SFX.open();open(BLD[i])}
 else if(G.stage<5&&i>G.stage)toast(`The ${name} opens later. ${OBJ[G.stage]}.`);
 else if(G.stage<5)toast(`You've finished at the ${name}.`);
};
return {get G(){return G},arrive,open,close,toast,sheetOpen:()=>!sheet.hidden,au,SFX};
}
