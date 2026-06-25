import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";

/* ============================================================
   PC BUILD LAB
   Blueprint-style step-by-step PC building visualizer.
   All geometry is procedural low-poly (no external model files).
   ============================================================ */

const COLORS = {
  bg: /*0x142440*/"#c1dfea",
  bgHex: "#142440",
  line: "#3d6b99",
  lineDim: "#274a6b",
  accent: "#5ec8f8",
  warn: "#f2b33d",
  text: "#eaf2f8",
  textDim: "#8fa9bf",
  panel: "#13243b",
  panelBorder: "#234260",
};

/* ---------- Part definitions ----------
   Note: the case itself is built directly into the scene on load
   (it's the container everything else gets installed into), so it
   is NOT part of the draggable step list below. */
const PARTS = [
  {
    id: "psu",
    name: "พาวเวอร์ซัพพลาย",
    short: "PSU",
    desc: "แปลงไฟฟ้ากระแสสลับ (AC) จากปลั๊กเป็นไฟกระแสตรง (DC) จ่ายพลังงานให้ทุกอุปกรณ์ในเครื่อง",
  },
  {
    id: "mobo",
    name: "เมนบอร์ด",
    short: "MOBO",
    desc: "แผงวงจรหลักที่เชื่อมต่อ CPU, RAM, การ์ดจอ และอุปกรณ์อื่น ๆ เข้าด้วยกัน",
  },
  {
    id: "cpu",
    name: "ซีพียู",
    short: "CPU",
    desc: "หน่วยประมวลผลกลาง สมองของคอมพิวเตอร์ที่คำนวณและประมวลผลคำสั่งทั้งหมด",
  },
  {
    id: "cooler",
    name: "ฮีตซิงค์ระบายความร้อน",
    short: "COOLER",
    desc: "ระบายความร้อนออกจาก CPU ด้วยพัดลมและแผ่นโลหะนำความร้อน ป้องกันการโอเวอร์ฮีท",
  },
  {
    id: "ram",
    name: "แรม",
    short: "RAM",
    desc: "หน่วยความจำชั่วคราวที่เก็บข้อมูลระหว่างประมวลผล ยิ่งมากยิ่งรันหลายโปรแกรมพร้อมกันได้ลื่นขึ้น",
  },
  {
    id: "storage",
    name: "หน่วยเก็บข้อมูล (SSD)",
    short: "SSD",
    desc: "อุปกรณ์จัดเก็บข้อมูลถาวร เช่น ระบบปฏิบัติการ โปรแกรม และไฟล์ต่าง ๆ",
  },
  {
    id: "gpu",
    name: "การ์ดจอ",
    short: "GPU",
    desc: "ประมวลผลภาพและกราฟิก สำคัญมากสำหรับการเล่นเกมและงานตัดต่อ/เรนเดอร์",
  },
  {
    id: "fans",
    name: "พัดลมเคส",
    short: "FAN",
    desc: "ช่วยหมุนเวียนอากาศภายในเคส ดึงอากาศเย็นเข้าและไล่อากาศร้อนออก",
  },
  {
    id: "monitor",
    name: "จอมอนิเตอร์",
    short: "MONITOR",
    desc: "อุปกรณ์แสดงผลภาพจากคอมพิวเตอร์ให้ผู้ใช้มองเห็น",
  },
  {
    id: "keyboard",
    name: "คีย์บอร์ด",
    short: "KEYBOARD",
    desc: "อุปกรณ์รับข้อมูลแบบพิมพ์ ใช้สั่งงานและป้อนข้อมูลเข้าสู่คอมพิวเตอร์",
  },
  {
    id: "mouse",
    name: "เมาส์",
    short: "MOUSE",
    desc: "อุปกรณ์รับข้อมูลใช้ชี้และคลิกควบคุมตัวชี้บนหน้าจอ",
  },
];

/* ---------- Low-poly geometry builders ---------- */
function makeMat(hex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.35,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
  });
}

function buildCase() {
  const g = new THREE.Group();
  const matBody = makeMat(0x2a3f5c, { metalness: 0.45, roughness: 0.45 });
  const matEdge = makeMat(0x5ec8f8, { metalness: 0.15, roughness: 0.5 });

  const W = 3.6, H = 4.2, D = 3.4;

  // side panel (transparent-ish glass look) - left open side toward camera
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.12), matBody);
  back.position.set(0, 0, -D / 2);
  g.add(back);

  const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), matBody);
  bottom.position.set(0, -H / 2, 0);
  g.add(bottom);

  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), matBody);
  top.position.set(0, H / 2, 0);
  g.add(top);

  const right = new THREE.Mesh(new THREE.BoxGeometry(0.12, H, D), matBody);
  right.position.set(W / 2, 0, 0);
  g.add(right);

  // left panel = glass (semi transparent), front edge frame only
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, H * 0.94, D * 0.92),
    makeMat(0x5ec8f8, { transparent: true, opacity: 0.08, metalness: 0, roughness: 0.1 })
  );
  glass.position.set(-W / 2, 0, 0);
  g.add(glass);

  // front frame bars (open front, just edges to read as a case)
  const frameMatGeom = new THREE.BoxGeometry(0.1, H, 0.1);
  [[-W / 2, D / 2], [W / 2, D / 2]].forEach(([x, z]) => {
    const m = new THREE.Mesh(frameMatGeom, matEdge);
    m.position.set(x, 0, z);
    g.add(m);
  });

  // standoffs hint (small base feet)
  const footGeom = new THREE.BoxGeometry(0.4, 0.15, 0.4);
  const footMat = makeMat(0x0c1620, { metalness: 0.1, roughness: 0.9 });
  [[-W / 2 + 0.3, -D / 2 + 0.3], [W / 2 - 0.3, -D / 2 + 0.3], [-W / 2 + 0.3, D / 2 - 0.3], [W / 2 - 0.3, D / 2 - 0.3]].forEach(([x, z]) => {
    const f = new THREE.Mesh(footGeom, footMat);
    f.position.set(x, -H / 2 - 0.12, z);
    g.add(f);
  });

  g.userData.dims = { W, H, D };
  return g;
}

