const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class ClassList {
  constructor() {
    this.values = new Set();
  }

  add(...values) {
    values.forEach((value) => this.values.add(value));
  }

  remove(...values) {
    values.forEach((value) => this.values.delete(value));
  }

  toggle(value, force) {
    if (force === true) this.values.add(value);
    else if (force === false) this.values.delete(value);
    else if (this.values.has(value)) this.values.delete(value);
    else this.values.add(value);
  }
}

class ElementStub {
  constructor(id) {
    this.id = id;
    this.classList = new ClassList();
    this.listeners = {};
    this.textContent = "";
    this.innerHTML = "";
    this.value = "";
    this.hidden = false;
    this.disabled = false;
    this.href = "";
    this.title = "";
    this.className = "";
    this.open = false;
  }

  addEventListener(type, handler) {
    this.listeners[type] = handler;
  }

  showModal() {
    this.open = true;
  }

  close() {
    this.open = false;
  }
}

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const ids = [...html.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
const elements = new Map(ids.map((id) => [id, new ElementStub(id)]));
const storage = new Map();
const windowListeners = new Map();

elements.get("depositAmount").value = "1.00";
elements.get("spendAmount").value = "0.50";
elements.get("recipientAddress").value = "0x77AD263Cd578045105FBFC88A477CAd808d39Cf6";
elements.get("spendSource").value = "auto";

const context = {
  console,
  crypto,
  Intl,
  BigInt,
  Number,
  String,
  Math,
  Date,
  Promise,
  JSON,
  AbortController,
  setTimeout,
  clearTimeout,
  alert() {},
  CustomEvent: class CustomEvent {
    constructor(type) {
      this.type = type;
    }
  },
  localStorage: {
    getItem(key) {
      return storage.get(key) ?? null;
    },
    setItem(key, value) {
      storage.set(key, String(value));
    },
    removeItem(key) {
      storage.delete(key);
    },
  },
  document: {
    querySelector(selector) {
      return elements.get(selector.replace(/^#/, "")) ?? null;
    },
  },
};

context.window = {
  addEventListener(type, handler) {
    windowListeners.set(type, handler);
  },
  dispatchEvent(event) {
    windowListeners.get(event.type)?.(event);
  },
};
context.globalThis = context;

vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "gateway-adapter.js"), "utf8"), context);
vm.runInContext(fs.readFileSync(path.join(root, "app.js"), "utf8"), context);

async function run() {
  assert.equal(elements.get("networkStatus").textContent, "Demo balances");
  assert.match(elements.get("chainList").innerHTML, /Base Sepolia/);

  elements.get("depositForm").listeners.submit({ preventDefault() {} });
  await new Promise((resolve) => setTimeout(resolve, 1_350));
  assert.notEqual(elements.get("unifiedBalance").textContent, "$0.00");
  assert.match(elements.get("activityList").innerHTML, /Deposit confirmed/);

  elements.get("spendForm").listeners.submit({ preventDefault() {} });
  await new Promise((resolve) => setTimeout(resolve, 650));
  assert.match(elements.get("activityList").innerHTML, /Spent on Arc/);

  let activeChainHex = "0x1";
  context.fetch = async (_url, options) => {
    const request = JSON.parse(options.body);
    const result = request.method === "eth_getBalance"
      ? "0xde0b6b3a7640000"
      : "0x5f5e100";
    return {
      ok: true,
      async json() {
        return { jsonrpc: "2.0", id: request.id, result };
      },
    };
  };
  context.window.ethereum = {
    async request({ method, params }) {
      if (method === "eth_requestAccounts" || method === "eth_accounts") {
        return ["0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266"];
      }
      if (method === "eth_chainId") return activeChainHex;
      if (method === "wallet_switchEthereumChain") {
        activeChainHex = params[0].chainId;
        return null;
      }
      if (method === "eth_sendTransaction") return `0x${"a".repeat(64)}`;
      if (method === "eth_getTransactionReceipt") return { status: "0x1" };
      throw new Error(`Unexpected wallet method: ${method}`);
    },
  };

  elements.get("walletMode").listeners.click();
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.match(elements.get("walletAddress").textContent, /^0xf39f/);
  assert.match(elements.get("sourceCount").textContent, /4 balances loaded/);

  elements.get("spendSource").value = "arc";
  elements.get("spendAmount").value = "0.10";
  elements.get("spendForm").listeners.submit({ preventDefault() {} });
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.match(elements.get("activityList").innerHTML, /Arc transfer confirmed/);

  console.log("arc_multichain_wallet smoke test passed");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
