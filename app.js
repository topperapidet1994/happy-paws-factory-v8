const CATEGORIES_10 = [
  "01_Animals",
  "02_Food_and_Drinks",
  "03_Nature_and_Weather",
  "04_School_and_Stationery",
  "05_Vehicles_and_Transport",
  "06_Toys_and_Games",
  "07_Characters_and_Kids",
  "08_Shapes_and_Numbers",
  "09_Holidays_and_Seasons",
  "10_Home_and_Objects"
];

const DEFAULT_CURRICULUM = {
  "Grade_1": {
    gradeLabel: "Grade 1 (ประถมศึกษาปีที่ 1)",
    subjects: {
      "Mathematics": [
        { code: "1.MD.A.1", title: "Compare Length, Height & Size Logic", visualMode: "logic_master" },
        { code: "1.OA.A.1", title: "Count, Compare & Word Problems", visualMode: "counting_master" }
      ]
    }
  },
  "Pre_K": {
    gradeLabel: "Pre-K / Kindergarten (ปฐมวัย)",
    subjects: {
      "Early Math": [
        { code: "PK.CNT.10", title: "Count Objects, Patterns & Sorting", visualMode: "logic_master" }
      ]
    }
  }
};

let curriculumData = DEFAULT_CURRICULUM;
let generatedPages = [];
let renderedSheetDataUrls = [];
let renderedAnswerDataUrls = [];
let currentParams = null;
let driveClipartMap = {};
let selectedGalleryCat = "ALL";
let showcaseThumbnails = [];
let clipartMode = "fixed_category";
let pageAuditFindings = [];
const loadedImgCache = {};
const bwImgCache = {};
CATEGORIES_10.forEach(c => { driveClipartMap[c] = []; });

function getSessionApiKey_() {
  const inp = document.getElementById("geminiApiKeyInput");
  const fromInput = inp && inp.value ? inp.value.trim() : "";
  if (fromInput) return fromInput;
  try {
    return (sessionStorage.getItem("HP_GEMINI_KEY") || "").trim();
  } catch (e) {
    return "";
  }
}

function saveSessionApiKey() {
  const inp = document.getElementById("geminiApiKeyInput");
  const st = document.getElementById("apiKeyStatusText");
  const val = inp ? inp.value.trim() : "";
  try {
    if (val) sessionStorage.setItem("HP_GEMINI_KEY", val);
  } catch (e) {}
  if (st) {
    st.textContent = val
      ? "สถานะคีย์: บันทึกไว้ในเซสชันเบราว์เซอร์เครื่องนี้แล้ว (ไม่ได้ถูกส่งขึ้น GitHub)"
      : "สถานะคีย์: ยังไม่ได้กรอกคีย์ (ทำงานด้วยโหมดสร้างชุดอัตโนมัติในเครื่อง)";
  }
}

function clearSessionApiKey() {
  const inp = document.getElementById("geminiApiKeyInput");
  const st = document.getElementById("apiKeyStatusText");
  if (inp) inp.value = "";
  try { sessionStorage.removeItem("HP_GEMINI_KEY"); } catch (e) {}
  if (st) st.textContent = "สถานะคีย์: ล้างคีย์ออกจากเซสชันเรียบร้อยแล้ว";
}

async function callGeminiJson_(promptText) {
  const apiKey = getSessionApiKey_();
  if (!apiKey) return null;
  const model = (document.getElementById("geminiModelSelect") && document.getElementById("geminiModelSelect").value) || "gemini-2.5-flash";
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.5,
        responseMimeType: "application/json"
      }
    })
  });
  if (!resp.ok) throw new Error("Gemini API HTTP " + resp.status);
  const data = await resp.json();
  const txt = (((data.candidates || [])[0] || {}).content || {}).parts?.[0]?.text || "";
  return JSON.parse(txt);
}

