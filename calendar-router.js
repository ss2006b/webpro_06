"use strict";

const express = require("express");
const router = express.Router();
const base = "/calendar/events";
const api = "/api" + base;
const records = [];
const fields = ["title", "date", "startTime", "endTime", "category", "memo"];
let nextId = 1;

function today() {
  const date = new Date();
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0")).join("-");
}

function validMonth(value) {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && !value.startsWith("0000-");
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !validMonth(value.slice(0, 7))) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function shiftMonth(month, offset) {
  const date = new Date(month + "-01T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + offset);
  if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) return null;
  return date.toISOString().slice(0, 7);
}

function calendarDays(month) {
  const date = new Date(month + "-01T00:00:00Z");
  const days = Array(date.getUTCDay()).fill(null);
  const counts = new Map();
  for (const record of records) counts.set(record.date, (counts.get(record.date) || 0) + 1);
  while (date.toISOString().slice(0, 7) === month) {
    const key = date.toISOString().slice(0, 10);
    days.push({ date: key, day: date.getUTCDate(), count: counts.get(key) || 0 });
    date.setUTCDate(date.getUTCDate() + 1);
  }
  while (days.length % 7) days.push(null);
  return days;
}

function selectRecords({ date = "", month = "", category = "" }) {
  if ((date !== "" && !validDate(date)) || (month !== "" && !validMonth(month)) ||
      typeof category !== "string") return null;
  return records.filter(record => (!date || record.date === date) &&
    (!month || record.date.startsWith(month)) && (!category || record.category === category))
    .sort((a, b) => a.date.localeCompare(b.date) ||
      a.startTime.localeCompare(b.startTime) || a.id - b.id);
}

function render(res, screen, title, data = {}, status = 200) {
  return res.status(status).render("calendar", { screen, title, ...data });
}

function dayList(req, res) {
  const date = req.params.date ?? req.query.date ?? today();
  const category = req.query.category ?? "";
  const items = validDate(date) && selectRecords({ date, category });
  if (!items) return render(res, "error", "日付または絞り込み条件が正しくありません。", {}, 400);
  const categories = [...new Set(selectRecords({ date }).map(record => record.category))].sort();
  render(res, "list", date + "の予定", { date, items, category, categories });
}

function validate(record) {
  if (typeof record.title !== "string" || !record.title.trim()) return "予定名を入力してください。";
  if (!validDate(record.date)) return "実在する日付を入力してください。";
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (typeof record.startTime !== "string" || typeof record.endTime !== "string" ||
      !time.test(record.startTime) || !time.test(record.endTime) || record.endTime <= record.startTime) {
    return "開始・終了時刻を入力し、終了時刻を開始時刻より後にしてください。";
  }
  if (typeof record.category !== "string" || !record.category.trim()) return "カテゴリを入力してください。";
  if (typeof record.memo !== "string") return "メモは文字列で入力してください。";
  return null;
}

function save(req, res) {
  if (!req.is("application/json") || !req.body || Array.isArray(req.body) ||
      Object.keys(req.body).some(field => !fields.includes(field))) {
    return res.status(400).json({ error: "指定された項目をJSONで送信してください。" });
  }
  const creating = req.method === "POST";
  const index = req.calendarIndex;
  const record = { ...(creating ? { memo: "" } : records[index]), ...req.body };
  const error = validate(record);
  if (error) return res.status(400).json({ error });
  record.title = record.title.trim();
  record.category = record.category.trim();
  if (creating) {
    record.id = nextId++;
    records.push(record);
    return res.location(api + "/" + record.id).status(201).json(record);
  }
  records[index] = record;
  res.json(record);
}

router.param("id", (req, res, next, id) => {
  const index = /^[1-9]\d*$/.test(id) ? records.findIndex(record => record.id === Number(id)) : -1;
  if (index === -1) {
    const error = "指定した予定が見つかりません。";
    if (req.path.startsWith("/api/")) return res.status(404).json({ error });
    return render(res, "error", error, {}, 404);
  }
  req.calendarIndex = index;
  next();
});

router.get("/calendar", (req, res) => {
  const currentDate = today();
  const month = req.query.month ?? currentDate.slice(0, 7);
  if (!validMonth(month)) return render(res, "error", "表示月が正しくありません。", {}, 400);
  render(res, "month", "予定確認カレンダー", {
    month, currentDate, days: calendarDays(month), previous: shiftMonth(month, -1), next: shiftMonth(month, 1),
  });
});

router.get("/calendar/date/:date", dayList);
router.get(base, dayList);
router.get(base + "/new", (req, res) => {
  const date = req.query.date ?? today();
  const month = req.query.month ?? (typeof date === "string" ? date.slice(0, 7) : "");
  if (!validDate(date) || !validMonth(month)) {
    return render(res, "error", "日付または表示月が正しくありません。", {}, 400);
  }
  const cancel = req.query.date ? "/calendar/date/" + date : "/calendar?month=" + month;
  render(res, "form", "予定を追加", { record: { date }, cancel });
});
router.get(base + "/:id", (req, res) => {
  render(res, "detail", "予定の詳細", { record: records[req.calendarIndex] });
});
router.get(base + "/:id/edit", (req, res) => {
  const record = records[req.calendarIndex];
  render(res, "form", "予定を編集", { record, cancel: base + "/" + record.id });
});
router.get(base + "/:id/delete", (req, res) => {
  render(res, "delete", "予定の削除確認", { record: records[req.calendarIndex] });
});

router.get(api, (req, res) => {
  const items = selectRecords(req.query);
  if (!items) return res.status(400).json({ error: "絞り込み条件が正しくありません。" });
  res.json(items);
});
router.get(api + "/:id", (req, res) => res.json(records[req.calendarIndex]));
router.post(api, express.json(), save);
router.patch(api + "/:id", express.json(), save);
router.delete(api + "/:id", (req, res) => {
  records.splice(req.calendarIndex, 1);
  res.status(204).end();
});
router.use((error, req, res, next) => {
  if (!error.status) return next(error);
  res.status(error.status).json({ error: "リクエストのJSONを読み取れませんでした。" });
});

module.exports = router;
