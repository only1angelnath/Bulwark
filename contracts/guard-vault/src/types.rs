use soroban_sdk::{contracttype, Bytes, BytesN, Vec};

/// Signature algorithm of a registered signer. Recording the algorithm per key
/// lets us move to a different ML-DSA parameter set later by adding a key,
/// instead of hard-coding one key length.
#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Alg {
    Ed25519,
    MlDsa44,
    MlDsa65,
    MlDsa87,
}

impl Alg {
    pub fn is_pq(&self) -> bool {
        !matches!(self, Alg::Ed25519)
    }
    /// (public key bytes, signature bytes), from the Stellar authorization docs.
    pub fn sizes(&self) -> (u32, u32) {
        match self {
            Alg::Ed25519 => (32, 64),
            Alg::MlDsa44 => (1312, 2420),
            Alg::MlDsa65 => (1952, 3309),
            Alg::MlDsa87 => (2592, 4627),
        }
    }
}

/// Tightening phases. Order matters: the phase only ever moves forward.
#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Phase {
    Legacy,
    PqAdded,
    CanaryOk,
    Hybrid,
    Strict,
    PqOnly,
}

impl Phase {
    pub fn index(&self) -> u32 {
        match self {
            Phase::Legacy => 0,
            Phase::PqAdded => 1,
            Phase::CanaryOk => 2,
            Phase::Hybrid => 3,
            Phase::Strict => 4,
            Phase::PqOnly => 5,
        }
    }
}

/// What an authorization needs. Ordered weakest to strongest.
#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Req {
    Classical,
    Both,
    PqOnly,
}

impl Req {
    pub fn rank(&self) -> u32 {
        match self {
            Req::Classical => 0,
            Req::Both => 1,
            Req::PqOnly => 2,
        }
    }
}

/// How an auth context is classified.
#[contracttype]
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Class {
    Routine,
    Sensitive,
    Canary,
}

#[contracttype]
#[derive(Clone)]
pub struct Config {
    pub version: u32,
    /// FIPS 204 context string. Documented in internal/CONTRACT_SPEC.md.
    pub ctx: Bytes,
    /// Ledgers between begin_tighten and finalize_tighten.
    pub timelock_ledgers: u32,
}

#[contracttype]
#[derive(Clone)]
pub struct SignerRec {
    pub alg: Alg,
    pub key: Bytes,
    pub added_ledger: u32,
}

#[contracttype]
#[derive(Clone)]
pub struct Canary {
    pub ledger: u32,
    pub signer_id: BytesN<32>,
}

#[contracttype]
#[derive(Clone)]
pub struct Pending {
    pub target: Phase,
    pub executable_at: u32,
}

#[contracttype]
#[derive(Clone)]
pub struct Counts {
    pub classical: u32,
    pub pq: u32,
}

/// One signature plus the id of the registered signer that made it.
#[contracttype]
#[derive(Clone)]
pub struct SigEntry {
    pub key_id: BytesN<32>,
    pub sig: Bytes,
}

/// The `signature` argument of `__check_auth`. Both signatures cover the same
/// `signature_payload`, so they are bound to the same authorization entry.
#[contracttype]
#[derive(Clone)]
pub struct Proof {
    // Each holds 0 or 1 entries. `Option<SigEntry>` does not compile inside a
    // #[contracttype] struct in soroban-sdk 30, so an empty Vec means "absent".
    pub classical: Vec<SigEntry>,
    pub pq: Vec<SigEntry>,
}

#[contracttype]
pub enum DataKey {
    Config,
    Phase,
    Canary,
    Pending,
    Counts,
    Signer(BytesN<32>),
    /// Ids of every registered signer, kept in step with `Signer(id)` entries.
    SignerIds,
}
