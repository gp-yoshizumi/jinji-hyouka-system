// 冒頭の画面見本：ボタンを押すと、評価が次の人へ進む
(function () {
  var people = ["申請", "一次評価", "二次評価", "三次評価"];
  // 項目名、配点、各段階の点数（5点満点）
  var items = [
    ["業績目標の達成", 40, [4, 4, 4, 4]],
    ["仕事の質", 20, [4, 3, 3, 3]],
    ["協力・連携", 20, [3, 3, 4, 4]],
    ["後輩の指導", 20, [4, 4, 4, 4]]
  ];
  var says = [
    "申請者が自己評価を入れました。",
    "一次評価者が評価を入れました。",
    "二次評価者が内容を確認しました。",
    "三次評価者が最終評価を入れました。",
    "評価が確定しました。"
  ];
  var btns = ["一次評価者に提出する", "二次評価者に送る", "三次評価者に送る", "評価を確定する", "最初から見る"];
  var step = 1;
  var $ = function (id) { return document.getElementById(id); };

  function cells(fn) {
    return people.map(function (_, i) {
      return '<td class="' + (i === step ? "now" : "") + '">' + (i <= step ? fn(i) : "－") + "</td>";
    }).join("");
  }
  function draw() {
    $("route").innerHTML = people.map(function (p, i) {
      return '<li class="' + (i < step ? "done" : i === step ? "now" : "") + '">' + p + "</li>";
    }).join("");
    $("rows").innerHTML = items.map(function (it) {
      return "<tr><th scope='row'>" + it[0] + "</th>" + cells(function (i) { return it[2][i]; }) + "</tr>";
    }).join("");
    $("sum").innerHTML = "<th scope='row'>合計（100点）</th>" + cells(function (i) {
      return items.reduce(function (t, it) { return t + it[1] * it[2][i] / 5; }, 0);
    });
    $("state").textContent = says[step];
    $("next").textContent = btns[step];
  }
  if ($("next")) {
    $("next").addEventListener("click", function () { step = (step + 1) % 5; draw(); });
    draw();
  }
  // スマートフォンのメニューは、行き先を選んだら閉じる
  var menu = document.querySelector(".menu");
  if (menu) menu.addEventListener("click", function (e) { if (e.target.tagName === "A") menu.open = false; });
})();