function buildSmartVarietyPageLocal_(pageNum, totalPages, params, prevTitles) {
  const cat = params.fixedClipartCategory || "01_Animals";
  const pool = driveClipartMap[cat] || [];
  const sampleNames = pool.map(p => cleanEnglish((p.cuteLabel || p.fileName || "").split(/\s+/)[0])).filter(Boolean);
  const items = sampleNames.length >= 4
    ? sampleNames
    : ["lion", "bear", "giraffe", "monkey", "zebra", "elephant", "fox", "hippo"];

  const pick = (offset) => items[(pageNum + offset) % items.length];
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
  const layoutStyle = VARIETY_LAYOUT_ROTATION[(pageNum - 1) % VARIETY_LAYOUT_ROTATION.length];

  const a = pick(0), b = pick(1), c = pick(2), d = pick(3);
  const cA = cap(a), cB = cap(b), cC = cap(c), cD = cap(d);

  if (layoutStyle === "counting_board") {
    return {
      pageNumber: pageNum,
      clipartCategory: cat,
      activityType: "counting",
      layoutStyle: "counting_board",
      pageTitle: "Group Counting & Number Writing #" + pageNum,
      directions: "Count each animal group carefully, write the number in the box, and circle it.",
      clues: [
        "Count each group separately from left to right.",
        "Write the exact number inside each Write # box."
      ],
      choices: [
        { optionLetter: "A", label: cA, objectKeyword: a, repeatCount: 3 },
        { optionLetter: "B", label: cB, objectKeyword: b, repeatCount: 5 },
        { optionLetter: "C", label: cC, objectKeyword: c, repeatCount: 2 },
        { optionLetter: "D", label: cD, objectKeyword: d, repeatCount: 4 }
      ],
      followUpQuestion: "How many " + b + "s are in Group B? Count and write:",
      correctAnswer: "A: 3, B: 5, C: 2, D: 4 (Group B = 5)",
      answerExplanation: "Group A shows 3 " + a + "s, Group B shows 5 " + b + "s, Group C shows 2 " + c + "s, and Group D shows 4 " + d + "s."
    };
  }

  if (layoutStyle === "length_scale_bars") {
    return {
      pageNumber: pageNum,
      clipartCategory: cat,
      activityType: "length_comparison",
      layoutStyle: "length_scale_bars",
      pageTitle: "Unit Length Comparison Strip #" + pageNum,
      directions: "Count the shaded unit blocks for each item and answer the comparison question below.",
      clues: [],
      choices: [
        { optionLetter: "A", label: cA, objectKeyword: a, repeatCount: 7 },
        { optionLetter: "B", label: cB, objectKeyword: b, repeatCount: 4 },
        { optionLetter: "C", label: cC, objectKeyword: c, repeatCount: 9 }
      ],
      followUpQuestion: "Which item has the greatest length (9 units)? Write its letter:",
      correctAnswer: "Choice C (" + cC + " = 9 units)",
      answerExplanation: cA + " has 7 units, " + cB + " has 4 units, and " + cC + " has 9 units, making Choice C the longest."
    };
  }

  if (layoutStyle === "true_false_table") {
    return {
      pageNumber: pageNum,
      clipartCategory: cat,
      activityType: "true_false",
      layoutStyle: "true_false_table",
      pageTitle: "True or False Size & Count Check #" + pageNum,
      directions: "Read each statement carefully and box TRUE or FALSE.",
      clues: [
        "Statement 1: Group A has fewer items than a 10-block bar.",
        "Statement 2: " + cB + " has more than 20 units.",
        "Statement 3: Each statement is checked against the clues."
      ],
      choices: [
        { optionLetter: "A", label: cA, objectKeyword: a, repeatCount: 1 },
        { optionLetter: "B", label: cB, objectKeyword: b, repeatCount: 1 },
        { optionLetter: "C", label: cC, objectKeyword: c, repeatCount: 1 }
      ],
      followUpQuestion: "How many statements in the table are TRUE?",
      correctAnswer: "1 statement is TRUE (Statement 1: TRUE, Statement 2: FALSE, Statement 3: TRUE)",
      answerExplanation: "Statement 1 is True, Statement 2 is False because 20 units exceeds the scale, and Statement 3 is True."
    };
  }

  if (layoutStyle === "story_focus_card") {
    return {
      pageNumber: pageNum,
      clipartCategory: cat,
      activityType: "reading_comprehension",
      layoutStyle: "story_focus_card",
      pageTitle: "Short Story & Comparison #" + pageNum,
      directions: "Read the short clues in the top box and choose the matching item below.",
      clues: [
        cA + " walked past the tall trees.",
        cB + " stayed right beside " + cA + ".",
        cC + " is the featured match in Clue 3."
      ],
      choices: [
        { optionLetter: "A", label: cA, objectKeyword: a, repeatCount: 1 },
        { optionLetter: "B", label: cB, objectKeyword: b, repeatCount: 1 },
        { optionLetter: "C", label: cC, objectKeyword: c, repeatCount: 1 }
      ],
      followUpQuestion: "How many choices are shown below the story? Write:",
      correctAnswer: "Choice C (" + cC + ") · 3 choices shown",
      answerExplanation: "Clue 3 points directly to Choice C (" + cC + "), and there are 3 option cards below the story."
    };
  }

  return {
    pageNumber: pageNum,
    clipartCategory: cat,
    activityType: "pattern_logic",
    layoutStyle: layoutStyle,
    pageTitle: "Pattern & Visual Reasoning #" + pageNum,
    directions: "Study the clues and choose the option that fits best.",
    clues: [
      "Clue 1: Compare " + cA + ", " + cB + ", and " + cC + ".",
      "Clue 2: Choice B (" + cB + ") matches the target rule."
    ],
    choices: [
      { optionLetter: "A", label: cA, objectKeyword: a, repeatCount: 1 },
      { optionLetter: "B", label: cB, objectKeyword: b, repeatCount: 1 },
      { optionLetter: "C", label: cC, objectKeyword: c, repeatCount: 1 },
      { optionLetter: "D", label: cD, objectKeyword: d, repeatCount: 1 }
    ],
    followUpQuestion: "How many choices are listed on this page?",
    correctAnswer: "Choice B (" + cB + ") · 4 choices",
    answerExplanation: "Choice B (" + cB + ") satisfies Clue 2, and there are 4 choices (A–D) displayed."
  };
}

async function generateBatchPagesHybrid_(batchParams) {
  const startPage = Number(batchParams.startPage || 1);
  const batchCount = Number(batchParams.batchCount || 5);
  const totalPages = Number(batchParams.totalPages || 20);
  const chosenCat = batchParams.fixedClipartCategory || "01_Animals";
  const poolNames = (driveClipartMap[chosenCat] || []).map(p => p.cuteLabel).filter(Boolean);

  if (getSessionApiKey_()) {
    try {
      const prompt = [
        "Generate " + batchCount + " JSON worksheet page objects starting at pageNumber " + startPage + " of " + totalPages + ".",
        "Grade: " + batchParams.grade + ", Topic: " + batchParams.standardTitle + ", Difficulty: " + batchParams.difficulty + ".",
        "Category: " + chosenCat + ". ONLY use item names from this list if non-empty: " + JSON.stringify(poolNames) + ".",
        "Assign varied layoutStyle values from: " + JSON.stringify(VARIETY_LAYOUT_ROTATION) + " so consecutive pages do NOT repeat the same layout.",
        "Return JSON: {\"pages\": [{\"pageNumber\":1,\"activityType\":\"counting\",\"layoutStyle\":\"counting_board\",\"pageTitle\":\"...\",\"directions\":\"...\",\"clues\":[\"...\"],\"choices\":[{\"optionLetter\":\"A\",\"label\":\"...\",\"objectKeyword\":\"...\",\"repeatCount\":3}],\"followUpQuestion\":\"How many ...?\",\"correctAnswer\":\"...\",\"answerExplanation\":\"...\"}]}"
      ].join("\n");
      const aiObj = await callGeminiJson_(prompt);
      if (aiObj && Array.isArray(aiObj.pages) && aiObj.pages.length > 0) {
        return aiObj.pages.map((p, i) => Object.assign({}, p, {
          pageNumber: startPage + i,
          clipartCategory: chosenCat
        }));
      }
    } catch (e) {}
  }

  const out = [];
  for (let i = 0; i < batchCount; i++) {
    out.push(buildSmartVarietyPageLocal_(startPage + i, totalPages, batchParams, batchParams.previousTitles || []));
  }
  return out;
}

function applyUiAndWorksheetSettings_() {
  const prof = getActiveWorksheetFontProfile_();
  const themeVal = (document.getElementById("themeSelector") && document.getElementById("themeSelector").value) || "bw_ink_saver";
  document.documentElement.style.setProperty("--ws-font", prof.wsFamily);
  document.documentElement.style.setProperty("--ws-letter-spacing", prof.letterSpacing);
  document.body.className = "ui-theme-" + themeVal;
}

async function applyAppearanceAndRender() {
  applyUiAndWorksheetSettings_();
  if (document.fonts && document.fonts.ready) {
    try { await document.fonts.ready; } catch (e) {}
  }
  if (generatedPages.length > 0) {
    await reRenderAllSheets();
  }
}

