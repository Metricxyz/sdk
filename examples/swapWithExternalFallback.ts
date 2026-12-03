/**
 * A single-hop swap that falls back to an external router quote when the pool swap fails, plus a
 * standalone external swap whose wrapped-native output is unwrapped to ETH.
 */
import type { Account, Address, Chain, Hex, Transport, WalletClient } from "viem";
import type { ChainAddresses, ExactInputSingleParams, ExternalSwapParams } from "../src/index.js";
// #region docs
import { prepareExactInputSingleWithExternalSwapFallbackCalldata } from "../src/index.js";
// #endregion docs
// #region docs:standalone-unwrap
import { prepareExternalSwapAndUnwrapCalldata } from "../src/index.js";
// #endregion docs:standalone-unwrap

export async function swapWithExternalFallback({
  walletClient,
  addresses,
  params,
  externalRouter,
  externalRouterCalldata,
}: {
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: ChainAddresses;
  params: ExactInputSingleParams;
  externalRouter: Address;
  externalRouterCalldata: Hex;
}) {
  // #region docs
  const data = prepareExactInputSingleWithExternalSwapFallbackCalldata(params, {
    executor: addresses.externalSwapExecutor,
    externalRouter,
    externalRouterCalldata,
  });
  const hash = await walletClient.sendTransaction({ to: addresses.simpleRouter, data });
  // #endregion docs
  return hash;
}

export function encodeStandaloneExternalSwapAndUnwrap({
  addresses,
  params,
  chainId,
}: {
  addresses: ChainAddresses;
  params: ExternalSwapParams;
  chainId: number;
}) {
  // #region docs:standalone-unwrap
  const data = prepareExternalSwapAndUnwrapCalldata(
    addresses.externalSwapExecutor,
    params,
    addresses.simpleRouter,
    chainId,
    null,
  );
  // #endregion docs:standalone-unwrap
  return data;
}
