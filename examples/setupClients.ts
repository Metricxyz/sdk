/**
 * The viem clients and deployed addresses every other example assumes. Typechecked only.
 */
import type { Hex } from "viem";
// #region docs
import * as v1 from "../src/index.js";
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { mainnet } from "viem/chains";
// #endregion docs

export function createClients(privateKey: Hex) {
  // #region docs
  const account = privateKeyToAccount(privateKey);
  const publicClient = createPublicClient({ chain: mainnet, transport: http() });
  const walletClient = createWalletClient({ account, chain: mainnet, transport: http() });

  const addresses = v1.getAddressesOrThrow(v1.ChainId.ETHEREUM);
  // #endregion docs
  return { publicClient, walletClient, addresses };
}
