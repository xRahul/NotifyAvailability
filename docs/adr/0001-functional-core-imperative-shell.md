# ADR 0001 — Functional Core / Imperative Shell

- Status: accepted, 2026-12-16
- Context: single-screen React Native watch app (~1,175 production LOC) with one bounded context, Availability Watch.
- Decision: pure decisions live in `src/domain/` (no native/IO imports); effects live in `src/application/` and `src/adapters/`; UI is a thin composition root with `useWatchConfig` state.
- Rules: domain imports nothing external; application/adapters depend inward; no DI container or repository classes.
- Consequences: pure logic is table-testable; native modules stay at the edges; boundary test `__tests__/boundaries.test.ts` enforces the rule.
