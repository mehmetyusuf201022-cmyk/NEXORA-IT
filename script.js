const $ = id => document.getElementById(id);

function show(id, text) {
  $(id).textContent = text;
}

function page(name) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.remove("active-page");
  });

  document.querySelectorAll(".nav").forEach(b => {
    b.classList.remove("active");
  });

  $(name).classList.add("active-page");

  const btn = document.querySelector('[data-page="' + name + '"]');

  if (btn) {
    btn.classList.add("active");
    $("pageTitle").textContent = btn.textContent.trim();
  }

  $("sidebar").classList.remove("open");
}

document.querySelectorAll(".nav").forEach(b => {
  b.onclick = () => page(b.dataset.page);
});

document.querySelectorAll("[data-go]").forEach(b => {
  b.onclick = () => page(b.dataset.go);
});

$("menuBtn").onclick = () => {
  $("sidebar").classList.toggle("open");
};

async function request(url) {
  const r = await fetch(url);
  const d = await r.json();
  if (!r.ok) throw new Error(d.error);
  return d;
}

$("networkBtn").onclick = async () => {
  try {
    show("networkResult", JSON.stringify(await request("/api/network"), null, 2));
  } catch (e) {
    show("networkResult", e.message);
  }
};

$("systemBtn").onclick = async () => {
  try {
    const d = await request("/api/system");
    show("systemResult", JSON.stringify(d, null, 2));
    show("osCard", d.platform);
    show("archCard", d.architecture);
    show("netCard", String(d.interfaces.length));
  } catch (e) {
    show("systemResult", e.message);
  }
};

$("ipBtn").onclick = async () => {
  try {
    const host = $("ipInput").value.trim();
    if (!host) throw new Error("Enter an IP or domain");
    const d = await request("/api/ip?host=" + encodeURIComponent(host));
    show("ipResult", JSON.stringify(d, null, 2));
  } catch (e) {
    show("ipResult", e.message);
  }
};

$("dnsBtn").onclick = async () => {
  try {
    const domain = $("dnsInput").value.trim();
    if (!domain) throw new Error("Enter a domain");
    const d = await request("/api/dns?domain=" + encodeURIComponent(domain));
    show("dnsResult", JSON.stringify(d, null, 2));
  } catch (e) {
    show("dnsResult", e.message);
  }
};

$("passwordBtn").onclick = () => {
  const p = $("passwordInput").value;
  let score = 0;

  if (p.length >= 8) score++;
  if (p.length >= 12) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[a-z]/.test(p)) score++;
  if (/[0-9]/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;

  let result = "Weak";
  if (score >= 5) result = "Strong";
  else if (score >= 3) result = "Medium";

  show("passwordResult", "Strength: " + result + "\nScore: " + score + "/6");
};

request("/api/system").then(d => {
  show("osCard", d.platform);
  show("archCard", d.architecture);
  show("netCard", String(d.interfaces.length));
}).catch(() => {
  show("osCard", "Unavailable");
});

console.log("NEXORA IT Ready!");