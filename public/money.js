"use strict";

const form = document.querySelector("form[data-method]");

if (form) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const { method, id } = form.dataset;
    const button = form.querySelector("button[type=submit]");
    const errorBox = document.querySelector("#money-error");
    const base = form.dataset.base || "/money";
    const detail = base + "/" + id;
    const url = "/api" + (id ? detail : base);
    const options = { method };

    if (method !== "DELETE") {
      const values = Object.fromEntries(new FormData(form));
      if ("amount" in values) values.amount = Number(values.amount);
      if ("rating" in values) values.rating = values.rating === "" ? null : Number(values.rating);
      if ("visitDate" in values && values.visitDate === "") values.visitDate = null;
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(values);
    }

    button.disabled = true;
    errorBox.hidden = true;
    try {
      const response = await fetch(url, options);
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error);
      }
      let destination = method === "PATCH" ? detail : base;
      if (method === "POST" && form.dataset.dateList) {
        const created = await response.json();
        destination = form.dataset.dateList + encodeURIComponent(created.date);
      }
      if (method === "DELETE" && form.dataset.returnTo) destination = form.dataset.returnTo;
      window.location.assign(destination);
    } catch (error) {
      errorBox.textContent = error instanceof TypeError ? "通信に失敗しました。再試行してください。" : error.message;
      errorBox.hidden = false;
      button.disabled = false;
    }
  });
}