function ensureJsPdfLoaded_() {
  return Promise.resolve(Boolean(window.jspdf && typeof window.jspdf.jsPDF === "function"));
}

function ensureJsZipLoaded_() {
  return Promise.resolve(typeof window.JSZip === "function");
}

function buildDirectUsLetterPdfBlob_(jpegDataUrls) {
  const pageW = 612;
  const pageH = 792;
  const objects = [];
  const addObj = (body) => {
    const id = objects.length + 1;
    objects.push({ id: id, body: body });
    return id;
  };

  const catalogId = addObj("");
  const pagesId = addObj("");
  const pageObjIds = [];

  jpegDataUrls.forEach((dataUrl) => {
    const b64 = String(dataUrl || "").split(",")[1] || "";
    const binStr = atob(b64);
    const len = binStr.length;
    const imgBytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) imgBytes[i] = binStr.charCodeAt(i);

    const imgId = addObj({
      dict: "<< /Type /XObject /Subtype /Image /Width 1275 /Height 1650 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + len + " >>",
      streamBytes: imgBytes
    });

    const contentStr = "q " + pageW + " 0 0 " + pageH + " 0 0 cm /Im0 Do Q";
    const contentId = addObj({
      dict: "<< /Length " + contentStr.length + " >>",
      streamAscii: contentStr
    });

    const pId = addObj("<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 " + pageW + " " + pageH + "] /Resources << /XObject << /Im0 " + imgId + " 0 R >> >> /Contents " + contentId + " 0 R >>");
    pageObjIds.push(pId);
  });

  objects[catalogId - 1].body = "<< /Type /Catalog /Pages " + pagesId + " 0 R >>";
  objects[pagesId - 1].body = "<< /Type /Pages /Kids [" + pageObjIds.map(id => id + " 0 R").join(" ") + "] /Count " + pageObjIds.length + " >>";

  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const pushAscii = (str) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushBytes = (bytes) => {
    chunks.push(bytes);
    offset += bytes.length;
  };

  pushAscii("%PDF-1.3\n");
  const offsets = [0];
  objects.forEach((obj) => {
    offsets.push(offset);
    if (typeof obj.body === "string") {
      pushAscii(obj.id + " 0 obj\n" + obj.body + "\nendobj\n");
    } else {
      pushAscii(obj.id + " 0 obj\n" + obj.body.dict + "\nstream\n");
      if (obj.body.streamBytes) pushBytes(obj.body.streamBytes);
      else if (obj.body.streamAscii) pushAscii(obj.body.streamAscii);
      pushAscii("\nendstream\nendobj\n");
    }
  });

  const xrefPos = offset;
  pushAscii("xref\n0 " + (objects.length + 1) + "\n");
  pushAscii("0000000000 65535 f \n");
  for (let i = 1; i <= objects.length; i++) {
    pushAscii(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
  }
  pushAscii("trailer\n<< /Size " + (objects.length + 1) + " /Root " + catalogId + " 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF");

  return new Blob(chunks, { type: "application/pdf" });
}

function triggerFileDownload_(blobOrDataUrl, fileName) {
  const a = document.createElement("a");
  let revokeUrl = "";
  if (blobOrDataUrl instanceof Blob) {
    revokeUrl = URL.createObjectURL(blobOrDataUrl);
    a.href = revokeUrl;
  } else {
    a.href = blobOrDataUrl;
  }
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    if (revokeUrl) URL.revokeObjectURL(revokeUrl);
  }, 45000);
}

window.onload = function () {
  applyUiAndWorksheetSettings_();
  saveSessionApiKey();
  initCategoryDropdowns();
  renderCategoryChips();
  renderClipartGallery();

  const gradeSel = document.getElementById("grade");
  gradeSel.innerHTML = "";
  Object.keys(curriculumData).forEach(k => {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = curriculumData[k].gradeLabel;
    gradeSel.appendChild(opt);
  });
  updateSubjects();
};

function initCategoryDropdowns() {
  const wsSel = document.getElementById("worksheetCategorySelect");
  const upSel = document.getElementById("uploadCategoryChoice");
  wsSel.innerHTML = "";
  upSel.innerHTML = "";
  CATEGORIES_10.forEach(cat => {
    const o1 = document.createElement("option");
    o1.value = cat;
    o1.textContent = cat;
    wsSel.appendChild(o1);

    const o2 = document.createElement("option");
    o2.value = cat;
    o2.textContent = cat;
    upSel.appendChild(o2);
  });
}

function setClipartMode(mode) {
  clipartMode = mode;
  document.getElementById("modeBtnFixed").classList.toggle("active", mode === "fixed_category");
  document.getElementById("modeBtnAi").classList.toggle("active", mode === "ai_auto");
  document.getElementById("modeBtnMix").classList.toggle("active", mode === "mix_available");
  if (generatedPages.length > 0) applyAppearanceAndRender();
}

function syncSelectedCategoryFromUpload(cat) {
  document.getElementById("worksheetCategorySelect").value = cat;
}

function switchTab(tabName) {
  document.getElementById("tabBuilder").classList.toggle("active", tabName === "builder");
  document.getElementById("tabClipart").classList.toggle("active", tabName === "clipart");
  document.getElementById("tabTptStudio").classList.toggle("active", tabName === "tptStudio");
  document.getElementById("panelBuilder").classList.toggle("hidden", tabName !== "builder");
  document.getElementById("panelClipart").classList.toggle("hidden", tabName !== "clipart");
  document.getElementById("panelTptStudio").classList.toggle("hidden", tabName !== "tptStudio");
}

function updateSubjects() {
  const g = document.getElementById("grade").value;
  const s = document.getElementById("subject");
  s.innerHTML = "";
  Object.keys(curriculumData[g] && curriculumData[g].subjects ? curriculumData[g].subjects : {}).forEach(sub => {
    const opt = document.createElement("option");
    opt.value = sub;
    opt.textContent = sub;
    s.appendChild(opt);
  });
  updateStandards();
}

function updateStandards() {
  const g = document.getElementById("grade").value;
  const s = document.getElementById("subject").value;
  const st = document.getElementById("standard");
  st.innerHTML = "";
  const list = curriculumData[g] && curriculumData[g].subjects && curriculumData[g].subjects[s] ? curriculumData[g].subjects[s] : [];
  list.forEach((item, idx) => {
    const opt = document.createElement("option");
    opt.value = idx;
    opt.textContent = item.code + " — " + item.title;
    st.appendChild(opt);
  });
}

