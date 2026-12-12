"use client";

import { useRef, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

const LOGO = "/brand/logo-hivemate.png";

// Logo yang merespons kursor: tilt 3D, glow yang mengikuti pointer, sapuan cahaya saat masuk,
// dan denyut halus saat ditekan. Semua efek pointer dimatikan jika user minta gerak dikurangi.
export default function LogoInteraktif() {
  const kurangiGerak = useReducedMotion();
  const wadah = useRef<HTMLDivElement>(null);

  // Posisi pointer dinormalkan ke rentang -0,5 .. 0,5 di dalam area logo.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 140, damping: 16, mass: 0.6 });
  const sy = useSpring(py, { stiffness: 140, damping: 16, mass: 0.6 });

  const rotasiX = useTransform(sy, [-0.5, 0.5], [14, -14]);
  const rotasiY = useTransform(sx, [-0.5, 0.5], [-16, 16]);
  const glowX = useTransform(sx, [-0.5, 0.5], [-60, 60]);
  const glowY = useTransform(sy, [-0.5, 0.5], [-60, 60]);

  const saatGerak = (e: PointerEvent<HTMLDivElement>) => {
    if (kurangiGerak || !wadah.current) return;
    const r = wadah.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const saatKeluar = () => {
    px.set(0);
    py.set(0);
  };

  const masker = {
    WebkitMaskImage: `url(${LOGO})`,
    maskImage: `url(${LOGO})`,
    WebkitMaskSize: "contain",
    maskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
  } as const;

  return (
    <div
      ref={wadah}
      onPointerMove={saatGerak}
      onPointerLeave={saatKeluar}
      className="relative flex items-center justify-center p-10 [perspective:900px]"
    >
      {/* Glow di belakang logo, mengikuti kursor */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(34,229,255,0.28),transparent_65%)] blur-2xl"
        style={kurangiGerak ? undefined : { x: glowX, y: glowY }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />

      <motion.div
        className="relative"
        style={kurangiGerak ? undefined : { rotateX: rotasiX, rotateY: rotasiY, transformStyle: "preserve-3d" }}
        initial={kurangiGerak ? false : { opacity: 0, scale: 0.8, filter: "blur(8px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        whileTap={kurangiGerak ? undefined : { scale: 0.96 }}
      >
        <motion.img
          src={LOGO}
          alt="Logo Hivemate"
          width={240}
          height={240}
          draggable={false}
          className="h-40 w-40 select-none md:h-60 md:w-60"
          animate={kurangiGerak ? undefined : { y: [0, -8, 0] }}
          transition={kurangiGerak ? undefined : { duration: 4, ease: "easeInOut", repeat: Infinity }}
        />

        {/* Sapuan cahaya sekali saat masuk, hanya tampak di bentuk logo */}
        {!kurangiGerak && (
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={masker}>
            <motion.div
              className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
              initial={{ x: "-150%" }}
              animate={{ x: "350%" }}
              transition={{ delay: 0.7, duration: 1.4, ease: "easeInOut" }}
            />
          </div>
        )}
      </motion.div>
    </div>
  );
}
