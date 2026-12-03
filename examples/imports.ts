/**
 * The import forms the docs recommend. Typechecked only, so a renamed or removed export breaks
 * the build instead of the docs.
 */
// #region docs:named
import { getAddressesOrThrow, ChainId, buildExactInputSingleParams } from "../src/index.js";
// #endregion docs:named
// #region docs:namespace
import * as v1 from "../src/index.js";
import { createPublicClient, http } from "viem";
import { mainnet } from "viem/chains";
// #endregion docs:namespace
// #region docs:abis
import {
  MetricOmmPoolAbi,
  MetricOmmPoolDataProviderAbi,
  MetricOmmSimpleRouterAbi,
  MetricOmmSwapQuoterAbi,
  MetricOmmPoolLiquidityAdderAbi,
  DepositAllowlistExtensionAbi,
  SwapAllowlistExtensionAbi,
  PriceVelocityGuardExtensionAbi,
  OracleValueStopLossExtensionAbi,
  OracleProviderAbi,
} from "../src/abis/index.js";
// #endregion docs:abis

export {
  getAddressesOrThrow,
  ChainId,
  buildExactInputSingleParams,
  MetricOmmPoolAbi,
  MetricOmmPoolDataProviderAbi,
  MetricOmmSimpleRouterAbi,
  MetricOmmSwapQuoterAbi,
  MetricOmmPoolLiquidityAdderAbi,
  DepositAllowlistExtensionAbi,
  SwapAllowlistExtensionAbi,
  PriceVelocityGuardExtensionAbi,
  OracleValueStopLossExtensionAbi,
  OracleProviderAbi,
};

export function createEthereumReader() {
  // #region docs:namespace
  const publicClient = createPublicClient({ chain: mainnet, transport: http() });
  const addresses = v1.getAddressesOrThrow(v1.ChainId.ETHEREUM);
  // #endregion docs:namespace
  return { publicClient, addresses };
}
