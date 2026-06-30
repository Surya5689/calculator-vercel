const expressionEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const historyListEl = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistory");
const historyToggleBtn = document.getElementById("historyToggle");
const historyPanel = document.getElementById("historyPanel");
const keys = document.querySelectorAll(".key");

const operators = ["+", "-", "*", "/"];
let expression = "";
let currentValue = "0";
let justCalculated = false;
let history = loadHistory();

render();
renderHistory();

document.querySelector(".keys").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const { value, action } = button.dataset;
  if (value) inputValue(value);
  if (action) runAction(action);
});

clearHistoryBtn.addEventListener("click", () => {
  history = [];
  saveHistory();
  renderHistory();
});

historyToggleBtn.addEventListener("click", () => {
  historyPanel.classList.toggle("is-open");
});

historyListEl.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-result]");
  if (!button) return;

  expression = "";
  currentValue = button.dataset.result;
  justCalculated = true;
  render();
});

window.addEventListener("keydown", (event) => {
  const key = event.key;
  const keyMap = {
    Enter: "calculate",
    "=": "calculate",
    Backspace: "backspace",
    Delete: "clear",
    Escape: "clear",
    "%": "percent",
  };

  if (/^[0-9.]$/.test(key) || operators.includes(key)) {
    event.preventDefault();
    inputValue(key);
    pulseKey(key);
    return;
  }

  if (keyMap[key]) {
    event.preventDefault();
    runAction(keyMap[key]);
    pulseAction(keyMap[key]);
  }
});

function inputValue(value) {
  if (value === ".") {
    inputDecimal();
    return;
  }

  if (operators.includes(value)) {
    inputOperator(value);
    return;
  }

  if (justCalculated) {
    expression = "";
    currentValue = "0";
    justCalculated = false;
  }

  currentValue = currentValue === "0" ? value : currentValue + value;
  render();
}

function inputDecimal() {
  if (justCalculated) {
    expression = "";
    currentValue = "0";
    justCalculated = false;
  }

  if (!currentValue.includes(".")) {
    currentValue += ".";
  }

  render();
}

function inputOperator(operator) {
  justCalculated = false;

  if (isOperator(expression.trim().slice(-1)) && currentValue === "") {
    expression = expression.trim().slice(0, -1) + ` ${operator} `;
    render();
    return;
  }

  expression += `${normalizeNumber(currentValue)} ${operator} `;
  currentValue = "";
  render();
}

function runAction(action) {
  const actions = {
    clear,
    backspace,
    percent,
    "toggle-sign": toggleSign,
    calculate,
  };

  actions[action]?.();
}

function clear() {
  expression = "";
  currentValue = "0";
  justCalculated = false;
  render();
}

function backspace() {
  if (justCalculated) {
    clear();
    return;
  }

  if (currentValue) {
    currentValue = currentValue.slice(0, -1) || "0";
  } else if (expression) {
    expression = expression.trim().slice(0, -1).trimEnd();
  }

  render();
}

function percent() {
  currentValue = formatNumber(Number(currentValue || "0") / 100);
  justCalculated = false;
  render();
}

function toggleSign() {
  if (currentValue === "0" || currentValue === "") return;
  currentValue = currentValue.startsWith("-") ? currentValue.slice(1) : `-${currentValue}`;
  justCalculated = false;
  render();
}

function calculate() {
  if (!expression && !currentValue) return;

  const fullExpression = `${expression}${normalizeNumber(currentValue)}`.trim();
  if (!fullExpression || isOperator(fullExpression.slice(-1))) return;

  try {
    const value = Function(`"use strict"; return (${fullExpression})`)();
    if (!Number.isFinite(value)) throw new Error("Invalid calculation");

    const answer = formatNumber(value);
    addHistory(fullExpression, answer);
    expression = "";
    currentValue = answer;
    justCalculated = true;
    render();
  } catch {
    expression = "";
    currentValue = "Error";
    justCalculated = true;
    render();
  }
}

function render() {
  expressionEl.textContent = displayExpression(expression) || "0";
  resultEl.textContent = currentValue || "0";
}

function renderHistory() {
  historyListEl.innerHTML = "";

  if (history.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "No calculations yet";
    historyListEl.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  history.forEach((item) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    const expressionSpan = document.createElement("span");
    const resultSpan = document.createElement("span");

    button.type = "button";
    button.dataset.result = item.result;
    button.setAttribute("aria-label", `Use result ${item.result}`);
    expressionSpan.className = "history-expression";
    expressionSpan.textContent = displayExpression(item.expression);
    resultSpan.className = "history-result";
    resultSpan.textContent = item.result;

    button.append(expressionSpan, resultSpan);
    li.append(button);
    fragment.append(li);
  });

  historyListEl.append(fragment);
}

function addHistory(expressionText, resultText) {
  history.unshift({ expression: expressionText, result: resultText });
  history = history.slice(0, 12);
  saveHistory();
  renderHistory();
}

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem("calculatorHistory")) || [];
  } catch {
    return [];
  }
}

function saveHistory() {
  localStorage.setItem("calculatorHistory", JSON.stringify(history));
}

function formatNumber(number) {
  return Number.parseFloat(number.toFixed(10)).toLocaleString("en-US", {
    maximumFractionDigits: 10,
  }).replace(/,/g, "");
}

function normalizeNumber(value) {
  return value === "" || value === "Error" ? "0" : value;
}

function displayExpression(value) {
  return value.replaceAll("*", "×").replaceAll("/", "÷").replaceAll("-", "−");
}

function isOperator(value) {
  return operators.includes(value);
}

function pulseKey(key) {
  const selector = key === "*" ? '[data-value="*"]' : `[data-value="${CSS.escape(key)}"]`;
  pulse(document.querySelector(selector));
}

function pulseAction(action) {
  pulse(document.querySelector(`[data-action="${action}"]`));
}

function pulse(element) {
  if (!element) return;
  element.classList.add("is-pressed");
  window.setTimeout(() => element.classList.remove("is-pressed"), 130);
}
