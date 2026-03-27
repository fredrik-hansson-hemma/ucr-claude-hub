---
name: SAS Migration
description: Hjälper Claude att migrera SAS-kod till Python/Polars enligt UCR:s konventioner. Känner till ClickHouse-schema, sentinel strings för SAS special missing values och UCR:s namnkonventioner.
category: ETL
tags: [SAS, Python, Polars, Migration]
version: 1.0.0
author: UCR
---

# SAS Migration

Används när du migrerar SAS-kod (DATA steps, PROC SQL, macros) till Python med Polars.

## Regler

- Använd alltid Polars method chaining – aldrig rad-för-rad imperativ stil
- Undvik `collect()` i mellansteg – kör lazy hela vägen tills output
- Importera från `ucr_common` för delade hjälpfunktioner

## SAS Special Missing Values

SAS har speciella missing values (.A–.Z och ._). Mappa dessa till sentinel strings:

| SAS missing | Sentinel string |
|-------------|-----------------|
| `.`         | `None` (Polars null) |
| `.A`        | `MISSING_A` |
| `.B`        | `MISSING_B` |
| ...         | ... |
| `.Z`        | `MISSING_Z` |
| `._`        | `MISSING__` |

Använd alltid `ucr_common.sas.map_special_missing()` för konvertering.

## Namnkonventioner

- Interna variabelnamn: `snake_case`
- Kolumnnamn mot ClickHouse: `snake_case`
- Kolumnnamn mot MySQL (legacy): konvertera vid gränsen med `ucr_common.mysql.to_mysql_case()`

## ClickHouse Output

- Använd alltid `ReplacingMergeTree`
- Partitionera på år: `toYear(datum_kolumn)`
- Primärnyckel: personnummer-hash + datum

## Exempel: DATA step → Polars

```python
# SAS:
# DATA output;
#   SET input;
#   IF age >= 18 THEN adult = 1; ELSE adult = 0;
# RUN;

# Python/Polars:
output = (
    input_df.lazy()
    .with_columns(
        pl.when(pl.col("age") >= 18)
        .then(pl.lit(1))
        .otherwise(pl.lit(0))
        .alias("adult")
    )
    .collect()
)
```
