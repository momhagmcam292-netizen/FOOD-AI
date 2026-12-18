const photo = document.getElementById("photo");
const preview = document.getElementById("preview");
const analyze = document.getElementById("analyze");
const statusEl = document.getElementById("status");
let currentResult = null;

photo.addEventListener("change", () => {
  const file = photo.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) { statusEl.textContent = "من فضلك اختار صورة."; return; }
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  analyze.disabled = false;
  statusEl.textContent = `تم اختيار الصورة: ${file.name}`;
});

analyze.addEventListener("click", async () => {
  const file = photo.files?.[0];
  if (!file) return;
  analyze.disabled = true;
  analyze.textContent = "جاري تحليل الوجبة...";
  statusEl.textContent = "الذكاء الاصطناعي بيحلل الصورة، استنى شوية.";
  try {
    const data = new FormData();
    data.append("photo", file);
    const response = await fetch("/api/analyze", { method: "POST", body: data });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "فشل التحليل");
    currentResult = result;
    showResult(result);
    statusEl.textContent = "تم التحليل. راجع التقديرات لأنها تقريبية.";
  } catch (e) {
    statusEl.textContent = e.message || "حصل خطأ. حاول تاني.";
  } finally {
    analyze.disabled = false;
    analyze.textContent = "حلّل الوجبة ✨";
  }
});

function num(v) { return Number.isFinite(Number(v)) ? Number(v) : 0; }
function showResult(r) {
  document.getElementById("result").hidden = false;
  document.getElementById("mealName").textContent = r.meal_name || "وجبتك";
  document.getElementById("confidence").textContent = `الثقة: ${r.confidence || "غير محددة"}`;
  document.getElementById("calories").textContent = Math.round(num(r.totals?.calories));
  document.getElementById("protein").textContent = `${num(r.totals?.protein_g).toFixed(1)}g`;
  document.getElementById("carbs").textContent = `${num(r.totals?.carbs_g).toFixed(1)}g`;
  document.getElementById("fat").textContent = `${num(r.totals?.fat_g).toFixed(1)}g`;
  const items = document.getElementById("items");
  items.replaceChildren();
  (r.items || []).forEach(item => {
    const row = document.createElement("div"); row.className = "food-item";
    const name = document.createElement("strong"); name.textContent = item.name || "صنف";
    const details = document.createElement("small");
    details.textContent = `${num(item.estimated_grams)} جم · ${Math.round(num(item.calories))} سعر · بروتين ${num(item.protein_g)} جم`;
    row.append(name, details); items.append(row);
  });
  document.getElementById("notes").textContent = r.notes || "التقديرات تقريبية.";
  document.getElementById("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("save").addEventListener("click", () => {
  if (!currentResult) return;
  const history = JSON.parse(localStorage.getItem("mimoMeals") || "[]");
  history.unshift({ ...currentResult, savedAt: new Date().toLocaleString("ar-EG") });
  localStorage.setItem("mimoMeals", JSON.stringify(history.slice(0, 30)));
  renderHistory();
  statusEl.textContent = "اتحفظت الوجبة في سجل الجهاز.";
});
document.getElementById("clearHistory").addEventListener("click", () => {
  if (confirm("تمسح سجل الوجبات من الجهاز؟")) { localStorage.removeItem("mimoMeals"); renderHistory(); }
});
function renderHistory() {
  const root = document.getElementById("historyList");
  const history = JSON.parse(localStorage.getItem("mimoMeals") || "[]");
  root.replaceChildren();
  if (!history.length) { const p = document.createElement("p"); p.className = "empty"; p.textContent = "لسه مفيش وجبات محفوظة."; root.append(p); return; }
  history.forEach(item => {
    const row = document.createElement("div"); row.className = "history-item";
    const name = document.createElement("span"); name.textContent = `${item.meal_name || "وجبة"} · ${item.savedAt}`;
    const calories = document.createElement("b"); calories.textContent = `${Math.round(num(item.totals?.calories))} سعر`;
    row.append(name, calories); root.append(row);
  });
}
renderHistory();

if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(()=>{}));