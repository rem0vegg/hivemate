"use client";

import { useEffect, useRef } from "react";
import type * as T from "three";

// "The Hive Awakening": model tiga bee + bendera (Tripo, dioptimasi di Blender) dimuat via GLTFLoader.
// Urutan: sinyal (0-600 ms), model muncul dan berputar masuk (200-1600 ms), lalu idle melayang.
// Three.js dimuat hanya di browser. Canvas tidak menangkap klik (pointer-events: none).

const TINGGI_KOTAK = 340;
const MODEL_URL = "/models/hivemate-anim.glb";
const TINGGI_MODEL = 3.3; // tinggi model setelah dinormalkan (satuan scene)
const CYAN = 0x22e5ff;
const EMAS = 0xffb020;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export default function Hero3D({ ukuran = TINGGI_KOTAK, berhasil = false }: { ukuran?: number; berhasil?: boolean }) {
  const wadah = useRef<HTMLDivElement>(null);
  const berhasilRef = useRef(false);

  useEffect(() => {
    berhasilRef.current = berhasil;
  }, [berhasil]);

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    let batal = false;
    let cleanup: (() => void) | null = null;

    const fallbackGambar = () => {
      const img = document.createElement("img");
      img.src = "/brand/squad-fallback.png";
      img.alt = "";
      img.width = ukuran;
      img.height = ukuran;
      img.className = "mx-auto";
      el.appendChild(img);
    };

    (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      if (batal) return;

      const reduksi = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      let gltf: { scene: T.Group; animations: T.AnimationClip[] };
      try {
        gltf = await new GLTFLoader().loadAsync(MODEL_URL);
      } catch {
        if (!batal) fallbackGambar();
        return;
      }
      if (batal) return;

      let renderer: T.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        fallbackGambar();
        return;
      }

      let dpr = Math.min(window.devicePixelRatio, 1.5);
      renderer.setPixelRatio(dpr);
      renderer.setSize(ukuran, ukuran);
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.setAttribute("aria-hidden", "true");
      renderer.domElement.style.pointerEvents = "none"; // form tetap bisa dipakai
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const kamera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
      kamera.position.set(0, 0, 7.2);

      scene.add(new THREE.AmbientLight(0xffffff, 0.9));
      const lampu = new THREE.DirectionalLight(0xffffff, 1.4);
      lampu.position.set(2, 3, 4);
      scene.add(lampu);
      const lampuCyan = new THREE.PointLight(CYAN, 2, 12);
      lampuCyan.position.set(-2, -1, 3);
      scene.add(lampuCyan);


      // ---- Model: normalisasi ukuran dan pusatkan di origin ----
      const model = gltf.scene;
      const kotak = new THREE.Box3().setFromObject(model);
      const ukuranModel = kotak.getSize(new THREE.Vector3());
      const pusat = kotak.getCenter(new THREE.Vector3());
      model.position.sub(pusat);
      const skalaDasar = TINGGI_MODEL / Math.max(ukuranModel.x, ukuranModel.y, 0.0001);
      const pivot = new THREE.Group();
      pivot.add(model);
      scene.add(pivot);

      // ---- Pembungkus untuk improvisasi: offset ditulis di Group, bukan di node yang dikendalikan mixer ----
      const bungkus = (nama: string) => {
        const o = model.getObjectByName(nama);
        if (!o || !o.parent) return null;
        const g = new THREE.Group();
        o.parent.add(g);
        g.add(o);
        return g;
      };
      const grupAkar = ["Bee_A_Root", "Bee_B_Root", "Bee_C_Root"].map(bungkus).filter((g): g is T.Group => g !== null);
      const grupBendera = bungkus("Bendera_Hivemate");

      // ---- Animasi dari GLB: terbang mengorbit + kepakan sayap (satu clip per objek) ----
      const mixer = new THREE.AnimationMixer(model);
      const durasiClip = Math.max(0, ...gltf.animations.map((c) => c.duration));
      const aksiClip = gltf.animations.map((c) => mixer.clipAction(c));
      let beku = false;
      if (!reduksi) {
        // Satu babak: bee berebut bendera lalu berhenti di pose akhir (tidak loop kembali ke awal).
        gltf.animations.forEach((clip) => mixer.clipAction(clip).play());
      }

      // DEBUG (hanya dengan ?debug=anim): label waktu mixer dan lompat ke detik tertentu via ?seek=<detik>.
      const parameter = new URLSearchParams(window.location.search);
      const debugAnim = parameter.get("debug") === "anim";
      const labelDebug = debugAnim ? document.createElement("div") : null;
      if (labelDebug) {
        labelDebug.style.cssText = "position:absolute;left:4px;top:4px;font:11px monospace;color:#9fe;pointer-events:none;";
        el.style.position = "relative";
        el.appendChild(labelDebug);
        const seek = parseFloat(parameter.get("seek") ?? "");
        if (!Number.isNaN(seek)) mixer.setTime(seek);
      }

      const geometri: T.BufferGeometry[] = [];
      const bahan: T.Material[] = [];
      const pickable: T.Object3D[] = [];
      // Gaya sesuai referensi: badan gelap dengan garis emas, sayap sian transparan dengan garis sian.
      const garisEmas: T.LineBasicMaterial[] = [];
      const garisSian: T.LineBasicMaterial[] = [];
      model.traverse((o) => {
        const mesh = o as T.Mesh;
        if (!mesh.isMesh) return;
        const lama = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        lama.forEach((m) => bahan.push(m));
        geometri.push(mesh.geometry);
        const tepi = new THREE.EdgesGeometry(mesh.geometry, 25);
        geometri.push(tepi);
        const lm = new THREE.LineBasicMaterial({ color: 0xffffff });
        bahan.push(lm);
        if (mesh.name.includes("Sayap")) {
          const bahanSayap = new THREE.MeshStandardMaterial({ color: CYAN, transparent: true, opacity: 0.32, roughness: 0.25, metalness: 0.1, emissive: 0x0a3a48, side: THREE.DoubleSide, depthWrite: false });
          mesh.material = bahanSayap;
          bahan.push(bahanSayap);
          lm.color.setHex(CYAN);
          garisSian.push(lm);
        } else {
          const bendera = mesh.name.includes("Bendera") || mesh.name.includes("Tiang");
          const bahanBadan = new THREE.MeshStandardMaterial({
            color: bendera ? 0x6b4a10 : 0x18214d,
            roughness: 0.5,
            metalness: 0.2,
            flatShading: true,
            transparent: bendera,
            opacity: bendera ? 0.55 : 1,
            depthWrite: !bendera,
            side: THREE.DoubleSide,
          });
          mesh.material = bahanBadan;
          bahan.push(bahanBadan);
          lm.color.setHex(EMAS);
          garisEmas.push(lm);
        }
        mesh.add(new THREE.LineSegments(tepi, lm));
        pickable.push(mesh);
      });
      const warnaGaris = (m: T.LineBasicMaterial, hex: number, k: number) => {
        m.color.setHex(hex).multiplyScalar(k);
      };

      // ---- Interaksi ----
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      let parX = 0;
      let parY = 0;
      let tujuanX = 0;
      let tujuanY = 0;
      let hover = 0;
      let sedangHover = false;
      const saatGerak = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const dalam = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!dalam) {
          tujuanX = 0;
          tujuanY = 0;
          sedangHover = false;
          return;
        }
        tujuanX = (e.clientX - r.left) / r.width - 0.5;
        tujuanY = (e.clientY - r.top) / r.height - 0.5;
        if (reduksi) return;
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, kamera);
        sedangHover = raycaster.intersectObjects(pickable, false).length > 0;
      };
      const saatKeluarJendela = () => {
        tujuanX = 0;
        tujuanY = 0;
        sedangHover = false;
      };
      // Klik di atas squad: dorongan kecil pada squad (tanpa outline atau ring).
      let dorong = 0;
      const saatKlik = () => {
        if (reduksi || !sedangHover) return;
        dorong = 1;
      };
      if (!reduksi) window.addEventListener("pointermove", saatGerak);
      if (!reduksi) el.addEventListener("pointerdown", saatKlik);
      window.addEventListener("blur", saatKeluarJendela);

      // Keberhasilan login: model mengecil dan bergerak ke pusat sebelum halaman berpindah.
      let mulaiBerhasil = -1;

      // ---- Pembaruan per frame (waktu t dalam ms sejak mulai) ----
      const perbarui = (t: number, dt: number) => {
        const detik = t / 1000;
        parX += (tujuanX - parX) * Math.min(1, dt * 6);
        parY += (tujuanY - parY) * Math.min(1, dt * 6);
        kamera.position.set(parX * 0.9, -parY * 0.7, 7.2);
        kamera.lookAt(0, 0, 0);

        if (berhasilRef.current && mulaiBerhasil < 0) mulaiBerhasil = t;
        const kS = mulaiBerhasil < 0 ? 0 : easeInOut(clamp01((t - mulaiBerhasil) / 900));

        // Masuk: model muncul dari kecil sambil berputar.
        const kMasuk = easeOut(clamp01((t - 200) / 1400));
        hover = lerp(hover, sedangHover ? 1 : 0, Math.min(1, dt * 10));
        // Hover: garis menyala lebih terang (interaktif, tanpa mengubah bentuk).
        const kgaris = 0.75 + 0.45 * hover;
        garisEmas.forEach((m) => warnaGaris(m, EMAS, kgaris));
        garisSian.forEach((m) => warnaGaris(m, CYAN, kgaris));
        dorong = Math.max(0, dorong - dt * 2.5);
        const skala = skalaDasar * lerp(0.6, 1, kMasuk) * lerp(1, 0.55, kS) * (1 + 0.04 * hover + 0.08 * dorong);
        pivot.scale.setScalar(skala);
        pivot.position.y = Math.sin(detik * 1.3) * 0.05 * (1 - kS);
        pivot.rotation.y = (1 - kMasuk) * -1.2 + Math.sin(detik * 0.6) * 0.08 + parX * 0.4;
        pivot.rotation.x = parY * 0.3;

      };

      // ---- Improvisasi: setelah babak perebutan selesai, bee melayang berputar di sekitar pose akhirnya.
      // Bendera ikut bergerak bersama bee yang membawanya. Offset naik perlahan (1 detik) agar tidak melompat.
      // Sayap: setelah clip selesai, sayap tetap mengepak. Pose dasar diambil sekali saat clip berhenti.
      const sayap: T.Object3D[] = [];
      model.traverse((o) => {
        if (o.name.includes("Sayap")) sayap.push(o);
      });
      let poseSayapDasar: T.Quaternion[] | null = null;
      const improvisasi = () => {
        const selesai = clamp01((mixer.time - durasiClip) / 1);
        if (selesai <= 0) return;
        const w = (mixer.time - durasiClip) * 1.1;
        const ofset = (i: number) => {
          const p = w + i * 2.1;
          return new THREE.Vector3(0.2 * Math.sin(p), 0.12 * Math.sin(2 * p), 0.08 * Math.cos(p)).multiplyScalar(selesai);
        };
        grupAkar.forEach((g, i) => g.position.copy(ofset(i)));
        if (grupBendera) grupBendera.position.copy(ofset(0));

        if (!poseSayapDasar) poseSayapDasar = sayap.map((o) => o.quaternion.clone());
        const kepak = new THREE.Quaternion();
        sayap.forEach((o, i) => {
          kepak.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5 * Math.sin(mixer.time * 9 + i) * selesai);
          o.quaternion.copy(poseSayapDasar![i]).multiply(kepak);
        });
      };

      // Reduced motion: satu frame statis di akhir animasi.
      if (reduksi) {
        perbarui(4000, 0);
        renderer.render(scene, kamera);
      }

      // ---- Loop: berhenti saat tab tersembunyi atau scene tidak terlihat ----
      let frame = 0;
      let terlihat = true;
      const mulai = performance.now();
      let terakhir = mulai;
      let jumlahFrame = 0;
      let totalDt = 0;
      const loop = (waktu: number) => {
        frame = requestAnimationFrame(loop);
        // rAF bisa memberi timestamp lebih awal dari `terakhir` di frame pertama; waktu mundur akan membuat mixer membungkus ke akhir clip.
        const raw = Math.max(0, (waktu - terakhir) / 1000);
        const dt = Math.min(0.05, raw);
        terakhir = waktu;
        // Animasi memakai waktu nyata (dibatasi 0,5 detik agar tidak melompat setelah tab dibuka lagi).
        // Babak perebutan berakhir di frame terakhir (tidak loop kembali ke awal): aksi dibekukan tepat di durasi.
        if (!beku && !reduksi && aksiClip.length > 0 && aksiClip[0].time + Math.min(0.5, raw) >= durasiClip) {
          aksiClip.forEach((a) => {
            a.time = durasiClip;
            a.timeScale = 0;
          });
          beku = true;
        }
        if (!parameter.get("seek")) mixer.update(Math.min(0.5, raw));
        improvisasi();
        if (labelDebug) {
          labelDebug.textContent = `t=${mixer.time.toFixed(2)} s / ${durasiClip.toFixed(2)} s`;
          const bf = grupBendera?.children[0];
          (window as unknown as { __heroDebug?: unknown }).__heroDebug = {
            t: mixer.time,
            bendera: bf ? [bf.position.x, bf.position.y, bf.position.z] : null,
            grupBendera: grupBendera ? [grupBendera.position.x, grupBendera.position.y, grupBendera.position.z] : null,
            akarA: grupAkar[0] ? [grupAkar[0].position.x, grupAkar[0].position.y, grupAkar[0].position.z] : null,
            tracks: gltf.animations.map((c) => c.tracks.map((tr) => tr.name).join(",")),
            aksi: gltf.animations.map((c) => {
              const a = mixer.existingAction(c);
              return a ? [a.isRunning(), Number(a.getEffectiveWeight().toFixed(2)), Number(a.time.toFixed(2))] : null;
            }),
            rootA: (() => {
              const r = model.getObjectByName("Bee_A_Root");
              return r ? [r.position.x, r.position.y, r.position.z] : null;
            })(),
          };
        }
        perbarui(waktu - mulai, dt);
        renderer.render(scene, kamera);
        // Adaptif: jika rata-rata frame di atas ~22 ms, turunkan DPR ke 1.
        jumlahFrame++;
        totalDt += dt;
        if (jumlahFrame === 120 && totalDt / 120 > 0.022 && dpr > 1) {
          dpr = 1;
          renderer.setPixelRatio(1);
        }
      };
      const jalan = () => {
        if (reduksi || frame || document.hidden || !terlihat) return;
        terakhir = performance.now();
        frame = requestAnimationFrame(loop);
      };
      const henti = () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
      };
      const saatVisibilitas = () => (document.hidden ? henti() : jalan());
      document.addEventListener("visibilitychange", saatVisibilitas);
      const io = new IntersectionObserver((entri) => {
        terlihat = entri[0]?.isIntersecting ?? true;
        if (terlihat) jalan();
        else henti();
      });
      io.observe(el);
      jalan();

      cleanup = () => {
        henti();
        io.disconnect();
        document.removeEventListener("visibilitychange", saatVisibilitas);
        window.removeEventListener("pointermove", saatGerak);
        el.removeEventListener("pointerdown", saatKlik);
        window.removeEventListener("blur", saatKeluarJendela);
        mixer.stopAllAction();
        labelDebug?.remove();
        geometri.forEach((g) => g.dispose());
        bahan.forEach((m) => {
          const tekstur = m as T.Material & { map?: T.Texture | null; normalMap?: T.Texture | null };
          tekstur.map?.dispose();
          tekstur.normalMap?.dispose();
          m.dispose();
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      batal = true;
      cleanup?.();
    };
  }, [ukuran]);

  return <div ref={wadah} style={{ width: ukuran, height: ukuran }} className="mx-auto" />;
}
