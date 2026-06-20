# Arc Multichain USDC Wallet

Functional frontend prototype cho y tuong: hien thi Unified Balance, deposit USDC tu chain khac, va spend tren Arc.

Chay local server, khong can cai dependency:

```powershell
npm.cmd run dev
```

Mo `http://127.0.0.1:4180/`. HTTP localhost giup browser wallet inject on dinh hon so voi mo `file://` truc tiep.

Chay smoke test:

```powershell
npm.cmd test
```

App co hai mode:

- `Demo`: mo phong day du deposit -> Gateway pending -> Unified Balance -> Arc spend va luu state trong local storage.
- `Wallet`: connect EVM wallet, doc USDC balance tren Ethereum/Base/Arbitrum Sepolia, doc native USDC tren Arc, switch Arc Testnet, va gui native USDC tren Arc that.

Unified Balance deposit/spend that can Circle App Kit adapter. Xem `GATEWAY_INTEGRATION.md`.

## MVP da build

- Dashboard Unified Balance, Pending Deposits, Arc Spend Ready.
- Chain breakdown cho Ethereum Sepolia, Base Sepolia, Arbitrum Sepolia, Solana Devnet va Arc Testnet.
- Connect wallet bang `window.ethereum` neu browser co wallet extension; neu khong co thi dung demo wallet.
- Deposit USDC tu source chain vao Unified Balance dang simulated.
- Spend USDC tu Unified Balance sang mot recipient tren Arc dang simulated.
- Activity log cho pending, confirmed, failed.
- Responsive UI, khong can npm/build step.
- Demo/Wallet segmented mode.
- Persist demo balance va activity sau khi reload.
- Doc balance that qua public JSON-RPC.
- Switch/add Arc Testnet trong browser wallet.
- Gui native USDC tren Arc, cho ArcScan transaction link.
- Auto route: uu tien Unified Balance neu Gateway adapter san sang, fallback sang Arc wallet balance.
- Validation amount/address, max amount, gas reserve, pending/success/error dialog.

## Tinh nang co the lam tiep voi docs Arc

1. **Real Unified Balance**
   - Dung `@circle-fin/app-kit` va `kit.unifiedBalance.getBalances(...)` de lay confirmed/pending balance that tu cac chain.

2. **Deposit tu chain khac**
   - Dung `kit.unifiedBalance.deposit(...)` de deposit USDC tu Base Sepolia, Arbitrum Sepolia, Ethereum Sepolia vao Unified Balance.

3. **Spend tren Arc**
   - Dung `kit.unifiedBalance.spend(...)` de chi USDC tu Unified Balance sang Arc Testnet recipient, merchant address, hoac Arc Pay Link contract.

4. **Route preview**
   - Hien thi chain nguon, amount, fee, thoi gian du kien, va trang thai pending truoc khi user confirm.

5. **Pay Link integration**
   - Khi user scan/link invoice tu `arc_pay_link`, wallet co the spend truc tiep vao invoice tren Arc.

6. **Bridge fallback**
   - Neu Unified Balance khong kha dung cho mot route, hien thi bridge flow rieng bang App Kit Bridge.

7. **Swap/FX**
   - Them swap USDC/EURC hoac stablecoin FX theo App Kit Swap/Stablecoin FX.

8. **Transaction history**
   - Luu activity vao Supabase hoac backend indexer de xem lai receipt, tx hash, chain, status.

9. **Merchant mode**
   - Cho merchant tao request thanh toan Arc, wallet khach pay bang USDC tu bat ky supported chain nao.

10. **Risk controls**
    - Them allowlist recipient, spend limit theo ngay, canh bao address la, va confirm screen truoc khi spend.

## Tai lieu Arc lien quan

- App Kit: https://docs.arc.io/app-kit
- Unified Balance: https://docs.arc.io/app-kit/unified-balance
- Check Unified Balance tutorial: https://docs.arc.io/app-kit/tutorials/unified-balance/check-unified-balance
- Payments: https://docs.arc.io/build/payments
- Stablecoin FX: https://docs.arc.io/build/stablecoin-fx

## Huong noi App Kit that

Khi chuyen tu prototype sang giao dich that, flow nen di theo cac buoc:

1. Cai package: `@circle-fin/app-kit`, adapter `@circle-fin/adapter-viem-v2`, va `viem`.
2. Tao viem wallet client cho EVM wallet.
3. Khoi tao App Kit voi adapter.
4. Thay mock balances trong `app.js` bang `kit.unifiedBalance.getBalances(...)`.
5. Thay ham `deposit()` bang `kit.unifiedBalance.deposit(...)`.
6. Thay ham `spendOnArc()` bang `kit.unifiedBalance.spend(...)`.
7. Luu tx hash va status vao activity/backend.
