/* Lớp dữ liệu Supabase, cùng giao diện với claude.use("db") mà app.js đang dùng.
   Mỗi tài liệu là một dòng trong bảng public.docs (path, coll, data). */
(function () {
  function make(sb) {
    const coll = p => p.split("/").slice(0, -1).join("/");
    const snap = (path, row) => ({ id: path.split("/").pop(), exists: !!row, data: () => row ? row.data : undefined, metadata: { fromCache: false, hasPendingWrites: false } });
    const fail = e => { const code = e && (e.code === "42501" || /row-level security|permission/i.test(e.message || "")) ? "invalid_argument" : "unavailable"; return { code, message: e && e.message }; };
    let ch = null; const listeners = new Set();
    function realtime() {
      if (ch) return; ch = sb.channel("docs").on("postgres_changes", { event: "*", schema: "public", table: "docs" }, p => listeners.forEach(f => f(p))).subscribe();
    }
    function doc(path) {
      return {
        id: path.split("/").pop(), path,
        async get() { const { data, error } = await sb.from("docs").select("data").eq("path", path).maybeSingle(); if (error) throw fail(error); return snap(path, data); },
        async set(d) {
          const now = new Date().toISOString();
          const u = await sb.from("docs").update({ data: d, updated_at: now }).eq("path", path).select("path");
          if (u.error) throw fail(u.error);
          if (u.data && u.data.length) return;
          const { error } = await sb.from("docs").insert({ path, coll: coll(path), data: d, updated_at: now });
          if (error) throw fail(error);
        },
        async delete() { const { error } = await sb.from("docs").delete().eq("path", path); if (error) throw fail(error); },
        async acquire() { return { acquired: true }; },
        onSnapshot(next, err) {
          this.get().then(next, e => err && err(e)); realtime();
          const f = p => { const r = p.new && p.new.path ? p.new : p.old; if (r && r.path === path) next(snap(path, p.eventType === "DELETE" ? null : p.new)); };
          listeners.add(f); return () => listeners.delete(f);
        }
      };
    }
    function collection(cpath) {
      return {
        path: cpath, doc: id => doc(cpath + "/" + id),
        onSnapshot(next, err) {
          const cur = new Map(); let ready = false, queue = [];
          const emit = changes => next({ docs: [...cur.entries()].map(([p, d]) => snap(p, { data: d })), size: cur.size, empty: !cur.size, docChanges: () => changes, metadata: { fromCache: false, hasPendingWrites: false } });
          const f = p => {
            if (!ready) { queue.push(p); return; }
            const r = p.eventType === "DELETE" ? p.old : p.new; if (!r || !r.path || coll(r.path) !== cpath) return;
            if (p.eventType === "DELETE") { const old = cur.get(r.path); cur.delete(r.path); emit([{ type: "removed", doc: snap(r.path, { data: old || {} }) }]); }
            else { const t = cur.has(r.path) ? "modified" : "added"; cur.set(r.path, r.data); emit([{ type: t, doc: snap(r.path, { data: r.data }) }]); }
          };
          listeners.add(f); realtime();
          (async () => {
            let from = 0; const all = [];
            for (;;) { const { data, error } = await sb.from("docs").select("path,data").eq("coll", cpath).range(from, from + 999); if (error) { err && err(fail(error)); return; } all.push(...data); if (data.length < 1000) break; from += 1000; }
            all.forEach(r => cur.set(r.path, r.data)); ready = true;
            emit(all.map(r => ({ type: "added", doc: snap(r.path, { data: r.data }) })));
            queue.forEach(f); queue = [];
          })();
          return () => listeners.delete(f);
        }
      };
    }
    async function nextSeq(pair, minN) { const { data, error } = await sb.rpc("next_seq", { p_pair: pair, p_min: minN }); if (error) throw fail(error); return data; }
    return { doc, collection, nextSeq };
  }
  window.PMO_SUPABASE = { make };
})();
