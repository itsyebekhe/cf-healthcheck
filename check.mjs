// Cloudflare account vs worker checker
const token = process.env.CF_API_TOKEN;
const account = process.env.CF_ACCOUNT_ID;
if (!token || !account) { console.error("CF_API_TOKEN and CF_ACCOUNT_ID required"); process.exit(1); }
const api = async (method, path, body) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    method, headers: { Authorization: `Bearer ${token}` }, body,
  });
  return { status: r.status, json: await r.json().catch(() => null) };
};
const minimal = `export default { async fetch() { return new Response("ok"); } };`;
const form = new FormData();
form.append("metadata", new Blob([JSON.stringify({ main_module: "worker.js", compatibility_date: "2024-11-01" })], { type: "application/json" }));
form.append("worker.js", new Blob([minimal], { type: "application/javascript+module" }), "worker.js");
const deploy = await api("PUT", `/accounts/${account}/workers/scripts/cf-health-check`, form);
console.log("minimal deploy:", deploy.status, deploy.json?.success);
const pages = await api("GET", `/accounts/${account}/pages/projects`);
console.log("pages projects:", (pages.json?.result || []).map(p => p.name));
console.log(deploy.json?.success
  ? "Worker deploy works; if the minimal worker still returns 1101, the account is restricted."
  : "Deploy failed; check errors above for account restriction.");
