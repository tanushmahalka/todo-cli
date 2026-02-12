import superjson from "superjson";

const BASE_URL = process.env.TODO_API_URL || "http://localhost:8787";

function url(proc: string) {
  return `${BASE_URL}/api/trpc/${proc}`;
}

export async function query(proc: string, input?: unknown) {
  const params = new URLSearchParams();
  if (input !== undefined) {
    params.set("input", JSON.stringify(superjson.serialize(input)));
  }
  const qs = params.toString();
  const res = await fetch(`${url(proc)}${qs ? `?${qs}` : ""}`);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`tRPC error ${res.status}: ${body}`);
  }
  const envelope = await res.json();
  return superjson.deserialize(envelope.result.data) as any;
}

export async function mutate(proc: string, input: unknown) {
  const res = await fetch(url(proc), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(superjson.serialize(input)),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`tRPC error ${res.status}: ${body}`);
  }
  const envelope = await res.json();
  return superjson.deserialize(envelope.result.data) as any;
}
