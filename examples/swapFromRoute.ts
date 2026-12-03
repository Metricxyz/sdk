/**
 * Fetch an exact-input route from the Metric route API and execute it through the SimpleRouter
 * without re-quoting. Assumes `tokenIn` is already approved on the router.
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
import type { ChainAddresses } from "../src/index.js";
// #region docs
import {
  encodeExactInputCalldata,
  encodeExactInputSingleCalldata,
  prepareExactInputFromRoute,
  type RouteResponse,
} from "../src/index.js";
// #endregion docs

export async function swapFromRoute({
  publicClient,
  walletClient,
  addresses,
  routeApiBase,
  chainId,
  tokenIn,
  tokenOut,
  amountIn,
}: {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: ChainAddresses;
  routeApiBase: string;
  chainId: number;
  tokenIn: Address;
  tokenOut: Address;
  amountIn: bigint;
}) {
  // #region docs
  const response = await fetch(`${routeApiBase}/public/v1/evm/${chainId}/route`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tokenIn, tokenOut, amountIn: amountIn.toString(), maxRoutes: 1 }),
  });
  if (!response.ok) throw new Error(`route API returned ${response.status}`);
  const route = (await response.json()) as RouteResponse;

  const prepared = await prepareExactInputFromRoute({
    publicClient,
    route,
    recipient: walletClient.account.address,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 20 * 60),
    slippagePercent: 0.5,
  });

  const hash = await walletClient.sendTransaction({
    to: addresses.simpleRouter,
    data:
      prepared.kind === "single"
        ? encodeExactInputSingleCalldata(prepared.params)
        : encodeExactInputCalldata(prepared.params),
  });
  // #endregion docs
  return { hash, amountOutMinimum: prepared.params.amountOutMinimum, kind: prepared.kind };
}
