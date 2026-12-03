/**
 * Exact-shares add on a wrapped-native pool, sized in the wrapped-native token, that pays the
 * wrapped-native leg in ETH. Assumes the other token is approved on the LiquidityAdder.
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
// #region docs
import { isAddressEqual } from "viem";
import * as v1 from "../src/index.js";
// #endregion docs

export async function addLiquidityNativeEth({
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
  const binsEachSide = 2;
  const [immutables, slot0] = await Promise.all([
    v1.getPoolImmutables(publicClient, addresses.factory, pool),
    v1.getSlot0(publicClient, addresses.dataProvider, pool),
  ]);
  const wethIsToken0 = isAddressEqual(immutables.token0, addresses.wrappedNative);

  const [salt, plan, maxAmountToken0, maxAmountToken1] =
    await v1.buildModifyLiquidityArgsForUniformAddition({
      publicClient,
      factoryAddress: addresses.factory,
      dataProviderAddress: addresses.dataProvider,
      poolAddress: pool,
      amountInTokensPerBin: amountPerBin,
      amountIsInToken0: wethIsToken0,
      currentPrice,
      lowerBin: Math.max(immutables.lowestBin, slot0.curBinIdx - binsEachSide),
      upperBin: Math.min(immutables.highestBin, slot0.curBinIdx + binsEachSide),
    });

  const hash = await walletClient.sendTransaction({
    to: addresses.liquidityAdder,
    data: v1.prepareAddLiquidityExactSharesSelfSupportingNativePaymentCalldata({
      pool,
      salt,
      deltas: v1.additionPlanToPoolLiquidityDelta(plan),
      maxAmountToken0,
      maxAmountToken1,
    }),
    value: wethIsToken0 ? maxAmountToken0 : maxAmountToken1,
  });
  // #endregion docs
  return { hash, salt, bins: plan.map(({ bin }) => bin) };
}
