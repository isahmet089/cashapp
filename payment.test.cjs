const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const { parsePaymentPath } = require("./payment.js");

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
  const elements = Object.fromEntries(["payment", "status", "recipient", "iban", "copy", "error", "copy-name", "name-status"].map(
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
