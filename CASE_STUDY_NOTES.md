# Case Study Design Notes

## Product thesis

The product should reduce three kinds of uncertainty:

1. What should I do next?
2. Where did this number come from?
3. Can I trust what the AI did?

## Core design principles

### Action before reporting

Dashboards rank work and explain the ranking instead of only displaying totals.

### Context never disappears

The interface preserves the relationship between task, message, document, source evidence, and return field.

### One workflow, different language

Clients and staff see the same underlying return lifecycle with audience-appropriate wording and detail.

### Progressive AI transparency

Users first see a concise confidence summary. Detailed reasoning, uncertainty, evidence, and decision history are available on demand.

### Explicit affordances

The design consistently distinguishes:

- clickable
- editable
- AI-generated
- verified
- approval-required
- locked

### Complexity is organized, not removed

The document workspace proves the model against 240 items through hierarchy, search, filtering, and summary-to-detail navigation.

## What is real

- UI interactions
- state changes
- search and filtering
- role switching
- message creation
- request creation
- approval state
- correction reason requirement
- navigation
- deep links

## What is simulated

- OCR
- extraction
- confidence scoring
- tax logic
- authentication
- backend permissions
- database storage
- e-filing
- uploads

## Defensible tradeoffs

- Plain HTML/CSS/JS avoids setup risk and keeps the prototype instantly runnable.
- Generated mock data tests scale without requiring infrastructure.
- No real PDF engine is used; a document-viewer interaction is simulated because the case study evaluates the interaction model, not document parsing.
- Permission behavior is demonstrated in the client/internal message distinction and role-specific navigation.
