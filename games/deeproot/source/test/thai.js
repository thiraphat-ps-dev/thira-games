// On a page opened with ?lang=th: every text the game keeps in its tables, put on the page and read back. Lists what still has English in it (the guardians keep their English names).
window.thaiTest = async () => {
  const s = new Set(), eat = (v, n = 0) => { if (typeof v === 'string') { if (/^[A-Z0-9]/.test(v) && /[a-z]{3}/.test(v)) s.add(v); } else if (v && typeof v === 'object' && n < 4) Object.values(v).forEach((q) => eat(q, n + 1)); };
  Object.values(DR.I).forEach((i) => { eat(i.n); eat(i.d); }); Object.values(DR.D).forEach((d) => eat(d && d.n)); eat(DR.WONDER); eat(DR.SETS.map((q) => q.slice(0, 3)));
  const d = document.createElement('div'); document.body.append(d); d.innerHTML = [...s].map((x) => `<p>${x}</p>`).join(''); await new Promise((r) => setTimeout(r, 500));
  const left = [...d.children].map((p) => p.textContent).filter((x) => /[A-Za-z]{3}/.test(x.replace(/Old Mossback|Prism Moth|Cinder Wyrm|Lamp Stinger|Vault Warden/g, ''))); d.remove();
  return { read: s.size, left };
};
