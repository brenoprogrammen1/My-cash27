"use strict";
/* Minhas Finanças — versão standalone (GitHub Pages). Dados no localStorage.
   Login apenas como trava de tela (front-end): as credenciais ficam visíveis
   no código público e não protegem os dados de verdade. */
const KEY="financas2027_v1";
const LOGIN_USER="admin1", LOGIN_PASS="Senhaforte1";
const THEME_KEY="financas_theme", AUTH_KEY="financas_auth";
const MONTHS=["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const CATS=["Salário","Outros ganhos","Moradia","Mercado","Transporte","Saúde","Educação","Lazer","Delivery","Compras","Assinaturas","Tarifas","Contas","Outros"];
const SUPERFICIAL=["Lazer","Delivery","Compras","Assinaturas"];
const $=id=>document.getElementById(id);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const round2=n=>Math.round(n*100)/100;

function defaultState(){return{
  transactions:[],bills:[],cards:[],purchases:[],budgets:{},imports:[],
  goals:{daily:100,monthlySave:500},privacy:false,alertsSent:{},
  piggies:[{id:"main",name:"Reserva",icon:"🐷",goal:6000,balance:0,monthly:500,deadline:"2027-12-31",history:[]}]
};}
/* ===== períodos (ano/mês livres) =====
   Período é "AAAA-MM". Dados antigos (só 2027, month 0-11) são migrados. */
const pad2=n=>String(n).padStart(2,"0");
const periodOf=(y,m)=>`${y}-${pad2(m+1)}`;
function parsePeriod(per){const[y,m]=String(per).split("-").map(Number);
  return{year:y,month:(m||1)-1};}
const periodLabel=per=>{const{year,month}=parsePeriod(per);return`${MONTHS[month]}/${year}`;};
const periodShort=per=>{const{year,month}=parsePeriod(per);return`${MONTHS[month].slice(0,3)}/${String(year).slice(2)}`;};
function addMonths(per,n){const{year,month}=parsePeriod(per);
  const d=new Date(year,month+n,1);return periodOf(d.getFullYear(),d.getMonth());}
function periodDiff(a,b){const A=parsePeriod(a),B=parsePeriod(b);
  return(B.year-A.year)*12+(B.month-A.month);}
const nowDate=new Date();
const curPeriod=periodOf(nowDate.getFullYear(),nowDate.getMonth());
function txPeriod(t){
  if(t.period)return t.period;
  if(t.date&&/^\d{4}-\d{2}/.test(t.date))return t.date.slice(0,7);
  return periodOf(t.year||2027,t.month||0);}
function normalizeState(st){
  st=Object.assign(defaultState(),st||{});
  st.goals=Object.assign({daily:100,monthlySave:500},st.goals||{});
  st.budgets=st.budgets||{};st.alertsSent=st.alertsSent||{};
  st.imports=Array.isArray(st.imports)?st.imports:[];
  st.transactions=(st.transactions||[]).map(t=>{
    const per=txPeriod(t),{year,month}=parsePeriod(per);
    return{...t,year,month,period:per,
      day:t.day||(t.date?+t.date.slice(8,10)||null:null)};});
  st.bills=(st.bills||[]).map(b=>({...b,
    paidPeriods:b.paidPeriods||(b.paidMonths||[]).map(m=>periodOf(2027,m))}));
  st.purchases=(st.purchases||[]).map(x=>({...x,
    startPeriod:x.startPeriod||periodOf(2027,x.startMonth||0)}));
  if(!st.piggies||!st.piggies.length)st.piggies=defaultState().piggies;
  return st;}
let state;
try{state=normalizeState(JSON.parse(localStorage.getItem(KEY))||{});}
catch(e){state=defaultState();}
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
function fmt(n){if(state.privacy)return"R$ ••••";
  return Number(n||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),4200);}
function notify(title,body){toast(title+" "+body);
  if("Notification"in window&&Notification.permission==="granted"){
    try{new Notification(title,{body});}catch(e){}}}
function onceAlert(key,title,body){if(state.alertsSent[key])return;
  state.alertsSent[key]=1;save();notify(title,body);}

/* seleção de ano/mês: opções cobrem os anos dos dados, o ano atual e folga */
const now=nowDate;
const PERIOD_SELECTS=["dashMonth","txMonth","cmpA","cmpB","reportMonth","calMonth",
  "invoiceMonth","purMonth","billsPeriod"];
function knownYears(){
  const years=new Set([now.getFullYear(),2027]);
  state.transactions.forEach(t=>years.add(parsePeriod(txPeriod(t)).year));
  state.purchases.forEach(x=>years.add(parsePeriod(x.startPeriod).year));
  PERIOD_SELECTS.forEach(id=>{const el=$(id);
    if(el&&el.value)years.add(parsePeriod(el.value).year);});
  return[...years];}
function fillPeriods(sel,selected){
  const years=knownYears();
  let min=Math.min(...years)-1,max=Math.max(...years)+2;
  if(selected){const y=parsePeriod(selected).year;min=Math.min(min,y);max=Math.max(max,y);}
  let html="";
  for(let y=min;y<=max;y++)for(let m=0;m<12;m++){const per=periodOf(y,m);
    html+=`<option value="${per}"${per===selected?" selected":""}>${MONTHS[m]}/${y}</option>`;}
  sel.innerHTML=html;if(selected)sel.value=selected;}
function refreshPeriodSelects(){
  PERIOD_SELECTS.forEach(id=>{const el=$(id);if(!el)return;
    fillPeriods(el,el.value||curPeriod);});}
PERIOD_SELECTS.forEach(id=>fillPeriods($(id),
  id==="cmpB"?addMonths(curPeriod,1):curPeriod));

/* ===== tema claro/escuro ===== */
function currentTheme(){return document.documentElement.dataset.theme==="dark"?"dark":"light";}
function applyTheme(theme,savePref){
  document.documentElement.dataset.theme=theme;
  if(savePref)try{localStorage.setItem(THEME_KEY,theme);}catch(e){}
  const label=theme==="dark"?"☀️ Tema claro":"🌙 Tema escuro";
  const icon=theme==="dark"?"☀️":"🌙";
  if($("themeBtn"))$("themeBtn").textContent=icon;
  if($("themeBtnLogin"))$("themeBtnLogin").textContent=label;
  const meta=$("themeColor");if(meta)meta.content=theme==="dark"?"#0c1210":"#0f766e";}
function toggleTheme(){applyTheme(currentTheme()==="dark"?"light":"dark",true);}
applyTheme(currentTheme(),false);
$("themeBtn").onclick=toggleTheme;
$("themeBtnLogin").onclick=toggleTheme;

