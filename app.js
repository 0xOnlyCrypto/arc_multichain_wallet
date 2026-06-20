const ARC_CHAIN_ID = 5_042_002;
const ARC_CHAIN_HEX = `0x${ARC_CHAIN_ID.toString(16)}`;
const ARC_RPC_URL = "https://rpc.testnet.arc.network";
const ARC_EXPLORER_URL = "https://testnet.arcscan.app";
const DEMO_STORAGE_KEY = "arc-wallet-demo-v3";
const ACTIVITY_STORAGE_KEY = "arc-wallet-activity-v3";
const MODE_STORAGE_KEY = "arc-wallet-mode-v3";
const ARC_GAS_RESERVE = 5_000_000_000_000_000n;

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});

const networkDefinitions = [
  {
    id: "Ethereum_Sepolia",
    name: "Ethereum Sepolia",
    color: "#9B87F5",
    chainId: 11_155_111,
    decimals: 6,
    tokenAddress: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
    rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
    kind: "erc20",
    demoBalance: 11.9989,
  },
  {
    id: "Base_Sepolia",
    name: "Base Sepolia",
    color: "#7DD3FC",
    chainId: 84_532,
    decimals: 6,
    tokenAddress: "0x036CbD53842c5426634e7929541eC2318f3dCF7c",
    rpcUrl: "https://sepolia.base.org",
    kind: "erc20",
    demoBalance: 23.545722,
  },
  {
    id: "Arbitrum_Sepolia",
    name: "Arbitrum Sepolia",
    color: "#48E6A0",
    chainId: 421_614,
    decimals: 6,
    tokenAddress: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d",
    rpcUrl: "https://sepolia-rollup.arbitrum.io/rpc",
    kind: "erc20",
    demoBalance: 19.468595,
  },
  {
    id: "Arc_Testnet",
    name: "Arc Testnet",
    color: "#F6B74F",
    chainId: ARC_CHAIN_ID,
    decimals: 18,
    rpcUrl: ARC_RPC_URL,
    kind: "native",
    demoBalance: 21.282893,
  },
  {
    id: "Solana_Devnet",
    name: "Solana Devnet",
    color: "#B794F4",
    decimals: 6,
    kind: "solana",
    demoBalance: 14.949965,
  },
];

const initialMode = localStorage.getItem(MODE_STORAGE_KEY) === "wallet" ? "wallet" : "demo";

const state = {
  mode: initialMode,
  account: "",
  activeChainId: null,
  chains: initialMode === "wallet" ? createWalletChains() : createDemoChains(),
  unifiedConfirmed: 0,
  unifiedPending: 0,
  activity: loadActivity(),
  busyAction: "",
  selectedSource: "Base_Sepolia",
  gatewayConfigured: Boolean(window.arcGatewayAdapter),
};

const els = {
  demoMode: document.querySelector("#demoMode"),
  walletMode: document.querySelector("#walletMode"),
  connectWallet: document.querySelector("#connectWallet"),
  networkStatus: document.querySelector("#networkStatus"),
  modeDescription: document.querySelector("#modeDescription"),
  walletAddress: document.querySelector("#walletAddress"),
  unifiedBalance: document.querySelector("#unifiedBalance"),
  pendingBalance: document.querySelector("#pendingBalance"),
  arcReady: document.querySelector("#arcReady"),
  portfolioBalance: document.querySelector("#portfolioBalance"),
  sourceCount: document.querySelector("#sourceCount"),
  appNotice: document.querySelector("#appNotice"),
  sourceStep: document.querySelector("#sourceStep"),
  gatewayStep: document.querySelector("#gatewayStep"),
  arcStep: document.querySelector("#arcStep"),
  chainList: document.querySelector("#chainList"),
  sourceChain: document.querySelector("#sourceChain"),
  sourceAvailable: document.querySelector("#sourceAvailable"),
  depositForm: document.querySelector("#depositForm"),
  depositAmount: document.querySelector("#depositAmount"),
  depositMax: document.querySelector("#depositMax"),
  depositButton: document.querySelector("#depositButton"),
  depositHint: document.querySelector("#depositHint"),
  spendForm: document.querySelector("#spendForm"),
  spendSource: document.querySelector("#spendSource"),
  recipientAddress: document.querySelector("#recipientAddress"),
  spendAmount: document.querySelector("#spendAmount"),
  spendMax: document.querySelector("#spendMax"),
  spendButton: document.querySelector("#spendButton"),
  spendHint: document.querySelector("#spendHint"),
  activityList: document.querySelector("#activityList"),
  clearActivity: document.querySelector("#clearActivity"),
  rebalanceDemo: document.querySelector("#rebalanceDemo"),
  toast: document.querySelector("#toast"),
  transactionDialog: document.querySelector("#transactionDialog"),
  dialogIcon: document.querySelector("#dialogIcon"),
  dialogKicker: document.querySelector("#dialogKicker"),
  dialogTitle: document.querySelector("#dialogTitle"),
  dialogDetail: document.querySelector("#dialogDetail"),
  dialogExplorer: document.querySelector("#dialogExplorer"),
  dialogClose: document.querySelector("#dialogClose"),
};

