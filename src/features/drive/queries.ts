import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DriveSection } from "./constants";
import type { DriveFile, DriveFolder } from "./model";

/** Carpetas y archivos de un espacio. La RLS exige drive.read: sin el permiso la lista llega vacia. */
export async function loadDrive(section: DriveSection) {
  const supabase = await createClient();
  const [folders, files] = await Promise.all([
    supabase
      .from("drive_folders")
      .select("id, parent_id, name, color, owner_name, updated_at")
      .eq("section", section)
      .order("name"),
    supabase
      .from("drive_files")
      .select("id, folder_id, name, ext, size_bytes, url, owner_name, updated_at")
      .eq("section", section)
      .order("name"),
  ]);
  return {
    folders: (folders.data ?? []) as DriveFolder[],
    files: (files.data ?? []) as DriveFile[],
    error: Boolean(folders.error || files.error),
  };
}