function cleanEnglish(str) {
  return String(str || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[^\x20-\x7E\n]/g, "")
    .replace(/\bslots\b/gi, "sloths")
    .replace(/\bslot\b/gi, "sloth")
    .replace(/\blama\b/gi, "llama")
    .replace(/\billama\b/gi, "llama")
    .replace(/\s+item\b/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolvePageCategory(pg, pageIdx) {
  const chosenCat = (document.getElementById("worksheetCategorySelect") && document.getElementById("worksheetCategorySelect").value) || "01_Animals";
  if (clipartMode === "fixed_category" || clipartMode === "mix_available") return chosenCat;
  return (pg && pg.clipartCategory) || chosenCat;
}

function normalizeTokens_(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(w => w.length >= 2);
}

function singularize_(word) {
  if (word.endsWith("ies") && word.length > 4) return word.slice(0, -3) + "y";
  if (word.endsWith("es") && word.length > 3) return word.slice(0, -2);
  if (word.endsWith("s") && word.length > 3) return word.slice(0, -1);
  return word;
}

function getDrivePoolForCategory_(category) {
  const chosenCat = (document.getElementById("worksheetCategorySelect") && document.getElementById("worksheetCategorySelect").value) || category || "01_Animals";
  const targetCat = (clipartMode === "fixed_category" || clipartMode === "mix_available") ? chosenCat : (category || chosenCat);
  return driveClipartMap[targetCat] || [];
}

function pickDriveClipartStrict_(category, hintText, fallbackIndex) {
  const pool = getDrivePoolForCategory_(category);
  if (!pool.length) return null;

  const hintTokens = normalizeTokens_(hintText).map(singularize_).filter(Boolean);
  if (hintTokens.length) {
    let bestItem = null;
    let bestScore = 0;

    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      const nameTokens = normalizeTokens_(item.cuteLabel + " " + item.fileName).map(singularize_);
      let score = 0;
      for (let t = 0; t < hintTokens.length; t++) {
        const ht = hintTokens[t];
        if (nameTokens.indexOf(ht) !== -1) {
          score += 30;
        } else if (nameTokens.some(nt => nt.length >= 3 && (nt.indexOf(ht) !== -1 || ht.indexOf(nt) !== -1))) {
          score += 12;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }
    if (bestScore >= 12) return bestItem;
  }

  if (typeof fallbackIndex === "number" && fallbackIndex >= 0) {
    return pool[fallbackIndex % pool.length];
  }
  return pool[0];
}

function makePrinterFriendlyBwImage_(img) {
  if (!img) return null;
  const key = img.src;
  if (bwImgCache[key]) return bwImgCache[key];

  const c = document.createElement("canvas");
  const w = img.naturalWidth || img.width || 160;
  const h = img.naturalHeight || img.height || 160;
  c.width = w;
  c.height = h;
  const cx = c.getContext("2d");
  cx.fillStyle = "#FFFFFF";
  cx.fillRect(0, 0, w, h);
  cx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = cx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let outVal;
      if (lum < 85) outVal = 20;
      else if (lum > 235) outVal = 255;
      else outVal = Math.min(255, Math.round(165 + ((lum - 85) / 150) * 85));
      d[i] = outVal;
      d[i + 1] = outVal;
      d[i + 2] = outVal;
      d[i + 3] = 255;
    }
    cx.putImageData(imgData, 0, 0);
  } catch (e) {}

  bwImgCache[key] = c;
  return c;
}

function loadImageCached_(src) {
  if (!src) return Promise.resolve(null);
  if (loadedImgCache[src]) return Promise.resolve(loadedImgCache[src]);
  return new Promise((resolve) => {
    const im = new Image();
    im.onload = () => {
      loadedImgCache[src] = im;
      resolve(im);
    };
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

async function getReadyGraphicForKeyword_(category, keyword, isPrinterBw, fallbackIndex) {
  const match = pickDriveClipartStrict_(category, keyword, fallbackIndex);
  if (match && match.dataUrl) {
    const rawImg = await loadImageCached_(match.dataUrl);
    if (rawImg) {
      return isPrinterBw ? makePrinterFriendlyBwImage_(rawImg) : rawImg;
    }
  }
  return null;
}

function runFullQualityAudit(shouldRenderList) {
  pageAuditFindings = [];
  const seenLayouts = {};
  let repeatedLayoutCount = 0;

  generatedPages.forEach((pg, idx) => {
    const pageIssues = Array.isArray(pg.qualityIssues) ? pg.qualityIssues.slice() : [];
    const lay = inferVarietyLayoutForPage_(pg, idx);
    seenLayouts[lay] = (seenLayouts[lay] || 0) + 1;
    if (idx > 0 && lay === inferVarietyLayoutForPage_(generatedPages[idx - 1], idx - 1)) {
      repeatedLayoutCount++;
      pageIssues.push("รูปแบบเลย์เอาต์ซ้ำกับหน้าก่อนหน้า");
    }
    if (!pg.pageTitle || String(pg.pageTitle).trim().length < 4) pageIssues.push("ชื่อหัวข้อสั้นหรือว่าง");
    if (!pg.directions || String(pg.directions).trim().length < 8) pageIssues.push("คำชี้แจงไม่ชัดเจน");
    if (!pg.correctAnswer || String(pg.correctAnswer).trim().length < 2) pageIssues.push("ไม่มีเฉลยคำตอบ");
    if (!pg.answerExplanation || String(pg.answerExplanation).trim().length < 6) pageIssues.push("ไม่มีคำอธิบายเฉลย");

    if (pageIssues.length > 0) {
      pageAuditFindings.push({
        pageIndex: idx,
        pageNumber: pg.pageNumber || (idx + 1),
        pageTitle: pg.pageTitle || ("Page " + (idx + 1)),
        layoutStyle: lay,
        issues: Array.from(new Set(pageIssues))
      });
    }
  });

  const banner = document.getElementById("qualityReportBanner");
  if (banner) {
    const uniqueLayoutsUsed = Object.keys(seenLayouts).length;
    banner.innerHTML = '<strong>พรีวิวไฟล์ PDF มาตรฐาน TpT · US Letter (8.5 × 11")</strong> · รูปแบบอิสระที่ใช้ <strong>' + uniqueLayoutsUsed + ' รูปแบบ</strong> · ซ้ำติดกัน <strong>' + repeatedLayoutCount + ' หน้า</strong>';
  }

  if (shouldRenderList !== false) renderAuditFindingsPanel_();
  return pageAuditFindings;
}

function renderAuditFindingsPanel_() {
  const panel = document.getElementById("auditFixPanel");
  const titleEl = document.getElementById("auditSummaryTitle");
  const listEl = document.getElementById("auditIssuesList");
  const btnAll = document.getElementById("btnAutoFixAll");
  if (!panel || !titleEl || !listEl || !generatedPages.length) return;

  panel.classList.remove("hidden");
  if (pageAuditFindings.length === 0) {
    titleEl.style.color = "#065F46";
    panel.style.background = "#ECFDF5";
    panel.style.borderColor = "#10B981";
    titleEl.textContent = "ตรวจพบจุดเพี้ยน/จุดซ้ำ 0 จุด จากทั้งหมด " + generatedPages.length + " หน้า — กดปุ่มด้านขวาได้หากต้องการให้ AI สลับรูปแบบเพิ่ม";
    if (btnAll) btnAll.classList.add("hidden");
    listEl.innerHTML = "";
    return;
  }

  if (btnAll) btnAll.classList.remove("hidden");
  panel.style.background = "#FFFBEB";
  panel.style.borderColor = "#F59E0B";
  titleEl.style.color = "#92400E";
  titleEl.textContent = "พบจุดที่ควรแก้ไข/ปรับรูปแบบ " + pageAuditFindings.length + " หน้า จาก " + generatedPages.length + " หน้า:";

  listEl.innerHTML = pageAuditFindings.map(f => {
    return '<div style="display:flex; justify-content:space-between; align-items:center; gap:10px; background:#FFFFFF; border:1px solid #FDE68A; border-radius:10px; padding:8px 12px;">'
      + '<div style="font-size:0.84rem; color:#1E293B;"><strong>หน้า ' + f.pageNumber + ' (' + esc(f.pageTitle) + ' · ' + esc(f.layoutStyle) + '):</strong> ' + esc(f.issues.join(" | ")) + '</div>'
      + '<button type="button" class="secondary-pill-btn" style="padding:5px 12px; font-size:0.8rem; white-space:nowrap;" onclick="openPageFixModal(' + f.pageIndex + ')">แก้ไขรายหน้า</button>'
      + '</div>';
  }).join("");
}

async function runAiRepairOnIndices_(targetIndices, redesignMode) {
  if (!targetIndices.length || !generatedPages.length) return;
  const chosenCat = (document.getElementById("worksheetCategorySelect") && document.getElementById("worksheetCategorySelect").value) || "01_Animals";

  for (let i = 0; i < targetIndices.length; i++) {
    const idx = targetIndices[i];
    const orig = generatedPages[idx];
    const nextLayout = VARIETY_LAYOUT_ROTATION[(idx + (redesignMode ? 2 : 1)) % VARIETY_LAYOUT_ROTATION.length];
    const rebuilt = buildSmartVarietyPageLocal_(orig.pageNumber || (idx + 1), generatedPages.length, Object.assign({}, currentParams || {}, {
      fixedClipartCategory: chosenCat
    }), []);
    rebuilt.layoutStyle = nextLayout;
    rebuilt.pageTitle = orig.pageTitle || rebuilt.pageTitle;
    rebuilt.directions = orig.directions || rebuilt.directions;
    rebuilt.clues = Array.isArray(orig.clues) && orig.clues.length ? orig.clues : rebuilt.clues;
    rebuilt.correctAnswer = orig.correctAnswer || rebuilt.correctAnswer;
    rebuilt.answerExplanation = orig.answerExplanation || rebuilt.answerExplanation;
    generatedPages[idx] = rebuilt;
  }

  assignNonRepeatingLayoutsToPacket_(generatedPages);
  await reRenderAllSheets();
  runFullQualityAudit(true);
}

async function aiRedesignAllPageLayouts() {
  if (!generatedPages.length) {
    alert("กรุณาสร้างใบงานก่อนให้ AI ออกแบบรูปแบบใหม่ครับ");
    return;
  }
  await runAiRepairOnIndices_(generatedPages.map((_, idx) => idx), true);
}

async function autoFixAllFlaggedPagesOneClick() {
  if (!pageAuditFindings.length || !generatedPages.length) return;
  await runAiRepairOnIndices_(pageAuditFindings.map(f => f.pageIndex), true);
}

async function autoFixEntirePacketWithAi() {
  if (!generatedPages.length) return;
  await runAiRepairOnIndices_(generatedPages.map((_, idx) => idx), true);
}

function openPageFixModal(pageIndex) {
  const pg = generatedPages[pageIndex];
  if (!pg) return;
  const chs = Array.isArray(pg.choices) ? pg.choices : [];
  document.getElementById("pageFixModal").classList.remove("hidden");
  document.getElementById("fixPageIndexInput").value = String(pageIndex);
  document.getElementById("fixModalTitle").textContent = "แก้ไขใบงานหน้า " + (pg.pageNumber || (pageIndex + 1));
  document.getElementById("fixLayoutStyleSelect").value = pg.layoutStyle || inferVarietyLayoutForPage_(pg, pageIndex);
  document.getElementById("fixPageTitleInput").value = cleanEnglish(pg.pageTitle || "");
  document.getElementById("fixDirectionsInput").value = cleanEnglish(pg.directions || "");
  document.getElementById("fixCluesTextarea").value = Array.isArray(pg.clues) ? pg.clues.join("\n") : "";
  document.getElementById("fixChoiceAInput").value = cleanEnglish((chs[0] && (chs[0].objectKeyword || chs[0].label)) || "");
  document.getElementById("fixChoiceBInput").value = cleanEnglish((chs[1] && (chs[1].objectKeyword || chs[1].label)) || "");
  document.getElementById("fixChoiceCInput").value = cleanEnglish((chs[2] && (chs[2].objectKeyword || chs[2].label)) || "");
  document.getElementById("fixChoiceDInput").value = cleanEnglish((chs[3] && (chs[3].objectKeyword || chs[3].label)) || "");
  document.getElementById("fixFollowUpInput").value = cleanEnglish(pg.followUpQuestion || "");
  document.getElementById("fixCorrectAnswerInput").value = cleanEnglish(pg.correctAnswer || "");
  document.getElementById("fixExplanationInput").value = cleanEnglish(pg.answerExplanation || "");
  document.getElementById("pageFixModal").scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function closePageFixModal() {
  document.getElementById("pageFixModal").classList.add("hidden");
}

async function savePageFixAndReRender() {
  const idx = Number(document.getElementById("fixPageIndexInput").value);
  const pg = generatedPages[idx];
  if (!pg) return;

  pg.layoutStyle = document.getElementById("fixLayoutStyleSelect").value || "auto_variety";
  pg.pageTitle = cleanEnglish(document.getElementById("fixPageTitleInput").value) || pg.pageTitle;
  pg.directions = cleanEnglish(document.getElementById("fixDirectionsInput").value) || pg.directions;

  const rawClues = String(document.getElementById("fixCluesTextarea").value || "")
    .split(/\r?\n/)
    .map(s => cleanEnglish(s))
    .filter(Boolean);
  if (rawClues.length > 0) pg.clues = rawClues;

  const choiceInputs = [
    cleanEnglish(document.getElementById("fixChoiceAInput").value),
    cleanEnglish(document.getElementById("fixChoiceBInput").value),
    cleanEnglish(document.getElementById("fixChoiceCInput").value),
    cleanEnglish(document.getElementById("fixChoiceDInput").value)
  ];

  pg.choices = Array.isArray(pg.choices) ? pg.choices.slice() : [];
  for (let i = 0; i < 4; i++) {
    if (choiceInputs[i]) {
      const capLabel = choiceInputs[i].charAt(0).toUpperCase() + choiceInputs[i].slice(1);
      pg.choices[i] = Object.assign({}, pg.choices[i] || {}, {
        optionLetter: String.fromCharCode(65 + i),
        label: capLabel,
        objectKeyword: choiceInputs[i].toLowerCase(),
        shapeType: "none",
        repeatCount: (pg.choices[i] && pg.choices[i].repeatCount) || (i + 2)
      });
    }
  }

  pg.followUpQuestion = cleanEnglish(document.getElementById("fixFollowUpInput").value);
  pg.correctAnswer = cleanEnglish(document.getElementById("fixCorrectAnswerInput").value) || pg.correctAnswer;
  pg.answerExplanation = cleanEnglish(document.getElementById("fixExplanationInput").value) || pg.answerExplanation;
  pg.qualityPassed = true;
  pg.qualityIssues = [];

  await reRenderAllSheets();
  runFullQualityAudit(true);
  closePageFixModal();
}

async function regenerateSinglePageWithAi() {
  const idx = Number(document.getElementById("fixPageIndexInput").value);
  const pg = generatedPages[idx];
  if (!pg) return;
  const pNum = pg.pageNumber || (idx + 1);
  const chosenCat = (document.getElementById("worksheetCategorySelect") && document.getElementById("worksheetCategorySelect").value) || "01_Animals";
  const selectedLayout = document.getElementById("fixLayoutStyleSelect").value;
  const fresh = buildSmartVarietyPageLocal_(pNum, generatedPages.length, Object.assign({}, currentParams || {}, {
    fixedClipartCategory: chosenCat
  }), []);
  fresh.layoutStyle = selectedLayout !== "auto_variety"
    ? selectedLayout
    : VARIETY_LAYOUT_ROTATION[(idx + 3) % VARIETY_LAYOUT_ROTATION.length];
  generatedPages[idx] = fresh;
  await reRenderAllSheets();
  runFullQualityAudit(true);
  openPageFixModal(idx);
}

async function startBatchGeneration() {
  applyUiAndWorksheetSettings_();
  const g = document.getElementById("grade").value;
  const s = document.getElementById("subject").value;
  const stIdx = Number(document.getElementById("standard").value || 0);
  const stList = curriculumData[g] && curriculumData[g].subjects && curriculumData[g].subjects[s] ? curriculumData[g].subjects[s] : [];
  const stObj = stList[stIdx] || { code: "1.MD.A.1", title: "Compare Length, Height & Size Logic", visualMode: "logic_master" };
  const totalPages = Math.min(Math.max(1, Number(document.getElementById("totalPages").value || 20)), 100);
  const fixedCat = document.getElementById("worksheetCategorySelect").value || "01_Animals";

  currentParams = {
    grade: g,
    subject: s,
    standardCode: stObj.code,
    standardTitle: stObj.title,
    visualMode: stObj.visualMode || "logic_master",
    totalPages: totalPages,
    cuteStyle: document.getElementById("cuteStyle").value,
    difficulty: document.getElementById("difficulty").value,
    brandFooter: cleanEnglish(document.getElementById("brandFooter").value) || "© Happy Paws Learning · Single Classroom Use Only",
    customTopic: cleanEnglish(document.getElementById("customTopic").value),
    clipartMode: clipartMode,
    fixedClipartCategory: fixedCat
  };

  generatedPages = [];
  renderedSheetDataUrls = [];
  renderedAnswerDataUrls = [];
  document.getElementById("btnGenerate").disabled = true;
  document.getElementById("progressWrap").classList.remove("hidden");
  document.getElementById("output").innerHTML = "";
  document.getElementById("answerSection").innerHTML = "";

  const batchSize = 5;
  try {
    for (let start = 1; start <= totalPages; start += batchSize) {
      const count = Math.min(batchSize, totalPages - start + 1);
      const pct = Math.round(((start - 1) / totalPages) * 100);
      document.getElementById("progressBar").style.width = pct + "%";
      document.getElementById("progressText").textContent = "กำลังสร้างใบงานรูปแบบอิสระหน้าที่ " + start + " – " + (start + count - 1) + " จาก " + totalPages + " หน้า...";

      const batchPages = await generateBatchPagesHybrid_(Object.assign({}, currentParams, {
        startPage: start,
        batchCount: count,
        previousTitles: generatedPages.map(p => p.pageTitle)
      }));
      batchPages.forEach(pg => generatedPages.push(pg));
      assignNonRepeatingLayoutsToPacket_(generatedPages);
      await reRenderAllSheets();
    }

    runFullQualityAudit(true);
    document.getElementById("progressBar").style.width = "100%";
    document.getElementById("progressText").textContent = "สร้างครบ " + generatedPages.length + " หน้า รูปแบบหลากหลายไม่ซ้ำแพทเทิร์นเรียบร้อยแล้ว!";
    document.getElementById("toolbarCard").classList.remove("hidden");
    document.getElementById("previewBanner").classList.remove("hidden");
  } catch (err) {
    alert("เกิดข้อผิดพลาดระหว่างสร้างใบงาน: " + (err && err.message ? err.message : err));
  } finally {
    document.getElementById("btnGenerate").disabled = false;
  }
}

async function reRenderAllSheets() {
  applyUiAndWorksheetSettings_();
  const out = document.getElementById("output");
  const ans = document.getElementById("answerSection");
  out.innerHTML = "";
  ans.innerHTML = "";
  renderedSheetDataUrls = [];
  renderedAnswerDataUrls = [];

  for (let idx = 0; idx < generatedPages.length; idx++) {
    const dataUrl = await renderWorksheetPageToCanvas_(idx, 1275, 1650);
    renderedSheetDataUrls.push(dataUrl);
    out.innerHTML += '<div class="canvas-sheet-card" data-page-num="' + generatedPages[idx].pageNumber + '"><img src="' + dataUrl + '" alt="Worksheet Page ' + generatedPages[idx].pageNumber + '"></div>';
  }

  document.getElementById("pageCountBadge").textContent = generatedPages.length + ' Student Pages + Full Answer Key';

  if (generatedPages.length > 0) {
    const perAnsPage = 8;
    const totalAnsPages = Math.ceil(generatedPages.length / perAnsPage);
    for (let i = 0; i < generatedPages.length; i += perAnsPage) {
      const chunk = generatedPages.slice(i, i + perAnsPage);
      const ansPageNo = Math.floor(i / perAnsPage) + 1;
      const ansUrl = renderDetailedAnswerPageToCanvas_(chunk, ansPageNo, totalAnsPages, 1275, 1650);
      renderedAnswerDataUrls.push(ansUrl);
      ans.innerHTML += '<div class="canvas-sheet-card"><img src="' + ansUrl + '" alt="Answer Key Page ' + ansPageNo + '"></div>';
    }
  }
  runFullQualityAudit(true);
}

function toggleAnswerKey() {
  const ansEl = document.getElementById("answerSection");
  if (ansEl) ansEl.classList.toggle("hidden");
}

async function createPdfBlobFromImageUrls_(imageUrls) {
  const hasJsPdf = await ensureJsPdfLoaded_();
  if (hasJsPdf) {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: [215.9, 279.4], compress: true });
    for (let i = 0; i < imageUrls.length; i++) {
      if (i > 0) pdf.addPage([215.9, 279.4], "portrait");
      pdf.addImage(imageUrls[i], "JPEG", 0, 0, 215.9, 279.4, undefined, "FAST");
    }
    return pdf.output("blob");
  }
  return buildDirectUsLetterPdfBlob_(imageUrls);
}

async function exportExactUsLetterPdf() {
  if (!generatedPages.length) {
    alert("กรุณาสร้างใบงานก่อนดาวน์โหลด PDF ครับ");
    return;
  }
  await applyAppearanceAndRender();
  const allPages = [renderTeacherGuideAndTermsPageToCanvas_(1275, 1650)]
    .concat(renderedSheetDataUrls)
    .concat(renderedAnswerDataUrls);
  const safeGrade = (currentParams && currentParams.grade ? currentParams.grade : "Grade_1").replace(/[^a-zA-Z0-9_-]/g, "_");
  const safeCode = (currentParams && currentParams.standardCode ? currentParams.standardCode : "Logic").replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = safeGrade + "_" + safeCode + "_Complete_Packet_8.5x11.pdf";
  const pdfBlob = await createPdfBlobFromImageUrls_(allPages);
  triggerFileDownload_(pdfBlob, fileName);
}

async function handleDedicatedAiClipartGeneration() {
  const kwInput = document.getElementById("aiClipartKeywordInput");
  const catSel = document.getElementById("uploadCategoryChoice");
  const statusEl = document.getElementById("uploadStatusText");
  const kw = cleanEnglish(kwInput ? kwInput.value : "");
  if (!kw) {
    alert("กรุณาพิมพ์คำศัพท์ภาษาอังกฤษ เช่น lion, monkey, bear ครับ");
    return;
  }
  const targetCat = (catSel && catSel.value) || "01_Animals";
  const c = document.createElement("canvas");
  c.width = 240;
  c.height = 240;
  const cx = c.getContext("2d");
  cx.fillStyle = "#FFFFFF";
  cx.fillRect(0, 0, 240, 240);
  drawCleanSymbolicBadge_(cx, kw, 120, 120, 190, false);

  const item = {
    cuteLabel: kw.charAt(0).toUpperCase() + kw.slice(1),
    fileName: kw.toLowerCase() + ".png",
    category: targetCat,
    dataUrl: c.toDataURL("image/png")
  };
  if (!driveClipartMap[targetCat]) driveClipartMap[targetCat] = [];
  driveClipartMap[targetCat].unshift(item);
  if (kwInput) kwInput.value = "";
  statusEl.textContent = 'เพิ่มภาพ "' + item.cuteLabel + '" เข้าหมวด ' + targetCat + ' ในเซสชันแล้ว';
  renderCategoryChips();
  renderClipartGallery();
  if (generatedPages.length > 0) await reRenderAllSheets();
}

async function handleClipartUpload(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const chosenCat = (document.getElementById("uploadCategoryChoice") && document.getElementById("uploadCategoryChoice").value) || "01_Animals";
  const statusEl = document.getElementById("uploadStatusText");

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(f);
    });
    const baseName = cleanEnglish(f.name.replace(/\.[^.]+$/, "")) || "item";
    const item = {
      cuteLabel: baseName.charAt(0).toUpperCase() + baseName.slice(1),
      fileName: f.name,
      category: chosenCat,
      dataUrl: dataUrl
    };
    if (!driveClipartMap[chosenCat]) driveClipartMap[chosenCat] = [];
    driveClipartMap[chosenCat].unshift(item);
  }

  statusEl.textContent = "อัปโหลดรูปเข้าหมวด " + chosenCat + " เรียบร้อยแล้ว";
  renderCategoryChips();
  renderClipartGallery();
  if (generatedPages.length > 0) await reRenderAllSheets();
}

