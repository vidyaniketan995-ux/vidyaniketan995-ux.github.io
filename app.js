/* ===== EDIT THESE ===== */
const CFG = {
  name: "Vidya Niketan",
  tagline: "Classes & Library · Sidghora, Jamshedpur",
  address: "Opposite Cross Road No 28, Near Panchmukhi Hanuman Mandir, Sidghora, Jamshedpur",
  phone: "8789549557",
  whatsapp: "919155922881",     // admissions go to this WhatsApp number
  sheetUrl: "https://script.google.com/macros/s/AKfycbzlVo6j-uF5RAFlmDBqovbXhKA2Gzq3qnQU3mFaV3brrDRwLib8sBLcITHTiKqe9T7O/exec",                 // optional: Google Sheet link (see Code.gs). Empty = store on this phone only.
  pin: "",                   // admin PIN (used when sheetUrl is empty)
  regFee: 100,
  demoFee: 100,
  rules: [
    "No free sitting.",
    "No entertainment allowed.",
    "Maintain silence in the study hall.",
    "Keep mobile phones on silent."
  ],
  slots: [
    {hrs:4,  time:"2 PM – 6 PM",  m:400,  q:1100},
    {hrs:4,  time:"4 PM – 8 PM",  m:400,  q:1100},
    {hrs:4,  time:"6 PM – 10 PM", m:400,  q:1100},
    {hrs:6,  time:"8 AM – 2 PM",  m:500,  q:1400},
    {hrs:6,  time:"12 PM – 6 PM", m:500,  q:1400},
    {hrs:6,  time:"2 PM – 8 PM",  m:500,  q:1400},
    {hrs:8,  time:"8 AM – 4 PM",  m:700,  q:2000},
    {hrs:12, time:"8 AM – 8 PM",  m:1000, q:2800}
  ]
};
/* ====================== */

const KEY = "library_students_v1";
const PLANS = ["Monthly","Quarterly"];
const SLOTS = CFG.slots.map(x=>({...x,label:x.hrs+" Hrs · "+x.time}));
const slotBy = l => SLOTS.find(x=>x.label===l);
const feeOf = s => { const x=slotBy(s.shift); return x?(s.plan==="Quarterly"?x.q:x.m):0; };
function updateFee(p){
  const el=document.getElementById(p+"fee"); if(!el) return;
  const pl=document.querySelector(`input[name="${p}plan"]:checked`);
  const plan=pl?pl.value:"Monthly";
  const fee=feeOf({shift:document.getElementById(p+"shift").value,plan});
  el.textContent=fee?`Fee: ₹${fee} (${plan}) + ₹${CFG.regFee} registration`:"";
}
document.addEventListener("change",e=>{const n=e.target.name||"";if(/^(r_|e_)(shift|plan)$/.test(n))updateFee(n.slice(0,2));});
const SEATS = ["AC","Non-AC"];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

let students = [];
try { students = JSON.parse(localStorage.getItem(KEY)) || []; } catch(e) { students = []; }
const USE_SHEET = !!CFG.sheetUrl;
const save = () => { if(USE_SHEET) return; try { localStorage.setItem(KEY, JSON.stringify(students)); } catch(e) { toast("Storage is blocked in this browser"); } };