/* ===== login (trava de tela) ===== */
function setLocked(locked){
  document.documentElement.classList.toggle("locked",locked);
  try{if(locked)localStorage.removeItem(AUTH_KEY);
      else localStorage.setItem(AUTH_KEY,"1");}catch(e){}}
$("loginForm").onsubmit=e=>{e.preventDefault();
  const u=$("loginUser").value.trim(),pw=$("loginPass").value;
  if(u===LOGIN_USER&&pw===LOGIN_PASS){
    $("loginError").hidden=true;$("loginPass").value="";
    setLocked(false);render();toast("Bem-vindo! 👋");
  }else{$("loginError").hidden=false;$("loginPass").value="";$("loginPass").focus();}};
$("logoutBtn").onclick=()=>{setLocked(true);toast("Você saiu. Até logo! 👋");};
function fillCats(sel,all){sel.innerHTML=(all?'<option value="">Todas as categorias</option>':"")+
  CATS.map(c=>`<option>${c}</option>`).join("");}
fillCats($("txCat"));fillCats($("billCat"));fillCats($("filterCat"),true);

/* navegação por abas */
document.querySelectorAll(".tabbar button").forEach(b=>b.onclick=()=>{
  document.querySelectorAll(".tabbar button").forEach(x=>x.classList.toggle("active",x===b));
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+b.dataset.page));
  window.scrollTo(0,0);});
$("privacyBtn").onclick=()=>{state.privacy=!state.privacy;save();render();
  toast(state.privacy?"Valores ocultos 🙈":"Valores visíveis 👁️");};

/* ===== cálculos ===== */
const txOfMonth=per=>state.transactions.filter(t=>txPeriod(t)===per);
const sum=(list,type)=>round2(list.filter(t=>t.type===type).reduce((a,t)=>a+ +t.amount,0));
function monthTotals(m){const l=txOfMonth(m);const inc=sum(l,"income"),exp=sum(l,"expense");
  return{inc,exp,balance:round2(inc-exp)};}
function accumUntil(per){let a=0;
  state.transactions.forEach(t=>{if(txPeriod(t)<=per)
    a+=t.type==="income"?+t.amount:-+t.amount;});
  return round2(a);}
function byCategory(m,type){const map={};
  txOfMonth(m).filter(t=>t.type===type).forEach(t=>map[t.category]=(map[t.category]||0)+ +t.amount);
  return Object.entries(map).map(([c,v])=>[c,round2(v)]).sort((a,b)=>b[1]-a[1]);}
function todayISO(){return now.toISOString().slice(0,10);}
function spentOn(dateISO){return round2(state.transactions
  .filter(t=>t.type==="expense"&&t.date===dateISO).reduce((a,t)=>a+ +t.amount,0));}
function savedInMonth(per){let s=0;state.piggies.forEach(p=>(p.history||[])
  .forEach(h=>{const d=new Date(h.date);
    if(!isNaN(d)&&periodOf(d.getFullYear(),d.getMonth())===per)s+=h.amount;}));
  return round2(s);}
function suspicious(){const out=[];const seen={};
  const exps=state.transactions.filter(t=>t.type==="expense");
  const amounts=exps.map(t=>+t.amount).sort((a,b)=>a-b);
  const median=amounts.length?amounts[Math.floor(amounts.length/2)]:0;
  exps.forEach(t=>{
    const k=(t.desc||"").toLowerCase()+"|"+t.amount+"|"+(t.date||txPeriod(t));
    if(seen[k])out.push({t,why:"cobrança repetida no mesmo dia/mês"});
    seen[k]=1;
    if(/tarifa|taxa|juros|anuidade|iof/i.test(t.desc||"")||t.category==="Tarifas")
      out.push({t,why:"tarifa/taxa do banco"});
    else if(median>0&&t.amount>median*4&&t.amount>=200)
      out.push({t,why:"valor bem acima do seu padrão"});
  });
  return out.slice(0,12);}
function checkGoalAlerts(){
  const limit=+state.goals.daily||100, spent=spentOn(todayISO()), day=todayISO();
  if(spent>=limit)onceAlert("daily100-"+day,"🚨 Limite do dia alcançado!",
    `Você gastou ${fmt(spent)} hoje (meta: ${fmt(limit)}/dia).`);
  else if(spent>=limit*0.8)onceAlert("daily80-"+day,"⚠️ Quase no limite!",
    `Você já gastou ${fmt(spent)} de ${fmt(limit)} hoje.`);
  const saved=savedInMonth(curPeriod), goal=+state.goals.monthlySave||500;
  if(goal>0&&saved>=goal)onceAlert("save-"+curPeriod,"🎉 Parabéns!",
    `Você guardou ${fmt(saved)} em ${periodLabel(curPeriod)} e alcançou a meta de ${fmt(goal)}/mês!`);
}

