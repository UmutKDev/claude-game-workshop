# Production plan template

Owner: `producer`. File in the game project: `design/production-plan.md`. Limit: 120 lines.

Copy the block below, replace every `<...>` and keep the headings in this order. Start every
statement with one mark: `[decided]` (the user said it or a project file shows it; name the source),
`[assumed]` (chosen to keep the slice moving) or `[open]` (a question). The marks in the block are
placeholders: set each to what is true of the statement you write.

The first milestone is always the first playable slice of `design/vision.md`, and no later
milestone starts before it plays. A milestone is done when something can be observed, not when a
document exists. Dates, hours and team size come from the user: without them the plan gives an
order, not a schedule, and says so. The list of roles used is an inventory. It does not say how
much work was done or how many things ran at once, and a role nobody needs is listed as not used.

````markdown
# Production plan: <working title>

Owner: producer · Scope: from the first playable slice · Reads: every document under design/

## Milestones
| # | Milestone | Done when | Depends on | Mark |
| --- | --- | --- | --- | --- |
| 1 | First playable slice | <the "Done when" line of design/vision.md> | <documents and decisions> | <the mark that line has in design/vision.md> |
| 2 | <for example first technique added and judged> | <an observable result> | milestone 1 | [assumed] |
| 3 | <...> | <...> | <...> | [assumed] |

Schedule: [open] <dates and hours, from the user> | "order only, no dates were given"

## Cut list
| Item | Cut or parked | Reason | What would bring it back |
| --- | --- | --- | --- |
| <feature, document or role> | [assumed] parked | <serves no pillar, or not needed for one loop> | <a pillar, a playtest result> |

## Risks
| Risk | Sign that it is happening | First response | Owner |
| --- | --- | --- | --- |
| [assumed] <scope grows before the slice plays> | <a second action is designed> | <park it in the cut list> | producer |
| [assumed] <...> | <...> | <...> | <role> |

## Dependencies between roles
| Role | Needs | From | Document and section |
| --- | --- | --- | --- |
| <for example audio-director> | <the event names> | game-designer | design/gdd.md, "Events the game raises" |

## Roles used
| Role or specialist | Used for | Not used because |
| --- | --- | --- |
| <name> | <the document or decision this project needed> | <or the reason it was left out> |

## Conflicts between documents
| Documents | They disagree on | Settled by |
| --- | --- | --- |
| <file and section> against <file and section> | <...> | <pillar number, the user, or "open"> |

## Open questions
1. [open] <the question whose answer changes this plan the most>

## Next
<the role or specialist that acts next, and what it needs from this plan>
````