/* Google Sheet sync */
const PKEY = "library_pending_v1";
let pending = []; try { pending = JSON.parse(localStorage.getItem(PKEY)) || []; } catch(e) {}
const savePending = () => { try { localStorage.setItem(PKEY, JSON.stringify(pending)); } catch(e) {} };
let adminPin = "";
async function api(body){
  const r = await fetch(CFG.sheetUrl, {method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"}, body:JSON.stringify(body)});
  return r.json();
}
async function flushPending(){
  if(!USE_SHEET || !pending.length) return;
  for(const s of [...pending]){
    try{ const r = await api({action:"register", s}); if(r.ok){ pending = pending.filter(x=>x.id!==s.id); savePending(); } }
    catch(e){ break; }
  }
}
async function remote(body){
  if(!USE_SHEET) return true;
  try{ const r = await api({...body, pin:adminPin}); if(r.ok) return true; }catch(e){}
  toast("Could not sync with the sheet. Check internet and try again.");
  return false;
}

function toast(m){const t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove("on"),2200);}
const today = () => { const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const fmtDate = s => { if(!s) return ""; const [y,m,d]=s.split("-"); return d+"/"+m+"/"+y; };

/* header + info */
document.title = CFG.name + " – Registration";
$("libName").textContent = CFG.name;
$("libTag").textContent = CFG.tagline;
$("info").innerHTML = `<div><b>Address:</b> ${esc(CFG.address)}</div><div><b>Phone:</b> <a href="tel:+91${CFG.phone}" style="color:inherit">${esc(CFG.phone)}</a></div><div><b>Fees:</b> Registration ₹${CFG.regFee} · Demo ₹${CFG.demoFee}</div>`;
$("fees").innerHTML = "<tr><th>Slot</th><th>Time</th><th>Month</th><th>3 Months</th></tr>"+SLOTS.map(x=>`<tr><td>${x.hrs} Hrs</td><td>${x.time}</td><td>₹${x.m}</td><td>₹${x.q}</td></tr>`).join("");
$("rules").innerHTML = CFG.rules.map(r=>`<li>${esc(r)}</li>`).join("");

/* shared form fields */
function fieldsHTML(p, s={}){
  const seg=(name,arr,val)=>`<div class="seg">${arr.map(o=>`<label><input type="radio" name="${p}${name}" value="${o}" ${val===o?"checked":""}><span>${o}</span></label>`).join("")}</div>`;
  return `
  <label for="${p}name">Student name</label><input id="${p}name" autocomplete="name" value="${esc(s.name||"")}">
  <label for="${p}mobile">Mobile number</label><input id="${p}mobile" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" value="${esc(s.mobile||"")}">
  <label for="${p}email">Email (optional, for fee reminders)</label><input id="${p}email" type="email" autocomplete="email" value="${esc(s.email||"")}">
  <label for="${p}father">Father's name</label><input id="${p}father" value="${esc(s.father||"")}">
  <label for="${p}shift">Slot / timing</label><select id="${p}shift" name="${p}shift"><option value="">Choose your slot</option>${SLOTS.map(x=>`<option value="${esc(x.label)}" ${s.shift===x.label?"selected":""}>${esc(x.label)} (₹${x.m}/month)</option>`).join("")}</select>
  <label>Plan</label>${seg("plan",PLANS,s.plan||"Monthly")}
  <p class="fee" id="${p}fee"></p>
  <label>Seat type</label>${seg("seat",SEATS,s.seat||"")}
  <label for="${p}date">Joining date</label><input id="${p}date" type="date" value="${s.date||today()}">
  ${p==="e_"?`<label for="e_due">Next fee due date</label><input id="e_due" type="date" value="${s.due||s.date||""}">`:""}
  <p class="err" id="${p}err"></p>`;
}
function readForm(p){
  const r=n=>{const e=document.querySelector(`input[name="${p}${n}"]:checked`);return e?e.value:"";};
  const d={name:$(p+"name").value.trim(),mobile:$(p+"mobile").value.trim(),father:$(p+"father").value.trim(),email:$(p+"email").value.trim(),shift:$(p+"shift").value,plan:r("plan"),seat:r("seat"),date:$(p+"date").value};
  const dueEl=$(p+"due"); if(dueEl&&dueEl.value) d.due=dueEl.value;
  let e="";
  if(!d.name) e="Enter the student's name.";
  else if(!/^[6-9]\d{9}$/.test(d.mobile)) e="Enter a valid 10-digit mobile number.";
  else if(!d.father) e="Enter the father's name.";
  else if(d.email&&!/^\S+@\S+\.\S+$/.test(d.email)) e="Enter a valid email or leave it empty.";
  else if(!d.shift) e="Choose your slot.";
  else if(!d.seat) e="Choose AC or Non-AC.";
  else if(!d.date) e="Choose a joining date.";
  $(p+"err").textContent=e;
  return e?null:d;
}
$("regFields").innerHTML = fieldsHTML("r_"); updateFee("r_");

/* WhatsApp */
function waText(s){
  return `*New Admission – ${CFG.name}*\n\n`+
  `*Name:* ${s.name}\n*Mobile:* ${s.mobile}\n*Father:* ${s.father}\n`+
  `*Slot:* ${s.shift}\n*Plan:* ${s.plan}\n*Fee:* ₹${feeOf(s)} + ₹${CFG.regFee} registration\n*Seat:* ${s.seat}\n*Joining:* ${fmtDate(s.date)}\n\n`+
  `Please confirm my seat. Thank you.`;
}
const waLink = s => "https://wa.me/"+CFG.whatsapp+"?text="+encodeURIComponent(waText(s));
let lastReg = null;

$("regForm").addEventListener("submit", e=>{
  e.preventDefault();
  const d=readForm("r_"); if(!d) return;
  d.id=Date.now().toString(36); d.created=new Date().toISOString(); d.fee=feeOf(d); d.due=d.date;
  if(USE_SHEET){ pending.push(d); savePending(); flushPending(); } else { students.unshift(d); save(); }
  lastReg=d;
  $("slipLib").textContent=CFG.name+" · Ref #"+d.id.slice(-6).toUpperCase();
  $("slipBody").innerHTML=[["Name",d.name],["Mobile",d.mobile],["Father",d.father],["Slot",d.shift],["Plan",d.plan],["Fee",`₹${feeOf(d)} + ₹${CFG.regFee} reg.`],["Seat",d.seat],["Joining",fmtDate(d.date)]].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join("");
  $("slipModal").classList.add("on");
  window.open(waLink(d),"_blank");
  $("regFields").innerHTML=fieldsHTML("r_");updateFee("r_");
});
$("slipWa").onclick=()=>lastReg&&window.open(waLink(lastReg),"_blank");
$("slipClose").onclick=()=>$("slipModal").classList.remove("on");

/* admin login */
let isAdmin=false;
$("adminBtn").onclick=()=>{$("pinIn").value="";$("pinErr").textContent="";$("pinModal").classList.add("on");setTimeout(()=>$("pinIn").focus(),50);};
$("pinCancel").onclick=()=>$("pinModal").classList.remove("on");
async function tryPin(){
  const v=$("pinIn").value;
  if(USE_SHEET){
    $("pinOk").disabled=true;$("pinErr").textContent="Checking…";
    try{
      await flushPending();
      const r=await api({action:"list",pin:v});
      if(!r.ok){$("pinErr").textContent="Wrong PIN. Try again.";$("pinIn").value="";return;}
      students=r.students;adminPin=v;
    }catch(e){$("pinErr").textContent="Could not reach the sheet. Check internet and the sheetUrl.";return;}
    finally{$("pinOk").disabled=false;}
  } else if(v!==CFG.pin){
    $("pinErr").textContent="Wrong PIN. Try again.";$("pinIn").value="";return;
  }
  isAdmin=true;$("pinModal").classList.remove("on");
  $("pub").classList.add("hide");$("adm").classList.remove("hide");
  $("adminBtn").classList.add("hide");$("lockBtn").classList.remove("hide");
  renderList();
}
$("pinOk").onclick=tryPin;
$("pinIn").addEventListener("keydown",e=>{if(e.key==="Enter")tryPin();});
$("lockBtn").onclick=()=>{
  isAdmin=false;if(USE_SHEET){adminPin="";students=[];}$("adm").classList.add("hide");$("pub").classList.remove("hide");
  $("lockBtn").classList.add("hide");$("adminBtn").classList.remove("hide");
};

/* admin list */
function renderList(){
  const q=$("q").value.trim().toLowerCase();
  $("dueCount").textContent=students.filter(s=>dueInfo(s).d<=3).length;
  const onlyDue=$("flt").value==="due";
  const rows=students.filter(s=>(!onlyDue||dueInfo(s).d<=3)&&(!q||[s.name,s.mobile,s.father,s.shift,s.plan,s.seat].join(" ").toLowerCase().includes(q)));
  $("count").textContent=students.length;
  $("list").innerHTML=rows.length?rows.map(s=>`
    <div class="card stu">
      <div>
        <h3>${esc(s.name)}</h3>
        <p>${esc(s.mobile)} · S/o ${esc(s.father)}</p>
        <span class="tag">${esc(s.shift)}</span><span class="tag">${esc(s.plan||"")}</span><span class="tag">${esc(s.seat)}</span>${feeTag(s)}
      </div>
      <div class="acts"><button data-p="${s.id}">Paid</button><button data-r="${s.id}">Remind</button><button data-e="${s.id}">Edit</button><button class="del" data-d="${s.id}">Delete</button></div>
    </div>`).join(""):`<div class="empty">${students.length?"No student matches your search.":"No students yet. Tap “Add student” to create the first record."}</div>`;
}
$("q").addEventListener("input",renderList);
$("flt").addEventListener("change",renderList);
$("list").addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.e) openEdit(b.dataset.e);
  if(b.dataset.p) markPaid(b.dataset.p);
  if(b.dataset.r) remind(b.dataset.r);
  if(b.dataset.d){
    const s=students.find(x=>x.id===b.dataset.d);
    if(s) askDelete(s);
  }
});

