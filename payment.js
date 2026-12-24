// URL data is untrusted. Render it only through textContent.
function parsePaymentPath(pathname) {
  const parts = pathname.split("/");
  if (parts.length !== 3 || !parts[1] || !parts[2]) return null;
  let slug, iban;
  try {
    slug = decodeURIComponent(parts[1]).normalize("NFC");
    iban = decodeURIComponent(parts[2]).toUpperCase();
  } catch {
    return null;
  }
  if (slug.length > 80 || !/^[\p{L}]+(?:-[\p{L}]+)*$/u.test(slug)) return null;
  // Turkish IBAN: country, checksum, 5-digit bank code, reserved digit, account.
  if (!/^TR\d{8}[A-Z0-9]{16}$/.test(iban)) return null;
  let remainder = 0;
  for (const char of iban.slice(4) + iban.slice(0, 4)) {
    const digits = /[A-Z]/.test(char) ? String(char.charCodeAt(0) - 55) : char;
    for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  if (remainder !== 1) return null;
  const name = slug.split("-").map(word =>
    word[0].toLocaleUpperCase("tr-TR") + word.slice(1).toLocaleLowerCase("tr-TR")
  ).join(" ");
  return { name, iban, formatted: iban.match(/.{1,4}/g).join(" ") };
}

if (typeof module !== "undefined" && module.exports) module.exports = { parsePaymentPath };

if (typeof document !== "undefined" && document.getElementById("payment")) {
  const data = parsePaymentPath(window.location.pathname);
  const payment = document.getElementById("payment");
  const status = document.getElementById("status");
  if (!data) {
    const message = document.getElementById("error");
    if (window.location.pathname === "/") {
      document.getElementById("recipient").textContent = "NFC etiketini okutun";
      message.textContent = "Ödeme bilgilerini görüntülemek için telefonunuzu NFC etiketine yaklaştırın.";
    }
    message.hidden = false;
  } else {
    document.getElementById("recipient").textContent = data.name;
    document.getElementById("iban").textContent = data.formatted;
    payment.hidden = false;
    async function copyValue(value, statusElement, textElement) {
      try {
        if (!navigator.clipboard || !window.isSecureContext) throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(value);
        statusElement.textContent = "Kopyalandı";
      } catch {
        statusElement.textContent = "Kopyalanamadı. Metni seçerek elle kopyalayabilirsiniz.";
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(textElement);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    }
    document.getElementById("copy").addEventListener("click", () =>
      copyValue(data.iban, status, document.getElementById("iban"))
    );
    document.getElementById("copy-name").addEventListener("click", () =>
      copyValue(data.name, document.getElementById("name-status"), document.getElementById("recipient"))
    );
  }
}
