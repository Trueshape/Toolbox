import { test } from "node:test";
import assert from "node:assert/strict";
import { checkIban } from "./iban";

test("IBANs of countries outside the SEPA core are accepted", () => {
  for (const iban of ["AL47212110090000000235698741", "TR330006100519786457841326", "AE070331234567890123456", "BR1800360305000010009795493C1", "UA213223130000026007233566001", "IT35O0306901600000000012345"])
    assert.equal(checkIban(iban).valid, true, iban);
});

test("wrong check digits, length and country are still refused", () => {
  assert.match(checkIban("TR340006100519786457841326").reason, /MOD-97/);
  assert.match(checkIban("AL4721211009000000023569874").reason, /attesi 28/);
  assert.match(checkIban("ZZ47212110090000000235698741").reason, /paese/);
});
