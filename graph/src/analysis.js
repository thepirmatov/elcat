// Graph metrics: degree, betweenness centrality (Brandes, undirected, unweighted)
// and community detection (deterministic label propagation).
export function analyse(nodes, edges) {
  const ids = nodes.map(n => n.id);
  const adj = new Map(ids.map(id => [id, new Set()]));
  edges.forEach(e => { if (adj.has(e.from) && adj.has(e.to) && e.from !== e.to) { adj.get(e.from).add(e.to); adj.get(e.to).add(e.from); } });

  const degree = new Map(ids.map(id => [id, adj.get(id).size]));

  // Brandes
  const bc = new Map(ids.map(id => [id, 0]));
  for (const s of ids) {
    const stack = [], pred = new Map(ids.map(id => [id, []])), sigma = new Map(ids.map(id => [id, 0])), dist = new Map(ids.map(id => [id, -1]));
    sigma.set(s, 1); dist.set(s, 0);
    const q = [s];
    while (q.length) {
      const v = q.shift(); stack.push(v);
      for (const w of adj.get(v)) {
        if (dist.get(w) < 0) { dist.set(w, dist.get(v) + 1); q.push(w); }
        if (dist.get(w) === dist.get(v) + 1) { sigma.set(w, sigma.get(w) + sigma.get(v)); pred.get(w).push(v); }
      }
    }
    const delta = new Map(ids.map(id => [id, 0]));
    while (stack.length) {
      const w = stack.pop();
      for (const v of pred.get(w)) delta.set(v, delta.get(v) + (sigma.get(v) / sigma.get(w)) * (1 + delta.get(w)));
      if (w !== s) bc.set(w, bc.get(w) + delta.get(w));
    }
  }
  const n = ids.length, norm = n > 2 ? (n - 1) * (n - 2) : 1; // undirected: divide by 2 twice cancels
  ids.forEach(id => bc.set(id, bc.get(id) / norm));

  // label propagation, deterministic order and tie-break
  const label = new Map(ids.map(id => [id, id]));
  for (let it = 0; it < 30; it++) {
    let changed = false;
    for (const v of [...ids].sort()) {
      const counts = new Map();
      for (const w of adj.get(v)) counts.set(label.get(w), (counts.get(label.get(w)) || 0) + 1);
      if (!counts.size) continue;
      const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))[0][0];
      if (best !== label.get(v)) { label.set(v, best); changed = true; }
    }
    if (!changed) break;
  }
  const groups = [...new Set(ids.map(id => label.get(id)))];
  // name communities by their most central member
  const community = new Map();
  groups.forEach((g, i) => {
    const members = ids.filter(id => label.get(id) === g).sort((a, b) => bc.get(b) - bc.get(a));
    members.forEach(m => community.set(m, { index: i, hub: members[0], size: members.length }));
  });

  const maxBc = Math.max(...bc.values(), 1e-9);
  const ranked = [...ids].sort((a, b) => bc.get(b) - bc.get(a) || degree.get(b) - degree.get(a));
  return { degree, bc, maxBc, community, ranked, communities: groups.length };
}
