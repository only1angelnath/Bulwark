//! Pure policy logic. No `Env`, so it is cheap to unit-test and property-test.
//! This is the heart of the lockout guarantee: keep it small and boring.

use crate::types::{Class, Counts, Phase, Req};

/// The phase matrix from internal/CONTRACT_SPEC.md.
pub fn required(phase: Phase, class: Class) -> Req {
    if class == Class::Canary {
        return Req::PqOnly;
    }
    match (phase, class) {
        (Phase::Legacy | Phase::PqAdded | Phase::CanaryOk, _) => Req::Classical,
        (Phase::Hybrid, Class::Routine) => Req::Classical,
        (Phase::Hybrid, Class::Sensitive) => Req::Both,
        (Phase::Strict, _) => Req::Both,
        (Phase::PqOnly, _) => Req::PqOnly,
        (_, Class::Canary) => Req::PqOnly,
    }
}

/// Strongest requirement across all contexts of one authorization entry.
pub fn strongest(a: Req, b: Req) -> Req {
    if a.rank() >= b.rank() {
        a
    } else {
        b
    }
}

/// Can some set of signers still satisfy `req`, given what is registered?
pub fn can_satisfy(req: Req, c: &Counts) -> bool {
    match req {
        Req::Classical => c.classical >= 1,
        Req::Both => c.classical >= 1 && c.pq >= 1,
        // PqOnly needs a spare: one lost seed must not lock the account.
        Req::PqOnly => c.pq >= 2,
    }
}

/// Every requirement the phase can ask for must stay satisfiable, including the
/// admin path. Removals and phase moves are rejected when this is false.
pub fn phase_is_live(phase: Phase, c: &Counts) -> bool {
    can_satisfy(required(phase, Class::Routine), c)
        && can_satisfy(required(phase, Class::Sensitive), c)
}

/// Phase only moves forward, and only into phases the signer set can support.
pub fn can_advance(from: Phase, to: Phase, c: &Counts) -> bool {
    to.index() > from.index() && phase_is_live(to, c)
}

#[cfg(test)]
mod tests {
    use super::*;
    use proptest::prelude::*;

    fn phase(i: u32) -> Phase {
        [Phase::Legacy, Phase::PqAdded, Phase::CanaryOk, Phase::Hybrid, Phase::Strict, Phase::PqOnly][i as usize % 6]
    }

    #[test]
    fn matrix_matches_spec() {
        assert_eq!(required(Phase::Legacy, Class::Sensitive), Req::Classical);
        assert_eq!(required(Phase::Hybrid, Class::Routine), Req::Classical);
        assert_eq!(required(Phase::Hybrid, Class::Sensitive), Req::Both);
        assert_eq!(required(Phase::Strict, Class::Routine), Req::Both);
        assert_eq!(required(Phase::PqOnly, Class::Routine), Req::PqOnly);
        assert_eq!(required(Phase::Legacy, Class::Canary), Req::PqOnly);
    }

    proptest! {
        /// A move that passes can_advance never leaves the account unsatisfiable.
        #[test]
        fn advance_keeps_account_live(f in 0u32..6, t in 0u32..6, cl in 0u32..4, pq in 0u32..4) {
            let c = Counts { classical: cl, pq };
            if can_advance(phase(f), phase(t), &c) {
                prop_assert!(phase_is_live(phase(t), &c));
            }
        }

        /// Phase never downgrades.
        #[test]
        fn never_downgrades(f in 0u32..6, t in 0u32..6, cl in 0u32..4, pq in 0u32..4) {
            let c = Counts { classical: cl, pq };
            if can_advance(phase(f), phase(t), &c) {
                prop_assert!(phase(t).index() > phase(f).index());
            }
        }

        /// Requirements only get stricter as the phase advances.
        #[test]
        fn requirements_monotonic(f in 0u32..5) {
            for class in [Class::Routine, Class::Sensitive] {
                prop_assert!(required(phase(f + 1), class).rank() >= required(phase(f), class).rank());
            }
        }
    }
}
