# Happy Paws TpT Worksheet Studio (Safe GitHub Edition)

เวอร์ชันปลอดภัยสำหรับอัปโหลดขึ้น **GitHub / GitHub Pages** โดยไม่ฝัง API Key ของ AI ลงในซอร์สโค้ด

## ไฟล์ภายในแพ็กเกจ
- `index.html` — หน้าตาแอป 3 แท็บ, กล่องกรอก Gemini API Key เฉพาะในเครื่อง (`sessionStorage`), ระบบตรวจจุดขัดแย้ง และหน้าต่างแก้ไขรายหน้า
- `styles.css` — สไตล์ธีมสี ฟอนต์ และเลย์เอาต์หน้าจอ
- `layout-engine.js` — ระบบออกแบบรูปแบบอิสระไม่ซ้ำแพทเทิร์น (`counting_board`, `length_scale_bars`, `true_false_table`, `story_focus_card` ฯลฯ) และการเรนเดอร์ Canvas ขนาด `8.5 × 11"`
- `app.js` — ตรรกะหลัก, การเรียก Gemini API แบบปลอดภัยผ่าน `x-goog-api-key`, การแก้ไขรายหน้า และการส่งออก `.PDF` / `.ZIP`

## วิธีใช้งานบน GitHub Pages
1. แตกไฟล์ ZIP แล้วอัปโหลดไฟล์ทั้งหมดขึ้น Repository บน GitHub
2. เปิด **Settings > Pages** แล้วเลือก Branch `main` (`/root`) เพื่อเปิดใช้งาน GitHub Pages
3. เปิดลิงก์เว็บ กรอก Gemini API Key เฉพาะในเครื่องเมื่อต้องการใช้ AI หรือกดสร้างใบงานทดสอบได้ทันที