let toastTimer;

function createDemoChains() {
  const stored = safeJsonParse(localStorage.getItem(DEMO_STORAGE_KEY));

  return networkDefinitions.map((network) => {
    const savedBalance = stored?.chains?.find((item) => item.id === network.id)?.balance;
    const balance = Number.isFinite(savedBalance) ? savedBalance : network.demoBalance;

    return {
      ...network,
      balance,
      rawBalance: parseUnits(String(balance), network.decimals),
      status: "demo",
    };
  });
}

function createWalletChains() {
  return networkDefinitions.map((network) => ({
    ...network,
    balance: 0,
    rawBalance: 0n,
    status: network.kind === "solana" ? "adapter required" : "not loaded",
  }));
}

function loadActivity() {
  const saved = safeJsonParse(localStorage.getItem(ACTIVITY_STORAGE_KEY));

  if (Array.isArray(saved)) {
    return saved.slice(0, 12);
  }

  return [
    {
      id: makeId(),
      type: "confirmed",
      title: "Wallet workspace ready",
      detail: "Choose Demo or Wallet mode to start.",
      time: "now",
    },
  ];
}

function saveDemoState() {
  localStorage.setItem(
    DEMO_STORAGE_KEY,
    JSON.stringify({
      chains: state.chains.map(({ id, balance }) => ({ id, balance })),
      unifiedConfirmed: state.unifiedConfirmed,
      unifiedPending: state.unifiedPending,
    }),
  );
}

function restoreDemoUnifiedBalance() {
  const stored = safeJsonParse(localStorage.getItem(DEMO_STORAGE_KEY));
  state.unifiedConfirmed = finiteNumber(stored?.unifiedConfirmed);
  state.unifiedPending = finiteNumber(stored?.unifiedPending);
}

function saveActivity() {
  localStorage.setItem(ACTIVITY_STORAGE_KEY, JSON.stringify(state.activity.slice(0, 12)));
}

