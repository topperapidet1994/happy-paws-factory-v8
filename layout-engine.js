const VARIETY_LAYOUT_ROTATION = [
  "counting_board",
  "pattern_strip_cards",
  "odd_one_out_quad",
  "split_sort_zones",
  "riddle_spotlight",
  "logic_matrix_grid",
  "length_scale_bars",
  "true_false_table",
  "story_focus_card"
];

const WORKSHEET_FONT_PROFILES = {
  "Comic Neue": {
    wsFamily: "'Comic Sans MS', 'Chalkboard SE', 'Comic Neue', sans-serif",
    letterSpacing: "0.2px",
    sizeScale: 1.0
  },
  "Fredoka": {
    wsFamily: "'Trebuchet MS', 'Arial Rounded MT Bold', 'Fredoka', sans-serif",
    letterSpacing: "0.4px",
    sizeScale: 0.96
  },
  "Patrick Hand": {
    wsFamily: "'Segoe Print', 'Bradley Hand', 'Patrick Hand', sans-serif",
    letterSpacing: "0.3px",
    sizeScale: 1.02
  }
};

function getActiveWorksheetFontProfile_() {
  const sel = document.getElementById("fontSelector");
  const key = (sel && sel.value) || "Comic Neue";
  return WORKSHEET_FONT_PROFILES[key] || WORKSHEET_FONT_PROFILES["Comic Neue"];
}

function wsCanvasFontStr_(weight, baseSizePx) {
  const prof = getActiveWorksheetFontProfile_();
  const sz = Math.round(baseSizePx * (prof.sizeScale || 1));
  return (weight || "700") + " " + sz + "px " + prof.wsFamily;
}

function inferVarietyLayoutForPage_(pg, idx) {
  if (pg && pg.layoutStyle && pg.layoutStyle !== "auto_variety") {
    return pg.layoutStyle;
  }
  const t = String((pg && pg.activityType) || "").toLowerCase();
  if (t.indexOf("count") !== -1 || t.indexOf("number") !== -1) return "counting_board";
  if (t.indexOf("pattern") !== -1 || t.indexOf("sequence") !== -1) return "pattern_strip_cards";
  if (t.indexOf("odd") !== -1 || t.indexOf("outlier") !== -1) return "odd_one_out_quad";
  if (t.indexOf("sort") !== -1 || t.indexOf("group") !== -1) return "split_sort_zones";
  if (t.indexOf("riddle") !== -1) return "riddle_spotlight";
  if (t.indexOf("grid") !== -1 || t.indexOf("logic") !== -1) return "logic_matrix_grid";
  if (t.indexOf("length") !== -1 || t.indexOf("height") !== -1 || t.indexOf("size") !== -1 || t.indexOf("measure") !== -1) {
    return VARIETY_LAYOUT_ROTATION[(idx + 6) % VARIETY_LAYOUT_ROTATION.length];
  }
  if (t.indexOf("true") !== -1 || t.indexOf("false") !== -1) return "true_false_table";
  if (t.indexOf("story") !== -1 || t.indexOf("passage") !== -1 || t.indexOf("comprehension") !== -1) return "story_focus_card";
  return VARIETY_LAYOUT_ROTATION[idx % VARIETY_LAYOUT_ROTATION.length];
}

function assignNonRepeatingLayoutsToPacket_(pages) {
  if (!Array.isArray(pages) || !pages.length) return;
  let lastLayout = "";
  pages.forEach((pg, idx) => {
    let chosen = inferVarietyLayoutForPage_(pg, idx);
    if (chosen === lastLayout) {
      chosen = VARIETY_LAYOUT_ROTATION[(idx + 1) % VARIETY_LAYOUT_ROTATION.length];
    }
    pg.layoutStyle = chosen;
    lastLayout = chosen;
  });
}

function wrapCanvasText_(ctx, text, maxWidth, fontCss) {
  const prevFont = ctx.font;
  if (fontCss) ctx.font = fontCss;
  const words = String(cleanEnglish(text) || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const test = cur ? (cur + " " + words[i]) : words[i];
    if (ctx.measureText(test).width <= maxWidth || !cur) {
      cur = test;
    } else {
      lines.push(cur);
      cur = words[i];
    }
  }
  if (cur) lines.push(cur);
  ctx.font = prevFont;
  return lines;
}