/* ===== tela inicial ===== */
function renderHome(){
  const m=$("dashMonth").value||curPeriod, tot=monthTotals(m);
  const{year:dashYear,month:dashMonthIdx}=parsePeriod(m);
  const limit=+state.goals.daily||100, spent=spentOn(todayISO());
  const remaining=round2(limit-spent);
  $("todayRemaining").textContent=fmt(Math.max(remaining,0));
  $("todayRemaining").className="big "+(remaining<0?"red":remaining<limit*0.2?"amber":"green");
  const bar=$("todayBar");bar.style.width=Math.min(100,limit?spent/limit*100:0)+"%";
  bar.parentElement.className="progress"+(spent>=limit?" over":spent>=limit*0.8?" warn":"");
  $("todayInfo").textContent=remaining>=0
    ?`Você gastou ${fmt(spent)} de ${fmt(limit)} hoje.`
    :`Você passou ${fmt(-remaining)} do limite de ${fmt(limit)} hoje.`;
  const daysInMonth=new Date(dashYear,dashMonthIdx+1,0).getDate();
  const withDay=txOfMonth(m).filter(t=>t.type==="expense"&&t.day);
  const maxDay=withDay.reduce((a,t)=>Math.max(a,t.day),0);
  $("monthForecast").textContent=(maxDay>0&&tot.exp>0)
    ?`Nesse ritmo, você fecha ${periodLabel(m)} gastando cerca de ${fmt(tot.exp/maxDay*daysInMonth)}.`
    :`Gastos de ${periodLabel(m)} até agora: ${fmt(tot.exp)}.`;
  /* sequência de dias dentro da meta */
  let streak=0;const d=new Date(now);
  if(spentOn(todayISO())>limit)d.setDate(d.getDate()-1);
  for(let i=0;i<365;i++){const iso=d.toISOString().slice(0,10);
    const has=state.transactions.some(t=>t.date===iso);
    if(has&&spentOn(iso)<=limit)streak++;else if(has)break;else if(streak>0)break;
    d.setDate(d.getDate()-1);}
  $("streakInfo").textContent=streak>0
    ?`🔥 ${streak} dia(s) seguidos dentro da meta de ${fmt(limit)}`
    :`🎯 Fique abaixo de ${fmt(limit)} hoje para começar sua sequência!`;
  $("statIncome").textContent=fmt(tot.inc);
  $("statExpense").textContent=fmt(tot.exp);
  $("statBalance").textContent=fmt(tot.balance);
  $("statBalance").className=tot.balance>=0?"green":"red";
  $("statAccum").textContent=fmt(accumUntil(m));
  /* gráfico do ano do mês selecionado */
  $("yearChartTitle").textContent=`Ganhos × Gastos (${dashYear})`;
  const all=MONTHS.map((_,i)=>monthTotals(periodOf(dashYear,i)));
  const max=Math.max(1,...all.map(t=>Math.max(t.inc,t.exp)));
  $("yearChart").innerHTML=all.map((t,i)=>`<div class="bar-group" title="${MONTHS[i]}: ganhos ${fmt(t.inc)}, gastos ${fmt(t.exp)}">
    <div class="bars"><div class="bar g" style="height:${t.inc/max*100}%"></div>
    <div class="bar r" style="height:${t.exp/max*100}%"></div></div>
    <small>${MONTHS[i].slice(0,3)}</small></div>`).join("");
  const cats=byCategory(m,"expense").slice(0,5);
  $("topCats").innerHTML=cats.length?cats.map(([c,v])=>{
    const pct=tot.exp?v/tot.exp*100:0;
    return`<div class="item"><span class="desc">${esc(c)}</span><span>${fmt(v)} <span class="muted">(${pct.toFixed(0)}%)</span></span></div>
    <div class="progress"><div style="width:${pct}%"></div></div>`;}).join("")
    :'<p class="empty">Nenhum gasto neste mês ainda.</p>';
  renderSmart(m);
  $("goalDaily").value=state.goals.daily;$("goalSave").value=state.goals.monthlySave;
  const saved=savedInMonth(m),goal=+state.goals.monthlySave||0;
  $("saveGoalInfo").textContent=`Guardado em ${periodLabel(m)}: ${fmt(saved)} de ${fmt(goal)}`+
    (goal&&saved>=goal?" — meta alcançada! 🎉":"");
}
function renderSmart(m){
  const exps=txOfMonth(m).filter(t=>t.type==="expense");
  const biggest=exps.slice().sort((a,b)=>b.amount-a.amount)[0];
  const susp=suspicious();
  const sup=exps.filter(t=>SUPERFICIAL.includes(t.category));
  const supTotal=round2(sup.reduce((a,t)=>a+ +t.amount,0));
  const tot=monthTotals(m);
  $("smartBanner").innerHTML=`
   <p>🏆 <strong>Maior gasto:</strong> ${biggest?`${esc(biggest.desc)} — ${fmt(biggest.amount)} (${esc(biggest.category)})`:"nenhum gasto neste mês."}</p>
   <p>🔍 <strong>Para conferir:</strong> ${susp.length?`${susp.length} movimentação(ões) suspeita(s), ex.: ${esc(susp[0].t.desc)} (${susp[0].why}). Veja na aba Extratos.`:"nada suspeito encontrado. ✅"}</p>
   <p>🍔 <strong>Gastos superficiais</strong> (lazer, delivery, compras, assinaturas): ${sup.length} vez(es) em ${periodLabel(m)}, total de ${fmt(supTotal)}${tot.exp?` (${(supTotal/tot.exp*100).toFixed(0)}% dos gastos)`:""}.</p>`;
}
$("saveGoals").onclick=()=>{state.goals.daily=+$("goalDaily").value||100;
  state.goals.monthlySave=+$("goalSave").value||0;save();render();toast("Metas salvas ✅");};
$("notifyBtn").onclick=async()=>{if(!("Notification"in window))return toast("Este navegador não suporta notificações.");
  const p=await Notification.requestPermission();
  toast(p==="granted"?"Notificações ativadas 🔔":"Permissão de notificação negada.");};
$("dashMonth").onchange=renderHome;

/* ===== lançamentos ===== */
function txDate(per,day){if(!day)return"";
  const{year,month}=parsePeriod(per);
  const last=new Date(year,month+1,0).getDate();
  return `${year}-${pad2(month+1)}-${pad2(Math.min(day,last))}`;}
function resetTxForm(){$("txForm").reset();$("txId").value="";
  document.querySelector('input[name=txType][value=expense]').checked=true;
  $("txFormTitle").textContent="Novo lançamento";}
$("txCancel").onclick=resetTxForm;
$("txForm").onsubmit=e=>{e.preventDefault();
  const per=$("txMonth").value||curPeriod, day=+$("txDay").value||null;
  const base={type:document.querySelector("input[name=txType]:checked").value,
    desc:$("txDesc").value.trim(),amount:round2(+$("txAmount").value),
    category:$("txCat").value,day,
    tags:$("txTags").value.split(",").map(s=>s.trim()).filter(Boolean)};
  if(!base.desc||!(base.amount>0))return toast("Preencha descrição e valor.");
  const id=$("txId").value;
  if(id){const t=state.transactions.find(x=>x.id===id);
    const{year,month}=parsePeriod(per);
    Object.assign(t,base,{year,month,period:per,date:txDate(per,day)});}
  else{const{year,month}=parsePeriod(per);
    const endMonth=$("txRepeat").checked?11:month;
    for(let m=month;m<=endMonth;m++){const p2=periodOf(year,m);
      state.transactions.push({id:uid(),...base,year,month:m,period:p2,
        date:txDate(p2,day),source:"manual"});}}
  save();resetTxForm();render();toast("Lançamento salvo ✅");};
function editTx(id){const t=state.transactions.find(x=>x.id===id);if(!t)return;
  fillPeriods($("txMonth"),txPeriod(t));$("txId").value=t.id;$("txDesc").value=t.desc;
  $("txAmount").value=t.amount;$("txDay").value=t.day||"";$("txCat").value=t.category;
  $("txTags").value=(t.tags||[]).join(", ");
  document.querySelector(`input[name=txType][value=${t.type}]`).checked=true;
  $("txFormTitle").textContent="Editar lançamento";
  document.querySelector('[data-page=month]').click();window.scrollTo(0,0);}
function delTx(id){if(!confirm("Excluir este lançamento?"))return;
  state.transactions=state.transactions.filter(t=>t.id!==id);save();render();}
