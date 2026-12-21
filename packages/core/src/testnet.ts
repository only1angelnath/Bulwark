/** Contracts the Auditor recognises on testnet. A test keeps this equal to deployments/*.json. */
import type { AuditConfig } from "./oz-reader.js";

export const TESTNET_AUDIT_CONFIG: AuditConfig = {
  verifiers: {
    pq: new Set(["CAOECPVIUO4BVTRT3T33PNKDCXYNSKLF4ASCZV7GSXH7HHQCU4QQHQVY"]),
    classical: new Set(["CDAGR6AO26L535KOF3TUSQBSGWDDXMF2GI6AH4B2ASQ7EKFVLKEDNG4Q"]),
  },
  thresholdPolicies: new Set(["CB5XVRMUZUFIFG35IEFSCRER2RQITXGLZJUKGR652ZFHZKZ7BCWDRJTW"]),
};
