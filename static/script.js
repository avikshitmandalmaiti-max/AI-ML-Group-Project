const $ = (s) => document.querySelector(s);
const API_URL = "/predict";

const leafInput = $("#leafInput");
const dropZone = $("#dropZone");
const uploadPlaceholder = $("#uploadPlaceholder");
const previewWrap = $("#previewWrap");
const leafPreview = $("#leafPreview");
const analyzeBtn = $("#analyzeBtn");
const resultEmpty = $("#resultEmpty");
const resultContent = $("#resultContent");
const toast = $("#toast");

let selectedFile = null;
let selectedImageUrl = null;
let toastTimer = null;

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}

// Live result container, created once and placed inside the result panel
const live = document.createElement("div");
live.id = "liveResult";
live.className = "hidden";
resultContent.appendChild(live);

function showLive(show) {
  [...resultContent.children].forEach((c) => {
    if (c !== live) c.classList.toggle("hidden", show);
  });
  live.classList.toggle("hidden", !show);
}

function pretty(label) {
  const [crop, cond] = label.split("__");
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  return { crop: cap(crop), disease: cond.split("_").map(cap).join(" ") };
}

const pct = (p) => (p >= 0.99 ? "Over 99%" : Math.round(p * 100) + "%");
const ADVICE = {
  potato__early_blight: [
    "Remove and destroy the badly spotted lower leaves.",
    "Avoid wetting the leaves when watering; water at the base.",
    "Rotate crops and do not plant potato or tomato in the same plot next season.",
    "Keep plants well fed and watered, since stressed plants are hit harder.",
    "Ask a local extension officer before using any fungicide."
  ],
  potato__late_blight: [
    "Act quickly. This disease spreads fast in cool, wet weather.",
    "Remove infected plants and destroy them. Do not compost them.",
    "Do not store tubers from infected plants.",
    "Use certified, disease-free seed next season.",
    "Contact your local extension officer promptly about protective sprays."
  ],
  potato__healthy: [
    "No disease signs detected in this photo.",
    "Keep checking both sides of the leaves every week.",
    "Water at the base and avoid crowding the plants."
  ],
  tomato__early_blight: [
    "Remove and destroy the spotted lower leaves.",
    "Stake or prune plants so air flows around them.",
    "Mulch the soil to stop spores splashing onto leaves.",
    "Avoid overhead watering and rotate crops each season.",
    "Ask a local extension officer before using any fungicide."
  ],
  tomato__late_blight: [
    "Act quickly. This disease spreads fast in cool, wet weather.",
    "Remove infected plants and destroy them. Do not compost them.",
    "Avoid working in the field when the plants are wet.",
    "Contact your local extension officer promptly about protective sprays."
  ],
  tomato__leaf_mold: [
    "Improve airflow by pruning and spacing plants.",
    "Reduce humidity; avoid wetting the leaves.",
    "Remove and destroy the affected leaves.",
    "Ask a local extension officer if it keeps spreading."
  ],
  tomato__healthy: [
    "No disease signs detected in this photo.",
    "Keep checking both sides of the leaves every week.",
    "Water at the base and keep good airflow between plants."
  ],
  rice__blast: [
    "Avoid applying too much nitrogen fertiliser.",
    "Remove and destroy infected straw and stubble after harvest.",
    "Use resistant varieties and clean seed next season.",
    "Contact your local extension officer about timely fungicide use."
  ],
  rice__brown_spot: [
    "Keep the crop well fed and watered; weak, stressed plants get it more.",
    "Use clean, healthy seed.",
    "Remove infected crop residue after harvest.",
    "Ask a local extension officer if the spots are spreading."
  ],
  rice__scald: [
    "Avoid too much nitrogen fertiliser and overly dense planting.",
    "Use clean, healthy seed.",
    "Remove infected crop residue after harvest.",
    "Ask a local extension officer if it keeps spreading."
  ],
  rice__hispa: [
    "Hispa is damage from an insect, not a fungus. Look for small beetles or grubs on the leaves.",
    "Remove weeds around the field, since they shelter the insects.",
    "Clip off and destroy badly damaged leaf tips in small plots.",
    "Ask a local extension officer about control before using any insecticide."
  ],
  rice__healthy: [
    "No disease signs detected in this photo.",
    "Keep checking leaves regularly, especially after heavy rain.",
    "Hispa damage can look like healthy leaf in photos, so inspect the field closely."
  ]
};

