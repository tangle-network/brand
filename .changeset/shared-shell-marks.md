---
"@tangle-network/ui": major
---

Remove BillingProof, BillingProofProps and LatencyPanel from @tangle-network/ui/marketing. Applications that imported these exports should render their billing table or latency figure in the consuming page before upgrading.

Use ProductMark from @tangle-network/ui/chat for agent, provider and integration logos. The chat shell shares these marks, exposes agent, model and effort controls, and keeps running work compact on phones.
