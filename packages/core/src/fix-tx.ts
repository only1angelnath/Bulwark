/** Prepares, and never signs, the transaction that removes a weak context rule from a smart account. */
import { Networks, Operation, StrKey, TransactionBuilder, rpc, xdr } from "@stellar/stellar-sdk";
import { retryTransient } from "./retry.js";

export async function buildRemoveRuleTx(server: rpc.Server, source: string, account: string, ruleId: number): Promise<string> {
  if (!StrKey.isValidEd25519PublicKey(source)) throw new Error("Enter the G-address that will pay the fee.");
  const payer = await retryTransient(() => server.getAccount(source));
  const tx = new TransactionBuilder(payer, { fee: "1000000", networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.invokeContractFunction({ contract: account, function: "remove_context_rule", args: [xdr.ScVal.scvU32(ruleId)] }))
    .setTimeout(3600).build();
  const sim = await retryTransient(() => server.simulateTransaction(tx));
  if (!rpc.Api.isSimulationSuccess(sim)) throw new Error("The network rejected this change in a trial run. Audit the account again.");
  return rpc.assembleTransaction(tx, sim).build().toXDR();
}