function buildPSU() {
  const g = new THREE.Group();
  const mat = makeMat(0x3a4a63, { metalness: 0.55, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), mat);
  g.add(body);
  // fan grille hint - ring of small cylinders
  const fanMat = makeMat(0x223044, { metalness: 0.25, roughness: 0.7 });
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 16), fanMat);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(0, -0.47, 0);
  g.add(fan);
  // cable stub
  const cableMat = makeMat(0x1c2838, { metalness: 0.15, roughness: 0.8 });
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 8), cableMat);
  cable.rotation.z = Math.PI / 2;
  cable.position.set(0.9, 0.2, 0);
  g.add(cable);
  return g;
}

function buildMotherboard() {
  const g = new THREE.Group();
  const pcb = makeMat(0x1c6b4f, { metalness: 0.15, roughness: 0.6 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 2.9), pcb);
  g.add(board);

  // Note: this board is built flat (lying in the XZ plane) and then the
  // WHOLE assembly (board + CPU + cooler + RAM + storage + GPU, added as
  // siblings at install time) gets rotated -90° around X so it stands
  // upright against the case's back wall. Because of how that rotation
  // maps axes, all "component-facing" surfaces here are placed on the
  // *-Y* side (negative y) so they end up facing the camera once the
  // board is standing up. Local +Z becomes world "up" after rotation,
  // so higher local Z = mounted higher on the upright board.

  // CPU socket outline
  const socketMat = makeMat(0x2e4a5e, { metalness: 0.3, roughness: 0.55 });
  const socket = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.7), socketMat);
  socket.position.set(0.4, -0.05, 0.5);
  g.add(socket);

  // RAM slots (4)
  const slotMat = makeMat(0x36546b, { metalness: 0.4, roughness: 0.45 });
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 1.1), slotMat);
    slot.position.set(1.05 + i * 0.13, -0.05, -0.4);
    g.add(slot);
  }

  // PCIE slot for GPU
  const pcie = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.16), slotMat);
  pcie.position.set(-0.3, -0.05, -1.0);
  g.add(pcie);

  // M.2 slot
  const m2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.15), makeMat(0x4a6580));
  m2.position.set(-0.8, -0.04, 0.9);
  g.add(m2);

  // small chipset caps scattered
  const capMat = makeMat(0x223344, { metalness: 0.55 });
  for (let i = 0; i < 8; i++) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 6), capMat);
    cap.position.set(-1.0 + Math.random() * 0.6, -0.07, 1.0 - Math.random() * 0.8);
    g.add(cap);
  }

  g.userData.socketPos = new THREE.Vector3(0.4, -0.08, 0.5);
  g.userData.ramPos = new THREE.Vector3(1.2, -0.08, -0.4);
  g.userData.pciePos = new THREE.Vector3(-0.3, -0.1, -1.0);
  g.userData.m2Pos = new THREE.Vector3(-0.8, -0.06, 0.9);
  return g;
}

function buildCPU() {
  const g = new THREE.Group();
  const base = makeMat(0x3a3f48, { metalness: 0.65, roughness: 0.25 });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.68), base);
  g.add(lid);
  const pcb = makeMat(0x1f5c42, { metalness: 0.15, roughness: 0.7 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.02, 0.72), pcb);
  board.position.y = -0.035;
  g.add(board);
  // small notch indicator
  const notch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), makeMat(COLORS.accent, { emissive: 0x1a3a4a, emissiveIntensity: 0.4 }));
  notch.position.set(0.3, 0.03, 0.3);
  g.add(notch);
  return g;
}

function buildCooler() {
  const g = new THREE.Group();
  // Base block sits on the CPU, fins/fan extend along the group's local
  // +Y axis (this group gets rotation.x = +PI/2 at install time, which
  // sends local +Y -> world +Z, so the whole tower correctly points
  // toward the camera/case-front instead of into the back wall).
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), makeMat(0x8a96a0, { metalness: 0.85 }));
  base.position.y = 0.05;
  g.add(base);

  // heatpipes running up from the base
  const pipeMat = makeMat(0xcc8855, { metalness: 0.9, roughness: 0.2 });
  for (let i = 0; i < 3; i++) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), pipeMat);
    pipe.position.set(-0.15 + i * 0.15, 0.32, 0);
    g.add(pipe);
  }

  // fin stack - plates perpendicular to the tower's long axis, stacked
  // along local Y (height of the tower)
  const finMat = makeMat(0xb8c4cc, { metalness: 0.8, roughness: 0.25 });
  for (let i = 0; i < 9; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.55), finMat);
    fin.position.set(0, 0.22 + i * 0.065, 0);
    g.add(fin);
  }

  // fan, disc face pointing along local +Z (so it ends up facing world
  // -Y... instead we want it facing the same direction the tower points,
  // local +Y) - mount the fan on the side of the fin stack facing +Z so
  // it draws air through the fins toward the camera once rotated.
  const fanMat = makeMat(0x2c3c4e);
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 16), fanMat);
  fanRing.position.set(0, 0.5, 0.3);
  g.add(fanRing);
  const fanBladeMat = makeMat(0x46596c, { transparent: true, opacity: 0.85 });
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.5, 0.3);
  for (let i = 0; i < 5; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.02), fanBladeMat);
    blade.rotation.z = (i / 5) * Math.PI * 2;
    blade.translateX(0.14);
    bladeGroup.add(blade);
  }
  g.add(bladeGroup);
  g.userData.spinPart = bladeGroup;

  return g;
}

