---
name: Prefect Flow
description: Hjälper till att bygga Prefect 3-flöden enligt UCR:s orkestreringsmönster med REGISTER_ORDNING, master flow och run_deployment().
category: Orkestrering
tags: [Prefect, ETL, Orkestrering]
version: 1.0.0
author: UCR
---

# Prefect Flow

Används när du bygger eller underhåller ETL-flöden i Prefect 3.

## Arkitektur

UCR använder ett master flow som orkestrerar alla register i sekvens:

```
master_flow
  └── run_deployment("soreg/etl")
  └── run_deployment("swedeheart/etl")
  └── run_deployment("senioralert/etl")
  └── ... (enligt REGISTER_ORDNING)
```

## REGISTER_ORDNING

Ordningen är viktig – vissa register beror på att andra är klara först.
Listan definieras i `ucr_common.prefect.REGISTER_ORDNING`.

## Flödesstruktur per register

```python
from prefect import flow, task
from ucr_common.prefect import ucr_flow

@ucr_flow(register="soreg")   # Hanterar loggning, felhantering, notifieringar
@flow(name="soreg-etl")
def soreg_etl_flow():
    raw = extract_from_mysql()
    transformed = transform(raw)
    load_to_clickhouse(transformed)
```

## Deployment

```python
# deploy.py
from prefect import deploy

deploy(
    soreg_etl_flow,
    name="etl",
    cron="0 2 * * *",   # Kör 02:00 varje natt
    work_pool_name="ucr-pool",
)
```

## Felhantering

- Använd alltid `retries=3, retry_delay_seconds=60` på tasks mot externa system
- Logga alltid radantal in och ut från transformationssteg
- Skicka notifiering till Teams vid fel via `ucr_common.notify.teams_alert()`