const UNCERTAIN_STEPS = [
  "Retake the photo in good light, with one leaf filling most of the frame.",
  "Check both sides of the leaf and nearby plants for spots, mould or insects.",
  "Show the plant to a local agricultural extension officer if symptoms continue."
];
const advEls = {
  kicker: $("#advisoryKicker"),
  title: $("#advisoryTitle"),
  intro: $("#advisoryIntro"),
  steps: $("#advisorySteps")
};
const advDefault = {
  kicker: advEls.kicker.textContent,
  title: advEls.title.textContent,
  intro: advEls.intro.textContent,
  steps: advEls.steps.innerHTML
};
function showAdvisory(label, uncertain) {
  const p = pretty(label);
  const healthy = label.endsWith("__healthy");
  const list = uncertain ? UNCERTAIN_STEPS : (ADVICE[label] || UNCERTAIN_STEPS);

  advEls.kicker.textContent = uncertain ? "RESULT UNCLEAR" : "BASED ON YOUR LAST SCAN";
  advEls.title.textContent = uncertain
    ? "Check the leaf carefully"
    : healthy ? `${p.crop} leaf looks healthy` : `Steps for ${p.crop} ${p.disease}`;
  advEls.intro.textContent = uncertain
    ? "The model was not sure about this photo, so here are general steps instead of disease-specific advice."
    : "These are general steps for the predicted condition. Confirm with a local agricultural expert before treating.";
  advEls.steps.innerHTML = list.map((s, i) =>
    `<div class="advice-step"><span class="step-check">${String(i + 1).padStart(2, "0")}</span>
     <div><p style="margin:0;font-size:11px;color:#5d6a5d;line-height:1.7">${s}</p></div></div>`
  ).join("");
}

function restoreAdvisory() {
  advEls.kicker.textContent = advDefault.kicker;
  advEls.title.textContent = advDefault.title;
  advEls.intro.textContent = advDefault.intro;
  advEls.steps.innerHTML = advDefault.steps;
}
function resetAll() {
  if (selectedImageUrl) URL.revokeObjectURL(selectedImageUrl);
  selectedFile = null;
  selectedImageUrl = null;
  leafInput.value = "";
  leafPreview.removeAttribute("src");
  uploadPlaceholder.classList.remove("hidden");
  previewWrap.classList.add("hidden");
  analyzeBtn.disabled = true;
  live.innerHTML = "";
  showLive(false);
  resultContent.classList.add("hidden");
  resultEmpty.classList.remove("hidden");
  resultContent.classList.add("hidden");
  resultEmpty.classList.remove("hidden");
  restoreAdvisory();
}

function loadImage(file) {
  if (!file) return;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showToast("Please choose a JPG, PNG, or WEBP image.");
    return;
  }
  if (file.size > 8 * 1024 * 1024) {
    showToast("That image is larger than 8 MB.");
    return;
  }
  selectedFile = file;
  if (selectedImageUrl) URL.revokeObjectURL(selectedImageUrl);
  selectedImageUrl = URL.createObjectURL(file);
  leafPreview.src = selectedImageUrl;
  uploadPlaceholder.classList.add("hidden");
  previewWrap.classList.remove("hidden");
  analyzeBtn.disabled = false;
  analyzeBtn.innerHTML = "Detect Disease →";
  showToast("Image loaded. Click Detect Disease.");
}

leafInput.addEventListener("change", (e) => loadImage(e.target.files[0]));
["dragenter", "dragover"].forEach((ev) =>
  dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.add("dragover"); }));
["dragleave", "drop"].forEach((ev) =>
  dropZone.addEventListener(ev, (e) => { e.preventDefault(); dropZone.classList.remove("dragover"); }));
dropZone.addEventListener("drop", (e) => loadImage(e.dataTransfer.files[0]));