function buildRAM() {
  const g = new THREE.Group();
  const pcb = makeMat(0x1d5c43, { metalness: 0.15, roughness: 0.6 });
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.0, 0.02), pcb);
  g.add(stick);
  const heatspreader = makeMat(0x4a6075, { metalness: 0.6, roughness: 0.3 });
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.05), heatspreader);
  g.add(cover);
  // accent stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.05, 0.052), makeMat(COLORS.accent, { emissive: 0x1a3a4a, emissiveIntensity: 0.3 }));
  stripe.position.y = 0.3;
  g.add(stripe);
  return g;
}

function buildStorage() {
  const g = new THREE.Group();
  const pcb = makeMat(0x223344, { metalness: 0.25, roughness: 0.55 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.22), pcb);
  g.add(board);
  const chip = makeMat(0x3a4f63, { metalness: 0.45, roughness: 0.4 });
  const controller = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.14), chip);
  controller.position.set(-0.2, 0.03, 0);
  g.add(controller);
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.005, 0.18), makeMat(COLORS.accent, { emissive: 0x0a2030, emissiveIntensity: 0.2 }));
  label.position.set(0.1, 0.025, 0);
  g.add(label);
  return g;
}

function buildGPU() {
  const g = new THREE.Group();
  const shroud = makeMat(0x4a5d70, { metalness: 0.45, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.4, 0.85), shroud);
  g.add(body);
  // fans
  const fanMat = makeMat(0x36495c, { metalness: 0.3 });
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 16), fanMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(-0.45 + i * 0.9, 0.22, 0);
    g.add(ring);
  }
  // backplate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.04, 0.85), makeMat(0x5c7086, { metalness: 0.7 }));
  plate.position.y = -0.22;
  g.add(plate);
  // PCIe bracket
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.85), makeMat(0x46596c, { metalness: 0.6 }));
  bracket.position.set(-1.0, -0.1, 0);
  g.add(bracket);
  // accent strip - bright glow so the card reads clearly even in shadow
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.04, 0.05), makeMat(COLORS.accent, { emissive: 0x5ec8f8, emissiveIntensity: 1.1 }));
  strip.position.set(0, 0.21, 0.43);
  g.add(strip);
  return g;
}

function buildFan() {
  const g = new THREE.Group();
  const frameMat = makeMat(0x2e3d4e, { metalness: 0.35, roughness: 0.5 });
  const hubMat = makeMat(0x223344, { metalness: 0.3 });
  const bladeMat = makeMat(0x4a5d70, { transparent: true, opacity: 0.85 });
  const ringMat = makeMat(COLORS.accent, { emissive: 0x5ec8f8, emissiveIntensity: 0.8 });

  // Two fan units stacked vertically (local Y), matching the reference
  // photos where the case's side panel has a vertical pair of intake fans.
  for (let unit = 0; unit < 2; unit++) {
    const offsetY = unit === 0 ? 0.52 : -0.52;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.18), frameMat);
    frame.position.y = offsetY;
    g.add(frame);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 12), hubMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.y = offsetY;
    g.add(hub);

    const bladeGroup = new THREE.Group();
    // bladeGroup.position.y = offsetY;
    bladeGroup.position.y = -0.15;
    for (let i = 0; i < 7; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.1), bladeMat);
      blade.rotation.y = (i / 7) * Math.PI * 2;
      blade.rotation.z = Math.PI / 2;
      blade.translateX(0.2);
      bladeGroup.add(blade);
    }
    g.add(bladeGroup);
    //พัดลมเก่า
    /*if (!g.userData.spinParts) g.userData.spinParts = [];
    g.userData.spinParts.push(bladeGroup);*/
    //พัดลมใหม่
    if (!g.userData.caseFans) g.userData.caseFans = [];
    g.userData.caseFans.push(bladeGroup);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.025, 8, 20), ringMat);
    ring.position.y = offsetY;
    g.add(ring);
  }

  return g;
}

function buildMonitor() {
  const g = new THREE.Group();
  const screenMat = makeMat(0x1a3550, { metalness: 0.1, roughness: 0.2, emissive: 0x1d4d70, emissiveIntensity: 0.5 });
  const bezelMat = makeMat(0x2e3d4e, { metalness: 0.35, roughness: 0.5 });

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 0.08), bezelMat);
  g.add(bezel);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 0.02), screenMat);
  screen.position.z = 0.05;
  g.add(screen);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), bezelMat);
  neck.position.set(0, -1.05, -0.1);
  g.add(neck);

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.55), bezelMat);
  base.position.set(0, -1.32, -0.1);
  g.add(base);

  return g;
}

