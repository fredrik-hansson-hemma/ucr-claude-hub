---
name: ClickHouse Query
description: Guidar Claude att skriva optimerade ClickHouse-frågor med rätt tabellmotorer, partitionering och indexstrategi för UCR:s dataplattform.
category: Databas
tags: [ClickHouse, SQL, Optimering]
version: 1.0.0
author: UCR
---

# ClickHouse Query

Används när du skapar tabeller, skriver frågor eller designar schema i ClickHouse.

## Tabellmotorer

| Användning | Motor |
|------------|-------|
| Register-data (uppdateras) | `ReplacingMergeTree` |
| Loggdata (append-only) | `MergeTree` |
| Aggregerade rapporttabeller | `AggregatingMergeTree` |

## Partitionering

Partitionera alltid register-tabeller på år:

```sql
PARTITION BY toYear(datum_kolumn)
```

## Primary Key och Index

```sql
-- Personnummer-hash som första nyckel, datum som andra
ORDER BY (pnr_hash, datum)

-- Sparse index räcker för de flesta frågor
-- Undvik för täta index – ClickHouse hanterar detta automatiskt
```

## NaN och NULL

- Polars `None` → ClickHouse `NULL` (Nullable-kolumner)
- Sentinel strings (`MISSING_A` etc.) lagras som vanliga strängar
- Använd `Nullable(String)` sparsamt – föredra tomma strängar för kategoriska variabler

## MySQL-emulering (legacy Java-app)

UCR:s Java-inmatningssystem ansluter via MySQL-emuleringsport (9004).
- Använd `snake_case` för kolumnnamn
- Undvik ClickHouse-specifika typer i vyer som exponeras mot Java

## Exempel: Skapa register-tabell

```sql
CREATE TABLE soreg.bmi_data
(
    pnr_hash        String,
    datum           Date,
    bmi             Nullable(Float32),
    operation_typ   LowCardinality(String),
    _version        DateTime DEFAULT now()
)
ENGINE = ReplacingMergeTree(_version)
PARTITION BY toYear(datum)
ORDER BY (pnr_hash, datum);
```
