/**
 * Account to simulate a write with, so the `request` viem returns is signed the way the wallet
 * signs: the wallet's own account when it is `account` (a local signer signs client-side), else
 * the bare address, which the wallet's RPC signs.
 */

import { isAddressEqual, type Account, type Address, type WalletClient } from "viem";

export function getSimulationAccount(
  walletClient: WalletClient,
  account: Address,
): Account | Address {
  const walletAccount = walletClient.account;
  return walletAccount && isAddressEqual(walletAccount.address, account) ? walletAccount : account;
}