function buildKeyboard() {
  const g = new THREE.Group();
  const bodyMat = makeMat(0x2e3d4e, { metalness: 0.35, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.75), bodyMat);
  g.add(body);
  const keyMat = makeMat(0x46596c, { metalness: 0.2, roughness: 0.55 });
  const cols = 18, rows = 5;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.09), keyMat);
      key.position.set(-1.0 + c * 0.115, 0.07, -0.28 + r * 0.13);
      g.add(key);
    }
  }
  // accent underglow line
  const glow = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.02, 0.02), makeMat(COLORS.accent, { emissive: 0x1a3a4a, emissiveIntensity: 0.5 }));
  glow.position.set(0, 0.03, 0.39);
  g.add(glow);
  return g;
}

function buildMouse() {
  const g = new THREE.Group();
  const bodyMat = makeMat(0x36475a, { metalness: 0.4, roughness: 0.4 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bodyMat);
  body.scale.set(1, 0.55, 1.5);
  g.add(body);
  const scrollMat = makeMat(0x223344, { metalness: 0.3 });
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 8), scrollMat);
  scroll.rotation.z = Math.PI / 2;
  scroll.position.set(0, 0.16, 0.05);
  g.add(scroll);
  const accent = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.5), makeMat(COLORS.accent, { emissive: 0x1a3a4a, emissiveIntensity: 0.5 }));
  accent.position.set(0, 0.05, 0);
  g.add(accent);
  return g;
}

const CASE_INFO = {
  short: "CASE",
  name: "เคสคอมพิวเตอร์",
  desc: "โครงสร้างภายนอกที่บรรจุและป้องกันอุปกรณ์ทั้งหมด ช่วยจัดระเบียบการระบายอากาศและสายไฟ",
};

const BUILDERS = {
  case: buildCase,
  psu: buildPSU,
  mobo: buildMotherboard,
  cpu: buildCPU,
  cooler: buildCooler,
  ram: buildRAM,
  storage: buildStorage,
  gpu: buildGPU,
  fans: buildFan,
  monitor: buildMonitor,
  keyboard: buildKeyboard,
  mouse: buildMouse,
};

/* Target local position/rotation/scale (relative to case group) per part,
   chosen to visually make sense inside/around the case build. */
/* Case local space (case group origin at its center):
     x: -1.8 (left/glass side)  to  1.8 (right side)
     y: -2.1 (bottom)            to  2.1 (top)
     z: -1.7 (back wall)         to  1.7 (front opening, camera side)

   Matching the real reference photos: the motherboard is mounted UPRIGHT
   flush against the back wall (not lying flat like a tray). It was
   originally built as a flat panel lying in the XZ plane, with its
   components placed on the local -Y face (see buildMotherboard) and its
   "depth" axis (local Z, where higher Z = higher up the board, i.e. the
   CPU/RAM area vs. the PCIe area) running front-to-back.

   To stand it up, the whole board gets rotation.x = -PI/2, which sends:
     local +Z (up-the-board axis)      -> world +Y (up)        ✓
     local -Y (component-facing side)  -> world +Z (toward camera) ✓
   So MOBO_POS + R(-90,X) @ localOffset gives the correct world position
   for anything mounted "on" the board (CPU, in practice). Parts that
   stick OUT from the board (cooler fan, RAM, GPU) are handled with their
   own appropriate rotation - worked out per-part below - since a single
   rotation can't correctly orient every attached part at once. */
const MOBO_POS = [-0.15, -0.2, -1.55];
const MOBO_ROT = [-Math.PI / 2, 0, 0];

function rotX(v, theta) {
  const c = Math.cos(theta), s = Math.sin(theta);
  return [v[0], c * v[1] - s * v[2], s * v[1] + c * v[2]];
}
function addVec(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}
function mountOnBoard(localOffset) {
  return addVec(MOBO_POS, rotX(localOffset, MOBO_ROT[0]));
}

const MOBO_SOCKET_LOCAL = [0.4, -0.08, 0.5];
const MOBO_RAM_LOCAL = [1.2, -0.08, -0.4];
const MOBO_PCIE_LOCAL = [-0.3, -0.1, -1.0];
const MOBO_M2_LOCAL = [-0.8, -0.06, 0.9];

