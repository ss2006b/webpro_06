"use strict";

const express = require("express");
const router = express.Router();
const records = [];
let nextId = 1;
const statuses = ["未訪問", "訪問済み"];
const prefectures = (
  "北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 " +
  "新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 " +
  "鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県"
).split(" ");
const fields = ["name", "prefecture", "visitDate", "status", "rating", "memo"];

// 北東から南西に並べた、都道府県ごとのタイル地図。
const mapRows = [
  { start: 12, labels: "北海道" },
  { start: 12, labels: "青森" },
  { start: 11, labels: "秋田 岩手" },
  { start: 11, labels: "山形 宮城" },
  { start: 10, labels: "新潟 福島" },
  { start: 7, labels: "福井 石川 富山 長野 群馬 栃木 茨城" },
  { start: 2, labels: "山口 島根 鳥取 兵庫 京都 滋賀 岐阜 山梨 埼玉 千葉" },
  { start: 2, labels: "福岡 広島 岡山 大阪 奈良 三重 愛知 静岡 神奈川 東京" },
  { start: 1, labels: "長崎 佐賀 大分 愛媛 香川 和歌山" },
  { start: 2, labels: "熊本 宮崎 高知 徳島" },
  { start: 1, labels: "沖縄 鹿児島" },
];
const mapTiles = mapRows.flatMap(({ start, labels }, row) =>
  labels.split(" ").map((label, column) => ({
    label,
    prefecture: prefectures.find(name => name === label || name.slice(0, -1) === label),
    row: row + 1,
    column: start + column,
  }))
);

function render(res, screen, title, data = {}, status = 200) {
  return res.status(status).render("travel", { screen, title, prefectures, statuses, ...data });
}

function findRecords({ status = "", prefecture = "", rating = "" }) {
  if ((status !== "" && !statuses.includes(status)) ||
      (prefecture !== "" && !prefectures.includes(prefecture)) ||
      (rating !== "" && !["1", "2", "3", "4", "5"].includes(rating))) return null;
  return records.filter(record =>
    (!status || record.status === status) &&
    (!prefecture || record.prefecture === prefecture) &&
    (!rating || record.rating === Number(rating))
  ).sort((a, b) => b.id - a.id);
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      value.startsWith("0000-")) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validate(record) {
  if (typeof record.name !== "string" || !record.name.trim()) return "旅行先名を入力してください。";
  if (!prefectures.includes(record.prefecture)) return "都道府県を選択してください。";
  if (!statuses.includes(record.status)) return "訪問状況を選択してください。";
  if (typeof record.memo !== "string") return "メモは文字列で入力してください。";
  if (record.status === "訪問済み") {
    if (!validDate(record.visitDate)) return "実在する訪問日を入力してください。";
    if (record.rating !== null &&
        (!Number.isInteger(record.rating) || record.rating < 1 || record.rating > 5)) {
      return "評価は1〜5の整数で入力してください。";
    }
  }
  return null;
}

function readInput(req, res, next) {
  if (!req.is("application/json") || !req.body || Array.isArray(req.body) ||
      Object.keys(req.body).some(key => !fields.includes(key))) {
    return res.status(400).json({ error: "指定された項目をJSONで送信してください。" });
  }
  next();
}

function saveRecord(req, res) {
  const creating = req.method === "POST";
  const index = req.travelIndex;
  const current = creating ? { visitDate: null, rating: null, memo: "" } : records[index];
  const record = { ...current, ...req.body };
  const error = validate(record);
  if (error) return res.status(400).json({ error });
  record.name = record.name.trim();
  if (record.status === "未訪問") {
    record.visitDate = null;
    record.rating = null;
  }
  if (creating) {
    record.id = nextId++;
    records.push(record);
    return res.location("/api/travel/" + record.id).status(201).json(record);
  }
  records[index] = record;
  res.json(record);
}

router.param("id", (req, res, next, id) => {
  const index = /^[1-9]\d*$/.test(id) ? records.findIndex(record => record.id === Number(id)) : -1;
  if (index === -1) {
    const error = "指定した旅行先が見つかりません。";
    if (req.path.startsWith("/api/")) return res.status(404).json({ error });
    return render(res, "error", error, {}, 404);
  }
  req.travelIndex = index;
  next();
});

router.get("/travel", (req, res) => {
  const items = findRecords(req.query);
  if (!items) return render(res, "error", "絞り込み条件が正しくありません。", {}, 400);
  const visited = new Set(records.filter(record => record.status === "訪問済み")
    .map(record => record.prefecture));
  render(res, "list", "旅行先記録", { items, filters: req.query, mapTiles, visited });
});
router.get("/travel/new", (req, res) => {
  render(res, "form", "旅行先を追加", { record: { status: "未訪問" } });
});
router.get("/travel/:id", (req, res) => {
  render(res, "detail", "旅行先の詳細", { record: records[req.travelIndex] });
});
router.get("/travel/:id/edit", (req, res) => {
  render(res, "form", "旅行先を編集", { record: records[req.travelIndex] });
});
router.get("/travel/:id/delete", (req, res) => {
  render(res, "delete", "旅行先の削除確認", { record: records[req.travelIndex] });
});

router.get("/api/travel", (req, res) => {
  const items = findRecords(req.query);
  if (!items) return res.status(400).json({ error: "絞り込み条件が正しくありません。" });
  res.json(items);
});
router.get("/api/travel/:id", (req, res) => res.json(records[req.travelIndex]));
router.post("/api/travel", express.json(), readInput, saveRecord);
router.patch("/api/travel/:id", express.json(), readInput, saveRecord);
router.delete("/api/travel/:id", (req, res) => {
  records.splice(req.travelIndex, 1);
  res.status(204).end();
});
router.use((error, req, res, next) => {
  if (!error.status) return next(error);
  res.status(error.status).json({ error: "リクエストのJSONを読み取れませんでした。" });
});

module.exports = router;
