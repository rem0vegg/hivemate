"use server";

import sharp from "sharp";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BATAS_UKURAN_FOTO, BUCKET_FOTO, SISI_FOTO, deteksiFormatGambar, jalurFotoProfil } from "@/lib/foto";

export type FotoState = { ok?: boolean; error?: string };

export async function unggahFotoProfil(_prev: FotoState, formData: FormData): Promise<FotoState> {
  const berkas = formData.get("foto");
  if (!(berkas instanceof File) || berkas.size === 0) return { error: "Pilih foto dulu." };
  if (berkas.size > BATAS_UKURAN_FOTO) return { error: "Ukuran foto maksimal 2 MB." };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  // Tipe file dari browser tidak dipercaya. Yang dicek isi byte-nya.
  const masukan = new Uint8Array(await berkas.arrayBuffer());
  if (!deteksiFormatGambar(masukan)) return { error: "Format foto harus JPG, PNG, atau WebP." };

  // Decode dan encode ulang: hanya gambar yang benar-benar bisa dibaca yang lolos,
  // dan metadata (EXIF, lokasi, komentar) tidak ikut terbawa.
  let keluaran: Buffer;
  try {
    keluaran = await sharp(masukan, { limitInputPixels: 6000 * 6000, failOn: "error" })
      .rotate()
      .resize(SISI_FOTO, SISI_FOTO, { fit: "cover", position: "centre" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return { error: "Foto tidak bisa dibaca. Coba foto lain." };
  }

  const jalur = jalurFotoProfil(user.id);
  const { error: errUnggah } = await supabase.storage.from(BUCKET_FOTO).upload(jalur, keluaran, {
    contentType: "image/webp",
    upsert: true,
    cacheControl: "3600",
  });
  if (errUnggah) {
    console.error("[foto] unggah gagal:", errUnggah.message);
    return { error: "Foto belum bisa disimpan. Coba lagi sebentar." };
  }

  const { error } = await supabase.from("profiles").update({ foto_path: jalur }).eq("id", user.id);
  if (error) {
    console.error("[foto] simpan path gagal:", error.code, error.message);
    return { error: "Foto belum bisa disimpan. Coba lagi sebentar." };
  }

  revalidatePath("/profil");
  return { ok: true };
}

export async function hapusFotoProfil() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const jalur = jalurFotoProfil(user.id);
  const { error: errHapus } = await supabase.storage.from(BUCKET_FOTO).remove([jalur]);
  if (errHapus) {
    console.error("[foto] hapus storage gagal:", errHapus.message);
    redirect("/profil?foto=gagal-hapus");
  }

  const { error } = await supabase.from("profiles").update({ foto_path: null }).eq("id", user.id);
  if (error) {
    console.error("[foto] hapus path gagal:", error.code, error.message);
    redirect("/profil?foto=gagal-hapus");
  }

  revalidatePath("/profil");
  redirect("/profil?foto=dihapus");
}