function roundRectPath_(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawCleanSymbolicBadge_(ctx, labelWord, cx, cy, size, isPrinterBw) {
  ctx.save();
  ctx.fillStyle = isPrinterBw ? "#FFFFFF" : "#F8FAFC";
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2.5;
  roundRectPath_(ctx, cx - size * 0.48, cy - size * 0.48, size * 0.96, size * 0.96, 16);
  ctx.fill();
  ctx.stroke();

  const word = cleanEnglish(labelWord || "Item");
  const fnt = wsCanvasFontStr_("700", Math.max(22, Math.round(size * 0.22)));
  ctx.fillStyle = "#0F172A";
  ctx.font = fnt;
  ctx.textAlign = "center";
  const lines = wrapCanvasText_(ctx, word.toUpperCase(), size * 0.88, fnt);
  lines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, cx, cy + (idx === 0 ? (lines.length > 1 ? -4 : 7) : 20));
  });
  ctx.restore();
}

async function renderWorksheetPageToCanvas_(pageIdx, widthPx, heightPx) {
  const pg = generatedPages[pageIdx];
  const layoutStyle = inferVarietyLayoutForPage_(pg, pageIdx);
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");

  const themeKey = (document.getElementById("themeSelector") && document.getElementById("themeSelector").value) || "bw_ink_saver";
  const isPrinterBw = themeKey === "bw_ink_saver";

  const palette = isPrinterBw
    ? { outer: "#1E293B", accent: "#0F172A", headerFill: "#FFFFFF", boxFill: "#FFFFFF", softTint: "#F8FAFC" }
    : themeKey === "sunny_mint"
    ? { outer: "#0D9488", accent: "#0F766E", headerFill: "#F0FDFA", boxFill: "#FFFFFF", softTint: "#F0FDFA" }
    : themeKey === "sky_lavender"
    ? { outer: "#4F46E5", accent: "#4338CA", headerFill: "#EEF2FF", boxFill: "#FFFFFF", softTint: "#EEF2FF" }
    : { outer: "#DB2777", accent: "#BE185D", headerFill: "#FFF1F2", boxFill: "#FFFFFF", softTint: "#FFF1F2" };

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, widthPx, heightPx);

  const margin = Math.round(widthPx * 0.036);
  const innerW = widthPx - margin * 2;
  ctx.strokeStyle = palette.outer;
  ctx.lineWidth = isPrinterBw ? 3 : 4;
  roundRectPath_(ctx, margin, margin, innerW, heightPx - margin * 2, 16);
  ctx.stroke();

  const padX = margin + 20;
  const contentW = innerW - 40;
  let curY = margin + 30;

  ctx.fillStyle = "#0F172A";
  ctx.font = wsCanvasFontStr_("700", 23);
  ctx.textAlign = "left";
  ctx.fillText("Name: ________________________   Date: ______________", padX, curY);

  const badgeTxt = cleanEnglish(((currentParams && currentParams.grade) || "Grade 1") + " · Page " + pg.pageNumber);
  ctx.font = wsCanvasFontStr_("700", 19);
  const bW = ctx.measureText(badgeTxt).width + 22;
  ctx.fillStyle = palette.softTint;
  roundRectPath_(ctx, padX + contentW - bW, curY - 21, bW, 29, 8);
  ctx.fill();
  ctx.strokeStyle = palette.outer;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = "#0F172A";
  ctx.textAlign = "center";
  ctx.fillText(badgeTxt, padX + contentW - bW / 2, curY - 1);

  curY += 15;
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, curY);
  ctx.lineTo(padX + contentW, curY);
  ctx.stroke();

  curY += 34;
  const titleFont = wsCanvasFontStr_("700", 34);
  ctx.fillStyle = "#0F172A";
  ctx.font = titleFont;
  ctx.textAlign = "left";
  const titleLines = wrapCanvasText_(ctx, pg.pageTitle || "Logic Activity", contentW - 92, titleFont);
  titleLines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, padX, curY + idx * 36);
  });

  const cat = resolvePageCategory(pg, pageIdx);
  const firstHint = (pg.choices && pg.choices[0] && pg.choices[0].objectKeyword) || (pg.sortingItems && pg.sortingItems[0] && pg.sortingItems[0].objectKeyword) || pg.themeName;
  const themeImg = await getReadyGraphicForKeyword_(cat, firstHint, isPrinterBw, 0);
  if (themeImg) {
    ctx.drawImage(themeImg, padX + contentW - 76, curY - 24, 74, 74);
  }

  curY += (titleLines.length > 1 ? 68 : 36);

  const dirFont = wsCanvasFontStr_("600", 21);
  const dirLines = wrapCanvasText_(ctx, "Directions: " + (pg.directions || ""), contentW - 98, dirFont);
  const dirBoxH = Math.max(40, dirLines.slice(0, 2).length * 24 + 14);
  ctx.fillStyle = palette.headerFill;
  roundRectPath_(ctx, padX, curY, contentW - 84, dirBoxH, 10);
  ctx.fill();
  ctx.strokeStyle = palette.outer;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = "#1E293B";
  ctx.font = dirFont;
  ctx.textAlign = "left";
  dirLines.slice(0, 2).forEach((ln, idx) => {
    ctx.fillText(ln, padX + 14, curY + 26 + idx * 24);
  });

  curY += dirBoxH + 12;
  const footerY = heightPx - margin - 14;
  const workBottomY = footerY - 22;
  const mainWorkH = workBottomY - curY;
  const clues = Array.isArray(pg.clues) ? pg.clues.filter(Boolean) : [];
  const choices = Array.isArray(pg.choices) ? pg.choices.slice(0, 4) : [];

  if (layoutStyle === "length_scale_bars") {
    const items = choices.length >= 3 ? choices.slice(0, 3) : [
      { optionLetter: "A", label: "Giraffe", objectKeyword: "giraffe", repeatCount: 8 },
      { optionLetter: "B", label: "Bear", objectKeyword: "bear", repeatCount: 5 },
      { optionLetter: "C", label: "Fox", objectKeyword: "fox", repeatCount: 3 }
    ];
    const barAreaH = Math.round(mainWorkH * 0.72);
    const rowH = Math.floor((barAreaH - 20) / items.length);

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const ry = curY + i * (rowH + 8);
      ctx.fillStyle = "#FFFFFF";
      roundRectPath_(ctx, padX, ry, contentW, rowH, 12);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.stroke();

      const img = await getReadyGraphicForKeyword_(cat, it.objectKeyword || it.label, isPrinterBw, i);
      const icSz = Math.min(rowH - 18, 96);
      if (img) ctx.drawImage(img, padX + 14, ry + (rowH - icSz) / 2, icSz, icSz);

      ctx.fillStyle = "#0F172A";
      ctx.font = wsCanvasFontStr_("700", 22);
      ctx.textAlign = "left";
      ctx.fillText(cleanEnglish(it.optionLetter || String.fromCharCode(65 + i)) + ". " + cleanEnglish(it.label || ""), padX + icSz + 26, ry + 34);

      const units = Math.min(Math.max(Number(it.repeatCount || (i * 2 + 3)), 1), 10);
      const gridLeft = padX + icSz + 26;
      const gridTop = ry + 48;
      const cellW = 46;
      const cellH = Math.min(44, rowH - 60);
      for (let u = 0; u < 10; u++) {
        const ux = gridLeft + u * (cellW + 4);
        ctx.fillStyle = u < units ? palette.softTint : "#FFFFFF";
        ctx.fillRect(ux, gridTop, cellW, cellH);
        ctx.strokeStyle = u < units ? palette.outer : "#CBD5E1";
        ctx.lineWidth = u < units ? 2.2 : 1.4;
        ctx.strokeRect(ux, gridTop, cellW, cellH);
        if (u < units) {
          ctx.fillStyle = "#0F172A";
          ctx.font = wsCanvasFontStr_("700", 16);
          ctx.textAlign = "center";
          ctx.fillText(String(u + 1), ux + cellW / 2, gridTop + cellH * 0.65);
        }
      }

      ctx.fillStyle = "#FFFFFF";
      roundRectPath_(ctx, padX + contentW - 108, ry + (rowH - 64) / 2, 92, 64, 10);
      ctx.fill();
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#64748B";
      ctx.font = wsCanvasFontStr_("700", 14);
      ctx.textAlign = "center";
      ctx.fillText("Units", padX + contentW - 62, ry + (rowH - 64) / 2 + 20);
    }

    const qY = curY + barAreaH + 14;
    ctx.fillStyle = "#0F172A";
    ctx.font = wsCanvasFontStr_("700", 21);
    ctx.textAlign = "left";
    ctx.fillText(cleanEnglish(pg.followUpQuestion || "Which animal is the longest? Write its letter:"), padX, qY + 26);
    roundRectPath_(ctx, padX + contentW - 96, qY + 2, 96, 40, 8);
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (layoutStyle === "true_false_table") {
    const stList = clues.length >= 2 ? clues.slice(0, 4) : [
      "Statement 1: The giraffe is taller than the bear.",
      "Statement 2: A mouse is taller than an elephant.",
      "Statement 3: A whale is longer than a fish."
    ];
    const rowH = Math.floor((mainWorkH - 80) / stList.length);
    for (let i = 0; i < stList.length; i++) {
      const ry = curY + i * (rowH + 10);
      ctx.fillStyle = "#FFFFFF";
      roundRectPath_(ctx, padX, ry, contentW, rowH, 12);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.stroke();

      const img = await getReadyGraphicForKeyword_(cat, (choices[i] && choices[i].objectKeyword) || "", isPrinterBw, i);
      const icSz = Math.min(rowH - 18, 92);
      if (img) ctx.drawImage(img, padX + 12, ry + (rowH - icSz) / 2, icSz, icSz);

      const stFont = wsCanvasFontStr_("700", 21);
      const stLines = wrapCanvasText_(ctx, cleanEnglish(stList[i]), contentW - icSz - 240, stFont);
      ctx.fillStyle = "#0F172A";
      ctx.font = stFont;
      ctx.textAlign = "left";
      stLines.slice(0, 2).forEach((ln, lIdx) => {
        ctx.fillText(ln, padX + icSz + 24, ry + 38 + lIdx * 26);
      });

      const boxW = 92;
      const boxH = 54;
      const boxY = ry + (rowH - boxH) / 2;
      ["TRUE", "FALSE"].forEach((tf, tIdx) => {
        const bx = padX + contentW - 210 + tIdx * (boxW + 10);
        ctx.fillStyle = palette.softTint;
        roundRectPath_(ctx, bx, boxY, boxW, boxH, 8);
        ctx.fill();
        ctx.strokeStyle = "#1E293B";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#0F172A";
        ctx.font = wsCanvasFontStr_("700", 18);
        ctx.textAlign = "center";
        ctx.fillText(tf, bx + boxW / 2, boxY + 34);
      });
    }

    const qY = workBottomY - 56;
    ctx.fillStyle = "#0F172A";
    ctx.font = wsCanvasFontStr_("700", 20);
    ctx.textAlign = "left";
    ctx.fillText(cleanEnglish(pg.followUpQuestion || "How many statements are TRUE?"), padX, qY + 26);
    roundRectPath_(ctx, padX + contentW - 96, qY + 2, 96, 38, 8);
    ctx.stroke();
  } else if (layoutStyle === "story_focus_card") {
    const storyH = Math.round(mainWorkH * 0.44);
    ctx.fillStyle = palette.softTint;
    roundRectPath_(ctx, padX, curY, contentW, storyH, 14);
    ctx.fill();
    ctx.strokeStyle = palette.outer;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = "#0F172A";
    ctx.font = wsCanvasFontStr_("700", 24);
    ctx.textAlign = "left";
    ctx.fillText("Story Clues", padX + 18, curY + 34);

    const bodyFont = wsCanvasFontStr_("600", 22);
    ctx.font = bodyFont;
    let sy = curY + 68;
    const storyLines = clues.length > 0 ? clues : [cleanEnglish(pg.directions || "Read carefully and compare the items.")];
    storyLines.slice(0, 4).forEach(line => {
      const wrapped = wrapCanvasText_(ctx, line, contentW - 36, bodyFont);
      wrapped.forEach(w => {
        if (sy < curY + storyH - 12) {
          ctx.fillText(w, padX + 18, sy);
          sy += 28;
        }
      });
    });

    const optTop = curY + storyH + 14;
    const optH = Math.round(mainWorkH * 0.34);
    const cols = Math.min(3, Math.max(2, choices.length || 3));
    const gap = 14;
    const cW = Math.floor((contentW - gap * (cols - 1)) / cols);

    for (let i = 0; i < cols; i++) {
      const ch = choices[i] || { optionLetter: String.fromCharCode(65 + i), label: "Option " + (i + 1) };
      const cx = padX + i * (cW + gap);
      ctx.fillStyle = "#FFFFFF";
      roundRectPath_(ctx, cx, optTop, cW, optH, 12);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.stroke();

      const img = await getReadyGraphicForKeyword_(cat, ch.objectKeyword || ch.label, isPrinterBw, i);
      const icSz = Math.min(optH - 54, cW - 36, 130);
      if (img) ctx.drawImage(img, cx + (cW - icSz) / 2, optTop + 12, icSz, icSz);

      ctx.fillStyle = "#0F172A";
      ctx.font = wsCanvasFontStr_("700", 21);
      ctx.textAlign = "center";
      ctx.fillText((ch.optionLetter || String.fromCharCode(65 + i)) + ": " + cleanEnglish(ch.label || ""), cx + cW / 2, optTop + optH - 14);
    }

    const qY = workBottomY - 56;
    ctx.fillStyle = "#0F172A";
    ctx.font = wsCanvasFontStr_("700", 21);
    ctx.textAlign = "left";
    ctx.fillText(cleanEnglish(pg.followUpQuestion || "Which one matches the story best?"), padX, qY + 26);
    roundRectPath_(ctx, padX + contentW - 140, qY + 2, 140, 38, 8);
    ctx.stroke();
  } else if (layoutStyle === "counting_board") {
    const qH = 62;
    const cardsAreaH = mainWorkH - qH - 10;
    const cols = 2;
    const rows = Math.ceil((choices.length || 4) / cols);
    const gap = 12;
    const cardW = Math.floor((contentW - gap * (cols - 1)) / cols);
    const cardH = Math.floor((cardsAreaH - gap * (rows - 1)) / rows);

    for (let i = 0; i < (choices.length || 4); i++) {
      const ch = choices[i] || { optionLetter: String.fromCharCode(65 + i), label: "Item", repeatCount: i + 2 };
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = padX + col * (cardW + gap);
      const cy = curY + row * (cardH + gap);

      ctx.fillStyle = "#FFFFFF";
      roundRectPath_(ctx, cx, cy, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = palette.headerFill;
      roundRectPath_(ctx, cx + 12, cy + 12, 38, 32, 8);
      ctx.fill();
      ctx.strokeStyle = palette.outer;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = "#0F172A";
      ctx.font = wsCanvasFontStr_("700", 21);
      ctx.textAlign = "center";
      ctx.fillText(cleanEnglish(ch.optionLetter || String.fromCharCode(65 + i)), cx + 31, cy + 35);

      const rep = Math.min(Math.max(Number(ch.repeatCount || (i + 2)), 1), 8);
      const img = await getReadyGraphicForKeyword_(cat, ch.objectKeyword || ch.label, isPrinterBw, i);

      const writeBoxW = 116;
      const writeBoxH = Math.min(126, cardH - 68);
      const writeBoxX = cx + cardW - writeBoxW - 14;
      const writeBoxY = cy + 16;

      const artLeft = cx + 14;
      const artW = writeBoxX - artLeft - 12;
      const artTop = cy + 48;
      const artH = cardH - 96;
      const perRow = Math.min(rep, 3);
      const rowsNeeded = Math.ceil(rep / perRow);
      const icSz = Math.min(Math.floor(artW / perRow) - 6, Math.floor(artH / rowsNeeded) - 6, 114);
      const startX = artLeft + Math.max(0, (artW - (perRow * (icSz + 6) - 6)) / 2);
      const startY = artTop + Math.max(0, (artH - (rowsNeeded * (icSz + 6) - 6)) / 2);

      for (let r = 0; r < rep; r++) {
        const ix = startX + (r % perRow) * (icSz + 6);
        const iy = startY + Math.floor(r / perRow) * (icSz + 6);
        if (img && icSz > 24) ctx.drawImage(img, ix, iy, icSz, icSz);
        else drawCleanSymbolicBadge_(ctx, ch.objectKeyword || ch.label, ix + icSz / 2, iy + icSz / 2, Math.max(icSz, 60), isPrinterBw);
      }

      ctx.fillStyle = palette.softTint;
      roundRectPath_(ctx, writeBoxX, writeBoxY, writeBoxW, writeBoxH, 12);
      ctx.fill();
      ctx.strokeStyle = palette.outer;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = "#475569";
      ctx.font = wsCanvasFontStr_("700", 15);
      ctx.textAlign = "center";
      ctx.fillText("Write #", writeBoxX + writeBoxW / 2, writeBoxY + 22);

      const numStripY = cy + cardH - 36;
      ctx.fillStyle = "#0F172A";
      ctx.font = wsCanvasFontStr_("700", 17);
      ctx.textAlign = "left";
      ctx.fillText("Circle:", cx + 14, numStripY + 18);
      for (let nVal = 1; nVal <= 6; nVal++) {
        const ncx = cx + 82 + (nVal - 1) * 42;
        const ncy = numStripY + 12;
        ctx.beginPath();
        ctx.arc(ncx, ncy, 15, 0, Math.PI * 2);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#0F172A";
        ctx.font = wsCanvasFontStr_("700", 17);
        ctx.textAlign = "center";
        ctx.fillText(String(nVal), ncx, ncy + 6);
      }
    }

    const fy = workBottomY - qH + 10;
    const howManyQ = /^how many/i.test(cleanEnglish(pg.followUpQuestion || ""))
      ? cleanEnglish(pg.followUpQuestion)
      : "How many items are in Group A? Count and write:";
    ctx.fillStyle = "#0F172A";
    ctx.font = wsCanvasFontStr_("700", 21);
    ctx.textAlign = "left";
    ctx.fillText(howManyQ, padX, fy + 26);
    roundRectPath_(ctx, padX + contentW - 96, fy + 2, 96, 40, 8);
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    if (clues.length > 0) {
      const clueH = Math.min(Math.round(mainWorkH * 0.22), 38 + clues.length * 26);
      ctx.fillStyle = palette.boxFill;
      roundRectPath_(ctx, padX, curY, contentW, clueH, 12);
      ctx.fill();
      ctx.strokeStyle = palette.outer;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#0F172A";
      ctx.font = wsCanvasFontStr_("700", 20);
      ctx.textAlign = "left";
      clues.slice(0, 3).forEach((cTxt, cIdx) => {
        ctx.fillText(cleanEnglish(cTxt), padX + 16, curY + 28 + cIdx * 25);
      });
      curY += clueH + 12;
    }

    const restH = workBottomY - curY;
    const cols = choices.length === 3 ? 3 : 2;
    const rows = Math.ceil((choices.length || 4) / cols);
    const gap = 12;
    const cW = Math.floor((contentW - gap * (cols - 1)) / cols);
    const cH = Math.floor((restH - 64 - gap * (rows - 1)) / rows);

    for (let i = 0; i < (choices.length || 4); i++) {
      const ch = choices[i] || { optionLetter: String.fromCharCode(65 + i), label: "Option" };
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = padX + col * (cW + gap);
      const cy = curY + row * (cH + gap);

      ctx.fillStyle = "#FFFFFF";
      roundRectPath_(ctx, cx, cy, cW, cH, 14);
      ctx.fill();
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.stroke();

      const img = await getReadyGraphicForKeyword_(cat, ch.objectKeyword || ch.label, isPrinterBw, i);
      const icSz = Math.min(cH - 58, cW - 36, 170);
      if (img) ctx.drawImage(img, cx + (cW - icSz) / 2, cy + 12, icSz, icSz);

      ctx.fillStyle = "#0F172A";
      ctx.font = wsCanvasFontStr_("700", 21);
      ctx.textAlign = "center";
      ctx.fillText((ch.optionLetter || String.fromCharCode(65 + i)) + ". " + cleanEnglish(ch.label || ""), cx + cW / 2, cy + cH - 14);
    }

    const fy = workBottomY - 54;
    ctx.fillStyle = "#0F172A";
    ctx.font = wsCanvasFontStr_("700", 20);
    ctx.textAlign = "left";
    ctx.fillText(cleanEnglish(pg.followUpQuestion || "Write your answer:"), padX, fy + 26);
    roundRectPath_(ctx, padX + contentW - 140, fy + 2, 140, 38, 8);
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 18);
  ctx.lineTo(padX + contentW, footerY - 18);
  ctx.stroke();

  ctx.fillStyle = "#475569";
  ctx.font = wsCanvasFontStr_("600", 19);
  ctx.textAlign = "left";
  ctx.fillText(cleanEnglish((currentParams && currentParams.brandFooter) || "© Happy Paws Learning"), padX, footerY);
  ctx.textAlign = "right";
  ctx.fillText("Page " + pg.pageNumber + " of " + generatedPages.length, padX + contentW, footerY);

  return canvas.toDataURL("image/jpeg", 0.94);
}