function renderResult(data, chosenCrop) {
  const top = data.top3[0];
  const p = pretty(top.label);
  const uncertain = data.status.startsWith("uncertain");
  const warnColor = uncertain ? "#fff7e8" : "#eef5ea";
  const warnBorder = uncertain ? "#f0e2c7" : "#d5e5cc";

  let cropWarn = "";
  if (chosenCrop && !["rice", "potato", "tomato"].includes(chosenCrop)) {
    cropWarn = `<p class="result-disclaimer">You selected "${chosenCrop}", but this model supports only rice, potato and tomato. Treat this result with caution.</p>`;
  } else if (chosenCrop && chosenCrop !== p.crop.toLowerCase()) {
    cropWarn = `<p class="result-disclaimer">Note: you selected ${chosenCrop}, but the model thinks this looks like ${p.crop.toLowerCase()}.</p>`;
  }

  const rows = data.top3.map((r) => {
    const q = pretty(r.label);
    return `<li>${q.crop} — ${q.disease}: <strong>${pct(r.probability)}</strong></li>`;
  }).join("");

  live.innerHTML = `
    <div class="result-header">
      <div><span class="panel-kicker">MODEL OUTPUT</span><h3>Screening result</h3></div>
      <span class="outline-tag">NOT A DIAGNOSIS</span>
    </div>
    <div class="result-status" style="background:${warnColor};border-color:${warnBorder}">
      <div class="status-icon">${uncertain ? "!" : "✓"}</div>
      <div><strong>${uncertain ? "Uncertain result" : "Confident result"}</strong>
      <p>${uncertain ? data.status.replace("uncertain: ", "") : "The model is confident about this prediction."}</p></div>
    </div>
    <div class="result-disease">
      <span class="result-label">PREDICTED CONDITION</span>
      <h2>${p.disease}</h2>
      <p>Crop: ${p.crop}</p>
    </div>
    <div class="confidence-row"><span>Model confidence</span><strong style="color:#4d6a45">${pct(top.probability)}</strong></div>
    <div class="confidence-track"><span style="width:${Math.round(top.probability * 100)}%"></span></div>
    <p class="result-label" style="margin-top:18px">TOP 3 PREDICTIONS</p>
    <ul style="margin:8px 0 0;padding-left:18px;font-size:11px;color:#5d6a5d;line-height:1.9">${rows}</ul>
    <p class="result-label" style="margin-top:18px">WHAT INFLUENCED THE PREDICTION</p>
    <img src="${data.heatmap}" alt="Heatmap" style="width:100%;border-radius:9px;margin-top:8px">
    <p class="result-disclaimer">Red areas show what influenced the prediction.</p>
    ${cropWarn}
    <div class="result-actions">
          <a href="#advisory" class="button button-primary">View guidance ↓</a>
      <button class="button button-quiet" id="liveReset" type="button">Start over</button>
    </div>
    <p class="result-disclaimer">Supported crops: rice, potato, tomato. Do not choose pesticides from this output alone.</p>`;
      showAdvisory(top.label, uncertain);
  $("#liveReset").addEventListener("click", resetAll);
  resultEmpty.classList.add("hidden");
  resultContent.classList.remove("hidden");
  showLive(true);
}

analyzeBtn.addEventListener("click", async () => {
  if (!selectedFile) return showToast("Upload a leaf image first.");
  const sel = $("#cropType");
  const chosenCrop = sel ? sel.options[sel.selectedIndex].text.trim().toLowerCase() : "";

  analyzeBtn.disabled = true;
  analyzeBtn.innerHTML = "Analyzing...";
  const body = new FormData();
  body.append("file", selectedFile);

  try {
    const res = await fetch(API_URL, { method: "POST", body });
    if (!res.ok) throw new Error("API error " + res.status);
    const data = await res.json();
    renderResult(data, chosenCrop);
    $("#resultPanel")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    console.error(err);
    showToast("Could not reach the server, please try again");
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.innerHTML = "Detect Disease →";
  }
});

$("#resetBtn")?.addEventListener("click", resetAll);



// Navigation
const navLinks = [...document.querySelectorAll(".nav-link")];
const sectionNames = { overview: "Overview", scanner: "Leaf scanner", advisory: "Treatment advisory" };
const obs = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (en.isIntersecting) {
      const id = en.target.id;
      $("#currentSection").textContent = sectionNames[id] || "Overview";
      navLinks.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === `#${id}`));
    }
  });
}, { rootMargin: "-25% 0px -60% 0px" });
document.querySelectorAll(".page-section[id]").forEach((s) => obs.observe(s));

$("#menuToggle").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
navLinks.forEach((l) => l.addEventListener("click", () => $("#sidebar").classList.remove("open")));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("#sidebar").classList.remove("open"); });