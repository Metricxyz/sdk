/**
 * Withdraw a whole position directly from the pool (no LiquidityAdder, no approvals).
 */
import type { Account, Address, Chain, PublicClient, Transport, WalletClient } from "viem";
// #region docs
import * as v1 from "../src/index.js";
// #endregion docs

export async function removeLiquidity({
  publicClient,
  walletClient,
  addresses,
  pool,
  positionSalt,
}: {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: v1.ChainAddresses;
  pool: Address;
  positionSalt: bigint;
}) {
  // #region docs
  const owner = walletClient.account.address;
  const [salt, plan] = await v1.buildModifyLiquidityArgsForPercentageRemoval({
    publicClient,
    dataProviderAddress: addresses.dataProvider,
    poolAddress: pool,
    owner,
    salt: positionSalt,
    percentageToRemove: 100,
  });

  const hash = await walletClient.sendTransaction({
    to: pool,
    data: v1.encodeRemoveLiquidityCalldata({
      owner,
      salt,
      deltas: v1.removalPlanToPoolLiquidityDelta(plan),
    }),
  });
  // #endregion docs
  return hash;
}
