# Arc Multichain Wallet UI Design

## Design direction

Theme: Arc docs-style financial console.

The interface should feel like a productized App Kit demo rather than a marketing page. The first screen is the usable wallet surface: unified balance, pending Gateway state, source-chain breakdown, deposit, spend, and activity.

## Visual language

- Dark documentation-console background with a subtle grid.
- 8px panel radius, thin borders, compact data density.
- Arc/USDC green as the main action color.
- Amber for Arc spend and settlement.
- Cyan/violet accents for source chains.
- No large decorative blobs; the primary visual is the USDC route diagram.

## Screen structure

1. Topbar
   - Brand mark: `A`
   - Product name: `Arc Wallet`
   - Network/demo state
   - Connect wallet action

2. Hero console
   - Label: `App Kit / Unified Balance`
   - Main statement: `Unified USDC control plane for Arc.`
   - Short product copy explaining source-chain aggregation, Gateway pending state, and Arc spend.
   - Right-side rail: Base -> Arbitrum -> Gateway -> Arc.

3. Metrics
   - Unified Balance
   - Pending deposits
   - Arc spend ready
   - Source chains

4. Route state
   - Diagram: Source chains -> Circle Gateway / Unified Balance -> Arc Spend.
   - Step chips: Source chains, Circle Gateway, Arc_Testnet.

5. Workspace
   - Chain breakdown panel.
   - Deposit panel.
   - Spend on Arc panel.

6. Activity
   - Pending, confirmed, and failed transfer states.

## Product behavior

Current prototype behavior is simulated:

- Connect wallet uses `window.ethereum` when available.
- Deposit deducts from a source chain, moves through pending, then confirms into Unified Balance.
- Spend deducts from Unified Balance and adds to Arc-ready balance.

Future real implementation should replace the mock state with Arc App Kit calls:

- `kit.unifiedBalance.getBalances(...)`
- `kit.unifiedBalance.deposit(...)`
- `kit.unifiedBalance.spend(...)`

## Docs alignment

This design is based on Arc docs concepts:

- App Kit as the integration surface.
- Unified Balance for aggregating spendable USDC.
- Circle Gateway pending/confirmed state.
- Arc as the destination for fast USDC spend.

References:

- https://docs.arc.io/app-kit
- https://docs.arc.io/app-kit/unified-balance
- https://docs.arc.io/build/payments
