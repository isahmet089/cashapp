const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const { parsePaymentPath, getBankName } = require("./payment.js");

const iban = "TR330006100519786457841326";
test("valid Turkish IBAN and display formatting", () => {
  assert.deepEqual(parsePaymentPath("/ahmet-yılmaz/" + iban), {
    name: "Ahmet Yılmaz",
    iban,
    formatted: "TR33 0006 1005 1978 6457 8413 26"
  });
});
test("percent-encoded Turkish name and lowercase IBAN", () => {
  assert.equal(parsePaymentPath("/" + encodeURIComponent("özge-şahin") + "/" + iban.toLowerCase()).name, "Özge Şahin");
});
test("invalid or unsafe paths are rejected", () => {
  for (const path of ["/", "/ahmet", "/ahmet/" + iban + "/extra", "/%3Cscript%3E/" + iban,
    "/a%2Fb/" + iban, "/%ZZ/" + iban, "/ahmet/" + iban.slice(0, -1) + "7",
    "/ahmet/TR00", "/ahmet/" + iban.replace("0006", "A006")]) {
    assert.equal(parsePaymentPath(path), null, path);
  }
});

function createPage(pathname, writeText) {
  const elements = Object.fromEntries(["payment", "status", "recipient", "iban", "copy", "error", "copy-name", "name-status", "card-title", "bank-name", "bank-warning", "copy-iban-action", "copy-name-action"].map(
    id => [id, { hidden: true, textContent: "", addEventListener(type, callback) { this[type] = callback; } }]
  ));
  const selection = { removeAllRanges() {}, addRange() {} };
  const document = {
    getElementById: id => elements[id],
    createRange: () => ({ selectNodeContents() {} })
  };
  vm.runInNewContext(fs.readFileSync(require.resolve("./payment.js"), "utf8"), {
    document,
    window: { location: { pathname }, isSecureContext: true, getSelection: () => selection },
    navigator: { clipboard: { writeText } }
  });
  return elements;
}

test("copy writes the unformatted IBAN and reports success", async () => {
  let copied;
  const page = createPage("/ahmet-yılmaz/" + iban, async value => { copied = value; });
  assert.equal(page.payment.hidden, false);
  assert.equal(page.recipient.textContent, "Ahmet Yılmaz");
  await page.copy.click();
  assert.equal(copied, iban);
  assert.equal(page.status.textContent, "Kopyalandı");
});

test("bank suffix displays the requested bank with a warning for a different IBAN code", () => {
  const page = createPage("/ahmet-yilmaz/" + iban + "/ziraat", async () => {});
  assert.equal(page["bank-name"].textContent, "Ziraat Bankası");
  assert.equal(page["bank-warning"].hidden, false);
  assert.match(page["bank-warning"].textContent, /eşleşmiyor/);
  assert.equal(parsePaymentPath("/ahmet/" + iban + "/unknown"), null);
  assert.equal(parsePaymentPath("/ahmet/" + iban + "/%3Cscript%3E"), null);
});

test("bank names use the IBAN bank code and unknown codes remain visible", () => {
  assert.equal(getBankName("TR000001000000000000000000"), "Ziraat Bankası");
  assert.equal(getBankName("TR330006100519786457841326"), "Banka kodu: 00061");
  assert.equal(getBankName("invalid"), "Banka adı bulunamadı");
});

test("visible copy actions copy the same values as the fields", async () => {
  const copied = [];
  const page = createPage("/ahmet-yılmaz/" + iban, async value => { copied.push(value); });
  await page["copy-iban-action"].click();
  await page["copy-name-action"].click();
  assert.deepEqual(copied, [iban, "Ahmet Yılmaz"]);
  assert.equal(page["card-title"].textContent, "Ahmet Yılmaz");
});

test("clipboard rejection and invalid URL have safe fallbacks", async () => {
  const page = createPage("/ahmet/" + iban, async () => { throw new Error("denied"); });
  await page.copy.click();
  assert.match(page.status.textContent, /Kopyalanamadı/);
  const invalid = createPage("/bad", async () => {});
  assert.equal(invalid.payment.hidden, true);
  assert.equal(invalid.error.hidden, false);
});

test("recipient name can be copied independently", async () => {
  let copied;
  const page = createPage("/ahmet-yılmaz/" + iban, async value => { copied = value; });
  await page["copy-name"].click();
  assert.equal(copied, "Ahmet Yılmaz");
  assert.equal(page["name-status"].textContent, "Kopyalandı");
  assert.equal(page.status.textContent, "");
});
