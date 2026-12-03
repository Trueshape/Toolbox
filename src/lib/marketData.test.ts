import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCoins, validRate } from "./marketData";

test("coins without names or a positive price are dropped", () => {
  const coins = parseCoins([
    { id: "bitcoin", symbol: "btc", name: "Bitcoin", current_price: 90000, image: "https://img/btc.png", market_cap: "x", sparkline_in_7d: { price: [1, null, 2] } },
    { id: "bad", symbol: "b", name: "Bad", current_price: -1 },
    { id: 5, symbol: "n", name: "Numbered", current_price: 1 },
    null,
  ]);
  assert.equal(coins.length, 1);
  assert.equal(coins[0].market_cap, 0);
  assert.deepEqual(coins[0].sparkline_in_7d, { price: [1, 2] });
});

test("images are kept only over https", () => {
  assert.equal(parseCoins([{ id: "a", symbol: "a", name: "A", current_price: 1, image: "http://x/a.png" }])[0].image, "");
  assert.equal(parseCoins([{ id: "a", symbol: "a", name: "A", current_price: 1, image: "javascript:alert(1)" }])[0].image, "");
});

test("not an array gives no coins", () => {
  assert.deepEqual(parseCoins({ error: "rate limited" }), []);
});

test("only positive finite rates are valid", () => {
  assert.equal(validRate(0.92), true);
  assert.equal(validRate(0), false);
  assert.equal(validRate(-1), false);
  assert.equal(validRate("0.9"), false);
  assert.equal(validRate(Infinity), false);
});