function safeJsonParse(value) {
  try {
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function finiteNumber(value) {
  return Number.isFinite(Number(value)) ? Number(value) : 0;
}

function makeId() {
  if (globalThis.crypto?.randomUUID) {
    return crypto.randomUUID();
  }

  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function shortAddress(address) {
  if (!address) return "No wallet connected";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function clampCurrency(value) {
  return Math.max(0, Math.round(value * 1_000_000) / 1_000_000);
}

function parseUnits(value, decimals) {
  const normalized = String(value).trim();

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    throw new Error("Enter a valid USDC amount.");
  }

  const [whole, fraction = ""] = normalized.split(".");
  const paddedFraction = fraction.slice(0, decimals).padEnd(decimals, "0");
  return BigInt(whole) * 10n ** BigInt(decimals) + BigInt(paddedFraction || "0");
}

function formatTokenAmount(value, decimals, precision = 6) {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  const divisor = 10n ** BigInt(decimals);
  const whole = absolute / divisor;
  const fraction = (absolute % divisor).toString().padStart(decimals, "0");
  const trimmed = fraction.slice(0, precision).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole.toString()}${trimmed ? `.${trimmed}` : ""}`;
}

function readAmount(input, decimals) {
  const normalized = String(input.value).replace(",", ".").trim();
  const raw = parseUnits(normalized, decimals);

  if (raw <= 0n) {
    throw new Error("Amount must be greater than zero.");
  }

  return { raw, display: normalized, number: Number(formatTokenAmount(raw, decimals)) };
}

function isAddress(value) {
  return /^0x[a-fA-F0-9]{40}$/.test(value);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getChain(id) {
  return state.chains.find((chain) => chain.id === id);
}

function getArcChain() {
  return getChain("Arc_Testnet");
}

function getPortfolioBalance() {
  return state.chains.reduce((total, chain) => total + chain.balance, 0);
}

function getArcSpendableRaw() {
  const balance = getArcChain()?.rawBalance ?? 0n;
  return balance > ARC_GAS_RESERVE ? balance - ARC_GAS_RESERVE : 0n;
}

function getGatewayAdapter() {
  return window.arcGatewayAdapter;
}

function addActivity(type, title, detail, txHash) {
  state.activity.unshift({
    id: makeId(),
    type,
    title,
    detail,
    txHash,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  });
  state.activity = state.activity.slice(0, 12);
  saveActivity();
  renderActivity();
}

function updateActivity(id, updates) {
  state.activity = state.activity.map((item) =>
    item.id === id ? { ...item, ...updates } : item,
  );
  saveActivity();
  renderActivity();
}

function showToast(message) {
  clearTimeout(toastTimer);
  els.toast.textContent = message;
  els.toast.classList.add("show");
  toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2600);
}

function showNotice(message, tone = "info") {
  els.appNotice.textContent = message;
  els.appNotice.className = `app-notice ${tone}`;
  els.appNotice.hidden = false;
}

function clearNotice() {
  els.appNotice.hidden = true;
  els.appNotice.textContent = "";
}

function showDialog({ tone = "success", title, detail, txHash }) {
  els.dialogIcon.textContent = tone === "error" ? "!" : "OK";
  els.dialogIcon.className = tone === "error" ? "dialog-icon error" : "dialog-icon";
  els.dialogKicker.textContent = tone === "error" ? "Action failed" : "Transaction";
  els.dialogTitle.textContent = title;
  els.dialogDetail.textContent = detail;

  if (txHash) {
    els.dialogExplorer.href = `${ARC_EXPLORER_URL}/tx/${txHash}`;
    els.dialogExplorer.hidden = false;
  } else {
    els.dialogExplorer.hidden = true;
  }

  if (typeof els.transactionDialog.showModal === "function") {
    els.transactionDialog.showModal();
  } else {
    alert(`${title}\n\n${detail}`);
  }
}

function setBusy(action = "") {
  state.busyAction = action;
  renderControls();
}

function setRouteState(step = "") {
  [els.sourceStep, els.gatewayStep, els.arcStep].forEach((element) => {
    element.classList.remove("active", "pending");
  });

  if (step === "source") els.sourceStep.classList.add("active");
  if (step === "gateway") els.gatewayStep.classList.add("pending");
  if (step === "arc") els.arcStep.classList.add("active");
}

function renderMode() {
  const walletMode = state.mode === "wallet";
  els.demoMode.classList.toggle("active", !walletMode);
  els.walletMode.classList.toggle("active", walletMode);
  els.modeDescription.textContent = walletMode
    ? "Read testnet USDC balances across EVM chains and send native USDC on Arc. Gateway actions activate when an App Kit adapter is configured."
    : "Explore the complete Unified Balance flow with persistent demo balances, pending deposits, and Arc spend simulation.";

  els.networkStatus.className = "status-pill";

  if (!walletMode) {
    els.networkStatus.textContent = "Demo balances";
    els.connectWallet.textContent = "Demo wallet";
    els.connectWallet.disabled = true;
    return;
  }

  els.connectWallet.disabled = false;

  if (!state.account) {
    els.networkStatus.textContent = "Wallet disconnected";
    els.networkStatus.classList.add("warning");
    els.connectWallet.textContent = "Connect wallet";
    return;
  }

  els.connectWallet.textContent = shortAddress(state.account);

  if (state.activeChainId === ARC_CHAIN_ID) {
    els.networkStatus.textContent = "Arc Testnet";
    els.networkStatus.classList.add("connected");
  } else {
    els.networkStatus.textContent = "Switch to Arc";
    els.networkStatus.classList.add("warning");
  }
}

function renderSummary() {
  els.unifiedBalance.textContent = usd.format(state.unifiedConfirmed);
  els.pendingBalance.textContent = usd.format(state.unifiedPending);
  els.arcReady.textContent = usd.format(getArcChain()?.balance ?? 0);
  els.portfolioBalance.textContent = usd.format(getPortfolioBalance());
  els.walletAddress.textContent = state.mode === "wallet"
    ? shortAddress(state.account)
    : "Demo Gateway account";

  const loadedCount = state.chains.filter((chain) =>
    state.mode === "demo" ? true : chain.status === "live",
  ).length;
  els.sourceCount.textContent = state.mode === "demo"
    ? `${state.chains.length} tracked networks`
    : `${loadedCount} balances loaded`;
}

function renderSourceOptions() {
  const currentValue = state.selectedSource;
  const eligibleChains = state.chains.filter((chain) => {
    if (chain.id === "Arc_Testnet") return false;
    return state.mode === "demo" || chain.kind === "erc20";
  });

  els.sourceChain.innerHTML = eligibleChains
    .map(
      (chain) =>
        `<option value="${chain.id}">${escapeHtml(chain.name)} - ${usd.format(chain.balance)}</option>`,
    )
    .join("");

  if (eligibleChains.some((chain) => chain.id === currentValue)) {
    els.sourceChain.value = currentValue;
  } else if (eligibleChains[0]) {
    state.selectedSource = eligibleChains[0].id;
    els.sourceChain.value = eligibleChains[0].id;
  }

  renderSelectedSource();
}

function renderSelectedSource() {
  const chain = getChain(state.selectedSource);
  els.sourceAvailable.textContent = chain ? usd.format(chain.balance) : "$0.00";
}

function renderChains() {
  const total = Math.max(getPortfolioBalance(), 1);
  els.chainList.innerHTML = state.chains
    .map((chain) => {
      const fill = chain.balance > 0 ? Math.max(4, Math.round((chain.balance / total) * 100)) : 0;
      const status = state.mode === "demo" ? "demo" : chain.status;

      return `
        <div class="chain-row">
          <div class="chain-name">
            <span class="chain-dot" style="background:${chain.color}"></span>
            <span>${escapeHtml(chain.name)} <small>${escapeHtml(status)}</small></span>
          </div>
          <div class="chain-value">${usd.format(chain.balance)}</div>
          <div class="meter" aria-hidden="true">
            <span style="--fill:${fill}%; --chain-color:${chain.color}"></span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderActivity() {
  if (!state.activity.length) {
    els.activityList.innerHTML = '<li class="empty-state">No recent transfers</li>';
    return;
  }

  els.activityList.innerHTML = state.activity
    .map((item) => {
      const txLink = item.txHash
        ? `<a class="activity-time" href="${ARC_EXPLORER_URL}/tx/${escapeHtml(item.txHash)}" target="_blank" rel="noreferrer">ArcScan</a>`
        : `<span class="activity-time">${escapeHtml(item.time)}</span>`;

      return `
        <li class="activity-item">
          <span class="activity-state ${escapeHtml(item.type)}" aria-hidden="true"></span>
          <div class="activity-main">
            <strong>${escapeHtml(item.title)}</strong>
            <small>${escapeHtml(item.detail)}</small>
          </div>
          ${txLink}
        </li>
      `;
    })
    .join("");
}

function renderControls() {
  const busy = Boolean(state.busyAction);
  const walletMode = state.mode === "wallet";
  const connected = Boolean(state.account);
  const gatewayReady = Boolean(getGatewayAdapter());

  els.rebalanceDemo.disabled = busy;
  els.rebalanceDemo.title = walletMode ? "Refresh wallet balances" : "Reset demo balances";
  els.depositButton.disabled = busy || (walletMode && !connected);
  els.spendButton.disabled = busy || (walletMode && !connected);
  els.depositMax.disabled = busy;
  els.spendMax.disabled = busy;
  els.sourceChain.disabled = busy;
  els.depositAmount.disabled = busy;
  els.spendAmount.disabled = busy;
  els.spendSource.disabled = busy || !walletMode;
  els.recipientAddress.disabled = busy;

  els.depositButton.textContent = state.busyAction === "deposit"
    ? "Processing deposit"
    : walletMode
      ? gatewayReady
        ? "Deposit with Gateway"
        : "Gateway setup required"
      : "Deposit";

  els.spendButton.textContent = state.busyAction === "spend"
    ? "Confirming on Arc"
    : walletMode
      ? "Send on Arc"
      : "Spend on Arc";

  els.depositHint.textContent = walletMode
    ? gatewayReady
      ? "The configured App Kit adapter will request a Gateway deposit authorization."
      : "Live deposits require @circle-fin/app-kit and a registered Gateway adapter."
    : "Demo deposits confirm after a short Gateway pending state.";

  els.spendHint.textContent = walletMode
    ? gatewayReady
      ? "Auto route prefers Unified Balance, then falls back to native USDC on Arc."
      : "Auto route sends native USDC on Arc and keeps 0.005 USDC reserved for gas."
    : "Demo mode spends from the simulated Unified Balance.";

  if (!walletMode) els.spendSource.value = "unified";
}

function render() {
  renderMode();
  renderSummary();
  renderSourceOptions();
  renderChains();
  renderActivity();
  renderControls();
}

async function setMode(mode) {
  if (mode === state.mode) return;

  state.mode = mode;
  localStorage.setItem(MODE_STORAGE_KEY, mode);
  clearNotice();
  setRouteState("");

  if (mode === "demo") {
    state.chains = createDemoChains();
    restoreDemoUnifiedBalance();
    render();
    showToast("Demo mode active");
    return;
  }

  state.chains = createWalletChains();
  state.unifiedConfirmed = 0;
  state.unifiedPending = 0;
  render();
  await connectWallet();
}

async function connectWallet() {
  if (state.mode !== "wallet") return;

  if (!window.ethereum?.request) {
    showDialog({
      tone: "error",
      title: "Wallet not found",
      detail: "Install MetaMask, OKX Wallet, or another EVM browser wallet.",
    });
    return;
  }

  if (state.account) {
    state.account = "";
    state.activeChainId = null;
    state.chains = createWalletChains();
    state.unifiedConfirmed = 0;
    state.unifiedPending = 0;
    showNotice("Wallet disconnected from this app session.", "warning");
    render();
    return;
  }

  setBusy("connect");
  clearNotice();

  try {
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    const chainHex = await window.ethereum.request({ method: "eth_chainId" });
    state.account = accounts?.[0] ?? "";
    state.activeChainId = Number(chainHex);
    addActivity("confirmed", "Wallet connected", shortAddress(state.account));
    await refreshWalletBalances();
  } catch (error) {
    showDialog({ tone: "error", title: "Connection failed", detail: getErrorMessage(error) });
  } finally {
    setBusy("");
    render();
  }
}

async function refreshWalletBalances() {
  if (state.mode !== "wallet" || !state.account) return;

  const ownsBusyState = !state.busyAction;
  if (ownsBusyState) setBusy("refresh");
  clearNotice();

  const liveChains = createWalletChains();
  const reads = liveChains.map(async (chain) => {
    if (chain.kind === "solana") return chain;

    try {
      const rawBalance = chain.kind === "native"
        ? await readNativeBalance(chain.rpcUrl, state.account)
        : await readErc20Balance(chain.rpcUrl, chain.tokenAddress, state.account);

      return {
        ...chain,
        rawBalance,
        balance: Number(formatTokenAmount(rawBalance, chain.decimals, 6)),
        status: "live",
      };
    } catch {
      return { ...chain, status: "RPC unavailable" };
    }
  });

  state.chains = await Promise.all(reads);
  await refreshGatewayBalance();

  const loaded = state.chains.filter((chain) => chain.status === "live").length;
  if (loaded === 0) {
    showNotice("Could not read public testnet RPCs. Check your connection and refresh.", "error");
  } else if (!getGatewayAdapter()) {
    showNotice(
      `Loaded ${loaded} on-chain balances. Gateway App Kit is not configured, so Unified Balance deposit is disabled.`,
      "warning",
    );
  } else {
    showNotice(`Loaded ${loaded} on-chain balances and Gateway state.`, "success");
  }

  if (ownsBusyState) setBusy("");
  render();
}

async function refreshGatewayBalance() {
  const adapter = getGatewayAdapter();

  if (!adapter || !state.account) {
    state.unifiedConfirmed = 0;
    state.unifiedPending = 0;
    return;
  }

  try {
    const balances = await adapter.getBalances({
      account: state.account,
      networkType: "testnet",
      includePending: true,
    });
    state.unifiedConfirmed = finiteNumber(balances?.confirmed);
    state.unifiedPending = finiteNumber(balances?.pending);
    state.gatewayConfigured = true;
  } catch (error) {
    state.unifiedConfirmed = 0;
    state.unifiedPending = 0;
    showNotice(`Gateway balance read failed: ${getErrorMessage(error)}`, "error");
  }
}

async function readNativeBalance(rpcUrl, account) {
  const result = await rpcRequest(rpcUrl, "eth_getBalance", [account, "latest"]);
  return BigInt(result);
}

async function readErc20Balance(rpcUrl, tokenAddress, account) {
  const selector = "70a08231";
  const accountWord = account.toLowerCase().replace(/^0x/, "").padStart(64, "0");
  const result = await rpcRequest(rpcUrl, "eth_call", [
    { to: tokenAddress, data: `0x${selector}${accountWord}` },
    "latest",
  ]);
  return BigInt(result || "0x0");
}

async function rpcRequest(url, method, params) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`RPC returned ${response.status}.`);
    }

    const payload = await response.json();
    if (payload.error) throw new Error(payload.error.message || "RPC request failed.");
    return payload.result;
  } finally {
    clearTimeout(timeout);
  }
}

