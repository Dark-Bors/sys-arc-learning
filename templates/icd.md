# ICD-<NN>: <Producer> → <Consumer>, <short name>

> Interface Control Document. One interface, two owners, one version. Keep it in the repo next to the N² chart
> (`docs/n2-wk14.csv`); every change goes through the change log at the bottom and both owners sign it.

| Field | Value |
|---|---|
| ICD ID | ICD-<NN> |
| Version | 0.1 (draft) |
| Producer (owner, organisation) | <element>, <named owner>, <team or company> |
| Consumer (owner, organisation) | <element>, <named owner>, <team or company> |
| N² cell | row <producer>, column <consumer> |
| Interface type | information / energy / matter / mechanical / human |
| Risk rank (week 14) | <n> of 5, score <x> (complexity × novelty × criticality × organisations) |
| Requirements traced | R.. , R.. (from requirements.yaml) |
| Standard used, if any | <name and version, or "none: custom"> |

## 1. Purpose and scope
What crosses this interface and why. One paragraph. What is out of scope.

## 2. Functional description
What the consumer can rely on. Write each item as a requirement ("The producer shall …").

## 3. Physical and electrical (delete if information only)
Connectors, mounting, dimensions with tolerances, mass, power (voltage, current, protection), environmental limits.

## 4. Messages
One table per message. Every field has a unit and a reference frame. "Altitude" is not a field; "altitude, metres, above WGS-84 ellipsoid" is.

### 4.1 <MESSAGE_NAME>
| Field | Type | Unit | Range | Reference / meaning | Required |
|---|---|---|---|---|---|
| time | string (ISO 8601) | UTC | | time of measurement, not of sending | yes |
| ... | | | | | |

## 5. Timing
| Message | Direction | Rate or trigger | Max latency | Consumer behaviour if late |
|---|---|---|---|---|
| | | | | |

## 6. Error handling and error codes
| Code | Meaning | Producer action | Consumer action |
|---|---|---|---|
| E01 | message malformed | | |
| E02 | value out of range | | |
| E03 | timeout (no message within max latency) | | |
| E04 | version mismatch | | |

## 7. Safety and security
Which hazards this interface is part of (link to the risk register or FMEA), authentication, integrity checks, what happens on loss.

## 8. Verification
| Item | Method (test / analysis / inspection / demonstration) | Test ID | Where (bench, simulator, flight) |
|---|---|---|---|
| Message fields and units | test | T-ICD-<NN>-01 | contract test on both sides |
| Timing | test | | |
| Each error code | test (fault injection) | | |

## 9. Open items
TBR values with a best estimate, owner and date.

## 10. Change log
| Version | Date | Change | Approved by (producer) | Approved by (consumer) |
|---|---|---|---|---|
| 0.1 | | first draft | | |
