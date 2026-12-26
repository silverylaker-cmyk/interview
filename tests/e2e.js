/* 가상 환자로 처음부터 끝까지 화면을 조작해 보는 점검 (Playwright 필요)
 * 실행: node tests/e2e.js [index.html 경로] */
var path = require("path");
var chromium = require("playwright").chromium;
var target = "file://" + path.resolve(process.argv[2] || path.join(__dirname, "..", "index.html"));

var results = [];
function check(name, ok, detail) { results.push({ name: name, ok: !!ok, detail: detail || "" }); }

async function open(browser, vp) {
  var ctx = await browser.newContext({ viewport: vp || { width: 390, height: 844 } });
  var page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.errors = [];
  page.on("pageerror", function (e) { page.errors.push(e.message); });
  page.on("dialog", function (d) { page.errors.push("dialog: " + d.message()); d.dismiss(); });
  await page.goto(target);
  return page;
}
var $ = function (sel) { return sel; };
async function say(page, key, text) { await page.fill("#s-" + key, text); }
async function pick(page, key, id) { await page.click("#r-" + key + ' [data-act=pick][data-id="' + id + '"]'); }
async function next(page) { await page.click("[data-act=next]"); }
async function det(page, id, f, v) { await page.click('[data-act=det][data-id="' + id + '"][data-f="' + f + '"][data-v="' + v + '"]'); }
async function chart(page) { return page.innerText(".chart"); }
async function overflow(page) { return page.evaluate(function () { return document.documentElement.scrollWidth - window.innerWidth; }); }

