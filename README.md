# tableclub
โต๊ะเพื่อน · Thai board game hub for friends

## การใช้งาน

[เปิดโต๊ะเพื่อน](https://suthiradet.github.io/tableclub/) หรือรันในเครื่องด้วย `python3 -m http.server 8080` ใช้ GitHub Pages จาก main และเปิดครอสเวิร์ดผ่าน Render

ผู้เยี่ยมชมเก็บชื่อและเกมโปรดในเบราว์เซอร์ สมาชิกใช้ Supabase Auth ผ่านลิงก์อีเมลแบบ PKCE ให้เปิดลิงก์ในเบราว์เซอร์ที่ขอ ข้อมูลแยกจากโหมดผู้เยี่ยมชมและโหลดใหม่เมื่อเข้าสู่ระบบหรือรีเฟรช

## การดูแลระบบ

- ใช้ SQL ใน supabase/migrations สำหรับฐานข้อมูลใหม่ โดยเปิด RLS และจำกัดสิทธิ์ตามบัญชี
- config.js ใช้เฉพาะ URL กับ publishable key ห้ามใส่คีย์ผู้ดูแล
- ตั้ง Site URL เป็น https://suthiradet.github.io/tableclub/ และตั้ง SMTP สำหรับบุคคลทั่วไปก่อนปลดข้อความจำกัดทีมทดสอบ
- รหัสเกมใน tc_favorites อ้างอิงลำดับเริ่มที่ 0 ใน app.js คงลำดับเดิมเมื่อเพิ่มเกมและขยายข้อกำหนด game_id ในฐานข้อมูล
- vendor/supabase-2.121.0.js สร้างด้วย esbuild จาก createClient ของ @supabase/supabase-js 2.121.0 แบบ ESM สำหรับเบราว์เซอร์
