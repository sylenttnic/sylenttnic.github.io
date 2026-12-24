# Notice: Project CodeGuard

This folder is a copy of the `skills/codeguard` folder of
[Project CodeGuard](https://github.com/cosai-oasis/project-codeguard) by the Coalition for Secure AI
(CoSAI), an OASIS Open Project, originally contributed by Cisco.

- Source: https://github.com/cosai-oasis/project-codeguard/tree/219ab59b2eccf99f2763780dbbef90dceab097c6/skills/codeguard
- Release: v2.0.0, commit `219ab59b2eccf99f2763780dbbef90dceab097c6` (2026-12-07)
- Licence: Creative Commons Attribution 4.0 International (CC BY 4.0), full text in `LICENSE.md`
  (copied from the source repository's `LICENSE.md`), also at https://creativecommons.org/licenses/by/4.0/
- Changes: none. The files are copied unmodified. ai_builder_flow added this notice and `LICENSE.md`.

CodeGuard's own README says to use it "alongside your existing tests, security scanners, and human
review". In ai_builder_flow it is guidance only; the CI gate is what blocks.

To update it, copy the folder from a newer release, update the commit above and the hashes below in
the same change, and say what changed. `tests/test_core.py` checks the hashes so the copy cannot
drift silently.

## File hashes (SHA-256)

| File | SHA-256 |
|---|---|
| `LICENSE.md` | `c0382735c38e53cb69aba95d30382117d09809cc62ccb51b25b29b3378bd2fe0` |
| `SKILL.md` | `06faa912eeff45601220ea8c89e77ccbbd1a36237b117758d79b067bab80e6ac` |
| `references/additional-cryptography.md` | `b1963fa4e44ae9cd7e1517e4fc2680e040489ea11862c1ceb4ed45d3ea75773a` |
| `references/api-web-services.md` | `dc80ee467a849fede0df1d932ae4f7bea4dd4d88413b677062b5463bb7f55bcd` |
| `references/authentication-mfa.md` | `834baf077e343a977d5e07cd5d6e55fec50632439a7b2446dceae38cfda3924a` |
| `references/authorization-access-control.md` | `f820403fc93db8d302add1009269d5de55ed8925f181be0bc1114e21c4a8f7ea` |
| `references/client-side-web-security.md` | `7bf7566a052b81bf718f334c3846ef923ca211188663930fd4bacbf7c06bdf88` |
| `references/crypto-algorithms.md` | `20b6d02b380475c5b05cc4a1b16826df4ad0d2017e2fdbef13d39694013a0b17` |
| `references/data-storage.md` | `31edf29a9dc35b10e4e88eff066000cee87706bbc3d033613e9e75c52482daa1` |
| `references/devops-ci-cd-containers.md` | `c615a5d76384efdef6c60270cd3d43901cc7aeffd776abbb6e4cc8a8595a89f6` |
| `references/digital-certificates.md` | `ed493f0ed05618cdb897097373997b5583278b9f4c46a2d4b80a14065d2c33b4` |
| `references/file-handling-and-uploads.md` | `f5bdd134517f29c6c46f3d86fe421b71cbf86d04fcee6dd26d6df68232746ac1` |
| `references/firmware-security.md` | `d824195bb050a607e392511f9285e5aceb1e92703a93c3f0b331962acc2b55d1` |
| `references/framework-and-languages.md` | `e776e0de7abc40809191963d73a3b85c00bea3b57c18a4b338166b5c33fbeea0` |
| `references/hardcoded-credentials.md` | `b6aefe809701f46772b3840c992843466d7a1d3613d8afb46440c0ba7caedc6a` |
| `references/iac-security.md` | `e0f96236218728bf5be4abf008d284437b1bd3b7fd9a88c03f0a4d8a13028808` |
| `references/input-validation-injection.md` | `75f70ac482aee99a1bcf56621e2f2576229a7884b5941ec52076364f122fef7d` |
| `references/logging.md` | `576e44c7558420e9b9ffd8443e96867f460f0b50db316acd767452b82c4752e2` |
| `references/mcp-security.md` | `015341a72279c51edb93b132301efa1e187c57cab0473e0b93e2e5a7ac35d294` |
| `references/mobile-apps.md` | `664ad1d38949b55d9f139e8da162909010758aeaef49782d873d08a839815575` |
| `references/privacy-data-protection.md` | `f558c56dd9cdbd508ee87594183dd0de70ccdb401bf9f2fa8f5c34197f62c5ab` |
| `references/session-management-and-cookies.md` | `191af1431096ac47bc48fcc12fc50759e76ce3a722ed0f7a1a1f2a1b88c5b157` |
| `references/supply-chain-security.md` | `1724df4b632eb3c47455b9ab4b6f1e5aca54ecbbdc009ad34f3b77680aa0af04` |
| `references/write-memory-safe-systems-code.md` | `c2446891c8aa135620a26e587a7ce16c2ea992e338c88af254f68eab94be7b75` |
| `references/xml-and-serialization.md` | `983b79b39709b3a7eb59e3c7072633642fbca70f157362ab9b1dec60ece609d0` |