function renderDetailedAnswerPageToCanvas_(chunk, ansPageNo, totalAnsPages, widthPx, heightPx) {
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, widthPx, heightPx);

  const margin = Math.round(widthPx * 0.042);
  const innerW = widthPx - margin * 2;
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 3;
  roundRectPath_(ctx, margin, margin, innerW, heightPx - margin * 2, 16);
  ctx.stroke();

  const padX = margin + 26;
  const contentW = innerW - 52;

  ctx.fillStyle = "#F8FAFC";
  roundRectPath_(ctx, padX, margin + 22, contentW, 64, 12);
  ctx.fill();
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = wsCanvasFontStr_("700", 30);
  ctx.textAlign = "center";
  ctx.fillText("Teacher Answer Key & Explanations (" + ansPageNo + " / " + totalAnsPages + ")", widthPx / 2, margin + 64);

  const gridTop = margin + 104;
  const gridBottom = heightPx - margin - 46;
  const perCol = Math.ceil(chunk.length / 2) || 1;
  const gapX = 18;
  const gapY = 14;
  const cardW = Math.floor((contentW - gapX) / 2);
  const cardH = Math.floor((gridBottom - gridTop - gapY * (perCol - 1)) / perCol);

  const hFont = wsCanvasFontStr_("700", 20);
  const aFont = wsCanvasFontStr_("700", 19);
  const eFont = wsCanvasFontStr_("600", 18);

  chunk.forEach((p, idx) => {
    const col = idx < perCol ? 0 : 1;
    const row = idx < perCol ? idx : (idx - perCol);
    const cx = padX + col * (cardW + gapX);
    const cy = gridTop + row * (cardH + gapY);

    ctx.fillStyle = "#FFFFFF";
    roundRectPath_(ctx, cx, cy, cardW, cardH, 10);
    ctx.fill();
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "#F1F5F9";
    roundRectPath_(ctx, cx + 2, cy + 2, cardW - 4, 34, 8);
    ctx.fill();

    ctx.fillStyle = "#0F172A";
    ctx.font = hFont;
    ctx.textAlign = "left";
    const headLn = wrapCanvasText_(ctx, "Page " + p.pageNumber + ": " + (p.pageTitle || ""), cardW - 20, hFont);
    ctx.fillText(headLn[0] || "", cx + 12, cy + 25);

    ctx.fillStyle = "#0F766E";
    ctx.font = aFont;
    const ansLn = wrapCanvasText_(ctx, "Answer: " + (p.correctAnswer || ""), cardW - 22, aFont);
    ansLn.slice(0, 2).forEach((ln, lIdx) => {
      ctx.fillText(ln, cx + 12, cy + 58 + lIdx * 23);
    });

    const expStartY = cy + 58 + Math.min(2, ansLn.length) * 23 + 4;
    ctx.fillStyle = "#334155";
    ctx.font = eFont;
    const expLn = wrapCanvasText_(ctx, "Why: " + (p.answerExplanation || ""), cardW - 22, eFont);
    expLn.slice(0, 4).forEach((ln, eIdx) => {
      if (expStartY + eIdx * 22 < cy + cardH - 8) {
        ctx.fillText(ln, cx + 12, expStartY + eIdx * 22);
      }
    });
  });

  ctx.fillStyle = "#475569";
  ctx.font = wsCanvasFontStr_("600", 19);
  ctx.textAlign = "left";
  ctx.fillText(cleanEnglish((currentParams && currentParams.brandFooter) || "© Happy Paws Learning"), padX, heightPx - margin - 16);
  ctx.textAlign = "right";
  ctx.fillText("Answer Key " + ansPageNo + " of " + totalAnsPages, padX + contentW, heightPx - margin - 16);

  return canvas.toDataURL("image/jpeg", 0.94);
}

