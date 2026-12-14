/* 가상 환자가 첫 화면에 쓴 말로 맞는 증상 후보가 나오는지 점검한다.
 * 실행: node tests/patients.test.js [-v] */
var data = require("../data.js");
var M = require("../matcher.js");
var PATIENTS = require("./virtual-patients.js");
var lex = M.compile(data);
var verbose = process.argv.indexOf("-v") !== -1;

var miss = 0, wrong = 0, okCount = 0;
PATIENTS.forEach(function (p) {
  var res = M.suggest(lex, p.says, {});
  var ids = res.map(function (r) { return r.item.id; });
  var problems = [];
  (p.expect || []).forEach(function (id) { if (ids.indexOf(id) === -1) problems.push("빠짐 " + id); });
  (p.any || []).forEach(function (set) {
    if (!set.some(function (id) { return ids.indexOf(id) !== -1; })) problems.push("빠짐 (" + set.join(" / ") + " 중 하나)");
  });
  (p.not || []).forEach(function (id) {
    if (res.some(function (r) { return r.sure && r.item.id === id; })) { problems.push("엉뚱한 일치 " + id); wrong++; }
  });
  if (problems.length) {
    miss++;
    console.log("✗ " + p.id + " [" + p.who + "] \"" + p.says + "\"\n    " + problems.join(", ") + "\n    화면 후보: " + (ids.join(", ") || "(없음)"));
  } else {
    okCount++;
    if (verbose) console.log("✓ " + p.id + " \"" + p.says + "\" → " + ids.join(", "));
  }
});
console.log("\n가상 환자 " + PATIENTS.length + "명 중 " + okCount + "명 통과, " + miss + "명 문제 (엉뚱한 일치 " + wrong + "건)");
process.exit(miss ? 1 : 0);
