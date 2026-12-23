# Pinned versions

| Item | Version |
|---|---|
| OS | Ubuntu 24.04.1 LTS on WSL2 (kernel 5.15.167.4) |
| Python | 3.12 |
| GPU | NVIDIA GeForce RTX 2050, 4096 MiB |
| NVIDIA driver | 620.73.02 (CUDA 13.5 reported by nvidia-smi) |
| vLLM | 0.34.0 |
| torch | 2.14.0+cu130 |
| Model | Qwen/Qwen2.5-0.5B-Instruct |
| Model revision | TBD |
| vLLM flags | --max-model-len 2048 --gpu-memory-utilization 0.80 |
| FastAPI | 0.165.0 |
| uvicorn | 0.54.0 |
| httpx | 0.28.1 |
| pydantic | 2.14.4 |
| pytest | 9.2.0 |
| Base images & cluster tools | TBD |

## `control-plane/requirements.lock.txt`

```
alembic==1.20.1
annotated-doc==0.0.7
annotated-types==0.8.0
anyio==4.16.0
certifi==2026.10.23
click==8.5.1
fastapi==0.165.0
h11==0.16.0
httpcore==1.0.9
httpx==0.28.1
idna==3.20
iniconfig==2.3.1
Mako==1.4.3
MarkupSafe==3.0.4
opentelemetry-api==1.45.2
packaging==26.3
pluggy==1.7.0
prometheus_client==0.26.0
psycopg==3.3.9
psycopg-binary==3.3.9
pydantic==2.14.4
pydantic_core==2.50.5
Pygments==2.21.0
pytest==9.2.0
SQLAlchemy==2.1.9
starlette==1.10.0
typing-inspection==0.4.5
typing_extensions==4.16.0
uvicorn==0.54.0
websockets==17.4
```

## `worker-agent/requirements.lock.txt`

```
anyio==4.16.0
certifi==2026.11.20
h11==0.16.0
httpcore==1.0.9
httpx==0.28.1
idna==3.20
typing_extensions==4.16.0
websockets==17.4
```

## `load-testing/requirements.lock.txt`

```
bidict==0.24.1
blinker==1.9.0
brotli==1.2.1
certifi==2026.11.20
charset-normalizer==3.5.2
click==8.5.1
ConfigArgParse==1.10.2
Flask==3.1.3
flask-cors==6.0.5
Flask-Login==0.6.3
gevent==26.9.0
geventhttpclient==2.6.2
greenlet==3.5.6
h11==0.16.0
idna==3.20
iniconfig==2.3.1
itsdangerous==2.2.0
Jinja2==3.1.6
locust==2.47.0
MarkupSafe==3.0.4
msgpack==1.2.4
packaging==26.3
pluggy==1.7.0
psutil==7.2.2
Pygments==2.21.0
pytest==9.2.0
python-engineio==4.15.1
python-socketio==5.18.1
pyzmq==27.3.0
requests==2.34.2
simple-websocket==1.1.0
urllib3==2.8.0
websocket-client==1.9.2
Werkzeug==3.1.9
wsproto==1.3.2
zope.event==6.2
zope.interface==8.7
```

## `frontend/package.json`

| Package | Version | Kind |
|---|---|---|
| `next` | `16.4.6` | dependency |
| `react` | `19.3.0` | dependency |
| `react-dom` | `19.3.0` | dependency |
| `@tailwindcss/turbopack` | `4.3.3` | devDependency |
| `@types/node` | `20` | devDependency |
| `@types/react` | `19` | devDependency |
| `@types/react-dom` | `19` | devDependency |
| `eslint` | `9` | devDependency |
| `eslint-config-next` | `16.4.6` | devDependency |
| `tailwindcss` | `4.3.3` | devDependency |
| `typescript` | `5` | devDependency |

## Baseline (single request, no load)

| Measurement | Value |
|---|---|
| GPU memory used with model loaded | TBD |
| 64-token completion, direct to vLLM | TBD |
| 64-token completion, through gateway | TBD |
PROMETHEUS_IMAGE=prom/prometheus@sha256:a6f2ddb4d32d78318cb4b13444db5bc15121785be19b74599ae1067a9a20761c
GRAFANA_IMAGE=grafana/grafana@sha256:5733544633c2af3000acf7cb689848aaa9a87f8562d15e3f27b3f0f1341263a7