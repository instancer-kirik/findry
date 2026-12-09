import { supabase, SUPABASE_URL, SUPABASE_ANON_KEY } from "@/integrations/supabase/client";

/** Use the same configured backend as sign-in, never optional Vite variables. */
export async function requestPhotoFunction(name: "event-photo-import" | "catalog-detect", body: Record<string, unknown>, signal?: AbortSignal): Promise<Response> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Your sign-in expired. Sign in again to read the photo.");
  return fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST", signal,
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify(body),
  });
}