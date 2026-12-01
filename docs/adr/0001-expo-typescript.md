# 0001. Expo with TypeScript and Expo Router
Status: accepted for the foundation (2026-11-30)

**Context:** one codebase for iOS and Android, customers possibly on a web link.
**Decision:** Expo SDK 58, TypeScript strict, Expo Router, development builds when native code requires.
**Consequences:** fast setup and web support; native modules must work with Expo. Bare React Native
remains possible through prebuild.