function clearSessionClipart() {
  CATEGORIES_10.forEach(c => { driveClipartMap[c] = []; });
  renderCategoryChips();
  renderClipartGallery();
}

function renderCategoryChips() {
  const row = document.getElementById("catChipsRow");
  const allCount = CATEGORIES_10.reduce((sum, c) => sum + ((driveClipartMap[c] && driveClipartMap[c].length) || 0), 0);
  let html = '<button type="button" class="cat-chip ' + (selectedGalleryCat === 'ALL' ? 'active' : '') + '" onclick="selectGalleryCat(\'ALL\')">ทั้งหมด (' + allCount + ')</button>';
  CATEGORIES_10.forEach(c => {
    const cnt = (driveClipartMap[c] && driveClipartMap[c].length) || 0;
    html += '<button type="button" class="cat-chip ' + (selectedGalleryCat === c ? 'active' : '') + '" onclick="selectGalleryCat(\'' + c + '\')">' + c + ' (' + cnt + ')</button>';
  });
  row.innerHTML = html;
}

function selectGalleryCat(cat) {
  selectedGalleryCat = cat;
  if (cat !== "ALL") {
    document.getElementById("uploadCategoryChoice").value = cat;
    document.getElementById("worksheetCategorySelect").value = cat;
  }
  renderCategoryChips();
  renderClipartGallery();
}

