"use client";

import { useEffect, useRef } from "react";

// Slot tim (STATES_LOMBA.md: progres slot). Pixi dimuat hanya di browser.
// Setiap slot terisi tampil sebagai segmen yang menyala berurutan. Teks jumlah tetap ditampilkan di luar.
export default function SlotTim({ terisi, total }: { terisi: number; total: number }) {
  const wadah = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    let batal = false;
    let app: import("pixi.js").Application | null = null;

    (async () => {
      const { Application, Graphics } = await import("pixi.js");
      if (batal) return;

      const lebarSegmen = 56;
      const jarak = 8;
      const tinggi = 14;
      const lebar = total * lebarSegmen + (total - 1) * jarak;
      const reduksi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const instance = new Application();
      await instance.init({ width: lebar, height: tinggi, backgroundAlpha: 0, antialias: true, resolution: window.devicePixelRatio || 1, autoDensity: true });
      if (batal) {
        instance.destroy(true, { children: true });
        return;
      }
      app = instance;
      el.appendChild(instance.canvas);
      instance.canvas.setAttribute("aria-hidden", "true");

      const segmen: { g: InstanceType<typeof Graphics>; aktif: boolean }[] = [];
      for (let i = 0; i < total; i++) {
        const g = new Graphics();
        g.roundRect(i * (lebarSegmen + jarak), 0, lebarSegmen, tinggi, 4).fill(0x272750);
        instance.stage.addChild(g);
        segmen.push({ g, aktif: i < terisi });
      }

      const warnaTerisi = 0x818ce4;
      const mulai = performance.now();
      const durasi = reduksi ? 0 : 600;

      const gambar = (kemajuan: number) => {
        segmen.forEach((s, i) => {
          const t = Math.min(1, Math.max(0, kemajuan * total - i));
          const warna = s.aktif ? warnaTerisi : 0x272750;
          s.g.clear();
          s.g.roundRect(i * (lebarSegmen + jarak), 0, lebarSegmen, tinggi, 4).fill(warna);
          s.g.alpha = s.aktif ? 0.25 + 0.75 * t : 1;
        });
      };

      if (durasi === 0) {
        gambar(1);
      } else {
        instance.ticker.add(() => {
          const kemajuan = Math.min(1, (performance.now() - mulai) / durasi);
          gambar(kemajuan);
          if (kemajuan >= 1) instance.ticker.stop();
        });
      }
    })();

    return () => {
      batal = true;
      app?.destroy(true, { children: true });
    };
  }, [terisi, total]);

  return <div ref={wadah} className="mt-3 h-[14px] w-full overflow-hidden" />;
}
