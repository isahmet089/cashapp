// TCMB FAST katılımcı listesindeki banka kodları. Bilinmeyen kodlar için ad tahmin edilmez.
const bankNames = {
  "0010": "Ziraat Bankası", "0012": "Halkbank", "0015": "VakıfBank",
  "0032": "Türk Ekonomi Bankası", "0046": "Akbank", "0059": "Şekerbank",
  "0060": "Türk Ticaret Bankası", "0062": "Garanti BBVA", "0064": "İş Bankası",
  "0067": "Yapı Kredi", "0099": "ING", "0103": "Fibabanka",
  "0109": "ICBC Turkey", "0111": "QNB", "0123": "HSBC",
  "0124": "Alternatif Bank", "0125": "Burgan Bank", "0134": "DenizBank",
  "0135": "Anadolubank", "0146": "Odeabank", "0157": "Enpara",
  "0203": "Albaraka Türk", "0205": "Kuveyt Türk", "0206": "Türkiye Finans",
  "0209": "Ziraat Katılım", "0210": "Vakıf Katılım"
};

function getBankName(iban) {
  if (!/^TR\d{8}[A-Z0-9]{16}$/.test(iban)) return "Banka adı bulunamadı";
  const code = iban.slice(4, 9);
  return (code.startsWith("0") && bankNames[code.slice(1)]) || `Banka kodu: ${code}`;
}

function bankSlug(name) {
  return name.toLocaleLowerCase("tr-TR").normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function getBankFromSlug(slug) {
  const aliases = new Map([["ziraat", "0010"], ["is", "0064"], ["garanti", "0062"],
    ["yapi-kredi", "0067"], ["teb", "0032"]]);
  const code = aliases.get(slug) || Object.keys(bankNames).find(key => bankSlug(bankNames[key]) === slug);
  return code && bankNames[code] ? { name: bankNames[code], code } : null;
}

// URL data is untrusted. Render it only through textContent.
function parsePaymentPath(pathname) {
  const parts = pathname.split("/");
  if (![3, 4].includes(parts.length) || !parts[1] || !parts[2]) return null;
  let slug, iban, bank;
  try {
    slug = decodeURIComponent(parts[1]).normalize("NFC");
    iban = decodeURIComponent(parts[2]).toUpperCase();
    if (parts.length === 4) {
      const bankKey = decodeURIComponent(parts[3]).toLowerCase();
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(bankKey) || bankKey.length > 50) return null;
      bank = getBankFromSlug(bankKey);
      if (!bank) return null;
    }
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
  return { name, iban, formatted: iban.match(/.{1,4}/g).join(" "), ...(bank ? { bank } : {}) };
}

if (typeof module !== "undefined" && module.exports) module.exports = { parsePaymentPath, getBankName, getBankFromSlug };

if (typeof document !== "undefined" && document.getElementById("payment")) {
  const data = parsePaymentPath(window.location.pathname);
  const payment = document.getElementById("payment");
  const status = document.getElementById("status");
  if (!data) {
    const message = document.getElementById("error");
    if (window.location.pathname === "/") {
      document.getElementById("recipient").textContent = "NFC etiketini okutun";
      message.textContent = "Kart bilgilerini görüntülemek için telefonunuzu NFC etiketine yaklaştırın.";
    }
    message.hidden = false;
  } else {
    document.getElementById("card-title").textContent = data.name;
    document.getElementById("recipient").textContent = data.name;
    document.getElementById("bank-name").textContent = data.bank ? data.bank.name : getBankName(data.iban);
    if (data.bank && data.iban.slice(4, 9) !== "0" + data.bank.code) {
      const warning = document.getElementById("bank-warning");
      warning.textContent = "Bağlantıdaki banka adı IBAN’ın banka koduyla eşleşmiyor. IBAN’ı kontrol edin.";
      warning.hidden = false;
    }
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
    for (const id of ["copy", "copy-iban-action"]) {
      document.getElementById(id).addEventListener("click", () =>
        copyValue(data.iban, status, document.getElementById("iban"))
      );
    }
    for (const id of ["copy-name", "copy-name-action"]) {
      document.getElementById(id).addEventListener("click", () =>
        copyValue(data.name, document.getElementById("name-status"), document.getElementById("recipient"))
      );
    }
  }
}