function renderClipartGallery() {
  const grid = document.getElementById("clipartGalleryGrid");
  const cats = selectedGalleryCat === "ALL" ? CATEGORIES_10 : [selectedGalleryCat];
  const items = [];
  cats.forEach(c => (driveClipartMap[c] || []).forEach(it => items.push(it)));
  if (!items.length) {
    grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:18px; color:#64748B;">ยังไม่มีรูปภาพในหมวดนี้ สามารถอัปโหลดรูปจากเครื่องได้เลยครับ</div>';
    return;
  }
  grid.innerHTML = items.map(it => '<div class="clipart-thumb-card"><img src="' + it.dataUrl + '" alt="' + esc(it.cuteLabel) + '"><div class="clipart-thumb-name">' + esc(it.cuteLabel) + '</div><div class="clipart-thumb-cat">' + esc(it.category) + '</div></div>').join("");
}

async function generateTptMarketingAssets() {
  if (!generatedPages.length || !currentParams) {
    alert("กรุณาสร้างใบงานในแท็บที่ 1 ก่อนครับ");
    switchTab("builder");
    return;
  }
  await ensureJsZipLoaded_();
  if (renderedSheetDataUrls.length !== generatedPages.length) {
    await reRenderAllSheets();
  }
  const titleStr = cleanEnglish(currentParams.grade + " " + currentParams.standardTitle + " | Varied Formats & Answer Key");
  document.getElementById("seoTitleInput").value = titleStr;
  document.getElementById("suggestedPriceBadge").textContent = "$4.50";
  document.getElementById("seoDescBox").value = [
    "No-prep printable packet with " + generatedPages.length + " varied activity pages, Teacher Guide, and complete Answer Key.",
    "Designed for US Letter (8.5 x 11 inch) printing in color or ink-saving black-and-white."
  ].join("\n\n");
  document.getElementById("seoTagsContainer").innerHTML = ["Grade 1 Math", "Varied Worksheets", "Answer Key", "No Prep"]
    .map(t => '<span class="seo-tag-pill">' + esc(t) + '</span>').join("");

  await renderFourShowcaseThumbnails([]);
  await drawSquareCover1000(titleStr);
}

