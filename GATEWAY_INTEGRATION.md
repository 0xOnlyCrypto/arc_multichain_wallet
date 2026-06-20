# Circle Gateway Integration

The app has a complete adapter boundary for Circle Gateway. Demo mode works without dependencies. Wallet mode reads public EVM testnet balances and can send native USDC on Arc immediately.

Real Unified Balance deposit/spend becomes active after registering an adapter with:

```js
window.configureArcGateway({
  getBalances,
  deposit,
  spend,
});
```

## Install App Kit in a bundled version

Follow the current Arc docs before installing because SDK exports may change:

```powershell
npm install @circle-fin/app-kit @circle-fin/adapter-viem-v2 viem
```

References:

- https://docs.arc.io/app-kit/tutorials/installation
- https://docs.arc.io/app-kit/unified-balance
- https://docs.arc.io/app-kit/tutorials/unified-balance/check-unified-balance

## Adapter contract

Register the adapter after initializing `kit` and the viem wallet adapter according to the current App Kit docs:

```js
configureArcGateway({
  async getBalances({ account, networkType, includePending }) {
    const result = await kit.unifiedBalance.getBalances({
      sources: [{ adapter: evmAdapter }],
      networkType,
      includePending,
    });

    return {
      confirmed: normalizeConfirmedBalance(result),
      pending: normalizePendingBalance(result),
    };
  },

  async deposit({ account, amount, token, sourceChain }) {
    const result = await kit.unifiedBalance.deposit({
      from: { adapter: evmAdapter, chain: sourceChain },
      amount,
      token,
    });

    return {
      hash: result.transactionHash ?? result.hash,
      pending: true,
    };
  },

  async spend({ account, amount, token, destinationChain, recipient }) {
    const result = await kit.unifiedBalance.spend({
      amount,
      from: { adapter: evmAdapter },
      to: {
        adapter: evmAdapter,
        chain: destinationChain,
        recipientAddress: recipient,
      },
      token,
    });

    return {
      hash: result.transactionHash ?? result.hash,
      pending: true,
    };
  },
});
```

`normalizeConfirmedBalance` and `normalizePendingBalance` should convert the current SDK response into decimal numbers. Keeping this normalization inside the adapter protects the UI from SDK response-shape changes.

## Runtime behavior

- No adapter: Wallet mode reads balances and sends native USDC on Arc. Gateway deposit shows a setup error.
- Adapter registered: Unified Balance is refreshed from Gateway; deposit and Unified Balance spend are enabled.
- Spend source `Auto route`: use Unified Balance when it can cover the amount, otherwise fall back to Arc wallet balance.
- Spend source `Unified Balance`: require the Gateway adapter.
- Spend source `Arc wallet balance`: send native USDC with `eth_sendTransaction`.

## Security notes

- Never place a private key in frontend files.
- Wallet signatures must be requested through the connected browser wallet.
- Keep a small native USDC reserve for Arc gas.
- Validate the SDK package version and App Kit response shape before production deployment.
- Add backend/indexer persistence for production activity history; local storage is only appropriate for this prototype.