function renderTx(){
  const m=$("txMonth").value||curPeriod,q=$("search").value.toLowerCase(),
    ft=$("filterType").value,fc=$("filterCat").value;
  let list=txOfMonth(m).filter(t=>(!ft||t.type===ft)&&(!fc||t.category===fc)&&
    (!q||(t.desc+" "+t.category+" "+(t.tags||[]).join(" ")+" "+t.amount).toLowerCase().includes(q)));
  list.sort((a,b)=>(a.day||99)-(b.day||99));
  $("txList").innerHTML=list.length?list.map(t=>`<div class="item">
    <div><div class="desc">${t.type==="income"?"🟢":"🔴"} ${esc(t.desc)}</div>
    <div class="meta">${t.day?"dia "+t.day+" · ":""}${esc(t.category)}
    ${(t.tags||[]).map(tag=>`<span class="tag">${esc(tag)}</span>`).join(" ")}</div></div>
    <div class="actions"><strong class="${t.type==="income"?"green":"red"}">${t.type==="income"?"+":"−"} ${fmt(t.amount)}</strong>
    <button class="btn small ghost" onclick="editTx('${t.id}')">✏️</button>
    <button class="btn small danger" onclick="delTx('${t.id}')">🗑️</button></div></div>`).join("")
    :'<p class="empty">Nenhum lançamento encontrado neste mês.</p>';
  renderCompare();
}
["search","filterType","filterCat"].forEach(id=>$(id).addEventListener("input",renderTx));
$("txMonth").onchange=renderTx;
function pctDiff(a,b){if(!a)return b?"novo":"0%";const p=(b-a)/a*100;
  return (p>0?"+":"")+p.toFixed(0)+"%";}
function renderCompare(){
  const a=$("cmpA").value||curPeriod,b=$("cmpB").value||addMonths(curPeriod,1),
    ta=monthTotals(a),tb=monthTotals(b);
  const row=(label,va,vb)=>`<tr><td>${label}</td><td>${fmt(va)}</td><td>${fmt(vb)}</td>
    <td>${fmt(round2(vb-va))} (${pctDiff(va,vb)})</td></tr>`;
  const catsA=Object.fromEntries(byCategory(a,"expense")),
        catsB=Object.fromEntries(byCategory(b,"expense"));
  const cats=[...new Set([...Object.keys(catsA),...Object.keys(catsB)])];
  $("compareOut").innerHTML=`<table><tr><th></th><th>${periodShort(a)}</th>
   <th>${periodShort(b)}</th><th>Diferença</th></tr>
   ${row("Ganhos",ta.inc,tb.inc)}${row("Gastos",ta.exp,tb.exp)}${row("Saldo",ta.balance,tb.balance)}
   ${cats.map(c=>row("· "+esc(c),catsA[c]||0,catsB[c]||0)).join("")}</table>`;
}
$("cmpA").onchange=renderCompare;$("cmpB").onchange=renderCompare;

/* ===== cofrinhos ===== */
function monthsLeft(deadline){
  if(!deadline)return 12;
  const end=new Date(deadline+"T12:00:00");if(isNaN(end))return 12;
  return Math.max(0,(end.getFullYear()-now.getFullYear())*12+end.getMonth()-now.getMonth()+1);}
function piggyProjection(p){const n=monthsLeft(p.deadline);
  return{months:n,final:round2((+p.balance||0)+(+p.monthly||0)*n)};}
function renderPiggies(){
  $("piggyList").innerHTML=state.piggies.map(p=>{
    const pct=p.goal?Math.min(100,p.balance/p.goal*100):0, proj=piggyProjection(p);
    const need=p.goal>p.balance&&proj.months?round2((p.goal-p.balance)/proj.months):0;
    return`<div class="card"><div class="row between">
      <h3>${esc(p.icon||"🐷")} ${esc(p.name)}</h3>
      ${p.id!=="main"?`<button class="btn small danger" onclick="delPiggy('${p.id}')">Excluir</button>`:""}</div>
      <strong class="big">${fmt(p.balance)}</strong>
      <div class="progress"><div style="width:${pct}%"></div></div>
      <p class="muted">Meta: ${fmt(p.goal)} (${pct.toFixed(0)}%)${p.deadline?" · prazo "+p.deadline.split("-").reverse().join("/"):""}</p>
      <label>Guardar por mês (R$)<input type="number" min="0" step="0.01" value="${p.monthly||0}"
        onchange="setPiggyMonthly('${p.id}',this.value)"></label>
      <p>📈 Guardando ${fmt(p.monthly)}/mês, em ${proj.months} mês(es) você terá <strong>${fmt(proj.final)}</strong>${p.deadline?" até "+p.deadline.split("-").reverse().join("/"):""}.
      ${need?`<br>Para bater a meta no prazo: ${fmt(need)}/mês.`:" 🎉 Meta alcançada!"}</p>
      <div class="grid2"><input id="amt-${p.id}" type="number" min="0.01" step="0.01" placeholder="Valor (R$)">
      <div class="row"><button class="btn small" onclick="movePiggy('${p.id}',1)">Guardar</button>
      <button class="btn small ghost" onclick="movePiggy('${p.id}',-1)">Retirar</button></div></div>
    </div>`;}).join("");
  /* simulador */
  const main=state.piggies[0],rate=(+$("simRate").value||0)/100,n=monthsLeft(main.deadline);
  const mr=Math.pow(1+rate,1/12)-1;let bal=+main.balance||0;
  for(let i=0;i<n;i++)bal=bal*(1+mr)+(+main.monthly||0);
  const noYield=(+main.balance||0)+(+main.monthly||0)*n;
  $("simOut").innerHTML=`<p>Em ${n} mês(es), a ${(rate*100).toFixed(1)}% ao ano:
    <strong>${fmt(bal)}</strong> (rendimento estimado de ${fmt(bal-noYield)}).</p>
    <p class="muted">Sem rendimento: ${fmt(noYield)}. Estimativa, sem impostos.</p>`;
}
$("simRate").addEventListener("input",renderPiggies);
function setPiggyMonthly(id,v){const p=state.piggies.find(x=>x.id===id);
  p.monthly=round2(+v||0);save();renderPiggies();}
function movePiggy(id,sign){const p=state.piggies.find(x=>x.id===id);
  const v=round2(+$("amt-"+id).value||0);if(!(v>0))return toast("Informe um valor.");
  if(sign<0&&v>p.balance)return toast("Saldo insuficiente no cofrinho.");
  p.balance=round2(p.balance+sign*v);
  p.history=p.history||[];p.history.push({date:new Date().toISOString(),amount:sign*v});
  save();render();toast(sign>0?`Guardado ${fmt(v)} 🐷`:`Retirado ${fmt(v)}`);}
