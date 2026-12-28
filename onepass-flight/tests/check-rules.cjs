// Baggage double check with fake OpenAI responses. Never calls the network.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { AIRLINES, request, compare, confirmQuotes, apply, format, main } = require("../scripts/check-rules.cjs");

const source = path.join(__dirname, "../data/airlines/7C.json");
const original = fs.readFileSync(source, "utf8").replace(/\r\n/g, "\n").replace(/,\n  "crossCheckedAt": "[^"]+"/, "");
const rule = JSON.parse(original);
const airline = AIRLINES["7C"];
const url = rule.sources.checked;
const at = (node, p) => p.split(".").reduce((n, k) => Array.isArray(n) ? n.find(x => x.id === k) : n[k], node);
const answers = change => airline.items.map(i => ({ id: i.id, value: at(rule, i.at), url, quote: "q", ...change?.[i.id] }));
const reply = (items, extra) => ({ status: "completed", usage: { input_tokens: 50000, output_tokens: 1000 }, output: [
  { type: "web_search_call", action: { type: "search", sources: [{ type: "url", url }] } },
  { type: "message", content: [{ type: "output_text", text: JSON.stringify({ items }), annotations: [] }] }], ...extra });
const result = (items, id) => compare(airline, rule, reply(items)).items.find(i => i.id === id);

assert.equal(`${format(rule)}\n`, original, "writing must not reflow the data file");

// The request stays on the official site and does not give away the saved numbers.
const body = request(airline, rule);
assert.deepEqual(body.tools[0].filters.allowed_domains, ["jejuair.net"]);
assert.equal(body.store, false);
assert.doesNotMatch(body.input, /저장된 값|3000|30 kg|15000/);

assert.ok(compare(airline, rule, reply(answers())).items.every(i => i.result === "일치"));
assert.equal(compare(airline, rule, reply(answers())).usd, 0.12);
assert.equal(result(answers({ "domestic-standard": { value: 20 } }), "domestic-standard").result, "다름");
for (const bad of [{ value: null }, { value: -1 }, { url: null }, { url: "https://jejuair.net.evil.test/a" }, { url: "https://www.jejuair.net/not-opened" }]) {
  assert.equal(result(answers({ "domestic-standard": bad }), "domestic-standard").result, "못 찾음", JSON.stringify(bad));
}
assert.match(result(answers({ "domestic-standard": { url: "https://www.jejuair.net/not-opened" } }), "domestic-standard").reason, /15 kg로 같지만/);
const counted = compare(airline, rule, reply(answers(), { tool_usage: { web_search: { num_requests: 0 } } }));
assert.equal(counted.searches, 1);
assert.deepEqual(counted.pages, ["jejuair.net/ko/linkService/boardingProcessGuide/trustBaggage.do"]);
assert.equal(result(answers().slice(1), "carryon-kg").result, "못 찾음");
assert.equal(result([...answers(), answers()[0]], "carryon-kg").result, "못 찾음");
assert.throws(() => compare(airline, rule, reply(answers(), { status: "incomplete" })), /끝까지/);
assert.throws(() => compare(airline, rule, { status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }] }), /거절/);

// Only an approved difference is written.
const report = { checkedAt: "2026-12-28", ...compare(airline, rule, reply(answers({ "domestic-standard": { value: 20 }, "fee-airport": { value: null } }))) };
const verified = { ...rule, verifiedAt: "2026-12-01" };
assert.deepEqual(apply(airline, rule, report, []).next, rule);
const one = apply(airline, verified, report, ["domestic-standard"]);
assert.equal(at(one.next, "fares.standard.checkedKg"), 20);
assert.equal(one.next.verifiedAt, null);
assert.equal(one.next.crossCheckedAt, undefined);
assert.throws(() => apply(airline, rule, report, ["fee-airport"]), /다름/);
assert.throws(() => apply(airline, one.next, report, []), /다시 점검/);
assert.equal(apply(airline, rule, { checkedAt: "2026-12-28", ...compare(airline, rule, reply(answers())) }, []).next.crossCheckedAt, "2026-12-28");

(async () => {
  const other = "https://www.jejuair.net/other";
  const check = async (change, html, status = 200) => {
    global.fetch = async () => new Response(html, { status });
    return (await confirmQuotes(compare(airline, rule, reply(answers({ "domestic-standard": { url: other, ...change } })))))
      .items.find(i => i.id === "domestic-standard").result;
  };
  const table = "<td>스탠다드</td> <td>15KG</td>";
  assert.equal(await check({ quote: "스탠다드 15KG" }, table), "일치");
  assert.equal(await check({ quote: "스탠다드 20KG", value: 20 }, "<td>스탠다드</td><td>20KG</td>"), "다름");
  assert.equal(await check({ quote: "스탠다드 15KG" }, "<td>스탠다드</td><td>20KG</td>"), "못 찾음");
  assert.equal(await check({ quote: "스탠다드" }, table), "못 찾음", "a quote without the number proves nothing");
  assert.equal(await check({ quote: "" }, table), "못 찾음");
  assert.equal(await check({ quote: "스탠다드 15KG" }, table, 403), "못 찾음");

  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rule-check-"));
  const file = path.join(root, "data/airlines/7C.json"), saved = path.join(root, ".rule-checks/7C.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, original);
  const lines = [], log = console.log;
  let calls = 0;
  delete process.env.OPENAI_API_KEY;
  try {
    console.log = (...x) => lines.push(x.join(" "));
    global.fetch = async () => { calls++; return Response.json(reply(answers({ "domestic-standard": { value: 20 } }))); };
    await main(["7C"], root);
    await main(["7C", "--run"], root);
    assert.equal(calls, 0);
    assert.match(lines.join("\n"), /예시/);
    assert.ok(!fs.existsSync(saved));

    fs.writeFileSync(path.join(root, ".env.local"), "OPENAI_API_KEY=fake-secret-key\n");
    await main(["7C", "--run"], root);
    assert.equal(calls, 1);
    assert.equal(fs.readFileSync(file, "utf8"), original, "a check never changes the data");
    await main(["7C", "--apply", "--accept=domestic-standard"], root);
    assert.equal(fs.readFileSync(file, "utf8"), original
      .replace('"standard", "label": "스탠다드", "checkedKg": 15', '"standard", "label": "스탠다드", "checkedKg": 20')
      .replace(/\n}\n$/, ',\n  "crossCheckedAt": "2026-12-28"\n}\n').replace(/"crossCheckedAt": "[^"]+"/, `"crossCheckedAt": "${JSON.parse(fs.readFileSync(saved)).checkedAt}"`));

    global.fetch = async () => Response.json({ error: { code: "invalid_api_key", message: "Incorrect API key: fake-secret-key" } }, { status: 401 });
    await assert.rejects(main(["7C", "--run"], root), e => /키가 맞지/.test(e.message) && !e.message.includes("fake-secret"));
    await assert.rejects(main(["KE"], root), /7C/);
    assert.ok(!lines.join("\n").includes("fake-secret-key"));
    assert.ok(!fs.readFileSync(saved, "utf8").includes("fake-secret-key"));
  } finally { console.log = log; fs.rmSync(root, { recursive: true, force: true }); }
  console.log("PASS rule double check: match, difference, gaps, approval only, no key leak");
})();
