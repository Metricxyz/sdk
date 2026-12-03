/**
 * Live exact-input quotes for one pool and for a two-pool path, simulated against the SwapQuoter.
 */
import type { Address, PublicClient } from "viem";
import type { ChainAddresses } from "../src/index.js";
// #region docs
import { quoteLiveExactIn, quoteLiveExactInSingle } from "../src/index.js";
// #endregion docs

export async function quoteLive({
  publicClient,
  addresses,
  recipient,
  tokenIn,
  tokenOut,
  pool,
  poolA,
  poolB,
  amountIn,
}: {
  publicClient: PublicClient;
  addresses: ChainAddresses;
  recipient: Address;
  tokenIn: Address;
  tokenOut: Address;
  pool: Address;
  poolA: Address;
  poolB: Address;
  amountIn: bigint;
}) {
  // #region docs
  const singlePoolQuote = await quoteLiveExactInSingle({
    publicClient,
    pool,
    tokenIn,
    tokenOut,
    recipient,
    amountIn,
    quoterAddress: addresses.quoter,
  });

  const pathQuote = await quoteLiveExactIn({
    publicClient,
    tokenIn,
    tokenOut,
    pools: [poolA, poolB],
    recipient,
    amountIn,
    quoterAddress: addresses.quoter,
  });
  // #endregion docs
  return { singlePoolQuote, pathQuote };
}
