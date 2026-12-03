/**
 * Single-pool exact-input swap: quote the pool, apply slippage, approve the router and swap.
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
import type { ChainAddresses } from "../src/index.js";
// #region docs
import { erc20Abi } from "viem";
import { buildExactInputSingleParams, encodeExactInputSingleCalldata } from "../src/index.js";
// #endregion docs

export async function swapSingleHop({
  publicClient,
  walletClient,
  addresses,
  pool,
  tokenIn,
  tokenOut,
  amountIn,
}: {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: ChainAddresses;
  pool: Address;
  tokenIn: Address;
  tokenOut: Address;
  amountIn: bigint;
}) {
  // #region docs
  const params = await buildExactInputSingleParams({
    publicClient,
    pool,
    tokenIn,
    tokenOut,
    recipient: walletClient.account.address,
    amountIn,
    slippagePercent: 0.5,
    deadline: BigInt(Math.floor(Date.now() / 1000) + 20 * 60),
    quoterAddress: addresses.quoter,
  });

  const approveHash = await walletClient.writeContract({
    address: tokenIn,
    abi: erc20Abi,
    functionName: "approve",
    args: [addresses.simpleRouter, amountIn],
  });
  await publicClient.waitForTransactionReceipt({ hash: approveHash });

  const hash = await walletClient.sendTransaction({
    to: addresses.simpleRouter,
    data: encodeExactInputSingleCalldata(params),
  });
  // #endregion docs
  return { hash, amountOutMinimum: params.amountOutMinimum };
}
