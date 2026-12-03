/**
 * Single-hop swap builders return params that viem can pass straight to the SimpleRouter ABI,
 * without going through the SDK's calldata encoders.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import { parseUnits } from "viem";
import * as sdk from "../src/index.js";
import { MetricOmmSimpleRouterAbi } from "../src/abis/MetricOmmSimpleRouter.js";
import { PATH_SWAP_LIQUIDITY_DELTAS, seedPoolLiquidity } from "./shared/poolLiquidity.js";
import {
  approveTokensForSimpleRouter,
  createPoolViaFactory,
  deployMetricTestEnv,
} from "./shared/testEnv.js";

describe("single-hop swap builders with the router ABI", async () => {
  const { viem, networkHelpers } = await network.connect("hardhat");
  const [walletClient] = await viem.getWalletClients();

  async function poolReadyForRouterSwap() {
    const env = await deployMetricTestEnv(viem, walletClient);
    const pool = await createPoolViaFactory(env, walletClient);
    await seedPoolLiquidity(env, walletClient, pool, env.token0.address, env.token1.address, 1n, {
      deltas: PATH_SWAP_LIQUIDITY_DELTAS,
    });
    await approveTokensForSimpleRouter(env, walletClient, parseUnits("1", 18), 0n);
    const swapRequest = {
      publicClient: env.publicClient,
      pool,
      tokenIn: env.token0.address,
      tokenOut: env.token1.address,
      recipient: walletClient.account.address,
      slippagePercent: 0.5,
      deadline: (await env.publicClient.getBlock()).timestamp + 20n * 60n,
      quoterAddress: env.quoter.address,
    };
    return { env, swapRequest };
  }

  it("exactInputSingle accepts buildExactInputSingleParams output", async () => {
    const { env, swapRequest } = await networkHelpers.loadFixture(poolReadyForRouterSwap);
    const params = await sdk.buildExactInputSingleParams({
      ...swapRequest,
      amountIn: parseUnits("0.0001", 18),
    });

    const hash = await walletClient.writeContract({
      address: env.simpleRouter.address,
      abi: MetricOmmSimpleRouterAbi,
      functionName: "exactInputSingle",
      args: [params],
    });

    assert.equal((await env.publicClient.waitForTransactionReceipt({ hash })).status, "success");
  });

  it("exactOutputSingle accepts buildExactOutputSingleParams output", async () => {
    const { env, swapRequest } = await networkHelpers.loadFixture(poolReadyForRouterSwap);
    const params = await sdk.buildExactOutputSingleParams({
      ...swapRequest,
      amountOut: parseUnits("0.01", 6),
    });

    const hash = await walletClient.writeContract({
      address: env.simpleRouter.address,
      abi: MetricOmmSimpleRouterAbi,
      functionName: "exactOutputSingle",
      args: [params],
    });

    assert.equal((await env.publicClient.waitForTransactionReceipt({ hash })).status, "success");
  });
});
