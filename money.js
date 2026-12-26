"use strict";

const express = require("express");
const path = require("path");
const app = express();
const records = [];
let nextId = 1;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use("/public", express.static(path.join(__dirname, "public")));
app.use(require("./travel-router"));
app.use(require("./calendar-router"));
app.use("/api/money", express.json());

function selectRecords({ year = "", month = "", category = "" }) {
  if (typeof year !== "string" || (year && (!/^\d{4}$/.test(year) || year === "0000")) ||
      typeof month !== "string" || typeof category !== "string" ||
      (month && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month.startsWith("0000-")))) {
    return null;
  }
  return records
    .filter(record => (!year || record.date.slice(0, 4) === year) &&
      (!month || record.date.startsWith(month)) &&
      (!category || record.category === category))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

function totals(items) {
  let income = 0n;
  let expense = 0n;
  for (const { type, amount } of items) {
    if (type === "収入") income += BigInt(amount);
    else expense += BigInt(amount);
  }
  return { income, expense, balance: income - expense };
}

function validDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date.startsWith("0000-")) return false;
  const parsed = new Date(date + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function validate({ type, category, amount, date, memo }) {
  if (type !== "収入" && type !== "支出") return "種類を選択してください。";
  if (typeof category !== "string" || !category.trim()) return "カテゴリを入力してください。";
  if (!Number.isSafeInteger(amount) || amount <= 0) return "金額は正の整数で入力してください。";
  if (!validDate(date)) return "実在する日付を入力してください。";
  if (typeof memo !== "string") return "メモは文字列で入力してください。";
  return null;
}

function renderError(res, status, message) {
  return res.status(status).render("money", { screen: "error", title: message });
}

function readInput(req, res, next) {
  const fields = ["type", "category", "amount", "date", "memo"];
  if (!req.is("application/json") || !req.body || Array.isArray(req.body) ||
      Object.keys(req.body).some(key => !fields.includes(key))) {
    return res.status(400).json({ error: "指定された項目をJSONで送信してください。" });
  }
  next();
}

app.get("/", (req, res) => res.redirect("/money"));

app.get("/money", (req, res) => {
  const items = selectRecords(req.query);
  if (!items) return renderError(res, 400, "絞り込み条件が正しくありません。");
  const year = req.query.year || req.query.month?.slice(0, 4);
  const annualBalance = year ? totals(selectRecords({ year })).balance : null;
  res.render("money", {
    screen: "list",
    title: "収支管理",
    items,
    filters: req.query,
    categories: [...new Set(records.map(record => record.category))].sort(),
    shown: totals(items),
    balance: totals(records).balance,
    year,
    annualBalance,
  });
});

app.get("/money/new", (req, res) => {
  res.render("money", { screen: "form", title: "収支を追加", record: {} });
});

app.param("id", (req, res, next, id) => {
  const index = /^[1-9]\d*$/.test(id) ? records.findIndex(record => record.id === Number(id)) : -1;
  if (index === -1) {
    const message = "指定した収支データが見つかりません。";
    if (req.path.startsWith("/api/")) return res.status(404).json({ error: message });
    return renderError(res, 404, message);
  }
  req.recordIndex = index;
  next();
});

app.get("/money/:id", (req, res) => {
  res.render("money", { screen: "detail", title: "収支の詳細", record: records[req.recordIndex] });
});
app.get("/money/:id/edit", (req, res) => {
  res.render("money", { screen: "form", title: "収支を編集", record: records[req.recordIndex] });
});
app.get("/money/:id/delete", (req, res) => {
  res.render("money", { screen: "delete", title: "収支の削除確認", record: records[req.recordIndex] });
});

app.get("/api/money", (req, res) => {
  const items = selectRecords(req.query);
  if (!items) return res.status(400).json({ error: "絞り込み条件が正しくありません。" });
  res.json(items);
});
app.get("/api/money/:id", (req, res) => res.json(records[req.recordIndex]));

app.post("/api/money", readInput, (req, res) => {
  const record = { memo: "", ...req.body };
  const error = validate(record);
  if (error) return res.status(400).json({ error });
  record.category = record.category.trim();
  record.id = nextId++;
  records.push(record);
  res.location("/api/money/" + record.id).status(201).json(record);
});

app.patch("/api/money/:id", readInput, (req, res) => {
  const record = { ...records[req.recordIndex], ...req.body };
  const error = validate(record);
  if (error) return res.status(400).json({ error });
  record.category = record.category.trim();
  records[req.recordIndex] = record;
  res.json(record);
});

app.delete("/api/money/:id", (req, res) => {
  records.splice(req.recordIndex, 1);
  res.status(204).end();
});

app.use((error, req, res, next) => {
  if (!req.path.startsWith("/api/money") || !error.status) return next(error);
  res.status(error.status).json({ error: "リクエストのJSONを読み取れませんでした。" });
});

if (require.main === module) {
  const port = Number(process.env.PORT || 8080);
  app.listen(port, "127.0.0.1", () => {
    console.log("収支管理: http://127.0.0.1:" + port + "/money");
  });
}
module.exports = app;