async function switchToArc() {
  if (!window.ethereum?.request) throw new Error("Browser wallet not found.");

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: ARC_CHAIN_HEX }],
    });
  } catch (error) {
    if (Number(error?.code) !== 4902) throw error;

    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: ARC_CHAIN_HEX,
          chainName: "Arc Testnet",
          nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
          rpcUrls: [ARC_RPC_URL],
          blockExplorerUrls: [ARC_EXPLORER_URL],
        },
      ],
    });
  }

  state.activeChainId = ARC_CHAIN_ID;
}

async function deposit(event) {
  event.preventDefault();
  clearNotice();

  const chain = getChain(state.selectedSource);

  try {
    if (!chain) throw new Error("Choose a source chain.");
    const amount = readAmount(els.depositAmount, chain.decimals);
    if (amount.raw > chain.rawBalance) throw new Error("Insufficient source balance.");

    if (state.mode === "wallet") {
      await depositWithGateway(chain, amount);
      return;
    }

    setBusy("deposit");
    setRouteState("source");
    chain.rawBalance -= amount.raw;
    chain.balance = Number(formatTokenAmount(chain.rawBalance, chain.decimals));
    state.unifiedPending = clampCurrency(state.unifiedPending + amount.number);
    const activityId = makeId();
    state.activity.unshift({
      id: activityId,
      type: "pending",
      title: "Deposit submitted",
      detail: `${usd.format(amount.number)} from ${chain.name}`,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    });
    saveActivity();
    saveDemoState();
    setRouteState("gateway");
    render();
    showToast("Gateway deposit pending");

    await delay(1_200);
    state.unifiedPending = clampCurrency(state.unifiedPending - amount.number);
    state.unifiedConfirmed = clampCurrency(state.unifiedConfirmed + amount.number);
    updateActivity(activityId, {
      type: "confirmed",
      title: "Deposit confirmed",
      detail: `${usd.format(amount.number)} added to Unified Balance`,
    });
    saveDemoState();
    setRouteState("gateway");
    showDialog({
      title: "Deposit confirmed",
      detail: `${usd.format(amount.number)} is now available in Unified Balance.`,
    });
  } catch (error) {
    addActivity("failed", "Deposit failed", getErrorMessage(error));
    showDialog({ tone: "error", title: "Deposit failed", detail: getErrorMessage(error) });
  } finally {
    setBusy("");
    render();
  }
}

