# PC Build Lab

เว็บประกอบคอมพิวเตอร์เสมือนจริงแบบ step-by-step ด้วยโมเดล 3D low-poly (สร้างด้วยโค้ดทั้งหมด ไม่มีไฟล์โมเดลภายนอก) ใช้ React + Three.js + Vite

## รันทดสอบในเครื่อง

```bash
npm install
npm run dev
```

จะเปิดที่ `http://localhost:5173`

## Deploy บน Vercel

### วิธีที่ 1: ผ่าน Vercel CLI (เร็วที่สุด)

```bash
npm install -g vercel
vercel
```

ตอบคำถามตามที่ CLI ถาม (ครั้งแรกจะถาม login/link project) แล้วรอ build เสร็จ จะได้ลิงก์ deploy ทันที

ถ้าต้อง deploy ขึ้น production โดยตรง:

```bash
vercel --prod
```

### วิธีที่ 2: ผ่าน GitHub + Vercel Dashboard

1. สร้าง repo ใหม่บน GitHub แล้ว push โค้ดทั้งโฟลเดอร์นี้ขึ้นไป
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin <URL ของ repo>
   git push -u origin main
   ```
2. เข้า https://vercel.com → New Project → เลือก repo ที่ push ไป
3. Vercel จะตรวจจับว่าเป็นโปรเจกต์ Vite อัตโนมัติ (Build Command: `npm run build`, Output Directory: `dist`) — กด Deploy ได้เลยไม่ต้องตั้งค่าเพิ่ม

## โครงสร้างไฟล์

```
.
├── index.html          จุดเริ่ม HTML
├── src/
│   ├── main.jsx         mount React app
│   └── PCBuildLab.jsx   คอมโพเนนต์หลักทั้งหมด (3D scene + UI)
├── package.json
├── vite.config.js
└── vercel.json          ตั้งค่า SPA routing
```

## ปรับแต่งเพิ่มเติม

- เพิ่ม/ลดอุปกรณ์: แก้ array `PARTS` ใน `src/PCBuildLab.jsx`
- ปรับสีธีม: แก้ object `COLORS` ที่ด้านบนของไฟล์เดียวกัน
- ปรับตำแหน่งติดตั้งอุปกรณ์ในโมเดล 3D: แก้ฟังก์ชัน `getTargetTransform`
