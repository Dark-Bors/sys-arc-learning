# FMEA: <item or function>, <system> (v0.1)

> Failure Modes and Effects Analysis. Bottom-up: for each item, how can it fail, what happens, how bad, how likely,
> and would we catch it before it matters. Lives next to the SORA assessment and the risk register; every high row
> traces to a requirement, a fault-matrix cell (week 15) and a test.

| Field | Value |
|---|---|
| Scope | <functions or components covered; what is out of scope> |
| Level | function / component / interface |
| Team | <names and roles> |
| Scales | S, O, D each 1 to 10, defined below |
| Date and version | |

## Scales (write your own anchors; these are examples)
| Score | Severity (S) | Occurrence (O) | Detection (D) |
|---|---|---|---|
| 10 | Could injure a person on the ground or in the air | Expected on most flights | Cannot be detected before effect |
| 7 | Sample lost or unusable; regulatory occurrence report | About once a month across the fleet | Detected only by post-flight review |
| 4 | Delivery late beyond the target | About once a year | Detected by a pre-flight check |
| 1 | No noticeable effect | Not credible in the system's life | Certain to be detected and blocked automatically |

## Worksheet
| ID | Item / function | Failure mode | Local effect | System effect | Cause | Current controls (prevent / detect) | S | O | D | RPN | Action | Owner | Due | S' | O' | D' | RPN' | Links (req, fault cell, test, SORA) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| F01 | | | | | | | | | | | | | | | | | | |

## Rules
- Rank by severity first: any row with S >= 9 gets an action, whatever its RPN.
- RPN = S × O × D is ordinal. Use it to sort, not to compare ratios; two rows with the same RPN can be very different.
- An action must change S, O or D and say which. "Monitor" is not an action.
- Every action closes with evidence: a test ID, an analysis, or an inspection record.

## Change log
| Version | Date | Change | By |
|---|---|---|---|
| 0.1 | | first draft | |