/* fee tracking */
function dueInfo(s){const due=s.due||s.date;const d=Math.round((new Date(due+"T00:00:00")-new Date(today()+"T00:00:00"))/864e5);return {due,d};}
function feeTag(s){
  const {due,d}=dueInfo(s);
  const c=d<0?"var(--red)":d<=3?"var(--brass)":"var(--wa)";
  const t=d<0?"Overdue "+(-d)+"d":d===0?"Due today":d<=3?"Due in "+d+"d":"Next due "+fmtDate(due);
  return `<span class="tag" style="color:${c};border-color:${c}">₹${s.fee||feeOf(s)} · ${t}</span>`;
}
function addMonths(ds,n){
  const [y,m,d]=ds.split("-").map(Number);
  const t=new Date(y,m-1+n,1), last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();
  t.setDate(Math.min(d,last));
  return t.getFullYear()+"-"+String(t.getMonth()+1).padStart(2,"0")+"-"+String(t.getDate()).padStart(2,"0");
}
async function markPaid(id){
  const i=students.findIndex(x=>x.id===id); if(i<0) return;
  const s=students[i];
  const rec={...s,fee:s.fee||feeOf(s),paid:today(),due:addMonths(s.due||s.date,s.plan==="Quarterly"?3:1)};
  if(!await remote({action:"save",s:rec})) return;
  students[i]=rec;save();renderList();toast("Paid. Next due "+fmtDate(rec.due));
}
function remind(id){
  const s=students.find(x=>x.id===id); if(!s) return;
  const m=`Hello ${s.name}, this is a reminder from ${CFG.name}: your library fee of ₹${s.fee||feeOf(s)} is due on ${fmtDate(dueInfo(s).due)}. Please pay at the earliest. Thank you.`;
  window.open("https://wa.me/91"+s.mobile+"?text="+encodeURIComponent(m),"_blank");
}

