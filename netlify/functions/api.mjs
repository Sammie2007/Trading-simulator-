// Wild Market server: saves each player's progress and delivers purchases.
// Needs the environment variable VATAR_SECRET (vtr_test_... first, vtr_live_... after approval).
import { getStore } from "@netlify/blobs";

const API = "https://lagoslife.app/api/games/v1";
const PRODUCTS = { balance_10m: 10000000 };   // product id -> play money given
const START = 100000, MAXBAL = 1e15;

const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const vatar = async (path, body) => {
  const r = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${process.env.VATAR_SECRET}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  return { http: r.status, ...(await r.json().catch(() => ({}))) };
};
const pub = (st) => ({ bal: st.bal, realized: st.realized, tx: st.tx, tut: st.tut, v: st.v });
const num = (x, d = 0) => (Number.isFinite(+x) ? +x : d);

export default async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const act = new URL(req.url).pathname.split("/").pop();

  const me = await vatar("/session/verify", { session: String(b.session || "") });   // who is playing?
  if (me.http !== 200) return json({ error: "auth" }, 401);
  const store = getStore("players");
  const key = `${me.mode}:${me.playerId}`;
  let st = (await store.get(key, { type: "json" })) ||
    { bal: START, realized: 0, tut: 0, v: 1, paid: {},
      tx: [{ t: Date.now(), k: "start", l: "Started with ₦100,000 play money", a: START, b: START }] };

  if (act === "state") return json(pub(st));

  if (act === "save") {
    const x = b.state || {};
    if (num(x.v) !== st.v) return json({ conflict: true, state: pub(st) }, 409);   // stale: send the server copy
    st.bal = Math.min(MAXBAL, Math.max(0, num(x.bal, st.bal)));
    st.realized = Math.max(-MAXBAL, Math.min(MAXBAL, num(x.realized)));
    st.tut = x.tut ? 1 : st.tut;
    st.tx = (Array.isArray(x.tx) ? x.tx : []).slice(0, 200).map((e) => ({
      t: num(e.t), k: String(e.k || "").slice(0, 8), l: String(e.l || "").slice(0, 120), a: num(e.a), b: num(e.b) }));
    st.v += 1;
    await store.setJSON(key, st);
    return json({ ok: true, v: st.v });
  }

  if (act === "claim") {
    const id = String(b.purchaseId || "");
    const p = await vatar(`/purchases/${encodeURIComponent(id)}`);                  // is the purchase real?
    if (p.http !== 200 || p.playerId !== me.playerId || p.status === "refunded") return json({ error: "invalid" }, 403);
    const credit = PRODUCTS[p.productId];
    if (!credit) return json({ error: "unknown_product" }, 400);
    if (!st.paid[id]) {                                                             // give it once per purchase id
      st.paid[id] = 1;
      st.bal = Math.min(MAXBAL, st.bal + credit);
      st.tx.unshift({ t: Date.now(), k: "buy", l: `Bought ₦${credit.toLocaleString("en-NG")} play balance`, a: credit, b: st.bal });
      st.tx = st.tx.slice(0, 200);
      st.v += 1;
      await store.setJSON(key, st);
    }
    await vatar(`/purchases/${encodeURIComponent(id)}/deliver`, {});                // mark delivered (safe to repeat)
    return json({ state: pub(st) });
  }
  return json({ error: "not_found" }, 404);
};

export const config = { path: "/api/*" };