async function depositWithGateway(chain, amount) {
  if (!state.account) throw new Error("Connect your wallet first.");
  const adapter = getGatewayAdapter();

  if (!adapter) {
    throw new Error(
      "Circle Gateway App Kit is not configured. Follow GATEWAY_INTEGRATION.md, then register the adapter with configureArcGateway().",
    );
  }

  setBusy("deposit");
  setRouteState("source");
  const pendingId = makeId();
  state.activity.unshift({
    id: pendingId,
    type: "pending",
    title: "Gateway authorization requested",
    detail: `${amount.display} USDC from ${chain.name}`,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  });
  saveActivity();
  renderActivity();

  const result = await adapter.deposit({
    account: state.account,
    amount: amount.display,
    token: "USDC",
    sourceChain: chain.id,
  });

  setRouteState("gateway");
  updateActivity(pendingId, {
    type: result?.pending === false ? "confirmed" : "pending",
    title: result?.pending === false ? "Gateway deposit confirmed" : "Gateway deposit pending",
    detail: `${amount.display} USDC from ${chain.name}`,
    txHash: result?.hash,
  });
  await refreshWalletBalances();
  showDialog({
    title: result?.pending === false ? "Deposit confirmed" : "Deposit submitted",
    detail: result?.pending === false
      ? `${amount.display} USDC is available in Unified Balance.`
      : "The deposit authorization was accepted and is waiting for Gateway settlement.",
    txHash: result?.hash,
  });
}

