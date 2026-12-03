/**
 * Exact-input swap along a path of pools, quoted live with slippage applied. Assumes `tokenIn`
 * is already approved on the SimpleRouter.
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
import type { ChainAddresses } from "../src/index.js";
// #region docs
import { buildExactInputParams, encodeExactInputCalldata } from "../src/index.js";
// #endregion docs

export async function swapMultihop({
  publicClient,
  walletClient,
  addresses,
  tokenIn,
  tokenOut,
  poolA,
  poolB,
  amountIn,
}: {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: ChainAddresses;
  tokenIn: Address;
  tokenOut: Address;
  poolA: Address;
  poolB: Address;
  amountIn: bigint;
}) {
  // #region docs
  const params = await buildExactInputParams({
    publicClient,
    tokenIn,
    tokenOut,
    pools: [poolA, poolB],
    recipient: walletClient.account.address,
    amountIn,
    slippagePercent: 0.5,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 20 * 60),
    quoterAddress: addresses.quoter,
  });

  const hash = await walletClient.sendTransaction({
    to: addresses.simpleRouter,
    data: encodeExactInputCalldata(params),
  });
  // #endregion docs
  return { hash, amountOutMinimum: params.amountOutMinimum };
}
