use soroban_sdk::contracterror;

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    NotInitialized = 1,
    MissingSignature = 2,
    UnknownSigner = 3,
    WrongSignerKind = 4,
    BadKeyLength = 5,
    SignerExists = 6,
    /// Removal would leave the current policy unsatisfiable (lockout guard).
    WouldLockOut = 7,
    NoCanary = 8,
    CanaryStale = 9,
    NotForward = 10,
    NoPending = 11,
    TimelockActive = 12,
    PendingExists = 13,
    BadCanaryArgs = 14,
}
