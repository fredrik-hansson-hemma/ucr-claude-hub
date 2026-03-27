---
name: Dash Dashboard
description: Mönster för UCR:s Dash-arkitektur med delat ucr-common-bibliotek, LDAP-autentisering och ClickHouse som datakälla.
category: Frontend
tags: [Dash, Python, Visualisering]
version: 1.0.0
author: UCR
---

# Dash Dashboard

Används när du bygger eller underhåller Dash-dashboards för kvalitetsregister.

## Arkitektur

Varje register har en egen Dash-app som körs i Docker. Shared bibliotek via `ucr-common`.

```
register-repo/
  dashboard/
    app.py          Dash-applikationen
    layout.py       Layout-komponenter
    callbacks.py    Callbacks och datahämtning
    Dockerfile
  docker-compose.yml
```

## Uppstart

```python
# app.py
from ucr_common.dash import create_ucr_app
from ucr_common.auth import ldap_auth

app = create_ucr_app(
    title="SOREG Dashboard",
    register="soreg",
    auth=ldap_auth,        # Återanvänder ClickHouse LDAP-config
)
```

## Datahämtning

Hämta alltid data från ClickHouse via `ucr_common.clickhouse`:

```python
from ucr_common.clickhouse import query

def get_bmi_data(year: int) -> pd.DataFrame:
    return query("""
        SELECT datum, avg(bmi) as snitt_bmi
        FROM soreg.bmi_data
        WHERE toYear(datum) = {year}
        GROUP BY datum
        ORDER BY datum
    """, params={"year": year})
```

## Dataskydd (suppressionslogik)

UCR tillämpar primär och komplementär suppressionslogik:
- Primär: Dölj celler med N < 5 (eller N < 10 för känsliga variabler)
- Komplementär: Dölj den näst minsta cellen i en rad om primär suppression avslöjar den

Använd alltid `ucr_common.suppression.apply()` på tabelldata före visning.

## Docker

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY dashboard/ .
CMD ["gunicorn", "app:server", "-b", "0.0.0.0:8050"]
```