function delPiggy(id){if(!confirm("Excluir este cofrinho?"))return;
  state.piggies=state.piggies.filter(p=>p.id!==id);save();render();}
$("piggyForm").onsubmit=e=>{e.preventDefault();
  state.piggies.push({id:uid(),name:$("pigName").value.trim(),icon:$("pigIcon").value||"🎯",
    goal:round2(+$("pigGoal").value),balance:0,monthly:round2(+$("pigMonthly").value||0),
    deadline:$("pigDeadline").value||"",history:[]});
  save();e.target.reset();render();toast("Cofrinho criado 🐷");};

/* ===== contas, cartão, orçamento ===== */
$("billForm").onsubmit=e=>{e.preventDefault();
  state.bills.push({id:uid(),name:$("billName").value.trim(),
    amount:round2(+$("billAmount").value),day:+$("billDay").value,
    category:$("billCat").value,paidMonths:[],paidPeriods:[]});
  save();e.target.reset();render();toast("Conta adicionada 🧾");};
function toggleBill(id){const b=state.bills.find(x=>x.id===id),
    per=$("billsPeriod").value||curPeriod;
  b.paidPeriods=b.paidPeriods||[];
  b.paidPeriods=b.paidPeriods.includes(per)
    ?b.paidPeriods.filter(x=>x!==per):[...b.paidPeriods,per];
  save();render();}
function delBill(id){state.bills=state.bills.filter(b=>b.id!==id);save();render();}
$("cardForm").onsubmit=e=>{e.preventDefault();
  state.cards.push({id:uid(),name:$("cardName").value.trim(),
    limit:round2(+$("cardLimit").value),closeDay:+$("cardClose").value||25,
    dueDay:+$("cardDue").value||5});
  save();e.target.reset();render();toast("Cartão adicionado 💳");};
$("purchaseForm").onsubmit=e=>{e.preventDefault();
  if(!$("purCard").value)return toast("Cadastre um cartão primeiro.");
  state.purchases.push({id:uid(),cardId:$("purCard").value,
    desc:$("purDesc").value.trim(),amount:round2(+$("purAmount").value),
    installments:+$("purInstallments").value||1,
    startPeriod:$("purMonth").value||curPeriod});
  save();e.target.reset();render();toast("Compra adicionada 💳");};
function delCard(id){if(!confirm("Excluir cartão e suas compras?"))return;
  state.cards=state.cards.filter(c=>c.id!==id);
  state.purchases=state.purchases.filter(p=>p.cardId!==id);save();render();}
function delPurchase(id){state.purchases=state.purchases.filter(p=>p.id!==id);save();render();}
function invoiceFor(cardId,per){let total=0;const items=[];
  state.purchases.filter(p=>p.cardId===cardId).forEach(p=>{
    const idx=periodDiff(p.startPeriod||periodOf(2027,p.startMonth||0),per);
    if(idx>=0&&idx<p.installments){const v=round2(p.amount/p.installments);
      total+=v;items.push({...p,part:idx+1,value:v});}});
  return{total:round2(total),items};}
function renderBills(){
  const m=$("billsPeriod").value||curPeriod;
  $("billList").innerHTML=state.bills.length?state.bills
    .slice().sort((a,b)=>a.day-b.day).map(b=>{
      const paid=(b.paidPeriods||[]).includes(m);
      const soon=!paid&&m===curPeriod&&b.day-now.getDate()<=3&&b.day>=now.getDate();
      return`<div class="item"><div><div class="desc">${paid?"✅":"⏳"} ${esc(b.name)}</div>
      <div class="meta">vence dia ${b.day} · ${esc(b.category)}${soon?' · <span class="flag">vence em breve!</span>':""}</div></div>
      <div class="actions"><strong>${fmt(b.amount)}</strong>
      <button class="btn small ${paid?"ghost":""}" onclick="toggleBill('${b.id}')">${paid?"Desmarcar":"Pagar"}</button>
      <button class="btn small danger" onclick="delBill('${b.id}')">🗑️</button></div></div>`;}).join("")
    :'<p class="empty">Nenhuma conta fixa cadastrada.</p>';
  $("purCard").innerHTML=state.cards.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
  const im=$("invoiceMonth").value||curPeriod;
  $("cardList").innerHTML=state.cards.length?state.cards.map(c=>{
    const inv=invoiceFor(c.id,im);
    const used=round2(state.purchases.filter(p=>p.cardId===c.id)
      .reduce((a,p)=>a+p.amount,0));
    const pct=c.limit?Math.min(100,inv.total/c.limit*100):0;
    return`<div class="item" style="display:block">
      <div class="row between"><strong>💳 ${esc(c.name)}</strong>
      <button class="btn small danger" onclick="delCard('${c.id}')">Excluir</button></div>
      <p class="muted">Fecha dia ${c.closeDay} · vence dia ${c.dueDay} · limite ${fmt(c.limit)}</p>
      <p>Fatura de ${periodLabel(im)}: <strong>${fmt(inv.total)}</strong></p>
      <div class="progress${pct>=80?" warn":""}"><div style="width:${pct}%"></div></div>
      ${inv.items.map(p=>`<div class="item"><span>${esc(p.desc)} <span class="muted">${p.part}/${p.installments}</span></span>
        <span>${fmt(p.value)} <button class="btn small danger" onclick="delPurchase('${p.id}')">🗑️</button></span></div>`).join("")}
      </div>`;}).join("")
    :'<p class="empty">Nenhum cartão cadastrado.</p>';
  renderBudgets();
}
$("invoiceMonth").onchange=renderBills;$("billsPeriod").onchange=renderBills;
function setBudget(cat,v){state.budgets[cat]=round2(+v||0);save();renderBills();}
function renderBudgets(){
  const m=$("billsPeriod").value||curPeriod,
    spent=Object.fromEntries(byCategory(m,"expense"));
  $("budgetList").innerHTML=CATS.filter(c=>c!=="Salário"&&c!=="Outros ganhos").map(c=>{
    const limit=+state.budgets[c]||0,used=spent[c]||0;
    const pct=limit?used/limit*100:0;
    if(limit&&pct>=80)onceAlert(`budget-${c}-${m}`,pct>=100?"🚨 Orçamento estourado":"⚠️ Orçamento quase no limite",
      `${c}: ${fmt(used)} de ${fmt(limit)} em ${periodLabel(m)}.`);
    return`<div class="item" style="display:block">
      <div class="row between"><span class="desc">${esc(c)}</span>
      <span>${fmt(used)}${limit?" / "+fmt(limit):""}</span></div>
      ${limit?`<div class="progress${pct>=100?" over":pct>=80?" warn":""}"><div style="width:${Math.min(100,pct)}%"></div></div>`:""}
      <label>Teto mensal (R$)<input type="number" min="0" step="10" value="${limit||""}"
        placeholder="sem teto" onchange="setBudget('${c}',this.value)"></label></div>`;}).join("");
}

