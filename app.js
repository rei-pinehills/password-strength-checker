const defaultWeakPassword = [
    "123456",
    "password",
    "qwerty",
    "111111"
];

if (!localStorage.getItem("weakList")){
    localStorage.setItem("weakList", JSON.stringify(defaultWeakPassword));
}

function getWeakSet(){
    const list = JSON.parse(localStorage.getItem("weakList"))||[];
    return new Set(list.map(x => String(x).toLowerCase()));
}

function isInWeakList(pw){
    return getWeakSet().has(String(pw).toLowerCase());
}
const COMMON_PATTERNS = [
    "0000", "1234", "2345", "3456", "4567", "5678", "6789", "qwer", "asdf", "zxcv"
];
const COMMON_WORDS = ["password", "admin", "welcome", "letmein"];

function hasCommonPattern(pwLower) {
    return COMMON_PATTERNS.some(p => pwLower.includes(p));
}
function hasCommonWord(pwLower) {
    return COMMON_WORDS.some(w => new RegExp(`\\b${w}\\b`, "i").test(pwLower));
}
function hasTooManyRepeats(pw){
    return /(.)\1{2,}/.test(pw);
}
function analyzePassword(pw){
    const s =String(pw ?? "").trim();
    const pwLower = s.toLowerCase();
    
    if (s.length === 0) {
        return { state: "empty", score: 0, reasons: ["Type a password"], tips:[]};
    }
    
    if (isInWeakList(s)) {
        return { 
        state: "weaklist",
        score: 0, 
        reasons: ["This is a very common password"],
        tips: ["Use a longer passphrase (12+ chars)"]}; 
    }
    let score = 100;
    const reasons = [];
    const tips = [];
    
    const length = s.length;
    const hasLower = /[a-z]/.test(s);
    const hasUpper = /[A-Z]/.test(s);
    const hasNumber = /[0-9]/.test(s);
    const hasSymbol = /[^A-Za-z0-9]/.test(s);

   //length
    if (length <6) {
        score -= 40;
        reasons.push("Too short");
        //tips.push("Use 12+ characters (a passphrase is easiest).");

    }
    else if (length <8) {
        score -= 25;
        reasons.push("Short password");
    }

    else if (length < 12) {
        score -= 10;
        reasons.push("Could be longer");
        //tips.push("Make it 12-16+ chars (passphrase is easiest).");
    }

//Composition
    if (!hasLower) { score -= 10; reasons.push("No lowercase"); }//tips.push("Add lowercase letters (a-z).");
    if (!hasUpper) { score -= 10; reasons.push("No uppercase"); }//tips.push("Add uppercase letters (A-Z).");}
    if (!hasNumber) { score -= 10; reasons.push("No numbers"); }//tips.push("Add numbers (0-9)."); }
    if (!hasSymbol) { score -= 10; reasons.push("No symbols"); }//tips.push("Add a symbol (e.g., ! @ #).");}

    //Guessability
    let guessPenalty = 0;

    if (hasCommonWord(pwLower)){
        guessPenalty += 20;
        reasons.push("Contains common word")
    }

    if (hasCommonPattern(pwLower)) {
        guessPenalty += 20;
        reasons.push("Contains pattern");
        //tips.push("Avoid sequences like 1234 / qwer / asdf.");
    }
    if (hasTooManyRepeats(s)) {
        guessPenalty += 20;
        reasons.push("Too many repeats");
        //tips.push("Avoid repeating the same character many times.");
    }

    //上限つける（暴走防止）
    score -= Math.min(60, guessPenalty);

    if (length >= 12 && !(hasUpper && hasNumber && hasSymbol)) {
        score -= 10;
        reasons.push("Long but simple");
    }

    //clamp
    score = Math.max(0, Math.min(100, score));

    let state = "ok";
    if (score < 40) state = "weak";
    else if (score < 70) state = "warn";

    if (reasons.length === 0) {
        reasons.push("Looks strong");
        //tips.push("Consider using a unique password for every site.");
    }
    return { state, score, reasons, tips};
}