async function drawSquareCover1000(seoTitleText) {
  const canvas = document.getElementById("tptCoverCanvas");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 1000, 1000);
  const grad = ctx.createLinearGradient(0, 0, 1000, 1000);
  grad.addColorStop(0, "#FBCFE8");
  grad.addColorStop(0.5, "#BAE6FD");
  grad.addColorStop(1, "#FDE68A");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1000, 1000);

  ctx.fillStyle = "#FFFFFF";
  roundRectPath_(ctx, 64, 72, 872, 230, 26);
  ctx.fill();
  ctx.strokeStyle = "#DB2777";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = wsCanvasFontStr_("700", 44);
  ctx.textAlign = "center";
  const lines = wrapCanvasText_(ctx, seoTitleText, 800, wsCanvasFontStr_("700", 44));
  lines.slice(0, 2).forEach((ln, idx) => ctx.fillText(ln, 500, 152 + idx * 54));

  const img1 = await loadImageCached_(renderedSheetDataUrls[0]);
  const img2 = await loadImageCached_(renderedSheetDataUrls[Math.min(1, renderedSheetDataUrls.length - 1)]);
  if (img1) ctx.drawImage(img1, 90, 350, 380, 500);
  if (img2) ctx.drawImage(img2, 530, 350, 380, 500);
}