async function spendOnArc(event) {
  event.preventDefault();
  clearNotice();

  try {
    const recipient = els.recipientAddress.value.trim();
    if (!isAddress(recipient)) throw new Error("Enter a valid Arc recipient address.");

    if (state.mode === "wallet") {
      const amount = readAmount(els.spendAmount, 18);
      const source = els.spendSource.value;
      const useGateway = source === "unified" || (
        source === "auto" &&
        Boolean(getGatewayAdapter()) &&
        amount.number <= state.unifiedConfirmed
      );

      if (useGateway) {
        await spendWithGateway(recipient, amount);
      } else {
        await sendNativeUsdc(recipient, amount);
      }
      return;
    }

    const amount = readAmount(els.spendAmount, 18);
    if (amount.number > state.unifiedConfirmed) {
      throw new Error(`Only ${usd.format(state.unifiedConfirmed)} is available to spend.`);
    }

    setBusy("spend");
    setRouteState("gateway");
    await delay(500);
    state.unifiedConfirmed = clampCurrency(state.unifiedConfirmed - amount.number);
    const arcChain = getArcChain();
    arcChain.balance = clampCurrency(arcChain.balance + amount.number);
    arcChain.rawBalance = parseUnits(String(arcChain.balance), arcChain.decimals);
    addActivity(
      "confirmed",
      "Spent on Arc",
      `${usd.format(amount.number)} sent to ${shortAddress(recipient)}`,
    );
    saveDemoState();
    setRouteState("arc");
    showDialog({
      title: "Arc spend complete",
      detail: `${usd.format(amount.number)} was sent to ${shortAddress(recipient)} in Demo mode.`,
    });
  } catch (error) {
    addActivity("failed", "Arc spend failed", getErrorMessage(error));
    showDialog({ tone: "error", title: "Arc spend failed", detail: getErrorMessage(error) });
  } finally {
    setBusy("");
    render();
  }
}