/* ===== importação de extratos ===== */
let pendingImport=[],pendingImportFile="";
function guessCategory(desc,type){
  const d=desc.toLowerCase();
  if(type==="income")return/sal[aá]rio|pagamento|provento/.test(d)?"Salário":"Outros ganhos";
  if(/mercado|supermercado|atacad|feira/.test(d))return"Mercado";
  if(/ifood|rappi|restaurante|lanchonete|pizza|delivery/.test(d))return"Delivery";
  if(/uber|99|ônibus|onibus|metrô|metro|combust|posto|gasolina/.test(d))return"Transporte";
  if(/farm[aá]cia|hospital|cl[ií]nica|plano de sa/.test(d))return"Saúde";
  if(/netflix|spotify|amazon prime|disney|hbo|assinatura/.test(d))return"Assinaturas";
  if(/tarifa|taxa|juros|anuidade|iof/.test(d))return"Tarifas";
  if(/aluguel|condom[ií]nio|energia|luz|[aá]gua|internet/.test(d))return"Moradia";
  if(/cinema|show|bar|viagem|hotel/.test(d))return"Lazer";
  if(/escola|curso|faculdade|livro/.test(d))return"Educação";
  return"Outros";}
function parseAmount(s){if(s==null)return NaN;
  s=String(s).trim().replace(/[R$\s]/g,"");
  if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,"").replace(",",".");
  return parseFloat(s);}
function mkTx(dateISO,desc,value){
  const d=new Date(dateISO+"T12:00:00");if(isNaN(d)||!value)return null;
  const type=value<0?"expense":"income";
  return{date:dateISO,year:d.getFullYear(),month:d.getMonth(),
    period:periodOf(d.getFullYear(),d.getMonth()),day:d.getDate(),
    desc:desc.trim().slice(0,80)||"Movimentação",
    amount:round2(Math.abs(value)),type,category:guessCategory(desc,type),tags:[],source:"extrato"};}
function parseCSV(text){
  const lines=text.split(/\r?\n/).filter(l=>l.trim());const out=[];
  const sep=(lines[0].match(/;/g)||[]).length>=(lines[0].match(/,/g)||[]).length?";":",";
  lines.forEach(line=>{const cols=line.split(sep).map(c=>c.replace(/^"|"$/g,"").trim());
    const dateCol=cols.find(c=>/\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2}/.test(c));
    const numCols=cols.filter(c=>/^-?[\d.]+,\d{2}$|^-?\d+\.\d{2}$/.test(c.replace(/[R$\s]/g,"")));
    if(!dateCol||!numCols.length)return;
    let iso;const m1=dateCol.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    iso=m1?`${m1[3]}-${m1[2]}-${m1[1]}`:dateCol.slice(0,10);
    const desc=cols.filter(c=>c!==dateCol&&!numCols.includes(c)).join(" ")||"Movimentação";
    const t=mkTx(iso,desc,parseAmount(numCols[numCols.length-1]));
    if(t)out.push(t);});
  return out;}
function parseOFX(text){
  const out=[];const blocks=text.split(/<STMTTRN>/i).slice(1);
  blocks.forEach(b=>{const get=tag=>{const m=b.match(new RegExp("<"+tag+">([^<\\r\\n]+)","i"));return m?m[1].trim():"";};
    const dt=get("DTPOSTED").replace(/\D/g,"").slice(0,8);
    if(dt.length<8)return;
    const iso=`${dt.slice(0,4)}-${dt.slice(4,6)}-${dt.slice(6,8)}`;
    const t=mkTx(iso,get("MEMO")||get("NAME")||"Movimentação",parseFloat(get("TRNAMT")));
    if(t)out.push(t);});
  return out;}
function parseTextLines(text){
  const out=[];
  text.split(/\r?\n/).forEach(line=>{
    const dm=line.match(/(\d{2})\/(\d{2})(?:\/(\d{2,4}))?/);
    const am=line.match(/(-?)\s*R?\$?\s*([\d.]+,\d{2})\s*(-|D|C)?\s*$/i);
    if(!dm||!am)return;
    let year=dm[3]?+dm[3]:now.getFullYear();if(year<100)year+=2000;
    const iso=`${year}-${dm[2]}-${dm[1]}`;
    let v=parseAmount(am[2]);
    if(am[1]==="-"||am[3]==="-"||/D/i.test(am[3]||""))v=-Math.abs(v);
    const desc=line.replace(dm[0],"").replace(am[0],"").replace(/\s+/g," ").trim();
    const t=mkTx(iso,desc||"Movimentação",v);if(t)out.push(t);});
  return out;}
async function parsePDF(file){
  if(!window.pdfjsLib)throw new Error("Leitor de PDF não carregou (precisa de internet).");
  pdfjsLib.GlobalWorkerOptions.workerSrc=
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
  let text="";
  for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);
    const tc=await page.getTextContent();let lastY=null;
    tc.items.forEach(it=>{const y=Math.round(it.transform[5]);
      if(lastY!==null&&Math.abs(y-lastY)>2)text+="\n";text+=it.str+" ";lastY=y;});
    text+="\n";}
  return parseTextLines(text);}

function txKey(t){return[t.date||txPeriod(t),t.desc.toLowerCase(),t.amount,t.type].join("|");}
$("importFile").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  pendingImportFile=file.name;
  $("importStatus").innerHTML="<p>⏳ Lendo arquivo…</p>";
  try{
    let list;const name=file.name.toLowerCase();
    if(name.endsWith(".pdf"))list=await parsePDF(file);
    else{const text=await file.text();
      list=name.endsWith(".ofx")?parseOFX(text):parseCSV(text);
      if(!list.length)list=parseTextLines(text);}
    const existing=new Set(state.transactions.map(txKey));
    const seen=new Set();let dups=0;
    pendingImport=list.filter(t=>{const k=txKey(t);
      if(existing.has(k)||seen.has(k)){dups++;return false;}seen.add(k);return true;});
    if(!pendingImport.length){
      $("importStatus").innerHTML=`<p class="flag">Nenhuma movimentação nova encontrada${dups?` (${dups} duplicada(s) ignorada(s))`:""}. Confira se o arquivo é um extrato válido.</p>`;
      $("reviewBox").hidden=true;return;}
    $("importStatus").innerHTML=`<p>✅ ${pendingImport.length} movimentação(ões) encontrada(s)${dups?`, ${dups} duplicada(s) ignorada(s)`:""}. Revise abaixo:</p>`;
    renderReview();
  }catch(err){$("importStatus").innerHTML=
    `<p class="flag">Não consegui ler o arquivo: ${esc(err.message)} PDF escaneado ou com senha não é lido.</p>`;}
  e.target.value="";});
