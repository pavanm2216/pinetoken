import { supabase } from "@/lib/supabase";

export function getPrivateStoragePath(bucket: string, value: string | null | undefined): string | null {
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) return value;
  try {
    const url = new URL(value);
    const markers = [`/object/public/${bucket}/`, `/object/sign/${bucket}/`];
    const marker = markers.find((candidate) => url.pathname.includes(candidate));
    if (!marker) return null;
    return decodeURIComponent(url.pathname.slice(url.pathname.indexOf(marker) + marker.length));
  } catch {
    return null;
  }
}

export async function getPrivateStorageUrl(bucket: string, path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60);
  if (error) throw new Error(`Unable to open private file: ${error.message}`);
  return data.signedUrl;
}
