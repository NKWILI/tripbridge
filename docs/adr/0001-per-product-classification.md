# 0001 — A Partnership Case answers per product

**Status:** proposed

## Context

Company Setup lets a case hold several products (for example brake pads, oil filters and
shock absorbers). Every module used only the first one: Market Intelligence showed the
brake-pad trade figure (US$3.17m) under a title naming all three, Trade Preparation offered
only brake HS codes, and the case stored a single `tradePreparation.hsCode`. The screen looked
as if it had handled three products and answered for one.

## Decision

1. `TBCase.caseProductEntries(c)` is the single source for a case's products (primary first).
2. Research is shown **per research group**, never summed. Brake pads and brake discs share the
   brake-friction group and appear as one series; filtration and shock absorbers are separate.
   `TBCase.caseProductGroups(c)` builds the groups from `TBMarketData.PRODUCT_GROUPS`.
3. `getMarketIntelligence(c, { productId })` answers for one chosen product; without
   `productId` it answers for the first product, as before.
4. HS classification is stored per product in `tradePreparation.byProduct[productId] =
   { hsCode, status }`, written through `TBCase.setProductClassification`. The first product
   also keeps the legacy `hsCode` / `classificationStatus` fields in step, so older readers keep
   working.
5. Requirements and documents are the union across products; each row carries `appliesTo`
   (product ids) instead of being repeated per product.
6. Partner fit scores against the best-matching case product and reports it as
   `matchedProductId`.

## Alternatives considered

- **One product per case** — simpler, but people with three products would set up three
  cases and re-enter the same company; rejected in the 4 Dec review.
- **Summing trade values across products** — rejected: HS groups measure different flows, and
  a sum means nothing.
- **Replacing `hsCode` outright** — rejected: cases saved in browsers would lose their code.

## Consequences

- Saved cases migrate on load: a single legacy `hsCode` moves onto the first product
  (`ensureCaseShape`). Covered by `smoke-test.mjs`.
- Screens choose a product explicitly; code that still calls `primaryCaseProduct` answers for
  the first product only and should be read with that in mind.
- A product without research data (custom products) forms its own group and shows
  "research pending" rather than another product's figure.
