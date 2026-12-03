/**
 * Exact-shares add: a uniform per-bin amount around the current bin, clipped to the pool's bin
 * range, converted to fixed shares off-chain and deposited through the LiquidityAdder with
 * cursor bounds that revert if the pool price moves first.
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
// #region docs
import { erc20Abi } from "viem";
import * as v1 from "../src/index.js";
// #endregion docs

export async function addLiquidityExactShares({
  publicClient,
  walletClient,
  addresses,
  pool,
  amountPerBin,
  currentPrice,
}: {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: v1.ChainAddresses;
  pool: Address;
  amountPerBin: bigint;
  currentPrice: number;
}) {
  // #region docs
  const binsEachSide = 5;
  const [immutables, slot0] = await Promise.all([
    v1.getPoolImmutables(publicClient, addresses.factory, pool),
    v1.getSlot0(publicClient, addresses.dataProvider, pool),
  ]);

  const [salt, plan, maxAmountToken0, maxAmountToken1] =
    await v1.buildModifyLiquidityArgsForUniformAddition({
      publicClient,
      factoryAddress: addresses.factory,
      dataProviderAddress: addresses.dataProvider,
      poolAddress: pool,
      amountInTokensPerBin: amountPerBin,
      amountIsInToken0: true,
      currentPrice,
      lowerBin: Math.max(immutables.lowestBin, slot0.curBinIdx - binsEachSide),
      upperBin: Math.min(immutables.highestBin, slot0.curBinIdx + binsEachSide),
    });
  const cursorBounds = await v1.prepareLiquidityCursorBounds({
    publicClient,
    pool,
    maxOracleDistanceChangePercent: 0.5,
    factoryAddress: addresses.factory,
    dataProviderAddress: addresses.dataProvider,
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
    data: v1.encodeAddLiquidityExactSharesSelfCalldata({
      pool,
      salt,
      deltas: v1.additionPlanToPoolLiquidityDelta(plan),
      maxAmountToken0,
      maxAmountToken1,
      ...cursorBounds,
    }),
  });
  // #endregion docs
  return { hash, salt, bins: plan.map(({ bin }) => bin) };
}
