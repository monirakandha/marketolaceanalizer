# Contributing to MarketRank

We welcome contributions! Please adhere to the **Antigravity Working Method (Rule 63)** and ensure you follow the core principles outlined in the `AGENTS.md` rules.

## Development Workflow
1. **Architect First**: Create a plan before making large code changes.
2. **Vertical Slices**: Implement the smallest complete vertical slice of a feature before moving on.
3. **Tests**: All logic (scoring engines, extractors) must have unit tests. UI components should have tests or be thoroughly manually verified.
4. **Types**: Use strict TypeScript. Never leave `any` unless absolutely necessary.
5. **No Giant Files**: Keep React components and classes small and modular.

## Quality Standards (Rule 65)
- Strict types
- Small components
- Separation of concerns
- Reusable hooks
- Document non-obvious algorithms
- Use domain-specific types

## Submission Process
1. Run `pnpm run typecheck` to ensure no TS errors exist.
2. Run `pnpm test` to ensure all unit tests pass.
3. Run `pnpm run build` to verify production build succeeds.
4. Ensure you haven't introduced any fake/hardcoded data that misleads users (Rule 61).
5. Submit your PR for review.
