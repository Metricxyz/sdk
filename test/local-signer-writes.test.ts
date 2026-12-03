/**
 * Write helpers that simulate and then send (`registerPool`, `createPool`, `collectFactoryFees`)
 * must sign with a wallet client's local account (`privateKeyToAccount`), not hand the node an
 * unsigned `eth_sendTransaction` it cannot sign.
 */

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";
import {
  createWalletClient,
  custom,
  numberToHex,
  parseEther,
  zeroAddress,
  type Address,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import * as sdk from "../src/index.js";
import { deployRegistrationMocks } from "./shared/registrationMocks.js";
import { adminSpreadFeeE6FromPercent, deployMetricTestEnv } from "./shared/testEnv.js";

describe("write helpers with a local signer", async () => {
  const { viem, networkHelpers } = await network.connect("hardhat");
  const publicClient = await viem.getPublicClient();
  const [deployer] = await viem.getWalletClients();

  async function fundedLocalSigner() {
    const account = privateKeyToAccount(generatePrivateKey());
    await networkHelpers.setBalance(account.address, parseEther("10"));
    return createWalletClient({
      account,
      chain: publicClient.chain,
      transport: custom(publicClient.transport),
    });
  }

  it("registerPool sends a signed transaction", async () => {
    const walletClient = await fundedLocalSigner();
    const pool = "0x2222222222222222222222222222222222222222";
    const feedId = numberToHex(0xabn, { size: 32 });
    const { oracle, factory } = await deployRegistrationMocks(viem, pool, parseEther("0.001"));

    const { receipt } = await sdk.registerPool({
      publicClient,
      walletClient,
      oracleAddress: oracle.address,
      feedId,
      pool,
      factory: factory.address,
      account: walletClient.account.address,
    });

    assert.equal(receipt?.status, "success");
    assert.equal(await sdk.isPoolRegistered(publicClient, oracle.address, feedId, pool), true);
  });

  it("createPool sends a signed transaction", async () => {
    const walletClient = await fundedLocalSigner();
    const env = await deployMetricTestEnv(viem, deployer);
    const admin = walletClient.account.address;

    const { hash, poolAddress } = await sdk.createPool(
      publicClient,
      walletClient,
      env.factory.address,
      {
        token0: env.token0.address,
        token1: env.token1.address,
        priceProvider: env.priceProvider.address,
        admin,
        adminFeeDestination: admin,
        adminSpreadFeeE6: adminSpreadFeeE6FromPercent(0.5),
        adminNotionalFeeE8: 0,
        protocolSpreadFeeE6: 0,
        protocolNotionalFeeE8: 0,
        bidAskRefAsymmetryX8: sdk.DISABLED_BID_ASK_REF_ASYMMETRY_X8,
        curBinDistFromProvidedPricePercent: 0,
        initialScaledAmount0PerE18Shares: parseEther("1000"),
        initialScaledAmount1PerE18Shares: parseEther("1000"),
        minimalOperationalLiquidity: 1000n,
        nonNegativeBins: sdk.createUniformBins(10, 10_000),
        negativeBins: sdk.createUniformBins(10, 10_000),
      },
      admin,
    );

    assert.equal((await publicClient.waitForTransactionReceipt({ hash })).status, "success");
    assert.ok(poolAddress);
    assert.equal(await env.factory.read.isPool([poolAddress]), true);
  });

  it("collectFactoryFees sends signed transactions", async () => {
    const walletClient = await fundedLocalSigner();
    const env = await deployMetricTestEnv(viem, deployer);
    await env.factory.write.transferOwnership([walletClient.account.address]);
    const acceptHash = await walletClient.writeContract({
      address: env.factory.address,
      abi: sdk.MetricOmmPoolFactoryAbi,
      functionName: "acceptOwnership",
    });
    await publicClient.waitForTransactionReceipt({ hash: acceptHash });
    const recipient = "0x3333333333333333333333333333333333333333" as Address;
    await networkHelpers.setBalance(env.factory.address, parseEther("1"));

    const { collected } = await sdk.collectFactoryFees({
      publicClient,
      walletClient,
      factoryAddress: env.factory.address,
      target: recipient,
      assets: [zeroAddress],
      account: walletClient.account.address,
    });

    assert.equal(collected[0]?.receipt?.status, "success");
    assert.equal(await publicClient.getBalance({ address: recipient }), parseEther("1"));
  });
});