function getTargetTransform(id) {
  switch (id) {
    case "psu":
      // Bottom of the case, with clearance from the side wall so its
      // cable stub doesn't poke through the case panel.
      return { pos: [0.55, -1.6, -1.1], rot: [0, 0, 0], scale: 0.95 };
    case "mobo":
      // Mounted upright against the back wall, matching a real case.
      return { pos: MOBO_POS, rot: MOBO_ROT, scale: 1 };
    case "cpu":
      // A flat lid sitting right on the socket - same rotation as the
      // board itself, since it mounts flush against it.
      return { pos: mountOnBoard(MOBO_SOCKET_LOCAL), rot: MOBO_ROT, scale: 1 };
    case "cooler":
      // Rebuilt with height along its own +Y and fan facing +Z by
      // default, so it already stands correctly without extra rotation -
      // just sits right on top of the CPU, pushed slightly toward the
      // camera so the fan isn't buried against the board.
      return {
        pos: mountOnBoard([MOBO_SOCKET_LOCAL[0], MOBO_SOCKET_LOCAL[1] - 0.3, MOBO_SOCKET_LOCAL[2] - 0.3]),
        rot: [0, 0, 0],
        scale: 0.85,
      };
    case "ram":
      // RAM sticks are already tall along world Y in their own geometry,
      // so no rotation is needed at all - just position them standing in
      // the slot area, slightly out from the board toward the camera.
      return { pos: mountOnBoard([MOBO_RAM_LOCAL[0], MOBO_RAM_LOCAL[1] - 0.06, MOBO_RAM_LOCAL[2]]), rot: [0, 0, 0], scale: 0.8 };
    case "storage":
      // Small M.2 board mounted flush against the motherboard.
      return {
        pos: mountOnBoard(//MOBO_M2_LOCAL
          [
            MOBO_M2_LOCAL[0], // แกนซ้าย-ขวา (บนเมนบอร์ด)
            MOBO_M2_LOCAL[1] - 0.06, // แกนชิด-ห่าง (หน้าบอร์ดลอย-จม)
            MOBO_M2_LOCAL[2]  // แกนขึ้น-ลง (แนวตั้งของเคส)
          ]
        ), rot: [/*0, 0, Math.PI / 2*/Math.PI / 2, 0, 0], scale: 0.85
      };
    case "gpu":
      // A real GPU plugs in horizontally below the CPU and sticks straight
      // out toward the camera - its long axis is already horizontal in
      // its own geometry, so no rotation is needed, just position it
      // below the CPU/socket area, close to the board like a real PCIe
      // card (not floating far out in open space).
      return { pos: [-0.35, -0.65, -1.0], rot: [0, 0, 0], scale: 0.85 };
    case "fans":
      // Mounted on the side wall, matching the reference photos where
      // intake fans line up vertically on the right-hand panel.
      return { pos: [1.62, 0.1, 0.2], rot: [0, Math.PI / 2, 0], scale: 0.85 };
    case "monitor":
      // Floats above the case, like sitting on a desk behind/above it.
      return { pos: [0, 3.6, /*-0.4*/1], rot: [0, 0, 0], scale: 1.05 };
    case "keyboard":
      // Flat on the same ground level as the case's feet, clearly in front
      // of the case opening (not underneath it).
      return { pos: [-0.9, -2.0, 3.0], rot: [0, 0, 0], scale: 0.9 };
    case "mouse":
      // Beside the keyboard, same floor height.
      return { pos: [/*1.5*/1, -2, 3.0], rot: [0, 0, 0], scale: 0.9 };
    default:
      return { pos: [0, 0, 0], rot: [0, 0, 0], scale: 1 };
  }
}

/* Starting "tray" positions are randomized inline at install time instead. */

/* ============================================================
   Main Component
   ============================================================ */
