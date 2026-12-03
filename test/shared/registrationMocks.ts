/**
 * A providers oracle and pool factory mock pair where `pool` is a factory pool the oracle will
 * register for `fee`.
 */
import type { Address } from "viem";

export async function deployRegistrationMocks(viem: any, pool: Address, fee: bigint) {
  const oracle = await viem.deployContract("MockRegistrationOracle", []);
  const factory = await viem.deployContract("MockPoolFactory", []);
  await oracle.write.setRegistrationFee([fee]);
  await oracle.write.setApprovedFactory([factory.address, true]);
  await factory.write.setPool([pool, true]);
  return { oracle, factory };
}
