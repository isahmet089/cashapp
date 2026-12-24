const test = require("node:test");
const assert = require("node:assert/strict");
const { buildPaymentLink } = require("./link-builder.js");
const { parsePaymentPath } = require("./payment.js");

test("Turkish names survive URL encoding and decoding", () => {
  const link = buildPaymentLink("İsmail Işık", "TR33 0006 1005 1978 6457 8413 26", "https://pay.example.com");
  assert.match(link, /%C4%B1%C5%9F%C4%B1k/);
  assert.equal(parsePaymentPath(new URL(link).pathname).name, "İsmail Işık");
});
test("invalid IBAN and unsafe origins are rejected", () => {
  assert.throws(() => buildPaymentLink("Ahmet Yılmaz", "TR00", "https://pay.example.com"));
  assert.throws(() => buildPaymentLink("Ahmet Yılmaz", "TR330006100519786457841326", "http://pay.example.com"));
  assert.throws(() => buildPaymentLink("Ahmet Yılmaz", "TR330006100519786457841326", "https://pay.example.com/path"));
});
