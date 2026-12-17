/* 문진 웹앱(silverylaker-cmyk/interview) 사전 · 검색기를 aichart에서 쓰기 위한 다리.
 * 앱 코드를 복사하지 않고 클론해 둔 저장소를 직접 읽는다 — 앱이 바뀌면 검토도 최신 앱 기준.
 *
 *   node intake_bridge.js <앱경로> catalog        → 증상 사전 · 추가 질문 · 좌우/기간 선택지 (JSON)
 *   node intake_bridge.js <앱경로> match < texts  → stdin JSON 문자열 배열, 각 문장의 화면 후보 (JSON)
 */
var fs = require("fs"), path = require("path");
var app = process.argv[2], cmd = process.argv[3];
var data = require(path.join(app, "data.js"));
var M = require(path.join(app, "matcher.js"));

/* 좌우 · 기간 · 정도 · 경과 선택지는 화면 코드(app.js)에만 있다 */
function uiList(name) {
  var src = fs.readFileSync(path.join(app, "app.js"), "utf8");
  var m = src.match(new RegExp("var " + name + " = (\\[[^;]*\\]);"));
  return m ? JSON.parse(m[1]) : [];
}

if (cmd === "catalog") {
  var out = {
    S: data.S.map(function (r) {
      var o = r[6] || {};
      return { id: r[0], areas: r[1].split(","), group: r[2], ko: r[3], en: r[4], lat: !!o.lat, flag: o.flag || "", q: o.q || [] };
    }),
    Q: data.Q,
    AREAS: data.AREAS.map(function (a) { return { id: a.id, ko: a.ko }; }),
    SIDE: uiList("SIDE"), DUR: uiList("DUR"), SEV: uiList("SEV"), COURSE: uiList("COURSE")
  };
  process.stdout.write(JSON.stringify(out));
} else if (cmd === "match") {
  var lex = M.compile(data);
  var texts = JSON.parse(fs.readFileSync(0, "utf8"));
  process.stdout.write(JSON.stringify(texts.map(function (t) {
    return M.suggest(lex, t, {}).map(function (r) { return { id: r.item.id, score: r.score, sure: r.sure }; });
  })));
} else {
  process.stderr.write("usage: node intake_bridge.js <app_path> catalog|match\n");
  process.exit(2);
}