export default function PCBuildLab() {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const groupsRef = useRef({}); // id -> THREE.Group (installed parts, parented to caseGroup)
  const shellMeshesRef = useRef([]); // case's own static meshes, for hover detection
  const caseGroupRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());
  const animatingRef = useRef(false);
  const fansRef = useRef([]);
  const caseFansRef = useRef([]);
  const frameRef = useRef(0);
  const orbitRef = useRef({ theta: 0.5, phi: 1.15, radius: 11, dragging: false, lastX: 0, lastY: 0 });

  const [installed, setInstalled] = useState({}); // id -> true
  const [currentStep, setCurrentStep] = useState(0);
  const [hoverInfo, setHoverInfo] = useState(null); // { id, x, y }
  const [animating, setAnimating] = useState(false);
  const [dragOverScene, setDragOverScene] = useState(false);
  const [completed, setCompleted] = useState(false);

  const nextPart = PARTS[currentStep];

  /* ---------- Three.js setup ---------- */
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.bg);
    scene.fog = new THREE.Fog(COLORS.bg, 20, 34);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      40,
      mount.clientWidth / mount.clientHeight,
      0.1,
      100
    );
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = false;
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting — bright enough to clearly read every part's color/shape
    const hemi = new THREE.HemisphereLight(0xbfe0ff, 0x1c3550, 1.3);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xffffff, 1.3);
    dir.position.set(6, 10, 8);
    scene.add(dir);
    const dirFill = new THREE.DirectionalLight(0xeaf2f8, 0.7);
    dirFill.position.set(-5, 4, -6);
    scene.add(dirFill);
    const rim = new THREE.PointLight(0x5ec8f8, 0.9, 30);
    rim.position.set(-6, 2, 4);
    scene.add(rim);
    const fillBlue = new THREE.PointLight(0x6f9fd0, 0.7, 30);
    fillBlue.position.set(4, -4, -6);
    scene.add(fillBlue);
    // Interior light: aimed straight into the case cavity from the front,
    // since the case is mostly an enclosed box and would otherwise stay dark.
    const interior = new THREE.PointLight(0xffffff, 1.6, 14);
    interior.position.set(0, 0.5, 3.5);
    scene.add(interior);
    const interiorBack = new THREE.PointLight(0xcfe8ff, 0.8, 12);
    interiorBack.position.set(0, 1.5, -1);
    scene.add(interiorBack);

    // Grid floor (blueprint style)
    const grid = new THREE.GridHelper(40, 40, 0x335f8a, 0x21405c);
    grid.position.y = -3.4;
    scene.add(grid);

    // Case group — everything else (installed parts) will be parented to this
    // so their positions stay relative to the case's local space.
    const caseGroup = buildCase();
    caseGroup.position.set(0, 0.2, 0);
    scene.add(caseGroup);
    caseGroupRef.current = caseGroup;

    // Snapshot the case's own shell meshes (panels/frame/feet) BEFORE any
    // parts get added as children, so hover-raycasting can distinguish
    // "the case itself" from "a part installed inside the case".
    const caseShellMeshes = [...caseGroup.children];
    shellMeshesRef.current = caseShellMeshes;

    // Subtle floating particles (blueprint dust) - small points
    const particleGeom = new THREE.BufferGeometry();
    const particleCount = 60;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    particleGeom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({ color: 0x3d6b99, size: 0.035, transparent: true, opacity: 0.5 });
    const particles = new THREE.Points(particleGeom, particleMat);
    scene.add(particles);

    function updateCamera() {
      const o = orbitRef.current;
      const x = o.radius * Math.sin(o.phi) * Math.sin(o.theta);
      const y = o.radius * Math.cos(o.phi);
      const z = o.radius * Math.sin(o.phi) * Math.cos(o.theta);
      camera.position.set(x, y, z);
      camera.lookAt(0, 0, 0);
    }
    updateCamera();

    let raf;
    const clock = new THREE.Clock();

    function animate() {
      raf = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      frameRef.current += dt;

      // gentle ambient particle drift
      particles.rotation.y += dt * 0.01;

      // spin any fan blade groups
      fansRef.current.forEach((bladeGroup) => {
        //bladeGroup.rotation.x += dt * 6;
        bladeGroup.rotation.z += dt * 6;
      });

      // พัดลมเคส หมุนแยกอิสระ (ปรับเปลี่ยนแกน หรือปรับความเร็วตรงนี้ได้เลย ไม่กระทบ Cooler)
      if (caseFansRef.current) {
        caseFansRef.current.forEach((caseFan) => {
          caseFan.rotation.y += dt * 12; // ตัวอย่าง: สั่งให้พัดลมเคสหมุนเร็วกว่า 2 เท่า
        });
      }

      // gentle camera auto-breathe only when not dragging
      if (!orbitRef.current.dragging) {
        updateCamera();
      }

      renderer.render(scene, camera);
    }
    animate();

    function handleResize() {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    }
    window.addEventListener("resize", handleResize);

    // Orbit controls (simple drag to rotate)
    function onPointerDown(e) {
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
    }
    function onPointerUp() {
      orbitRef.current.dragging = false;
    }
    function onPointerMove(e) {
      const o = orbitRef.current;
      if (o.dragging) {
        const dx = e.clientX - o.lastX;
        const dy = e.clientY - o.lastY;
        o.theta -= dx * 0.005;
        o.phi = Math.min(Math.max(o.phi - dy * 0.005, 0.4), 1.9);
        o.lastX = e.clientX;
        o.lastY = e.clientY;
        updateCamera();
      }
      // hover raycast handled separately (throttled via rAF state) below
      handleHoverRaycast(e);
    }
    function onWheel(e) {
      e.preventDefault();
      orbitRef.current.radius = Math.min(Math.max(orbitRef.current.radius + e.deltaY * 0.01, 6), 18);
    }

    function handleHoverRaycast(e) {
      const rect = mount.getBoundingClientRect();
      mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycasterRef.current.setFromCamera(mouseRef.current, camera);

      const installedGroups = Object.entries(groupsRef.current).map(([id, grp]) => ({ id, grp }));
      let found = null;
      for (const { id, grp } of installedGroups) {
        const intersects = raycasterRef.current.intersectObjects(grp.children, true);
        if (intersects.length > 0) {
          found = id;
          break;
        }
      }
      if (!found) {
        const shellHits = raycasterRef.current.intersectObjects(shellMeshesRef.current, true);
        if (shellHits.length > 0) {
          found = "case";
        }
      }
      setHoverInfo((prev) => {
        if (found) {
          return { id: found, x: e.clientX, y: e.clientY };
        }
        return null;
      });
    }

    mount.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    mount.addEventListener("pointermove", onPointerMove);
    mount.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", handleResize);
      mount.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("wheel", onWheel);
      renderer.dispose();
      if (renderer.domElement && mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  /* ---------- Install a part with fly-in animation ---------- */
  const installPart = useCallback(
    (id) => {
      if (animatingRef.current) return;
      if (installed[id]) return;
      const caseGroup = caseGroupRef.current;
      if (!caseGroup) return;

      const builder = BUILDERS[id];
      const mesh = builder();
      const target = getTargetTransform(id);

      // starting position: above and to the left, slightly randomized, rotated
      const start = new THREE.Vector3(
        -7 + Math.random() * 0.6,
        3.5 + Math.random() * 0.6,
        2 + Math.random() * 0.6
      );
      mesh.position.copy(start);
      mesh.rotation.set(0.6, -0.8, 0.3);
      mesh.scale.setScalar(0.001);

      caseGroup.add(mesh);
      groupsRef.current[id] = mesh;

      // collect spinning blade groups for ambient animation
      if (mesh.userData.spinPart) {
        fansRef.current.push(mesh.userData.spinPart);
      }
      if (mesh.userData.spinParts) {
        fansRef.current.push(...mesh.userData.spinParts);
      }
      if (mesh.userData.caseFans) {
        if (!caseFansRef.current) caseFansRef.current = [];
        caseFansRef.current.push(...mesh.userData.caseFans);
      }
      mesh.traverse((child) => {
        if (child.userData && child.userData.spinPart) {
          fansRef.current.push(child.userData.spinPart);
        }
        if (child.userData && child.userData.spinParts) {
          fansRef.current.push(...child.userData.spinParts);
        }
      });

      animatingRef.current = true;
      setAnimating(true);

      const targetPos = new THREE.Vector3(...target.pos);
      const targetRot = new THREE.Euler(...target.rot);
      const targetScale = target.scale;

      const duration = 900; // ms
      const startTime = performance.now();

      function easeOutBack(t) {
        const c1 = 1.4;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      }
      function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
      }

      function step() {
        const now = performance.now();
        const t = Math.min((now - startTime) / duration, 1);
        const easedPos = easeOutCubic(t);
        const easedScale = easeOutBack(Math.min(t * 1.05, 1));

        mesh.position.lerpVectors(start, targetPos, easedPos);
        mesh.rotation.x = mesh.rotation.x + (targetRot.x - mesh.rotation.x) * 0.18;
        mesh.rotation.y = mesh.rotation.y + (targetRot.y - mesh.rotation.y) * 0.18;
        mesh.rotation.z = mesh.rotation.z + (targetRot.z - mesh.rotation.z) * 0.18;
        const s = Math.max(easedScale, 0.001) * targetScale;
        mesh.scale.setScalar(s);

        if (t < 1) {
          requestAnimationFrame(step);
        } else {
          mesh.position.copy(targetPos);
          mesh.rotation.copy(targetRot);
          mesh.scale.setScalar(targetScale);
          animatingRef.current = false;
          setAnimating(false);
          setInstalled((prev) => {
            const next = { ...prev, [id]: true };
            return next;
          });
          setCurrentStep((prevStep) => {
            const nextStep = prevStep + 1;
            if (nextStep >= PARTS.length) {
              setCompleted(true);
            }
            return nextStep;
          });
        }
      }
      requestAnimationFrame(step);
    },
    [installed]
  );

  /* ---------- Drag and drop handlers (HTML5 DnD onto the canvas) ---------- */
  const handleDragStart = (e, id) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
  };
  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOverScene(true);
  };
  const handleDragLeave = () => setDragOverScene(false);
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOverScene(false);
    const id = e.dataTransfer.getData("text/plain");
    if (id === nextPart?.id) {
      installPart(id);
    }
  };

  const progressPct = Math.round((currentStep / PARTS.length) * 100);

  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        background: COLORS.bgHex,
        color: COLORS.text,
        fontFamily: "'Inter', system-ui, sans-serif",
        display: "flex",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; }
        .mono { font-family: 'Space Mono', monospace; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-thumb { background: ${COLORS.line}; border-radius: 3px; }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 0px 0px rgba(94,200,248,0.0); }
          50% { box-shadow: 0 0 18px 2px rgba(94,200,248,0.35); }
        }
        @keyframes blueprintScan {
          0% { background-position: 0 0; }
          100% { background-position: 0 -200px; }
        }
        .part-card {
          transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
        }
        .part-card:hover {
          transform: translateX(2px);
        }
        .part-card.active {
          animation: pulseGlow 2s ease-in-out infinite;
        }
        .fade-in {
          animation: fadeIn 0.4s ease both;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* ---------------- LEFT PANEL ---------------- */}
      <div
        style={{
          width: 320,
          minWidth: 320,
          height: "100%",
          background: COLORS.panel,
          borderRight: `1px solid ${COLORS.panelBorder}`,
          display: "flex",
          flexDirection: "column",
          zIndex: 2,
        }}
      >
        <div style={{ padding: "20px 20px 14px", borderBottom: `1px solid ${COLORS.panelBorder}` }}>
          <div className="mono" style={{ fontSize: 11, color: COLORS.accent, letterSpacing: 1.5, marginBottom: 4 }}>
            PC BUILD LAB
          </div>
          <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.3 }}>
            ประกอบคอมพิวเตอร์ทีละชิ้น
          </div>
          <div style={{ fontSize: 12.5, color: COLORS.textDim, marginTop: 6, lineHeight: 1.5 }}>
            ลากชิ้นส่วนที่ไฮไลต์ไปวางบนโมเดล 3D ทางขวา หรือคลิกปุ่ม "ติดตั้ง" — เลื่อนเมาส์ชี้อุปกรณ์ที่ติดตั้งแล้วเพื่อดูข้อมูล
          </div>
        </div>

        {/* progress bar */}
        <div style={{ padding: "14px 20px 10px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span className="mono" style={{ fontSize: 10.5, color: COLORS.textDim, letterSpacing: 1 }}>
              ความคืบหน้า
            </span>
            <span className="mono" style={{ fontSize: 10.5, color: COLORS.accent }}>
              {currentStep}/{PARTS.length}
            </span>
          </div>
          <div style={{ height: 6, background: "#0a1420", borderRadius: 3, overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${progressPct}%`,
                background: `linear-gradient(90deg, ${COLORS.line}, ${COLORS.accent})`,
                transition: "width 0.5s ease",
              }}
            />
          </div>
        </div>

        {/* parts list */}
        <div style={{ flex: 1, overflowY: "auto", padding: "8px 14px 14px" }}>
          {PARTS.map((part, idx) => {
            const isInstalled = !!installed[part.id];
            const isActive = idx === currentStep && !completed;
            const isLocked = idx > currentStep;
            return (
              <div
                key={part.id}
                draggable={isActive && !animating}
                onDragStart={(e) => isActive && handleDragStart(e, part.id)}
                onClick={() => isActive && !animating && installPart(part.id)}
                className={`part-card ${isActive ? "active" : ""}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 12px",
                  marginBottom: 6,
                  borderRadius: 8,
                  border: `1px solid ${isActive ? COLORS.accent : isInstalled ? COLORS.lineDim : "#1c2c3c"}`,
                  background: isActive ? "rgba(94,200,248,0.07)" : isInstalled ? "rgba(61,107,153,0.06)" : "transparent",
                  cursor: isActive ? (animating ? "wait" : "grab") : "default",
                  opacity: isLocked ? 0.35 : 1,
                }}
              >
                <div
                  className="mono"
                  style={{
                    width: 26,
                    height: 26,
                    minWidth: 26,
                    borderRadius: 6,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 11,
                    fontWeight: 700,
                    background: isInstalled ? COLORS.accent : isActive ? "transparent" : "#162230",
                    color: isInstalled ? "#0e1b2e" : isActive ? COLORS.accent : COLORS.textDim,
                    border: isActive ? `1px solid ${COLORS.accent}` : "none",
                  }}
                >
                  {isInstalled ? "✓" : idx + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: isLocked ? COLORS.textDim : COLORS.text }}>
                    {part.name}
                  </div>
                  <div className="mono" style={{ fontSize: 10, color: COLORS.textDim, letterSpacing: 0.5 }}>
                    {part.short}
                  </div>
                </div>
                {isActive && !animating && (
                  <div
                    className="mono"
                    style={{
                      fontSize: 9.5,
                      color: COLORS.accent,
                      border: `1px solid ${COLORS.accent}`,
                      borderRadius: 5,
                      padding: "4px 7px",
                      letterSpacing: 0.5,
                      whiteSpace: "nowrap",
                    }}
                  >
                    ติดตั้ง
                  </div>
                )}
              </div>
            );
          })}

          {completed && (
            <div
              className="fade-in"
              style={{
                marginTop: 14,
                padding: "14px",
                borderRadius: 8,
                border: `1px solid ${COLORS.accent}`,
                background: "rgba(94,200,248,0.08)",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>🎉 ประกอบสำเร็จ!</div>
              <div style={{ fontSize: 12, color: COLORS.textDim }}>
                คุณติดตั้งครบทุกชิ้นแล้ว หมุนโมเดลเพื่อดูผลงานได้เลย
              </div>
            </div>
          )}
        </div>

        <div
          className="mono"
          style={{
            padding: "10px 20px",
            fontSize: 9.5,
            color: COLORS.textDim,
            borderTop: `1px solid ${COLORS.panelBorder}`,
            letterSpacing: 0.5,
          }}
        >
          ลากเพื่อหมุนกล้อง · เลื่อนสกอลล์เพื่อซูม
        </div>
      </div>

      {/* ---------------- RIGHT 3D SCENE ---------------- */}
      <div
        style={{ flex: 1, position: "relative" }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div
          ref={mountRef}
          style={{
            width: "100%",
            height: "100%",
            cursor: "grab",
            outline: dragOverScene ? `2px dashed ${COLORS.warn}` : "none",
            outlineOffset: -2,
          }}
        />

        {/* top label of current target part */}
        {!completed && (
          <div
            className="fade-in"
            key={nextPart?.id}
            style={{
              position: "absolute",
              top: 18,
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 16px",
              borderRadius: 24,
              background: "rgba(14,27,46,0.85)",
              border: `1px solid ${COLORS.line}`,
              backdropFilter: "blur(6px)",
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: "50%",
                background: COLORS.warn,
                boxShadow: `0 0 8px ${COLORS.warn}`,
              }}
            />
            <span className="mono" style={{ fontSize: 11.5, letterSpacing: 0.5 }}>
              ขั้นต่อไป: <strong style={{ color: COLORS.warn }}>{nextPart?.name}</strong>
            </span>
          </div>
        )}

        {/* hover tooltip for installed parts + the case shell itself */}
        {hoverInfo && (hoverInfo.id === "case" || installed[hoverInfo.id]) && (
          <div
            style={{
              position: "fixed",
              left: Math.min(hoverInfo.x + 18, window.innerWidth - 280),
              top: Math.min(hoverInfo.y + 10, window.innerHeight - 140),
              width: 250,
              padding: "12px 14px",
              borderRadius: 8,
              background: "rgba(19,36,59,0.96)",
              border: `1px solid ${COLORS.accent}`,
              boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
              pointerEvents: "none",
              zIndex: 10,
            }}
            className="fade-in"
          >
            <div className="mono" style={{ fontSize: 9.5, color: COLORS.accent, letterSpacing: 1, marginBottom: 3 }}>
              {hoverInfo.id === "case" ? CASE_INFO.short : PARTS.find((p) => p.id === hoverInfo.id)?.short}
            </div>
            <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 4 }}>
              {hoverInfo.id === "case" ? CASE_INFO.name : PARTS.find((p) => p.id === hoverInfo.id)?.name}
            </div>
            <div style={{ fontSize: 12, color: COLORS.textDim, lineHeight: 1.5 }}>
              {hoverInfo.id === "case" ? CASE_INFO.desc : PARTS.find((p) => p.id === hoverInfo.id)?.desc}
            </div>
          </div>
        )}

        {/* bottom hint when dragging over scene */}
        {dragOverScene && (
          <div
            style={{
              position: "absolute",
              bottom: 24,
              left: "50%",
              transform: "translateX(-50%)",
              padding: "8px 18px",
              borderRadius: 20,
              background: "rgba(242,179,61,0.15)",
              border: `1px solid ${COLORS.warn}`,
              color: COLORS.warn,
              fontSize: 12.5,
            }}
            className="mono"
          >
            ปล่อยเพื่อติดตั้ง {nextPart?.name}
          </div>
        )}
      </div>
    </div>
  );
}