(async function () {
  var browser = await chromium.launch();

  /* V1 · 72세 여성, 돌발성 난청 · 혈전 예방약. 첫 화면에 말로만 쓰고 진행, 나이를 "72세"로 입력 */
  var p = await open(browser);
  await say(p, "main", "어제 아침에 갑자기 왼쪽 귀가 안 들리고 삐 소리가 나요");
  await pick(p, "main", "hearing_sudden");
  await say(p, "main", "삐 소리");
  await pick(p, "main", "tinnitus");
  await next(p);
  check("V1 부위 없이 말로만 고르면 '자세히'로 넘어감", (await p.innerText(".step")).indexOf("자세히") !== -1);
  await det(p, "hearing_sudden", "side", "L"); await det(p, "hearing_sudden", "dur", "d3");
  await det(p, "tinnitus", "side", "L");
  await next(p);
  await p.fill("#i-age", "72세");
  await p.click('[data-act=set][data-f="info.sex"][data-v=F]');
  check("V1 72세 여성에게 임신 · 수유 질문을 묻지 않음", !(await p.isVisible('[data-f="life.preg"]')));
  await p.click('[data-act=hx][data-g=meds][data-v=antiplatelet]');
  await next(p);
  check("V1 확인 화면 나이 표기가 자연스러움 (만 72세)", (await p.innerText(".kv")).indexOf("만 72세세") === -1);
  await next(p);
  var t = await chart(p);
  check("V1 돌발성 난청 알림", t.indexOf("Sudden hearing loss — urgent") !== -1);
  check("V1 CC = Sudden hearing loss, Lt., for 2–3 days", t.indexOf("Sudden hearing loss, Lt., for 2–3 days") !== -1);
  check("V1 의료진 화면 나이 표기 (72 y)", t.indexOf("72 y") !== -1 && t.indexOf("72세 y") === -1, t.split("\n")[1]);
  check("V1 오류 없음", !p.errors.length, p.errors.join("; "));
  await p.context().close();

  /* V2 · 4세 여아, 보호자 작성 */
  p = await open(browser);
  await p.click("[data-act=area][data-id=child]"); await next(p);
  await p.click('[data-act=toggle][data-id=ear_tugging]'); await p.click('#a-child [data-act=toggle][data-id=irritable]');
  await next(p); await next(p);
  await p.fill("#i-age", "4");
  await p.click('[data-act=set][data-f="info.sex"][data-v=F]');
  await p.click('[data-act=set][data-f="info.informant"][data-v=guardian]');
  check("V2 4세 여아에게 임신 · 수유 질문을 묻지 않음", !(await p.isVisible('[data-f="life.preg"]')));
  check("V2 4세 아이에게 담배 · 술 질문을 묻지 않음", !(await p.isVisible('[data-f="life.smoke"]')));
  await next(p); await next(p);
  t = await chart(p);
  check("V2 보호자 작성 표시", t.indexOf("informant: guardian") !== -1);
  await p.context().close();

  /* V3 · 성별을 잘못 눌렀다가 고침 (여 → 임신 가능성 → 남) */
  p = await open(browser);
  await say(p, "main", "목이 아파요"); await pick(p, "main", "sore_throat");
  await next(p); await next(p);
  await p.fill("#i-age", "35");
  await p.click('[data-act=set][data-f="info.sex"][data-v=F]');
  await p.click('[data-act=set][data-f="life.preg"][data-v=maybe]');
  await p.click('[data-act=set][data-f="info.sex"][data-v=M]');
  await next(p); await next(p);
  t = await chart(p);
  check("V3 남성으로 고치면 임신 알림이 사라짐", t.indexOf("pregnant") === -1, t.split("\n").filter(function (l) { return /regnan/.test(l); }).join(" | "));
  await p.context().close();

  /* V4 · 약만 받으러 온 환자 */
  p = await open(browser);
  await p.click("[data-act=area][data-id=visit]"); await next(p);
  await p.click('[data-act=toggle][data-id=v_refill]');
  await next(p); await next(p); await next(p); await next(p);
  t = await chart(p);
  var n = t.split("medication refill").length - 1 + t.split("Medication refill").length - 1;
  check("V4 용무만 있으면 같은 내용이 두 번 나오지 않음", n === 1, "medication refill " + n + "회");
  await p.context().close();

  /* V5 · 특수문자 · 아주 긴 글 */
  p = await open(browser);
  var longText = "귀가 아픈데 ".repeat(40) + "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  await say(p, "main", '<img src=x onerror="document.title=\'hacked\'">');
  await p.click('#r-main [data-act=addfree]');
  await say(p, "main", longText);
  await p.press("#s-main", "Enter");
  check("V5 긴 글을 넣어도 화면이 옆으로 밀리지 않음 (첫 화면)", (await overflow(p)) <= 0);
  await next(p);
  check("V5 긴 글을 넣어도 화면이 옆으로 밀리지 않음 (자세히)", (await overflow(p)) <= 0);
  await next(p); await next(p); await next(p);
  t = await chart(p);
  check("V5 특수문자가 글자 그대로 보이고 실행되지 않음", t.indexOf("<img src=x") !== -1 && (await p.title()) !== "hacked");
  check("V5 긴 글을 넣어도 화면이 옆으로 밀리지 않음 (의료진)", (await overflow(p)) <= 0);
  await p.context().close();

  /* V6 · 작성 중 브라우저 뒤로 가기 (태블릿 스와이프) */
  p = await open(browser);
  await p.goto("about:blank"); await p.goto(target);
  await p.click("[data-act=area][data-id=nose]"); await next(p);
  await p.click('[data-act=toggle][data-id=nasal_obstruction]');
  await next(p); await next(p);
  await p.goBack();
  var stillHere = p.url().indexOf("about:blank") === -1;
  check("V6 뒤로 가기를 해도 앱을 벗어나지 않고 이전 단계로 감", stillHere && (await p.innerText(".step").catch(function () { return ""; })).indexOf("자세히") !== -1);
  check("V6 뒤로 가기 뒤에도 고른 증상이 남아 있음", stillHere && (await p.innerText(".count").catch(function () { return ""; })).indexOf("1개") !== -1);
  await p.context().close();

  /* V7 · 1년 전 갑자기 생긴 난청 (치료 시기 지남) */
  p = await open(browser);
  await say(p, "main", "갑자기 안 들려요"); await pick(p, "main", "hearing_sudden");
  await next(p);
  await det(p, "hearing_sudden", "dur", "y1");
  await next(p); await next(p); await next(p);
  t = await chart(p);
  check("V7 1년 지난 돌발성 난청에 '긴급' 알림을 띄우지 않음", t.indexOf("urgent audiometry") === -1);
  await p.context().close();

  /* V8 · 알레르기 '없어요'를 눌렀다가 이어서 약 이름을 씀 */
  p = await open(browser);
  await say(p, "main", "기침"); await pick(p, "main", "cough");
  await next(p); await next(p);
  await p.click('[data-act=hxnone][data-g=allergy]');
  await p.click("#etc-allergy");
  await p.keyboard.type("페니실린", { delay: 30 });
  check("V8 '없어요' 뒤에 이어 쓴 글자가 끊기지 않음", (await p.inputValue("#etc-allergy")) === "페니실린", await p.inputValue("#etc-allergy"));
  check("V8 글을 쓰면 '없어요'가 풀림", (await p.getAttribute('[data-act=hxnone][data-g=allergy]', "aria-pressed")) === "false");
  await p.context().close();

  /* V9 · 흡연자 + 3주 넘은 쉰 목소리 + 목 멍울 */
  p = await open(browser);
  await p.click("[data-act=area][data-id=voice]"); await p.click("[data-act=area][data-id=neck]"); await next(p);
  await p.click('[data-act=toggle][data-id=hoarseness]'); await p.click('[data-act=toggle][data-id=neck_mass]');
  await next(p);
  await p.click("[data-act=durall][data-v=w4]");
  await p.click('[data-act=main][data-id=hoarseness]');
  await next(p);
  await p.fill("#i-age", "63"); await p.click('[data-act=set][data-f="info.sex"][data-v=M]');
  await p.click('[data-act=set][data-f="life.smoke"][data-v=cur]');
  await next(p); await next(p);
  t = await chart(p);
  check("V9 쉰 목소리 2주 이상 알림", t.indexOf("Hoarseness > 2 weeks") !== -1);
  check("V9 흡연자 두경부 알림", t.indexOf("Current smoker with") !== -1);
  check("V9 CC = Hoarseness", t.indexOf("Hoarseness, for 2–4 weeks") !== -1);
  check("V9 오류 없음", !p.errors.length, p.errors.join("; "));
  await p.context().close();

  /* V10 · 다 쓰고 '새 환자 시작' 뒤 다음 환자가 뒤로 가기 */
  p = await open(browser);
  await p.click("[data-act=sample]");
  await p.click("[data-act=reset]"); await p.click("[data-act=reset]");
  await p.goBack().catch(function () {});
  var body = await p.innerText("body").catch(function () { return ""; });
  check("V10 새 환자 시작 뒤 뒤로 가도 이전 환자 정보가 안 보임", body.indexOf("김○○") === -1 && body.indexOf("Sudden hearing loss") === -1);
  await p.context().close();

  /* V11 · 질문이 많이 붙은 증상들을 고르면, 한 카드 안에 같은 선택지가 두 번 나오지 않음 */
  p = await open(browser);
  await say(p, "main", "코"); await p.fill("#s-main", "");
  for (var a of ["ear", "nose", "throat", "voice", "dizzy", "general", "visit"]) await p.click('[data-act=area][data-id="' + a + '"]');
  await next(p);
  for (var id of ["ear_pain", "ear_fullness", "tinnitus", "hearing_loss", "cerumen", "nasal_obstruction", "rhinorrhea", "sneezing", "nasal_pain", "nasal_discomfort", "nasal_temp", "spray_dependence",
    "sore_throat", "throat_discomfort", "globus", "hoarseness", "vertigo", "lightheaded", "rocking", "fever", "v_refill", "v_cerumen"])
    await p.click('[data-act=toggle][data-id="' + id + '"]');
  await next(p);
  var dups = await p.$$eval(".card", function (cards) {
    return cards.map(function (c) {
      var seen = {}, d = [];
      c.querySelectorAll(".chip").forEach(function (b) { var t = b.textContent.trim(); if (seen[t]) d.push(t); seen[t] = 1; });
      return d.length ? c.querySelector("h2").textContent + ": " + d.join(", ") : "";
    }).filter(Boolean);
  });
  check("V11 한 증상 카드 안에 같은 선택지가 두 번 나오지 않음", !dups.length, dups.join(" / "));
  await p.context().close();

  /* V12 · 비염 스프레이 재처방만 하러 온 환자: 방문 목적 카드에서 약 · 지금 상태를 묻고 의료진 요약에 남김 (자동 검토 실패 사례 1) */
  p = await open(browser);
  await say(p, "main", "비염 스프레이 다시 받으러 왔어요");
  await pick(p, "main", "v_refill");
  await next(p);
  var card = await p.innerText(".card:has([data-q=refill])");
  check("V12 재처방 방문도 '자세히'에서 약과 지금 상태를 물음", card.indexOf("어떤 약인가요") !== -1 && card.indexOf("언제부터") === -1, card.slice(0, 80));
  await p.click('[data-act=detq][data-id=v_refill][data-q=refill][data-v="0"]');
  await p.click("[data-act=card][data-q=change][data-v=much]");
  await p.click('[data-act=detq][data-id=v_refill][data-q=spray][data-v="3"]');
  await next(p); await next(p);
  check("V12 확인 화면에 고른 내용이 보임", (await p.innerText("main")).indexOf("많이 좋아졌어요") !== -1);
  await next(p);
  t = await chart(p);
  check("V12 의료진 요약에 재처방 약 · 호전 · 사용법이 남음", t.indexOf("Medication refill — nasal spray / rhinitis medication; nasal spray as needed") !== -1 && t.indexOf("Follow-up: much improved") !== -1, t.split("\n").slice(0, 8).join(" | "));
  check("V12 오류 없음", !p.errors.length, p.errors.join("; "));
  await p.context().close();

  /* V13 · 귀지 빼러 왔는데 먹먹함도 있음 + 기간 일괄 선택이 방문 목적에 붙지 않음 (자동 검토 실패 사례 3) */
  p = await open(browser);
  await p.click("[data-act=area][data-id=visit]"); await p.click("[data-act=area][data-id=ear]"); await next(p);
  await p.click('[data-act=toggle][data-id=v_cerumen]'); await p.click('[data-act=toggle][data-id=tinnitus]'); await p.click('[data-act=toggle][data-id=ear_itch]');
  await next(p);
  await p.click('[data-act=durall][data-v=w2]');
  await p.click('[data-act=detq][data-id=v_cerumen][data-q=cerumenSx][data-v="0"]');
  await p.click('[data-act=detq][data-id=tinnitus][data-q=earNeg][data-v="0"]');
  await next(p); await next(p); await next(p);
  t = await chart(p);
  check("V13 귀지 제거 방문에 먹먹함이 남고 기간은 붙지 않음", t.indexOf("Cerumen removal — aural fullness") !== -1 && t.indexOf("Cerumen removal — 1–2 weeks") === -1, t.split("\n").slice(0, 8).join(" | "));
  check("V13 귀 증상 없음 확인(pertinent negative)이 요약에 남음", t.indexOf("no otalgia") !== -1);
  check("V13 오류 없음", !p.errors.length, p.errors.join("; "));
  await p.context().close();

  /* V14 · 목 때문에 온 환자가 '같이 있는 증상'에서 기침을 더하고, 나머지는 없다고 함 */
  p = await open(browser);
  await say(p, "main", "목이 아파요"); await pick(p, "main", "sore_throat"); await next(p);
  check("V14 이미 고른 증상은 '같이 있는 증상'에 다시 묻지 않음", !(await p.$("#card-assoc [data-id=sore_throat]")) && !!(await p.$("#card-assoc [data-id=cough]")));
  await p.click("#card-assoc [data-id=cough]");
  check("V14 고른 뒤에도 목록이 그대로이고 자세히 카드가 생김", (await p.getAttribute("#card-assoc [data-id=cough]", "aria-pressed")) === "true" && !!(await p.$("[data-act=det][data-id=cough]")));
  await p.click("[data-act=assocnone]");
  await next(p); await next(p); await next(p);
  t = await chart(p);
  var denies = (t.split(/denies/i)[1] || "").split(/history/i)[0];
  check("V14 요약에 기침이 증상으로, 콧물은 없음으로 남음", denies.indexOf("Rhinorrhea") !== -1 && denies.indexOf("Cough") === -1 && t.indexOf("Cough") !== -1, denies);
  await p.click("[data-act=go][data-v=review]"); await p.click("[data-act=go][data-v=symptoms]");
  await p.click("[data-act=go][data-v=areas]"); await say(p, "main", "콧물이 나요"); await pick(p, "main", "rhinorrhea");
  await next(p); await next(p); await next(p); await next(p);
  t = await chart(p);
  check("V14 나중에 증상을 더 고르면 '없음' 기록이 지워짐", !/denies/i.test(t));
  check("V14 오류 없음", !p.errors.length, p.errors.join("; "));
  await p.context().close();

  /* V15 · 코 · 알레르기 이력: 조건부 질문과 '없음' 답 */
  p = await open(browser);
  var rc = function (q, v) { return p.click('#card-rhinitis [data-q=' + q + '][data-v="' + v + '"]'); };
  await say(p, "main", "기침"); await pick(p, "main", "cough"); await next(p); await next(p);
  check("V15 기침 환자에게도 비염 이력을 묻고, 검사 결과는 아직 안 물음", (await p.isVisible("#card-rhinitis")) && !(await p.$("#card-rhinitis [data-q=result]")));
  await rc("dx", "yes"); await rc("test", "blood"); await rc("test", "skin"); await rc("result", "hdm"); await rc("result", "pollen"); await rc("spray", "now"); await rc("freq", "2");
  await next(p);
  check("V15 확인 화면(한글)에 이력이 보임", (await p.innerText(".kv")).indexOf("집먼지진드기") !== -1);
  await next(p);
  t = await chart(p);
  check("V15 요약에 이력이 영어로 남음", t.indexOf("rhinitis: previously diagnosed; allergy test: blood, skin test; allergy test result: house dust mite (+), pollen (+); nasal spray: current use; spray frequency: twice daily") !== -1, t.slice(-500));
  await p.click("[data-act=go][data-v=review]"); await p.click("[data-act=go][data-v=history]");
  await rc("test", "none");
  check("V15 '검사 받은 적 없어요'를 누르면 다른 답이 풀림", (await p.getAttribute("#card-rhinitis [data-q=test][data-v=blood]", "aria-pressed")) === "false" && !(await p.$("#card-rhinitis [data-q=result]")));
  await next(p); await next(p);
  t = await chart(p);
  check("V15 숨은 질문의 예전 답은 요약에 나오지 않음", t.indexOf("allergy test: never") !== -1 && t.indexOf("dust mite") === -1);
  check("V15 오류 없음", !p.errors.length, p.errors.join("; "));
  await p.context().close();

  /* V16 · 같은 증상으로 다시 온 환자 */
  p = await open(browser);
  await p.click("[data-act=set][data-f=revisit][data-v=again]");
  await say(p, "main", "코가 막혀요"); await pick(p, "main", "nasal_obstruction"); await next(p);
  for (var fv of [["change", "some"], ["use", "stop"], ["why", "better"], ["effect", "yes"], ["left", "no"]]) await p.click("#card-followup [data-q=" + fv[0] + "][data-v=" + fv[1] + "]");
  check("V16 자세히 화면이 옆으로 밀리지 않음", (await overflow(p)) <= 0);
  await next(p); await next(p); await next(p);
  t = await chart(p);
  check("V16 요약에 지난 진료 이후 경과가 남음", t.indexOf("Follow-up: slightly improved; prescribed medication: stopped early; reason for stopping: felt better; medication effect: effective; supply: running out/ran out") !== -1, t.slice(0, 300));
  check("V16 오류 없음", !p.errors.length, p.errors.join("; "));
  await p.context().close();

  /* V17 · 처음 온 환자 · 서류만 필요한 환자에게는 필요 없는 카드를 띄우지 않음 */
  p = await open(browser);
  await p.click("[data-act=set][data-f=revisit][data-v=new]");
  await say(p, "main", "진단서가 필요해요"); await pick(p, "main", "v_document"); await next(p);
  check("V17 서류만 필요하면 동반 증상 · 재진 카드를 띄우지 않음", !(await p.$("#card-assoc")) && !(await p.$("#card-followup")));
  await p.context().close();

  await browser.close();
  var fail = results.filter(function (r) { return !r.ok; });
  results.forEach(function (r) { console.log((r.ok ? "✓ " : "✗ ") + r.name + (r.ok || !r.detail ? "" : "   → " + r.detail)); });
  console.log("\n화면 점검 " + results.length + "개 중 " + (results.length - fail.length) + "개 통과");
  process.exit(fail.length ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(2); });
