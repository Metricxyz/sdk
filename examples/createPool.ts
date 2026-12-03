/**
 * Create a pool through the factory with recommended initial scaled amounts, minimal operational
 * liquidity and 10 bins of 1% on each side of the opening price.
 */
import type { Account, Address, Chain, Transport, WalletClient } from "viem";
// #region docs
import * as v1 from "../src/index.js";
// #endregion docs

export async function createPool({
  walletClient,
  addresses,
  token0,
  token1,
  token0Decimals,
  token1Decimals,
  token0PriceUsd,
  token1PriceUsd,
  priceProvider,
}: {
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: v1.ChainAddresses;
  token0: Address;
  token1: Address;
  token0Decimals: number;
  token1Decimals: number;
  token0PriceUsd: number;
  token1PriceUsd: number;
  priceProvider: Address;
}) {
  // #region docs
  const admin = walletClient.account.address;
  const tenOnePercentBins = v1.createUniformBins(10, 10_000);

  // Initial scaled token amounts per 1e18 shares, from the opening price (token1 per token0).
  // Recommended for pools using OracleValueStopLossExtension.
  const { initialScaledAmount0PerE18Shares, initialScaledAmount1PerE18Shares } =
    v1.recommendedInitialScaledAmounts(token0PriceUsd / token1PriceUsd);

  const params: v1.CreatePoolFactoryParams = {
    token0,
    token1,
    priceProvider,
    admin,
    adminFeeDestination: admin,
    adminSpreadFeeE6: 5_000, // 0.5%
    adminNotionalFeeE8: 0,
    // Values below the factory's current default are clamped up on-chain; 0 defers to it entirely.
    protocolSpreadFeeE6: 0,
    protocolNotionalFeeE8: 0,
    curBinDistFromProvidedPricePercent: 0,
    initialScaledAmount0PerE18Shares,
    initialScaledAmount1PerE18Shares,
    // Smallest share delta worth >= $10 per bin, so a near-empty bin can't cheaply move the
    // stop-loss watermarks. Pools without the extension can use computeMinimumOperationalLiquidity.
    minimalOperationalLiquidity: v1.recommendedMinimalOperationalLiquidity({
      initialScaledAmount0PerE18Shares,
      initialScaledAmount1PerE18Shares,
      token0PriceUsd,
      token1PriceUsd,
      token0Decimals,
      token1Decimals,
    }),
    bidAskRefAsymmetryX8: v1.DISABLED_BID_ASK_REF_ASYMMETRY_X8,
    nonNegativeBins: tenOnePercentBins,
    negativeBins: tenOnePercentBins,
  };

  const hash = await walletClient.sendTransaction({
    to: addresses.factory,
    data: v1.encodeCreatePoolCalldata(params),
  });
  // #endregion docs
  return hash;
}
