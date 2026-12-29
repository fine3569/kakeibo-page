const STORAGE_KEY = "kakeiboEntries";

const form = document.getElementById("entry-form");
const dateInput = document.getElementById("entry-date");
const descriptionInput = document.getElementById("entry-description");
const typeInput = document.getElementById("entry-type");
const amountInput = document.getElementById("entry-amount");
const entryList = document.getElementById("entry-list");
const totalAmount = document.getElementById("total-amount");
const appMessage = document.getElementById("app-message");

if (
  !(form instanceof HTMLFormElement) ||
  !(dateInput instanceof HTMLInputElement) ||
  !(descriptionInput instanceof HTMLInputElement) ||
  !(typeInput instanceof HTMLSelectElement) ||
  !(amountInput instanceof HTMLInputElement) ||
  !(entryList instanceof HTMLTableSectionElement) ||
  !(totalAmount instanceof HTMLElement) ||
  !(appMessage instanceof HTMLElement)
) {
  throw new Error("家計簿アプリに必要なHTML要素が見つかりません。");
}

function isEntry(value) {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof value.date === "string" &&
    typeof value.description === "string" &&
    (value.type === "expense" || value.type === "income") &&
    Number.isSafeInteger(value.amount) &&
    value.amount > 0
  );
}

function showMessage(message, isError) {
  appMessage.textContent = message;
  appMessage.dataset.kind = isError ? "error" : "success";
  appMessage.setAttribute("role", isError ? "alert" : "status");
}

function createCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function formatYen(amount) {
  return `${amount.toLocaleString("ja-JP")}円`;
}

function renderEntries(entries) {
  entryList.replaceChildren();

  if (entries.length === 0) {
    const row = document.createElement("tr");
    const cell = createCell("データはまだ登録されていません。");
    cell.colSpan = 4;
    row.append(cell);
    entryList.append(row);
  } else {
    for (const entry of entries) {
      const row = document.createElement("tr");
      row.append(
        createCell(entry.date),
        createCell(entry.description),
        createCell(entry.type === "income" ? "収入" : "支出"),
        createCell(formatYen(entry.amount)),
      );
      entryList.append(row);
    }
  }

  const balance = entries.reduce(
    (total, entry) =>
      total + (entry.type === "income" ? entry.amount : -entry.amount),
    0,
  );
  totalAmount.textContent = formatYen(balance);
}

let entries = [];
let storageReady = false;

try {
  const savedEntries = localStorage.getItem(STORAGE_KEY);
  if (savedEntries !== null) {
    const parsedEntries = JSON.parse(savedEntries);
    if (!Array.isArray(parsedEntries) || !parsedEntries.every(isEntry)) {
      throw new Error("保存データの形式が正しくありません。");
    }
    entries = parsedEntries;
  }
  storageReady = true;
} catch (error) {
  console.error("家計簿データを読み込めませんでした。", error);
  showMessage(
    "保存データを読み込めませんでした。データは上書きせず、ブラウザーの保存設定を確認してください。",
    true,
  );
}

renderEntries(entries);

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!storageReady) {
    showMessage("保存データを読み込めないため、登録できません。", true);
    return;
  }

  const amount = Number(amountInput.value);
  const newEntry = {
    date: dateInput.value,
    description: descriptionInput.value.trim(),
    type: typeInput.value,
    amount,
  };

  if (
    !newEntry.date ||
    !newEntry.description ||
    (newEntry.type !== "expense" && newEntry.type !== "income") ||
    !Number.isSafeInteger(newEntry.amount) ||
    newEntry.amount <= 0
  ) {
    showMessage("日付・品目・区分・金額を正しく入力してください。", true);
    return;
  }

  const updatedEntries = [...entries, newEntry];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedEntries));
  } catch (error) {
    console.error("家計簿データを保存できませんでした。", error);
    showMessage("データを保存できませんでした。空き容量やブラウザーの設定を確認してください。", true);
    return;
  }

  entries = updatedEntries;
  renderEntries(entries);
  form.reset();
  showMessage("データを追加しました。", false);
});
