/**
 * Weighted add: a value shape centred on the current bin, clipped to the pool's bin range and
 * deposited through the LiquidityAdder up to the given token caps.
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
// #region docs
import { erc20Abi } from "viem";
import * as v1 from "../src/index.js";
import { PriceProviderAbi } from "../src/abis/index.js";
// #endregion docs

export async function addLiquidityWeighted({
  publicClient,
  walletClient,
  addresses,
  pool,
  maxAmountToken0,
  maxAmountToken1,
}: {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: v1.ChainAddresses;
  pool: Address;
  maxAmountToken0: bigint;
  maxAmountToken1: bigint;
}) {
  // #region docs
  const [immutables, slot0, priceProvider] = await Promise.all([
    v1.getPoolImmutables(publicClient, addresses.factory, pool),
    v1.getSlot0(publicClient, addresses.dataProvider, pool),
    v1.getPriceProvider(publicClient, addresses.dataProvider, pool),
  ]);
  const { result: quote } = await publicClient.simulateContract({
    address: priceProvider,
    abi: PriceProviderAbi,
    functionName: "getQuote",
    // The provider prices for msg.sender, so the call must come from the pool.
    account: pool,
  });
  const [, , currentPriceX64] = quote;

  const shape = [
    { offset: -2, weight: 1 },
    { offset: -1, weight: 2 },
    { offset: 0, weight: 3 },
    { offset: 1, weight: 2 },
    { offset: 2, weight: 1 },
  ];
  const binsInRange = shape
    .map(({ offset, weight }) => ({ bin: slot0.curBinIdx + offset, weight }))
    .filter(({ bin }) => bin >= immutables.lowestBin && bin <= immutables.highestBin);

  const params = await v1.buildAddLiquidityWeightedParams({
    publicClient,
    factoryAddress: addresses.factory,
    dataProviderAddress: addresses.dataProvider,
    poolAddress: pool,
    bins: binsInRange.map(({ bin }) => bin),
    weights: binsInRange.map(({ weight }) => weight),
    currentPriceX64,
    maxAmountToken0,
    maxAmountToken1,
    maxOracleDistanceChangePercent: 0.5,
  });

  for (const [token, amount] of [
    [immutables.token0, maxAmountToken0],
    [immutables.token1, maxAmountToken1],
  ] as const) {
    const approveHash = await walletClient.writeContract({
      address: token,
      abi: erc20Abi,
      functionName: "approve",
      args: [addresses.liquidityAdder, amount],
    });
    await publicClient.waitForTransactionReceipt({ hash: approveHash });
  }

  const hash = await walletClient.sendTransaction({
    to: addresses.liquidityAdder,
    data: v1.encodeAddLiquidityWeightedSelfCalldata({ pool, ...params }),
  });
  // #endregion docs
  return { hash, salt: params.salt, bins: binsInRange.map(({ bin }) => bin) };
}