function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
}
function renderList(el, items) {
    el.innerHTML = items.length ? items.map(i => `<li>${escapeHtml(i)}</li>`).join("") :"";
}
function renderResult(analysis) {
    const result = document.getElementById("result");
    const bar = document.getElementById("bar");
    const reasonsEl = document.getElementById("reasons");
    const tipsEl = document.getElementById("tips");


    if (analysis.state ==="empty") {
        result.className = "muted";
        result.textContent = "";
        bar.style.width = "0%";
        bar.className = "bar";

        renderList(reasonsEl, analysis.reasons);
        renderList(tipsEl, analysis.tips);
        //reasonsEl.innerHTML = "";
        //tipsEl.innerHTML = "";
        return;
    }
    if (analysis.state === "weaklist"){
        result.className ="bad";
        result.textContent = `❌ Common password (${analysis.score}/100)`;
        bar.className = "bar bad";
        bar.style.width = "20%";

        renderList(reasonsEl, analysis.reasons);
        renderList(tipsEl, analysis.tips);

        return;
    }
    //normarl state 
    result.className = 
    analysis.state === "ok" ? "ok" :
    analysis.state === "warn" ? "warn" : "bad";

    result.textContent = 
    analysis.state === "ok" ? `Strong (${analysis.score}/100)` : 
    analysis.state === "warn" ? `Medium (${analysis.score}/100)` : 
    `Weak (${analysis.score}/100)`;

    bar.className = "bar " + (analysis.state === "ok" ? "ok" : analysis.state === "warn" ? "warn" : "bad");
    bar.style.width = `${analysis.score}%`;

    renderList(reasonsEl, analysis.reasons);
    renderList(tipsEl, analysis.tips);
}

function check(){
    const pw = document.getElementById("pw").value;
    const analysis = analyzePassword(pw);
    renderResult(analysis);
}
function addWeakPw(){
    const input = document.getElementById("newPw");
    const msg = document.getElementById("msg");
    const newPw = input.value.trim().toLowerCase();

    if (newPw === ""){
        msg.textContent = "⚠️ Enter something";
        return;
    }
   
    const list = JSON.parse(localStorage.getItem("weakList"))||[]; 

    if (list.map(x => String(x).toLowerCase()).includes(newPw)){
        msg.textContent = "⚠️ Already exists";
        return;
    }
    list.push(newPw);
    localStorage.setItem("weakList", JSON.stringify(list));
    
    msg.textContent = "✅ Saved to weak list!";
    input.value = "";

    check()
}
function getWeakList(){
    return JSON.parse(localStorage.getItem("weakList"))||[];
}
function setWeakList(list) {
    localStorage.setItem("weakList", JSON.stringify(list));
}
function normalizePw(x) {
    return String(x ?? "").trim().toLowerCase();
}
function renderWeakList() {
    const ul = document.getElementById("weakListView");
    if (!ul) return;

const list = getWeakList()
    .map(normalizePw)
    .filter(Boolean);

    if (list.length === 0) {
        ul.innerHTML = `<li class="muted">No weak passwords saved.</li>`;
        return;
    } 
    ul.innerHTML = list.map(pw => `
        <li>
        <code>${escapeHtml(pw)}</code>
        <button type="button" class="mini" data-remove="${escapeHtml(pw)}">Remove</button>
        </li>
        `).join("");
}

document.getElementById("weakListView")?.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-remove]");
    if (!btn) return;
    
    const targetPw = normalizePw(btn.getAttribute("data-remove"));
    removeWeakPw(targetPw);
});

function removeWeakPw(pwToRemove) {
    const msg = document.getElementById("msg");
    const target = normalizePw (pwToRemove);

    const list = getWeakList().map(normalizePw);
    const next = list.filter(x => x !== target);

    setWeakList(next);

    if (msg) msg.textContent = "🗑️ Removed!";
    renderWeakList();
    check();
}
function resetWeakListToDefault() {
    localStorage.setItem("weakList", JSON.stringify(defaultWeakPassword));
    const msg = document.getElementById("msg");
    if (msg) msg.textContent = "🔁 Reset to default list!";
    renderWeakList();
    check();
}
document.getElementById("addBtn")?.addEventListener("click", addWeakPw);
document.getElementById("resetBtn")?.addEventListener("click", resetWeakListToDefault);

document.getElementById("newPw")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") addWeakPw();
});

renderWeakList();
check();

document.getElementById("pw")?.addEventListener("input",check);
const DEBUG = true;
if (DEBUG) {
console.log(analyzePassword("aaaaaaa"));
console.log(analyzePassword("Password123!"));
console.log(analyzePassword("qwer1234"));
console.log(analyzePassword("correct horse battery staple"));
console.log(analyzePassword(""));
}