function renderTeacherGuideAndTermsPageToCanvas_(widthPx, heightPx) {
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, widthPx, heightPx);

  const margin = Math.round(widthPx * 0.045);
  const innerW = widthPx - margin * 2;
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 3;
  roundRectPath_(ctx, margin, margin, innerW, heightPx - margin * 2, 16);
  ctx.stroke();

  const padX = margin + 32;
  const contentW = innerW - 64;

  ctx.fillStyle = "#F8FAFC";
  roundRectPath_(ctx, padX, margin + 28, contentW, 82, 12);
  ctx.fill();
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#0F172A";
  ctx.font = wsCanvasFontStr_("700", 34);
  ctx.textAlign = "center";
  ctx.fillText("Teacher Guide, Standards & Terms of Use", widthPx / 2, margin + 78);

  let y = margin + 148;
  const drawBlock = (heading, bullets) => {
    ctx.fillStyle = "#0F172A";
    ctx.font = wsCanvasFontStr_("700", 26);
    ctx.textAlign = "left";
    ctx.fillText(heading, padX, y);
    y += 34;

    const bFont = wsCanvasFontStr_("600", 21);
    ctx.font = bFont;
    ctx.fillStyle = "#334155";
    bullets.forEach(b => {
      const lines = wrapCanvasText_(ctx, "• " + b, contentW - 16, bFont);
      lines.forEach(ln => {
        ctx.fillText(ln, padX + 10, y);
        y += 28;
      });
      y += 6;
    });
    y += 18;
  };

  drawBlock("1. Packet Overview & Learning Objectives", [
    "Grade Level & Focus: " + cleanEnglish((currentParams && currentParams.grade) || "Grade 1") + " — " + cleanEnglish((currentParams && currentParams.standardTitle) || "Compare Length, Height & Size Logic"),
    "Total Unique Activities: " + generatedPages.length + " printable US Letter (8.5 x 11 inch) student pages plus complete Teacher Answer Key.",
    "Builds deductive reasoning, pattern recognition, attribute sorting, measurement comparison, and reading comprehension."
  ]);

  drawBlock("2. How to Use This Resource in Your Classroom", [
    "No-Prep Classroom Use: Print in grayscale/black-and-white mode for crisp, ink-saving daily copies.",
    "Guided Math & Literacy Centers: Place pages in dry-erase sleeves for reusable small-group stations.",
    "Varied Activity Formats: Combines counting boards, length scale bars, true/false tables, and short stories.",
    "Complete Answer Key: Includes exact solutions and explanations for quick teacher grading."
  ]);

  drawBlock("3. Terms of Use (Happy Paws Learning)", [
    "YES: Print and copy for your own single classroom, homeschool students, or tutoring sessions.",
    "YES: Post inside password-protected student portals (e.g., Google Classroom) for your enrolled students only.",
    "NO: Do not resell, redistribute, share publicly on open websites, or extract clipart graphics for commercial resale."
  ]);

  ctx.fillStyle = "#475569";
  ctx.font = wsCanvasFontStr_("600", 20);
  ctx.textAlign = "center";
  ctx.fillText(cleanEnglish((currentParams && currentParams.brandFooter) || "© Happy Paws Learning · All Rights Reserved"), widthPx / 2, heightPx - margin - 20);

  return canvas.toDataURL("image/jpeg", 0.94);
}