# Team Hub project documentation

This folder contains a build-ready product specification for a clean, professional Team Hub web application based on the handwritten flow diagram.

## Files

- [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) — product requirements, screens, user flows, data model, localStorage design, UX rules, and acceptance criteria.
- [`BUILD_PROMPT.md`](./BUILD_PROMPT.md) — a copy-paste prompt for an AI coding agent or developer to implement the application.

## Product boundary

The first version is a browser-only prototype. `localStorage` is the only persistence layer. There is no backend, real authentication, real email delivery, real voice calling, real payment processing, or cross-device synchronization.

The interface should still model those flows clearly so the application can later be upgraded to a backend without redesigning the product.
