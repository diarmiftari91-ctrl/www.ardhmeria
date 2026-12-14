const STORE_KEY="ardhmeria_players_v1";
const ATT_KEY="ardhmeria_attendance_v1";
let players=JSON.parse(localStorage.getItem(STORE_KEY)||"[]");
let attendance=JSON.parse(localStorage.getItem(ATT_KEY)||"{}");
let messages=[];
const today=()=>new Date().toISOString().slice(0,10);
document.getElementById("attendanceDate").value=today();
document.getElementById("membershipStart").value=today();

function persist(){localStorage.setItem(STORE_KEY,JSON.stringify(players));localStorage.setItem(ATT_KEY,JSON.stringify(attendance));}
function showPage(name){
 document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
 document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===name));
 document.getElementById("page-"+name).classList.add("active");
 document.getElementById("crumb").textContent=name.toUpperCase();
 if(name==="dashboard")renderDashboard();
 if(name==="players")renderPlayers();
 if(name==="memberships")renderMemberships();
 if(name==="attendance")renderAttendance();
 if(name==="communication"){populateMessagePlayers();loadMessages();}
 if(name==="reports")renderReports();
}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function datePlusMonth(date){let d=new Date(date+"T12:00:00");d.setMonth(d.getMonth()+1);return d.toISOString().slice(0,10);}
function dateLabel(d){return d?new Date(d+"T12:00:00").toLocaleDateString("sq-AL"):"—";}
function membershipStatus(p){if(p.paid!=="paid")return "Pa paguar";return p.endDate<today()?"Skaduar":"Aktiv";}
function badge(status){let c=status==="Paguar"||status==="Aktiv"||status==="E zgjidhur"?"paid":status==="Skaduar"?"expired":"unpaid";return `<span class="pill ${c}">${esc(status)}</span>`;}
function renderDashboard(){
 document.getElementById("statPlayers").textContent=players.length;
 document.getElementById("statUnpaid").textContent=players.filter(p=>p.paid!=="paid").length;
 const daily=attendance[today()]||{};
 const present=Object.values(daily).filter(v=>v==="present").length;
 document.getElementById("statAttendance").textContent=players.length?Math.round(present/players.length*100)+"%":"0%";
 const complaints=messages.filter(m=>m.category==="Ankesë"&&m.status!=="E zgjidhur").length;
 document.getElementById("statComplaints").textContent=complaints;
 document.getElementById("recentPlayers").innerHTML=players.slice(-5).reverse().map(p=>`<tr><td class="person-cell">${esc(p.name)}</td><td>${esc(p.category)}</td><td>${esc(p.parent)}</td><td>${badge(membershipStatus(p))}</td></tr>`).join("")||'<tr><td colspan="4">Nuk ka lojtarë ende.</td></tr>';
 let attention=[];
 players.filter(p=>p.paid!=="paid").slice(0,4).forEach(p=>attention.push(["€","Pagesë e papaguar",p.name]));
 players.filter(p=>p.endDate<today()).slice(0,4).forEach(p=>attention.push(["◷","Anëtarësim i skaduar",p.name]));
 if(complaints)attention.unshift(["!","Ankesa kërkon vëmendje",complaints+" ankesa të hapura"]);
 document.getElementById("attentionList").innerHTML=attention.slice(0,6).map(a=>`<div class="attention-item"><div class="attention-symbol">${a[0]}</div><div><strong>${esc(a[1])}</strong><small>${esc(a[2])}</small></div></div>`).join("")||'<div class="empty-state">Nuk ka çështje urgjente.</div>';
}
function openPlayerModal(id){
 document.getElementById("playerForm").reset();document.getElementById("editId").value="";
 document.getElementById("membershipStart").value=today();document.getElementById("modalTitle").textContent="Shto lojtar të ri";
 if(id){let p=players.find(x=>x.id===id);if(!p)return;document.getElementById("modalTitle").textContent="Përditëso lojtarin";document.getElementById("editId").value=p.id;document.getElementById("playerName").value=p.name;document.getElementById("playerCategory").value=p.category;document.getElementById("birthDate").value=p.birth||"";document.getElementById("parentName").value=p.parent;document.getElementById("parentPhone").value=p.phone;document.getElementById("membershipStart").value=p.start;document.getElementById("fee").value=p.fee;document.getElementById("paid").value=p.paid;}
 document.getElementById("playerModal").classList.add("open");
}
function closePlayerModal(){document.getElementById("playerModal").classList.remove("open");}
document.getElementById("playerForm").addEventListener("submit",e=>{
 e.preventDefault();let id=document.getElementById("editId").value;
 let start=document.getElementById("membershipStart").value;
 let old=players.find(p=>p.id===id);
 let p={id:id||crypto.randomUUID(),name:document.getElementById("playerName").value.trim(),category:document.getElementById("playerCategory").value,birth:document.getElementById("birthDate").value,parent:document.getElementById("parentName").value.trim(),phone:document.getElementById("parentPhone").value.trim(),start, endDate:old&&old.start===start?old.endDate:datePlusMonth(start),fee:Number(document.getElementById("fee").value)||0,paid:document.getElementById("paid").value};
 if(id)players=players.map(x=>x.id===id?p:x);else players.push(p);
 persist();closePlayerModal();renderPlayers();renderDashboard();
});
function renderPlayers(){
 let q=(document.getElementById("playerSearch").value||"").toLowerCase(),cat=document.getElementById("categoryFilter").value;
 let filtered=players.filter(p=>(p.name.toLowerCase().includes(q)||p.parent.toLowerCase().includes(q))&&(!cat||p.category===cat));
 document.getElementById("playersEmpty").hidden=filtered.length>0;
 document.getElementById("playersTable").innerHTML=filtered.map(p=>`<tr><td class="person-cell">${esc(p.name)}</td><td>${esc(p.category)}</td><td>${esc(p.parent)}</td><td>${esc(p.phone)}</td><td>${dateLabel(p.start)} – ${dateLabel(p.endDate)}</td><td>${badge(p.paid==="paid"?"Paguar":"Pa paguar")}</td><td><button class="table-action" onclick="openPlayerModal('${p.id}')">Ndrysho</button><button class="table-action danger" onclick="deletePlayer('${p.id}')">Fshi</button></td></tr>`).join("");
}
function deletePlayer(id){if(confirm("A dëshironi ta fshini këtë lojtar?")){players=players.filter(p=>p.id!==id);persist();renderPlayers();renderDashboard();}}
function renderMemberships(){
 document.getElementById("membershipEmpty").hidden=players.length>0;
 document.getElementById("membershipTable").innerHTML=players.map(p=>`<tr><td class="person-cell">${esc(p.name)}</td><td>${esc(p.category)}</td><td>${dateLabel(p.start)}</td><td>${dateLabel(p.endDate)}</td><td>€${p.fee.toFixed(2)}</td><td>${badge(membershipStatus(p))}</td><td><button class="table-action" onclick="togglePaid('${p.id}')">${p.paid==="paid"?"Shëno pa paguar":"Shëno paguar"}</button><button class="table-action" onclick="renew('${p.id}')">＋ 1 muaj</button></td></tr>`).join("");
}
function togglePaid(id){players=players.map(p=>p.id===id?{...p,paid:p.paid==="paid"?"unpaid":"paid"}:p);persist();renderMemberships();renderDashboard();}
function renew(id){players=players.map(p=>{if(p.id!==id)return p;let base=p.endDate>today()?p.endDate:today();return {...p,start:p.start,endDate:datePlusMonth(base),paid:"paid"};});persist();renderMemberships();renderDashboard();}
function renderAttendance(){
 let cat=document.getElementById("attendanceCategory").value,date=document.getElementById("attendanceDate").value||today();
 let list=players.filter(p=>!cat||p.category===cat);let day=attendance[date]||{};
 document.getElementById("attendanceEmpty").hidden=list.length>0;
 document.getElementById("attendanceTable").innerHTML=list.map(p=>`<tr><td class="person-cell">${esc(p.name)}</td><td>${esc(p.category)}</td><td><select data-player="${p.id}" class="att-select"><option value="unset" ${!day[p.id]?"selected":""}>Pa u shënuar</option><option value="present" ${day[p.id]==="present"?"selected":""}>I pranishëm</option><option value="absent" ${day[p.id]==="absent"?"selected":""}>Mungon</option></select></td></tr>`).join("");
}
function saveAttendance(){let date=document.getElementById("attendanceDate").value||today();attendance[date]=attendance[date]||{};document.querySelectorAll(".att-select").forEach(s=>{if(s.value==="unset")delete attendance[date][s.dataset.player];else attendance[date][s.dataset.player]=s.value;});persist();renderAttendance();renderDashboard();alert("Prezenca u ruajt.");}
document.getElementById("attendanceDate").addEventListener("change",renderAttendance);
function populateMessagePlayers(){let sel=document.getElementById("messagePlayer"),current=sel.value;sel.innerHTML='<option value="">Zgjidh lojtarin</option>'+players.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("");sel.value=current;}
document.getElementById("messagePlayer").addEventListener("change",e=>{let p=players.find(x=>x.id===e.target.value);if(p)document.getElementById("messagePhone").value=p.phone;});
async function loadMessages(){try{let r=await fetch("/api/messages");if(!r.ok)throw Error();messages=await r.json();renderMessages();renderDashboard();}catch{document.getElementById("messageHistory").innerHTML='<div class="empty-state">Serveri SMS nuk është aktiv. Nise me komandën <b>npm start</b>.</div>';}}
function renderMessages(){
 let filter=document.getElementById("statusFilter").value;
 let list=messages.filter(m=>!filter||m.status===filter).slice().reverse();
 document.getElementById("messageHistory").innerHTML=list.map(m=>`<article class="message-item"><div class="message-head"><strong>${esc(m.player||"Lojtar i paidentifikuar")} · ${esc(m.category)}</strong><span class="pill ${m.status==="E zgjidhur"?"done":"pending"}">${esc(m.status)}</span></div><p>${esc(m.sender)} · ${esc(m.phone)}</p><p>${esc(m.message)}</p>${m.direction==="incoming"?'<span class="incoming-label">SMS I PRANUAR</span>':""}<div class="message-meta">${new Date(m.date).toLocaleString("sq-AL")}</div><select class="status-select" onchange="updateMessageStatus('${m.id}',this.value)"><option ${m.status==="Në pritje"?"selected":""}>Në pritje</option><option ${m.status==="Në shqyrtim"?"selected":""}>Në shqyrtim</option><option ${m.status==="E zgjidhur"?"selected":""}>E zgjidhur</option></select></article>`).join("")||'<div class="empty-state">Nuk ka komunikime të regjistruara.</div>';
}
async function updateMessageStatus(id,status){try{let r=await fetch("/api/messages/"+encodeURIComponent(id)+"/status",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status})});if(!r.ok)throw Error();await loadMessages();}catch{alert("Nuk u ruajt statusi. Kontrolloni serverin.");}}
document.getElementById("messageForm").addEventListener("submit",async e=>{
 e.preventDefault();let btn=document.getElementById("sendMessageBtn"),fb=document.getElementById("messageFeedback");btn.disabled=true;btn.textContent="Duke dërguar...";
 let payload={sender:document.getElementById("senderRole").value,player:players.find(p=>p.id===document.getElementById("messagePlayer").value)?.name||"",phone:document.getElementById("messagePhone").value.trim(),category:document.getElementById("messageCategory").value,message:document.getElementById("messageBody").value.trim()};
 try{let r=await fetch("/api/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});let data=await r.json();if(!r.ok)throw Error(data.error||"Dërgimi dështoi.");fb.textContent="SMS u dërgua me sukses.";fb.className="feedback success";document.getElementById("messageBody").value="";await loadMessages();}
 catch(err){fb.textContent=err.message;fb.className="feedback error";}
 finally{btn.disabled=false;btn.textContent="Dërgo SMS ↗";}
});
function renderReports(){
 let paid=players.filter(p=>p.paid==="paid").length,unpaid=players.length-paid;
 document.getElementById("reportPlayers").textContent=players.length;document.getElementById("reportPaid").textContent=paid;document.getElementById("reportUnpaid").textContent=unpaid;document.getElementById("reportMessages").textContent=messages.length;
 let cats=["U7","U9","U11","U13","U15","U17"],max=Math.max(1,...cats.map(c=>players.filter(p=>p.category===c).length));
 document.getElementById("categoryReport").innerHTML=cats.map(c=>{let n=players.filter(p=>p.category===c).length;return `<div class="bar-row"><b>${c}</b><div class="bar-track"><div class="bar-fill" style="width:${n/max*100}%"></div></div><span>${n}</span></div>`;}).join("");
}
function exportPlayers(){
 let rows=[["Lojtari","Kategoria","Prindi","Telefoni","Fillimi","Skadimi","Pagesa","Statusi"],...players.map(p=>[p.name,p.category,p.parent,p.phone,p.start,p.endDate,p.fee,p.paid==="paid"?"Paguar":"Pa paguar"])];
 let csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n");
 let a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));a.download="ardhmeria-lojtaret.csv";a.click();URL.revokeObjectURL(a.href);
}
renderDashboard();renderPlayers();renderMemberships();renderAttendance();populateMessagePlayers();loadMessages();