/* delete confirmation (in-page) */
let delTarget=null;
function askDelete(s){delTarget=s;$("delMsg").textContent="Delete "+s.name+"? This cannot be undone.";$("delModal").classList.add("on");}
$("delNo").onclick=()=>$("delModal").classList.remove("on");
$("delOk").onclick=()=>{
  const s=delTarget;$("delModal").classList.remove("on");if(!s) return;
  remote({action:"delete",id:s.id}).then(ok=>{if(ok){students=students.filter(x=>x.id!==s.id);save();renderList();toast("Deleted");}});
};

/* admin add / edit */
let editId=null;
function openEdit(id){
  editId=id||null;
  const s=id?students.find(x=>x.id===id):{};
  $("editTitle").textContent=id?"Edit student":"Add student";
  $("editFields").innerHTML=fieldsHTML("e_",s);updateFee("e_");
  $("editModal").classList.add("on");
}
$("addBtn").onclick=()=>openEdit();
$("editCancel").onclick=()=>$("editModal").classList.remove("on");
$("editForm").addEventListener("submit",async e=>{
  e.preventDefault();
  const d=readForm("e_"); if(!d) return;
  const i=editId?students.findIndex(x=>x.id===editId):-1;
  const rec=i>=0?{...students[i],...d}:{...d,id:Date.now().toString(36),created:new Date().toISOString()};
  rec.fee=feeOf(rec); rec.due=rec.due||rec.date;
  if(!await remote({action:"save",s:rec})) return;
  if(i>=0) students[i]=rec; else students.unshift(rec);
  save();$("editModal").classList.remove("on");renderList();toast("Saved");
});

/* copy / backup */
function listText(){
  if(!students.length) return "";
  return CFG.name+" – Student list ("+students.length+") – "+fmtDate(today())+"\n\n"+
  students.map((s,i)=>`${i+1}. ${s.name} | ${s.mobile} | Father: ${s.father} | ${s.shift} | ${s.plan||""} | ${s.seat} | Joined: ${fmtDate(s.date)}`).join("\n");
}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);return true;}catch(e){
    const a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.opacity="0";document.body.appendChild(a);a.select();
    let ok=false;try{ok=document.execCommand("copy");}catch(_){}a.remove();return ok;
  }
}
$("copyBtn").onclick=async()=>{
  const t=listText();
  if(!t){toast("No students to back up yet");return;}
  if(navigator.share){try{await navigator.share({title:CFG.name+" students",text:t});return;}catch(e){if(e.name==="AbortError")return;}}
  toast(await copyText(t)?"List copied. Paste it in WhatsApp or Notes.":"Copy failed. Try again.");
};

/* refresh from sheet */
if(USE_SHEET){
  $("refBtn").classList.remove("hide");
  $("refBtn").onclick=async()=>{
    try{const r=await api({action:"list",pin:adminPin});if(r.ok){students=r.students;renderList();toast("List refreshed");return;}}catch(e){}
    toast("Could not refresh. Check internet.");
  };
  flushPending();
}

/* close sheets on backdrop tap */
document.querySelectorAll(".modal").forEach(m=>m.addEventListener("click",e=>{if(e.target===m&&m.id!=="slipModal")m.classList.remove("on");}));
