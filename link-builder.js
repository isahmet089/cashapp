// This tool runs entirely in the browser and is served only by the local dev server.
const validatePaymentPath = typeof module !== "undefined" && module.exports
  ? require("./payment.js").parsePaymentPath : parsePaymentPath;
function buildPaymentLink(name, rawIban, rawOrigin, rawBank = "") {
  const slug = name.trim().normalize("NFC").toLocaleLowerCase("tr-TR").replace(/\s+/g, "-");
  const iban = rawIban.replace(/\s/g, "").toUpperCase();
  const origin = new URL(rawOrigin);
  const local = origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname);
  if ((!local && origin.protocol !== "https:") || origin.username || origin.password ||
      origin.pathname !== "/" || origin.search || origin.hash) throw new Error("Geçerli bir HTTPS alan adı girin.");
  const bank = rawBank.trim().toLowerCase();
  const path = "/" + encodeURIComponent(slug) + "/" + iban + (bank ? "/" + encodeURIComponent(bank) : "");
  if (!validatePaymentPath(path)) throw new Error("Ad soyadı, Türk IBAN’ını ve banka kısa adını kontrol edin.");
  return origin.origin + path;
}

if (typeof module !== "undefined" && module.exports) module.exports = { buildPaymentLink };

if (typeof document !== "undefined") {
  const form = document.getElementById("builder");
  const status = document.getElementById("builder-status");
  const result = document.getElementById("result");
  const generated = document.getElementById("generated");
  document.getElementById("origin").value = window.location.origin;
  form.addEventListener("input", () => {
    result.hidden = true;
    status.textContent = "";
    generated.value = "";
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    result.hidden = true;
    status.textContent = "";
    try {
      const link = buildPaymentLink(document.getElementById("full-name").value,
        document.getElementById("input-iban").value, document.getElementById("origin").value,
        document.getElementById("input-bank").value);
      generated.value = link;
      document.getElementById("open-link").href = link;
      result.hidden = false;
      status.textContent = "Bağlantı hazır.";
    } catch (error) {
      status.textContent = error instanceof TypeError ? "Geçerli bir alan adı girin." : error.message;
    }
  });
  document.getElementById("copy-link").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(generated.value);
      status.textContent = "Kopyalandı";
    } catch {
      generated.focus();
      generated.select();
      status.textContent = "Bağlantıyı seçerek elle kopyalayabilirsiniz.";
    }
  });
}