async function spendWithGateway(recipient, amount) {
  if (!state.account) throw new Error("Connect your wallet first.");
  const adapter = getGatewayAdapter();
  if (!adapter) {
    throw new Error("Unified Balance spend requires a configured Circle Gateway App Kit adapter.");
  }
  if (amount.number > state.unifiedConfirmed) {
    throw new Error(`Only ${usd.format(state.unifiedConfirmed)} is available in Unified Balance.`);
  }

  setBusy("spend");
  setRouteState("gateway");
  const result = await adapter.spend({
    account: state.account,
    amount: amount.display,
    token: "USDC",
    destinationChain: "Arc_Testnet",
    recipient,
  });

  addActivity(
    result?.pending === false ? "confirmed" : "pending",
    result?.pending === false ? "Gateway spend confirmed" : "Gateway spend submitted",
    `${amount.display} USDC to ${shortAddress(recipient)}`,
    result?.hash,
  );
  setRouteState("arc");
  await refreshWalletBalances();
  showDialog({
    title: result?.pending === false ? "Spend confirmed" : "Spend submitted",
    detail: `${amount.display} USDC was routed from Unified Balance to ${shortAddress(recipient)} on Arc.`,
    txHash: result?.hash,
  });
}

async function sendNativeUsdc(recipient, parsedAmount) {
  if (!state.account || !window.ethereum?.request) {
    throw new Error("Connect your wallet first.");
  }

  const amount = parsedAmount ?? readAmount(els.spendAmount, 18);
  const spendable = getArcSpendableRaw();
  if (amount.raw > spendable) {
    throw new Error(
      `Insufficient Arc balance after the 0.005 USDC gas reserve. Available: ${formatTokenAmount(spendable, 18)} USDC.`,
    );
  }

  setBusy("spend");
  if (state.activeChainId !== ARC_CHAIN_ID) {
    await switchToArc();
  }

  setRouteState("arc");
  const hash = await window.ethereum.request({
    method: "eth_sendTransaction",
    params: [
      {
        from: state.account,
        to: recipient,
        value: `0x${amount.raw.toString(16)}`,
      },
    ],
  });

  const pendingId = makeId();
  state.activity.unshift({
    id: pendingId,
    type: "pending",
    title: "Arc transfer submitted",
    detail: `${amount.display} USDC to ${shortAddress(recipient)}`,
    txHash: hash,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  });
  saveActivity();
  renderActivity();
  showToast("Waiting for Arc confirmation");

  const receipt = await waitForReceipt(hash);
  if (receipt?.status && BigInt(receipt.status) === 0n) {
    throw new Error("Arc transaction reverted.");
  }

  updateActivity(pendingId, {
    type: "confirmed",
    title: "Arc transfer confirmed",
  });
  await refreshWalletBalances();
  showDialog({
    title: "Transfer confirmed",
    detail: `${amount.display} USDC was sent to ${shortAddress(recipient)} on Arc Testnet.`,
    txHash: hash,
  });
}

