const STORAGE_KEY="time-allocation-backwards-v1";
const defaults=[{id:"warmup",name:"ウォームアップ",min:5,max:10,priority:3},{id:"basic",name:"基礎練習",min:10,max:20,priority:3},{id:"piece",name:"課題曲・苦手な箇所",min:15,max:40,priority:3},{id:"review",name:"通し練習・振り返り",min:5,max:15,priority:2}];
const $=s=>document.querySelector(s);const e={form:$("#planner-form"),minutes:$("#minutes"),interval:$("#break-interval"),breakLength:$("#break-length"),taskForm:$("#task-form"),taskName:$("#task-name"),taskMin:$("#task-min"),taskMax:$("#task-max"),taskPriority:$("#task-priority"),taskList:$("#task-list"),taskEmpty:$("#task-empty"),taskCount:$("#task-count"),resultEmpty:$("#result-empty"),planContent:$("#plan-content"),menuList:$("#menu-list"),total:$("#total-minutes"),summary:$("#plan-summary"),note:$("#plan-note"),download:$("#download-csv"),upload:$("#upload-csv")};
function int(v,f,min,max){const n=Number.parseInt(v,10);return Math.min(max,Math.max(min,Number.isFinite(n)?n:f))}function load(){try{const x=JSON.parse(localStorage.getItem(STORAGE_KEY));if(x&&Array.isArray(x.tasks))return{tasks:x.tasks,settings:{minutes:int(x.settings?.minutes,60,5,480),interval:int(x.settings?.interval,45,10,180),breakLength:int(x.settings?.breakLength,5,0,60)}}}catch(_){ }return{tasks:defaults,settings:{minutes:60,interval:45,breakLength:5}}}let state=load();function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $("#save-warning").hidden = true;
  } catch {
    $("#save-warning").hidden = false;
  }
}function label(p){return({3:"高",2:"中",1:"低"})[p]||"中"}
function renderTasks(){e.taskList.replaceChildren();e.taskEmpty.hidden=state.tasks.length>0;e.taskCount.textContent=`${state.tasks.length}件`;state.tasks.forEach(t=>{const li=document.createElement("li");li.className="task-item";const copy=document.createElement("div");const name=document.createElement("p");name.className="task-name";name.textContent=t.name;const meta=document.createElement("p");meta.className="task-meta";meta.textContent=`${t.min}〜${t.max}分`;copy.append(name,meta);const priority=document.createElement("span");priority.className=`priority ${t.priority===3?"high":t.priority===1?"low":""}`;priority.textContent=`優先度：${label(t.priority)}`;const del=document.createElement("button");del.className="delete-button";del.type="button";del.title=`${t.name}を削除`;del.setAttribute("aria-label",`${t.name}を削除`);del.textContent="×";del.onclick=()=>{state.tasks=state.tasks.filter(x=>x.id!==t.id);save();renderTasks();renderPlan()};li.append(copy,priority,del);e.taskList.append(li)})}
function workLimit(total,interval,brk){let work=total;while(work+Math.floor(Math.max(0,work-1)/interval)*brk>total)work--;return work}function allocate(work){const all=[...state.tasks].sort((a,b)=>b.priority-a.priority||a.name.localeCompare(b.name,"ja"));const picked=[];let left=work;for(const t of all)if(t.min<=left){picked.push({...t,minutes:t.min});left-=t.min}for(const t of picked){const add=Math.min(t.max-t.minutes,left);t.minutes+=add;left-=add;if(!left)break}return{items:picked,unused:left}}
function timeline(items,interval,brk){const out=[];let since=0,n=1;for(const item of items){let left=item.minutes;while(left){const duration=Math.min(left,interval-since);out.push({title:item.name,minutes:duration,type:"task",number:n++});left-=duration;since+=duration;if(left||since===interval){if(brk)out.push({title:"休憩",minutes:brk,type:"break",number:"☕"});since=0}}}if(out.at(-1)?.type==="break")out.pop();return out}function clock(minutes){return `${Math.floor(minutes/60)}:${String(minutes%60).padStart(2,"0")}`}
function renderPlan(){const total=int(e.minutes.value,60,5,480),interval=int(e.interval.value,45,10,180),brk=int(e.breakLength.value,5,0,60);state.settings={minutes:total,interval,breakLength:brk};save();e.total.textContent=total;e.menuList.replaceChildren();if(!state.tasks.length){e.resultEmpty.querySelector("p").textContent="やることを追加すると、ここに練習メニューが表示されます。";e.resultEmpty.hidden=false;e.planContent.hidden=true;return}const {items}=allocate(workLimit(total,interval,brk));if(!items.length){e.resultEmpty.hidden=false;e.planContent.hidden=true;e.resultEmpty.querySelector("p").innerHTML="可処分時間が、登録した最小時間より短いようです。<br>時間を増やすか、タスクの最小時間を見直してください。";return}const plan=timeline(items,interval,brk),breakTotal=plan.filter(x=>x.type==="break").reduce((s,x)=>s+x.minutes,0),used=items.reduce((s,x)=>s+x.minutes,0);e.summary.replaceChildren(...[["練習",`${used}分`],["休憩",`${breakTotal}分`],["余白",`${Math.max(0,total-used-breakTotal)}分`]].map(([k,v])=>{const x=document.createElement("span");x.className="summary-pill";x.innerHTML=`${k} <b>${v}</b>`;return x}));let elapsed=0;plan.forEach(x=>{const li=document.createElement("li");li.className=`menu-item ${x.type}`;const mark=document.createElement("span");mark.className="menu-index";mark.textContent=x.number;const copy=document.createElement("div"),h=document.createElement("h3"),p=document.createElement("p");h.textContent=x.title;p.textContent=`${clock(elapsed)}–${clock(elapsed+x.minutes)} · ${x.type==="break"?"一度手を止めて、リフレッシュ":"集中して取り組む時間"}`;copy.append(h,p);const time=document.createElement("span");time.className="menu-time";time.textContent=`${x.minutes}分`;li.append(mark,copy,time);e.menuList.append(li);elapsed+=x.minutes});const scheduled = new Set(items.map(item => item.id));
  const skipped = state.tasks.filter(task => !scheduled.has(task.id));
  const remaining = total - used - breakTotal;
  const notes = [];
  if (remaining > 0) notes.push(`自由に使える時間は${remaining}分です。`);
  if (skipped.length) notes.push(`今回入らなかった練習：${skipped.map(task => task.name).join("、")}`);
  e.note.textContent = notes.join(" ");
  e.resultEmpty.hidden=true;e.planContent.hidden=false}
