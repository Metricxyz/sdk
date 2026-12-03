/**
 * Single-pool swaps with native ETH: pay the wrapped-native input in ETH, or unwrap the
 * wrapped-native output to ETH. The ETH-out example assumes `token` is approved on the router.
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
import type { ChainAddresses } from "../src/index.js";
// #region docs:eth-in
import {
  buildExactInputSingleParams,
  prepareExactInputSingleSupportingNativePaymentCalldata,
} from "../src/index.js";
// #endregion docs:eth-in
// #region docs:eth-out
import { prepareExactInputSingleAndUnwrapCalldata } from "../src/index.js";
// #endregion docs:eth-out

interface NativeSwapContext {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: ChainAddresses;
  pool: Address;
  token: Address;
  amountIn: bigint;
}

export async function swapEthForToken({
  publicClient,
  walletClient,
  addresses,
  pool,
  token,
  amountIn,
}: NativeSwapContext) {
  // #region docs:eth-in
  const params = await buildExactInputSingleParams({
    publicClient,
    pool,
    tokenIn: addresses.wrappedNative,
    tokenOut: token,
    recipient: walletClient.account.address,
    amountIn,
    slippagePercent: 0.5,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 20 * 60),
    quoterAddress: addresses.quoter,
  });

  const hash = await walletClient.sendTransaction({
    to: addresses.simpleRouter,
    data: prepareExactInputSingleSupportingNativePaymentCalldata(
      params,
      null,
      addresses.wrappedNative,
    ),
    value: params.amountIn,
  });
  // #endregion docs:eth-in
  return { hash, amountOutMinimum: params.amountOutMinimum };
}

export async function swapTokenForEth({
  publicClient,
  walletClient,
  addresses,
  pool,
  token,
  amountIn,
}: NativeSwapContext) {
  // #region docs:eth-out
  const params = await buildExactInputSingleParams({
    publicClient,
    pool,
    tokenIn: token,
    tokenOut: addresses.wrappedNative,
    recipient: walletClient.account.address,
    amountIn,
    slippagePercent: 0.5,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 20 * 60),
    quoterAddress: addresses.quoter,
  });

  const hash = await walletClient.sendTransaction({
    to: addresses.simpleRouter,
    data: prepareExactInputSingleAndUnwrapCalldata(
      params,
      addresses.simpleRouter,
      null,
      addresses.wrappedNative,
    ),
  });
  // #endregion docs:eth-out
  return { hash, amountOutMinimum: params.amountOutMinimum };
}