async function waitForReceipt(hash) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const receipt = await window.ethereum.request({
      method: "eth_getTransactionReceipt",
      params: [hash],
    });
    if (receipt) return receipt;
    await delay(1_000);
  }

  throw new Error("Transaction confirmation timed out. Check ArcScan for its final status.");
}

function useDepositMax() {
  const chain = getChain(state.selectedSource);
  if (!chain) return;
  els.depositAmount.value = formatTokenAmount(chain.rawBalance, chain.decimals);
}

function useSpendMax() {
  if (state.mode === "wallet") {
    const source = els.spendSource.value;
    if (source === "unified" || (source === "auto" && getGatewayAdapter())) {
      els.spendAmount.value = String(state.unifiedConfirmed);
    } else {
      els.spendAmount.value = formatTokenAmount(getArcSpendableRaw(), 18);
    }
    return;
  }

  els.spendAmount.value = String(state.unifiedConfirmed);
}

function resetOrRefresh() {
  if (state.mode === "wallet") {
    void refreshWalletBalances();
    return;
  }

  localStorage.removeItem(DEMO_STORAGE_KEY);
  state.chains = createDemoChains();
  state.unifiedConfirmed = 0;
  state.unifiedPending = 0;
  saveDemoState();
  setRouteState("");
  addActivity("confirmed", "Demo balances reset", "The demo wallet is ready for another flow.");
  showToast("Demo balances reset");
  render();
}

function getErrorMessage(error) {
  if (error instanceof Error) return error.message;
  if (typeof error?.message === "string") return error.message;
  return "Something went wrong.";
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function attachWalletListeners() {
  if (!window.ethereum?.on) return;

  window.ethereum.on("accountsChanged", (accounts) => {
    state.account = accounts?.[0] ?? "";
    if (!state.account) {
      state.chains = createWalletChains();
      state.unifiedConfirmed = 0;
      state.unifiedPending = 0;
      render();
      return;
    }
    void refreshWalletBalances();
  });

  window.ethereum.on("chainChanged", (chainHex) => {
    state.activeChainId = Number(chainHex);
    renderMode();
  });
}

async function restoreWalletSession() {
  if (state.mode !== "wallet" || !window.ethereum?.request) return;

  try {
    const accounts = await window.ethereum.request({ method: "eth_accounts" });
    const chainHex = await window.ethereum.request({ method: "eth_chainId" });
    state.account = accounts?.[0] ?? "";
    state.activeChainId = Number(chainHex);

    if (state.account) {
      await refreshWalletBalances();
    } else {
      render();
    }
  } catch {
    render();
  }
}

els.demoMode.addEventListener("click", () => void setMode("demo"));
els.walletMode.addEventListener("click", () => void setMode("wallet"));
els.connectWallet.addEventListener("click", () => void connectWallet());
els.depositForm.addEventListener("submit", (event) => void deposit(event));
els.spendForm.addEventListener("submit", (event) => void spendOnArc(event));
els.depositMax.addEventListener("click", useDepositMax);
els.spendMax.addEventListener("click", useSpendMax);
els.sourceChain.addEventListener("change", () => {
  state.selectedSource = els.sourceChain.value;
  renderSelectedSource();
});
els.clearActivity.addEventListener("click", () => {
  state.activity = [];
  saveActivity();
  renderActivity();
});
els.rebalanceDemo.addEventListener("click", resetOrRefresh);
els.dialogClose.addEventListener("click", () => els.transactionDialog.close());
window.addEventListener("arcgatewayready", () => {
  state.gatewayConfigured = true;
  renderControls();
  if (state.mode === "wallet" && state.account) void refreshWalletBalances();
});

attachWalletListeners();
if (state.mode === "demo") {
  restoreDemoUnifiedBalance();
  render();
} else {
  render();
  void restoreWalletSession();
}
