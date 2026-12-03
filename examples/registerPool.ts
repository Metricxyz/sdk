/**
 * Register a pool with a providers-oracle feed (paying its fee) unless it is already registered.
 */
import type { Account, Address, Chain, Hex, PublicClient, Transport, WalletClient } from "viem";
import type { ChainAddresses } from "../src/index.js";
// #region docs
import { isPoolRegistered, registerPool } from "../src/index.js";
// #endregion docs

export async function registerPoolWithOracle({
  publicClient,
  walletClient,
  addresses,
  oracleAddress,
  feedId,
  pool,
}: {
  publicClient: PublicClient;
  walletClient: WalletClient<Transport, Chain, Account>;
  addresses: ChainAddresses;
  oracleAddress: Address;
  feedId: Hex;
  pool: Address;
}) {
  // #region docs
  if (!(await isPoolRegistered(publicClient, oracleAddress, feedId, pool))) {
    await registerPool({
      publicClient,
      walletClient,
      oracleAddress,
      feedId,
      pool,
      factory: addresses.factory,
      account: walletClient.account.address,
    });
  }
  // #endregion docs
}
