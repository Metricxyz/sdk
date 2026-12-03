/**
 * Read a pool's immutables (tokens, bin range) and its live state (slot0 + slot1) from the data
 * provider.
 */
import type { Address, PublicClient } from "viem";
import type { ChainAddresses } from "../src/index.js";
// #region docs
import { getPoolImmutables, getPoolState } from "../src/index.js";
// #endregion docs

export async function readPool({
  publicClient,
  addresses,
  pool,
}: {
  publicClient: PublicClient;
  addresses: ChainAddresses;
  pool: Address;
}) {
  // #region docs
  const [immutables, state] = await Promise.all([
    getPoolImmutables(publicClient, addresses.factory, pool),
    getPoolState(publicClient, addresses.dataProvider, pool),
  ]);
  // #endregion docs
  return { immutables, state };
}