function flagFor(t){
  if(/tarifa|taxa|juros|anuidade|iof/i.test(t.desc))return"⚠️ tarifa/taxa";
  const same=pendingImport.filter(x=>x!==t&&x.desc===t.desc&&x.amount===t.amount);
  if(same.length)return"⚠️ possível cobrança repetida";
  if(t.type==="expense"&&t.amount>=1000)return"⚠️ valor alto, confira";
  return"";}
function renderReview(){
  $("reviewBox").hidden=false;
  $("reviewList").innerHTML=pendingImport.map((t,i)=>`<div class="review-item">
    <label class="check"><input type="checkbox" id="rev-check-${i}" checked>
    <span>${t.type==="income"?"🟢":"🔴"} <strong>${fmt(t.amount)}</strong> · ${t.date.split("-").reverse().join("/")}</span></label>
    <div class="flag">${flagFor(t)}</div>
    <div class="grid2"><input id="rev-desc-${i}" value="${esc(t.desc)}" aria-label="Descrição">
    <select id="rev-cat-${i}">${CATS.map(c=>`<option${c===t.category?" selected":""}>${c}</option>`).join("")}</select></div>
    </div>`).join("");}
$("confirmImport").onclick=()=>{
  const importId=uid(),txIds=[],periods=new Set();
  pendingImport.forEach((t,i)=>{if(!$("rev-check-"+i).checked)return;
    t.desc=$("rev-desc-"+i).value.trim()||t.desc;
    t.category=$("rev-cat-"+i).value;
    const id=uid();txIds.push(id);periods.add(txPeriod(t));
    state.transactions.push({id,...t,importId});});
  pendingImport=[];$("reviewBox").hidden=true;$("importStatus").innerHTML="";
  if(txIds.length){
    state.imports=state.imports||[];
    state.imports.unshift({id:importId,fileName:pendingImportFile||"extrato",
      importedAt:new Date().toISOString(),count:txIds.length,txIds,
      periods:[...periods].sort()});
    /* ano/mês definidos a partir do extrato: abre no período mais recente dele */
    const latest=[...periods].sort().pop();
    refreshPeriodSelects();
    ["dashMonth","txMonth","reportMonth","calMonth","billsPeriod","invoiceMonth"]
      .forEach(id=>{if($(id))$(id).value=latest;});
  }
  pendingImportFile="";
  save();render();
  toast(txIds.length?`${txIds.length} movimentação(ões) importada(s) ✅`
    :"Nenhuma movimentação selecionada.");};
function undoImport(importId){
  let label,count;
  if(importId==="__legacy__"){
    const legacy=state.transactions.filter(t=>t.source==="extrato"&&!t.importId);
    label="importações anteriores (sem registro)";count=legacy.length;
    if(!count)return;
    if(!confirm(`Desfazer ${label}? Serão removidos ${count} lançamento(s) importados de extratos antigos.`))return;
    state.transactions=state.transactions.filter(t=>!(t.source==="extrato"&&!t.importId));
  }else{
    const rec=(state.imports||[]).find(x=>x.id===importId);if(!rec)return;
    count=state.transactions.filter(t=>t.importId===importId).length;
    label=`a importação de "${rec.fileName}"`;
    if(!confirm(`Desfazer ${label}? Serão removidos ${count} lançamento(s) criados por ela.`))return;
    state.transactions=state.transactions.filter(t=>t.importId!==importId);
    state.imports=state.imports.filter(x=>x.id!==importId);
  }
  save();render();toast(`Importação desfeita: ${count} lançamento(s) removido(s) ↩️`);}
function renderImports(){
  const box=$("importsList");if(!box)return;
  const legacy=state.transactions.filter(t=>t.source==="extrato"&&!t.importId);
  const items=(state.imports||[]).map(rec=>{
    const remaining=state.transactions.filter(t=>t.importId===rec.id).length;
    const when=rec.importedAt?new Date(rec.importedAt).toLocaleString("pt-BR"):"";
    const pers=(rec.periods||[]).map(periodLabel).join(", ");
    return`<div class="item"><div><div class="desc">📄 ${esc(rec.fileName||"extrato")}</div>
      <div class="meta">${remaining} lançamento(s)${pers?" · "+esc(pers):""}${when?" · importado em "+esc(when):""}</div></div>
      <div class="actions"><button class="btn small danger" onclick="undoImport('${rec.id}')">↩️ Desfazer</button></div></div>`;});
  if(legacy.length)items.push(`<div class="item"><div>
    <div class="desc">📄 Importações anteriores (sem registro)</div>
    <div class="meta">${legacy.length} lançamento(s) de extratos importados antes desta função</div></div>
    <div class="actions"><button class="btn small danger" onclick="undoImport('__legacy__')">↩️ Desfazer</button></div></div>`);
  box.innerHTML=items.length?items.join("")
    :'<p class="empty">Nenhuma importação registrada ainda.</p>';}
$("cancelImport").onclick=()=>{pendingImport=[];$("reviewBox").hidden=true;
  $("importStatus").innerHTML="";toast("Importação cancelada.");};
function renderSuspicious(){
  const susp=suspicious();
  $("suspiciousList").innerHTML=susp.length?susp.map(({t,why})=>`<div class="item">
    <div><div class="desc">⚠️ ${esc(t.desc)}</div>
    <div class="meta">${periodLabel(txPeriod(t))}${t.day?", dia "+t.day:""} · ${why}</div></div>
    <strong class="red">${fmt(t.amount)}</strong></div>`).join("")
    :'<p class="empty">Nada suspeito por aqui. ✅</p>';}

