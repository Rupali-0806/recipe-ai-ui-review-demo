import { useEffect, useState } from "react";

type Entry = { at: string; account: string; result: string; country: string; device: string };
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "medium",
});
const headings = ["Date and time (IST)", "Account", "Result", "Estimated country", "Device"];
const fields = (r: Entry) => [clock.format(new Date(r.at)), r.account, r.result, r.country, r.device];
const button = "rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-800 hover:bg-indigo-50";

export function LoginActivity({ token, close }: { token: string; close: () => void }) {
  const [rows, setRows] = useState<Entry[]>([]);
  const [filter, setFilter] = useState("demo_login");
  const [status, setStatus] = useState("Loading…");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const timer = setTimeout(close, 15 * 60 * 1000);
    return () => clearTimeout(timer);
  }, [close]);
  useEffect(() => {
    const controller = new AbortController();
    setStatus("Loading…");
    fetch("/api/audit", { headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (response.status === 401) return close();
        if (!response.ok) throw Error();
        setRows(await response.json());
        setStatus("");
      }).catch(() => {
        if (!controller.signal.aborted) setStatus("History unavailable. Try refreshing shortly.");
      });
    return () => controller.abort();
  }, [token, refresh, close]);
  const visible = rows.filter(row => !filter || row.account === filter);
  const successes = visible.filter(row => row.result === "Success");
  function download() {
    const csv = [headings, ...visible.map(fields)].map(row => row.map(s => JSON.stringify(s)).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8"}));
    link.download = "recipe-logins-ist.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <main className="min-h-screen bg-slate-50 text-slate-900 p-4 sm:p-10">
    <div className="mx-auto max-w-5xl">
      <div className="flex justify-between items-center gap-3">
        <div><p className="text-xs font-bold uppercase tracking-widest text-indigo-700">Recipe AI · Admin</p>
          <h1 className="mt-2 text-2xl font-bold">Login activity</h1></div>
        <button className={button} onClick={close}>Sign out</button>
      </div>
      <div className="my-6 flex flex-wrap gap-2">
        <select className={button} aria-label="Account" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="demo_login">Reviewer · demo_login</option>
          <option value="demo_super">Admin · demo_super</option>
          <option value="">All accounts</option>
        </select>
        <button className={button} onClick={()=>setRefresh(n=>n+1)}>Refresh</button>
        <button className={button} disabled={!!status || !visible.length} onClick={download}>Export CSV</button>
      </div>
      {status ? <p role="status">{status}</p> : <>
        <div className="grid grid-cols-2 gap-3 mb-5">
          {["Success", "Failed"].map((label,i)=><div key={label} className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-slate-600">{i ? "Failed attempts" : "Successful logins"}</p>
            <strong className="text-3xl">{i ? visible.length-successes.length : successes.length}</strong>
          </div>)}
        </div>
        <div className="overflow-auto rounded-2xl border bg-white">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="bg-indigo-50 text-indigo-950"><tr>{headings.map(h=><th className="p-4" key={h}>{h}</th>)}</tr></thead>
            <tbody>{visible.map((row,i)=><tr key={i} className="border-t">{fields(row).map((s,j)=>
              <td key={j} className={"p-4 "+(j===2 ? row.result==="Success"?"text-emerald-700":"text-rose-700":"")}>{s}</td>)}</tr>)}</tbody>
          </table>
          {!visible.length && <p className="p-6">No recorded attempts for this account.</p>}
        </div>
      </>}
      <p className="mt-5 text-xs leading-5 text-slate-600">Newest first · India Standard Time · Up to 5,000 attempts across accounts. Export regularly. Free storage can reset. Country is estimated from the network and may be inaccurate. IP data by MaxMind GeoLite2 via geoip-country.</p>
    </div>
  </main>;
}