async function renderFourShowcaseThumbnails(picks) {
  const grid = document.getElementById("showcase4Grid");
  grid.innerHTML = "";
  showcaseThumbnails = [];
  const total = generatedPages.length;
  for (let i = 0; i < Math.min(4, total); i++) {
    const dataUrl = renderedSheetDataUrls[i];
    showcaseThumbnails.push({ pageNumber: i + 1, dataUrl: dataUrl });
    grid.innerHTML += '<div class="showcase-pick-card"><img src="' + dataUrl + '" alt="Preview Page ' + (i + 1) + '"><div style="font-weight:700; font-size:0.8rem; margin-top:4px;">Preview หน้า ' + (i + 1) + '</div></div>';
  }
}

function downloadCoverPng() {
  const canvas = document.getElementById("tptCoverCanvas");
  triggerFileDownload_(canvas.toDataURL("image/png"), "05_Cover_1000x1000.png");
}

async function downloadFullTpTProductBundleZip() {
  const hasZip = await ensureJsZipLoaded_();
  if (!hasZip || !generatedPages.length) {
    alert("กรุณาสร้างใบงานก่อนดาวน์โหลด ZIP ครับ");
    return;
  }
  const zip = new window.JSZip();
  zip.file("01_Student_Worksheets_8.5x11.pdf", await createPdfBlobFromImageUrls_(renderedSheetDataUrls));
  if (renderedAnswerDataUrls.length) {
    zip.file("02_Teacher_Answer_Key_8.5x11.pdf", await createPdfBlobFromImageUrls_(renderedAnswerDataUrls));
  }
  zip.file("03_Teacher_Guide_and_Terms_of_Use.pdf", await createPdfBlobFromImageUrls_([renderTeacherGuideAndTermsPageToCanvas_(1275, 1650)]));
  const coverData = document.getElementById("tptCoverCanvas").toDataURL("image/png").split(",")[1];
  zip.file("05_Cover_1000x1000.png", coverData, { base64: true });
  triggerFileDownload_(await zip.generateAsync({ type: "blob" }), "HappyPaws_TpT_Complete_Product_Bundle.zip");
}

function copyTextToClipboard_(text, doneMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => alert(doneMsg)).catch(() => alert(doneMsg));
  } else {
    alert(doneMsg);
  }
}

function copyTextById(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.select();
  copyTextToClipboard_(el.value, "คัดลอกเรียบร้อยแล้ว!");
}

function copyDescriptionPlain() {
  const el = document.getElementById("seoDescBox");
  if (!el) return;
  el.select();
  copyTextToClipboard_(el.value, "คัดลอกคำอธิบายสินค้า TpT เรียบร้อยแล้ว!");
}