function sync(){document.querySelectorAll("[data-minutes]").forEach(b=>b.classList.toggle("active",Number(b.dataset.minutes)===Number(e.minutes.value)))}function csv(v){return `"${String(v).replaceAll('"','""')}"`}function download(){const rows=["やること,最小時間,最大時間,優先度",...state.tasks.map(t=>[t.name,t.min,t.max,label(t.priority)].map(csv).join(","))];const url=URL.createObjectURL(new Blob(["\uFEFF"+rows.join("\n")],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="時間配分逆算くん_やること.csv";a.click();URL.revokeObjectURL(url)}function taskId() {
  return globalThis.crypto?.randomUUID?.() ?? `task-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function parse(text) {
  const lines = text.replace(/^\uFEFF/, "").trimEnd().split(/\r?\n/);
  if (lines.shift() !== "やること,最小時間,最大時間,優先度") {
    throw new Error("このアプリから書き出したCSVと同じ見出しを使用してください。");
  }
  const priorities = new Map([["高", 3], ["中", 2], ["低", 1], ["3", 3], ["2", 2], ["1", 1]]);
  const field = '("(?:[^"]|"")*"|[^",]*)';
  const rowPattern = new RegExp("^" + Array(4).fill(field).join(",") + "$");
  return lines.map((line, index) => {
    const match = rowPattern.exec(line);
    const cells = match?.slice(1).map(cell =>
      cell.startsWith('"') ? cell.slice(1, -1).replaceAll('""', '"') : cell
    ) ?? [];
    const [rawName, rawMin, rawMax, rawPriority] = cells;
    const name = rawName?.trim();
    const min = Number(rawMin);
    const max = Number(rawMax);
    const priority = priorities.get(rawPriority);
    if (cells.length !== 4 || !name || name.length > 40 ||
        !/^\d+$/.test(rawMin) || !/^\d+$/.test(rawMax) || min < 1 || max > 480 || min > max || !priority) {
      throw new Error(`${index + 2}行目の名前・時間・優先度を確認してください。`);
    }
    return { id: taskId(), name, min, max, priority };
  });
}

async function importTasks() {
  const file = e.upload.files[0];
  if (!file) return;
  const status = $("#import-status");
  try {
    const tasks = parse(await file.text());
    if (!tasks.length) throw new Error("CSVに練習項目がありません。");
    if (state.tasks.length && !window.confirm(`現在の${state.tasks.length}件をCSVの${tasks.length}件に置き換えますか？`)) {
      status.textContent = "読み込みをキャンセルしました。";
      return;
    }
    state.tasks = tasks;
    renderTasks();
    renderPlan();
    status.textContent = `${tasks.length}件を読み込みました。`;
  } catch (error) {
    status.textContent = `読み込みに失敗しました。${error.message}`;
  } finally {
    e.upload.value = "";
  }
}
e.form.onsubmit=x=>{x.preventDefault();renderPlan();$("#result").scrollIntoView({behavior:"smooth",block:"start"})};document.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{e.minutes.value=int(Number(e.minutes.value)+Number(b.dataset.step),60,5,480);sync()});document.querySelectorAll("[data-minutes]").forEach(b=>b.onclick=()=>{e.minutes.value=b.dataset.minutes;sync()});e.minutes.oninput=sync;e.taskForm.onsubmit=x=>{x.preventDefault();const min=int(e.taskMin.value,10,1,480),max=int(e.taskMax.value,20,1,480);if(max<min){e.taskMax.setCustomValidity("最大時間は最小時間以上にしてください。");e.taskMax.reportValidity();return}e.taskMax.setCustomValidity("");if (!e.taskName.value.trim()) { e.taskName.setCustomValidity("やることを入力してください。"); e.taskName.reportValidity(); return; }state.tasks.push({id:taskId(),name:e.taskName.value.trim(),min,max,priority:Number(e.taskPriority.value)});save();e.taskForm.reset();e.taskMin.value=10;e.taskMax.value=20;e.taskPriority.value=2;renderTasks();renderPlan();e.taskName.focus()};e.taskName.oninput=()=>e.taskName.setCustomValidity("");e.taskMin.oninput=e.taskMax.oninput=()=>e.taskMax.setCustomValidity("");e.download.onclick=download;e.upload.onchange=importTasks;e.minutes.value=state.settings.minutes;e.interval.value=state.settings.interval;e.breakLength.value=state.settings.breakLength;sync();renderTasks();renderPlan();