/* ===== mais: relatório, calendário, assinaturas ===== */
function renderMore(){
  const m=$("reportMonth").value||curPeriod,tot=monthTotals(m);
  const prev=monthTotals(addMonths(m,-1));
  const daysOver=new Set(txOfMonth(m).filter(t=>t.type==="expense"&&t.day).map(t=>t.day));
  let over=0;daysOver.forEach(d=>{const s=round2(txOfMonth(m)
    .filter(t=>t.type==="expense"&&t.day===d).reduce((a,t)=>a+ +t.amount,0));
    if(s>(+state.goals.daily||100))over++;});
  const biggest=txOfMonth(m).filter(t=>t.type==="expense")
    .sort((a,b)=>b.amount-a.amount)[0];
  const saved=savedInMonth(m);
  $("reportOut").innerHTML=`<table>
    <tr><td>Ganhos</td><td>${fmt(tot.inc)}</td></tr>
    <tr><td>Gastos</td><td>${fmt(tot.exp)} <span class="muted">(${pctDiff(prev.exp,tot.exp)} vs. mês anterior)</span></td></tr>
    <tr><td>Saldo do mês</td><td>${fmt(tot.balance)}</td></tr>
    <tr><td>Guardado nos cofrinhos</td><td>${fmt(saved)} (meta ${fmt(state.goals.monthlySave)})</td></tr>
    <tr><td>Dias acima de ${fmt(state.goals.daily)}</td><td>${over}</td></tr>
    <tr><td>Maior gasto</td><td>${biggest?esc(biggest.desc)+" — "+fmt(biggest.amount):"—"}</td></tr>
    <tr><td>Saldo acumulado até ${periodLabel(m)}</td><td>${fmt(accumUntil(m))}</td></tr></table>`;
  renderCalendar();renderSubs();
}
$("reportMonth").onchange=renderMore;$("calMonth").onchange=renderCalendar;
function renderCalendar(){
  const m=$("calMonth").value||curPeriod,{year,month}=parsePeriod(m);
  const days=new Date(year,month+1,0).getDate();
  const first=new Date(year,month,1).getDay();
  const perDay={};txOfMonth(m).filter(t=>t.type==="expense"&&t.day)
    .forEach(t=>perDay[t.day]=(perDay[t.day]||0)+ +t.amount);
  const max=Math.max(1,...Object.values(perDay));
  let html=["D","S","T","Q","Q","S","S"].map(d=>`<div class="cal-head">${d}</div>`).join("");
  html+="<div></div>".repeat(first);
  for(let d=1;d<=days;d++){const v=perDay[d]||0,intensity=v?0.15+0.75*(v/max):0;
    html+=`<div class="cal-day" title="${d}/${month+1}/${year}: ${fmt(v)}"
      style="${v?`background:rgba(220,38,38,${intensity});color:#fff`:""}">
      ${d}${v?`<small>${Math.round(v)}</small>`:""}</div>`;}
  $("calendar").innerHTML=html;
}
function renderSubs(){
  const groups={};
  state.transactions.filter(t=>t.type==="expense").forEach(t=>{
    const k=t.desc.toLowerCase().trim();
    groups[k]=groups[k]||{desc:t.desc,months:new Set(),amounts:[],cat:t.category};
    groups[k].months.add(txPeriod(t));groups[k].amounts.push(+t.amount);});
  const subs=Object.values(groups).filter(g=>g.months.size>=2||g.cat==="Assinaturas");
  $("subsList").innerHTML=subs.length?subs.map(g=>{
    const avg=round2(g.amounts.reduce((a,b)=>a+b,0)/g.amounts.length);
    return`<div class="item"><div><div class="desc">🔁 ${esc(g.desc)}</div>
    <div class="meta">${g.months.size} mês(es) detectado(s)</div></div>
    <div style="text-align:right"><strong>${fmt(avg)}/mês</strong>
    <div class="meta">≈ ${fmt(avg*12)}/ano</div></div></div>`;}).join("")+
    `<p><strong>Total estimado:</strong> ${fmt(subs.reduce((a,g)=>
      a+g.amounts.reduce((x,y)=>x+y,0)/g.amounts.length*12,0))} por ano em assinaturas/recorrentes.</p>`
    :'<p class="empty">Nenhuma assinatura ou cobrança recorrente detectada ainda. Importe extratos de alguns meses para detectar.</p>';
}

/* ===== exportação e backup ===== */
function download(blob,name){const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);}
function exportRows(){return state.transactions.slice()
  .sort((a,b)=>txPeriod(a).localeCompare(txPeriod(b))||(a.day||0)-(b.day||0)).map(t=>{
    const per=txPeriod(t),{year,month}=parsePeriod(per);
    return{
    Data:t.date?t.date.split("-").reverse().join("/"):periodLabel(per),
    Ano:year,Mes:MONTHS[month],Tipo:t.type==="income"?"Ganho":"Gasto",
    Descricao:t.desc,Categoria:t.category,
    Valor:t.type==="income"?+t.amount:-+t.amount,
    Etiquetas:(t.tags||[]).join(", ")};});}
$("exportCsv").onclick=()=>{
  const rows=exportRows();if(!rows.length)return toast("Nada para exportar ainda.");
  const head=Object.keys(rows[0]);
  const csv="\uFEFF"+[head.join(";"),...rows.map(r=>head.map(h=>
    `"${String(r[h]).replace(/"/g,'""')}"`).join(";"))].join("\r\n");
  download(new Blob([csv],{type:"text/csv;charset=utf-8"}),"minhas-financas.csv");
  toast("CSV baixado ⬇️");};
$("exportXlsx").onclick=()=>{
  if(!window.XLSX)return toast("Biblioteca de Excel não carregou (precisa de internet). Use o CSV.");
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(exportRows()),"Lançamentos");
  const periods=[...new Set(state.transactions.map(txPeriod))].sort();
  const resumo=(periods.length?periods:[curPeriod]).map(per=>{
    const t=monthTotals(per),{year,month}=parsePeriod(per);
    return{Ano:year,Mes:MONTHS[month],Ganhos:t.inc,Gastos:t.exp,
      Saldo:t.balance,Acumulado:accumUntil(per)};});
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(resumo),"Resumo");
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(state.piggies.map(p=>({
    Cofrinho:p.name,Saldo:p.balance,Meta:p.goal,GuardarPorMes:p.monthly,
    Projecao:piggyProjection(p).final}))),"Cofrinhos");
  XLSX.writeFile(wb,"minhas-financas.xlsx");toast("Excel baixado ⬇️");};
$("backupBtn").onclick=()=>{
  download(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),
    "minhas-financas-backup.json");toast("Backup baixado 💾");};
$("restoreFile").addEventListener("change",async e=>{
  const file=e.target.files[0];if(!file)return;
  try{const data=JSON.parse(await file.text());
    if(!data||!Array.isArray(data.transactions))throw new Error("formato inválido");
    if(!confirm("Restaurar o backup? Os dados atuais deste navegador serão substituídos."))return;
    state=normalizeState(data);refreshPeriodSelects();save();render();
    toast("Backup restaurado ♻️");
  }catch(err){toast("Arquivo de backup inválido.");}
  e.target.value="";});

/* handlers usados nos botões gerados dinamicamente */
Object.assign(window,{editTx,delTx,delPiggy,setPiggyMonthly,movePiggy,
  toggleBill,delBill,delCard,delPurchase,setBudget,undoImport});

/* ===== render geral ===== */
function render(){renderHome();renderTx();renderPiggies();renderBills();
  renderImports();renderSuspicious();renderMore();checkGoalAlerts();}
render();
