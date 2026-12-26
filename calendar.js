"use strict";

const app = require("./money");
const port = Number(process.env.PORT || 8080);

app.listen(port, "127.0.0.1", () => {
  console.log("予定確認カレンダー: http://127.0.0.1:" + port + "/calendar");
});
