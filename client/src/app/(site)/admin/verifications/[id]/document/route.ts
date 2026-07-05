import { cookies } from "next/headers";

const API_URL = process.env.SERVER_API_URL ?? "http://localhost:8080/api/v1";

/**
 * Streams the private KYC document through Next so the browser never talks
 * to the Express API directly. Auth/role checks happen at the API.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  const res = await fetch(
    `${API_URL}/admin/seller-verifications/${id}/document`,
    {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
      cache: "no-store",
    }
  );

  if (!res.ok || !res.body) {
    return new Response("Document unavailable", { status: res.status });
  }

  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "image/webp",
      "Cache-Control": "private, no-store",
    },
  });
}
