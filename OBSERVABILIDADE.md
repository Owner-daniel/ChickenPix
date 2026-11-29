# Observabilidade do ChickenPix

Guia da observabilidade da API de PIX (Java + Spring Boot): métricas expostas pelo Spring Boot Actuator, coletadas pelo Prometheus e visualizadas em dashboards do Grafana.

## Sumário

1. [Tech stack](#tech-stack)
2. [Arquitetura](#arquitetura)
3. [Como rodar](#como-rodar)
4. [Observabilidade: o que foi implementado](#observabilidade-o-que-foi-implementado)
5. [Métricas disponíveis](#métricas-disponíveis)
6. [Dashboard do Grafana](#dashboard-do-grafana)
7. [Gerando carga para os gráficos](#gerando-carga-para-os-gráficos)
8. [Consultas PromQL úteis](#consultas-promql-úteis)
9. [Problemas comuns](#problemas-comuns)
10. [Estrutura dos arquivos de observabilidade](#estrutura-dos-arquivos-de-observabilidade)
11. [Limitações conhecidas](#limitações-conhecidas)

---

## Tech stack

| Componente | Versão / Detalhe |
|---|---|
| Java | 21 |
| Spring Boot | 4.1.0 |
| Banco de dados | PostgreSQL 17 (migrations com Flyway) |
| Métricas | Spring Boot Actuator + Micrometer (registry Prometheus) |
| Instrumentação do PIX | Spring AOP / AspectJ |
| Coleta | Prometheus (`prom/prometheus`) |
| Visualização | Grafana (`grafana/grafana`) |
| Orquestração | Docker Compose |

## Arquitetura

```
                  scrape a cada 5s
 ┌───────────┐  /actuator/prometheus  ┌────────────┐   consulta PromQL   ┌─────────┐
 │  Backend  │ <──────────────────────│ Prometheus │ <───────────────────│ Grafana │
 │ (Spring)  │                        │   :9090    │                     │  :3000  │
 │   :8080   │                        └────────────┘                     └─────────┘
 └─────┬─────┘
       │ JDBC
 ┌─────▼─────┐
 │ PostgreSQL│
 │   :5433   │
 └───────────┘
```

- O **backend** expõe suas métricas em `/actuator/prometheus`.
- O **Prometheus** busca (faz *scrape*) essas métricas a cada 5 segundos e guarda o histórico.
- O **Grafana** consulta o Prometheus e desenha os gráficos.

## Como rodar

### Pré-requisitos

- Docker e Docker Compose
- (Opcional, para rodar sem Docker) JDK 21 e Maven

### Subindo tudo

```bash
docker compose up -d --build
```

O backend leva cerca de 20 a 30 segundos para ficar pronto. Nesse intervalo o alvo pode aparecer como **DOWN** no Prometheus; ele se corrige sozinho.

### Endereços

| Serviço | URL | Observação |
|---|---|---|
| API | http://localhost:8080 | |
| Métricas (formato Prometheus) | http://localhost:8080/actuator/prometheus | |
| Prometheus | http://localhost:9090 | Status dos alvos em `/targets` |
| Grafana | http://localhost:3000 | Login: `admin` / `admin` |
| PostgreSQL | `localhost:5433` | Banco `chickenpix`, usuário `myuser` |

> **Porta do backend:** no `application.properties` a porta é `8081` (execução local pela IDE). No Docker, o `compose.yaml` define `SERVER_PORT=8080`, então a API fica na 8080 e o Prometheus acessa `backend:8080`.

### Verificando que está funcionando

1. Abra http://localhost:9090/targets. O alvo `chickenpix` deve estar **UP**.
2. Abra http://localhost:8080/actuator/prometheus. Deve listar métricas.
3. No Prometheus (http://localhost:9090), execute a consulta `up`. O resultado deve ser `1`.

### Primeira configuração do Grafana

O Grafana precisa saber onde está o Prometheus. Isso é feito uma única vez:

1. Acesse http://localhost:3000 (admin / admin).
2. **Connections → Data sources → Add data source → Prometheus**.
3. Em **URL**, informe `http://prometheus:9090` (não use `localhost`, porque o Grafana também roda dentro do Docker).
4. Clique em **Save & test**.

Depois, importe o dashboard pronto (veja a seção [Dashboard do Grafana](#dashboard-do-grafana)).

### Parando

```bash
docker compose down        # para os containers e mantém os dados
docker compose down -v     # CUIDADO: apaga também os volumes (banco e dashboards do Grafana)
```

---

## Observabilidade: o que foi implementado

### 1. Dependências (`pom.xml`)

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-aspectj</artifactId>
</dependency>
```

- **Actuator:** faz o Spring medir a própria aplicação (HTTP, JVM, banco, etc.).
- **Micrometer Prometheus:** converte as medidas para o formato do Prometheus.
- **AspectJ:** permite instrumentar o `PixService` sem alterar o código dele.

### 2. Exposição do endpoint (`application.properties`)

```properties
management.endpoints.web.exposure.include=health,prometheus
management.metrics.distribution.percentiles-histogram.http.server.requests=true
```

A segunda linha faz o tempo das requisições HTTP ser guardado em faixas (histograma), o que permite calcular latência p95 e montar heatmaps.

### 3. Configuração do Prometheus (`prometheus.yml`)

```yaml
global:
  scrape_interval: 5s
scrape_configs:
  - job_name: chickenpix
    metrics_path: /actuator/prometheus
    static_configs:
      - targets: ['backend:8080']
```

`backend` é o nome do serviço no `compose.yaml`. Dentro do Docker, os containers se acham pelo nome.

### 4. Serviços no `compose.yaml`

- `prometheus` (porta 9090), com o `prometheus.yml` montado como volume somente leitura.
- `grafana` (porta 3000), com o volume `grafana_data` para **persistir os dashboards**.
- `backend` recebeu `SERVER_PORT=8080` nas variáveis de ambiente.

### 5. Métricas customizadas do PIX (`PixMetricsAspect`)

Uma classe `@Aspect` envolve toda chamada a `PixService.realizarPix(..)`:

- inicia um cronômetro e incrementa o gauge de transações em andamento;
- executa o método original (`pjp.proceed()`), **sem nenhuma alteração no `PixService`**;
- no `finally`, registra o tempo, decrementa o gauge e incrementa o contador com o `status` do resultado;
- em caso de sucesso, registra também o valor do PIX.

O status é definido pela exceção lançada:

| Status | Quando acontece |
|---|---|
| `sucesso` | PIX registrado sem lançar exceção |
| `senha_incorreta` | `SenhaPixIncorretaException` |
| `bloqueada_fraude` | `ContaBloqueadaSuspeitaFraudeException` |
| `valor_invalido` | `ValorPixInvalidoException` |
| `chave_nao_encontrada` | `ChaveNaoEncontradaException` |
| `erro` | Qualquer outra exceção |

O `tipo_chave` é derivado da chave de destino: `email`, `cpf_ou_telefone`, `cnpj`, `aleatoria` ou `desconhecida`.

---

## Métricas disponíveis

### Métricas do PIX (customizadas)

| Métrica | Tipo | Labels | O que mede |
|---|---|---|---|
| `pix_transacoes_total` | Counter | `status`, `tipo_chave` | Quantidade de PIX, por resultado e tipo de chave |
| `pix_valor_total_reais_total` | Counter | `tipo_chave` | Soma em R$ dos PIX registrados com sucesso |
| `pix_duracao_segundos_seconds_*` | Histogram | `le` | Tempo de execução de cada PIX (`_bucket`, `_count`, `_sum`) |
| `pix_valor_transacao_reais_*` | Histogram | `le` | Distribuição dos valores (faixas: 10, 50, 100, 500, 1000, 5000) |
| `pix_transacoes_em_andamento` | Gauge | n/a | PIX sendo processados neste instante |

> Os contadores com labels só aparecem depois da **primeira chamada** correspondente. Antes disso, a métrica não existe.
>
> Os nomes saem com sufixos (`_total`, `_seconds`) porque o Micrometer segue as convenções do Prometheus.

### Métricas automáticas do Spring (exemplos)

| Métrica | O que mede |
|---|---|
| `http_server_requests_seconds_count` / `_bucket` | Requisições HTTP por `uri`, `method` e `status` |
| `jvm_memory_used_bytes` | Memória da JVM (heap e non-heap) |
| `jvm_threads_live_threads` | Threads ativas |
| `process_cpu_usage` | Uso de CPU do processo |
| `hikaricp_connections_active` | Conexões ativas com o banco |

---

## Dashboard do Grafana

### Os dashboards ficam salvos?

Depende de onde foram criados:

- **No Grafana rodando:** ficam no volume `grafana_data`. Sobrevivem a `docker compose down` e a reinícios, mas **são apagados** com `docker compose down -v` ou se o volume for removido.
- **No repositório:** só ficam versionados se forem **exportados em JSON**. Por isso o dashboard está em `grafana/dashboard-chickenpix.json`.

### Exportar (depois de qualquer alteração)

1. Abra o dashboard.
2. **Export → Export as JSON** (marque *Export for sharing externally* se quiser).
3. **Save to file** e substitua `grafana/dashboard-chickenpix.json`.
4. Faça o commit do arquivo.

### Importar (em um ambiente novo)

1. Configure o Data source Prometheus (veja [Primeira configuração do Grafana](#primeira-configuração-do-grafana)).
2. **Dashboards → New → Import**.
3. **Upload dashboard JSON file** e escolha `grafana/dashboard-chickenpix.json`.
4. Selecione o Data source Prometheus e clique em **Import**.

> Se os painéis importados aparecerem vazios, abra um painel → **Edit** e confira se o Data source selecionado é o Prometheus.

### Painéis e consultas

Configuração recomendada: intervalo **Last 15 minutes** e refresh de **5s**. Em cada painel, use o modo **Code** no campo de query.

#### Painel 1: PIX por segundo, por status (Time series)

```promql
sum(rate(pix_transacoes_total[1m])) by (status)
```

- Legend: `{{status}}`
- Graph styles → Stack series: **Normal**
- Só mostra dados enquanto há tráfego recente.

#### Painel 2: Transações por status (Pie chart, tipo Donut)

```promql
sum(increase(pix_transacoes_total[5m])) by (status)
```

- Legend: `{{status}}`, com *Values* **Value** e **Percent**.
- Alternativa para o acumulado desde que o backend subiu (use *Type: Instant*):
  ```promql
  sum(pix_transacoes_total) by (status)
  ```

#### Painel 3: Taxa de sucesso (Gauge)

```promql
sum(increase(pix_transacoes_total{status="sucesso"}[5m])) / sum(increase(pix_transacoes_total[5m])) * 100
```

- Unit: *Percent (0-100)*; Min 0, Max 100.
- Thresholds: base vermelho, **70** amarelo, **90** verde.
- Alternativa para o acumulado (*Type: Instant*):
  ```promql
  sum(pix_transacoes_total{status="sucesso"}) / sum(pix_transacoes_total) * 100
  ```

#### Painel 4: Volume movimentado por tipo de chave (Bar chart)

```promql
sum(pix_valor_total_reais_total) by (tipo_chave)
```

- Query options → Type: **Instant**.
- Legend: `{{tipo_chave}}`; Unit: *Currency → Reais (R$)*.

#### Painéis extras sugeridos

| Painel | Tipo | Consulta |
|---|---|---|
| Latência p95 do PIX | Time series | `histogram_quantile(0.95, sum(rate(pix_duracao_segundos_seconds_bucket[1m])) by (le))` |
| Heatmap de latência | Heatmap (Format: Heatmap) | `sum(increase(pix_duracao_segundos_seconds_bucket[1m])) by (le)` |
| Faixas de valor | Bar gauge | `sum(increase(pix_valor_transacao_reais_bucket[1h])) by (le)` |
| PIX em andamento | Stat | `pix_transacoes_em_andamento` |
| Tentativas suspeitas | Time series | `sum(rate(pix_transacoes_total{status=~"senha_incorreta\|bloqueada_fraude"}[1m])) by (status)` |
| Ticket médio (R$) | Stat | `sum(pix_valor_total_reais_total) / sum(pix_transacoes_total{status="sucesso"})` |
| Requisições HTTP/s por rota | Time series | `sum(rate(http_server_requests_seconds_count[1m])) by (uri)` |
| Latência HTTP p95 | Time series | `histogram_quantile(0.95, sum(rate(http_server_requests_seconds_bucket[1m])) by (le))` |
| Memória heap da JVM | Time series | `jvm_memory_used_bytes{area="heap"}` |
| Erros HTTP (4xx e 5xx) | Time series | `sum(rate(http_server_requests_seconds_count{status=~"4..\|5.."}[1m])) by (uri, status)` |

---

## Gerando carga para os gráficos

As consultas com `rate` e `increase` medem **variação**, então os painéis só ganham vida com tráfego contínuo. O script `scripts/gerar-carga.sh` dispara PIX variados por alguns minutos:

```bash
bash scripts/gerar-carga.sh 300     # 300 segundos (5 minutos); o padrão é 300
```

Distribuição das requisições:

| Resultado | Proporção |
|---|---|
| Sucesso (valores variados, chaves email e CPF) | ~70% |
| Chave inexistente | ~10% |
| Valor inválido | ~8% |
| Senha incorreta | ~12% |

### Pré-requisitos do script

- O backend rodando em `localhost:8080`.
- As chaves Pix usadas pelo script cadastradas (feito uma única vez):

```bash
curl -X POST localhost:8080/chavespix/cadastrar \
  -H "Content-Type: application/json" \
  -d '{"tipo":"email","chave":"maria_new@email.com","numConta":"231416-9"}'

curl -X POST localhost:8080/chavespix/cadastrar \
  -H "Content-Type: application/json" \
  -d '{"tipo":"cpf","chave":"12345678901","numConta":"984504-6"}'
```

### Atenção

> O script desbloqueia contas e zera `erros_senha` executando um `UPDATE` em **todas** as contas do banco (via `docker exec banco-chiken psql ...`). Use **apenas em ambiente local de teste**.

### Fazendo um PIX manualmente

```bash
curl -X POST localhost:8080/pix \
  -H "Content-Type: application/json" \
  -d '{"origem":"736256-0","chaveDestino":"maria_new@email.com","valor":10.00,"senha":"Senha@123"}'
```

Para conferir as métricas geradas:

```bash
curl -s localhost:8080/actuator/prometheus | grep -E "pix_transacoes_total|pix_valor_total"
```

---

## Consultas PromQL úteis

Para explorar direto no Prometheus (http://localhost:9090, aba **Graph**):

```promql
# O alvo está sendo coletado? (1 = sim, 0 = não)
up{job="chickenpix"}

# Total acumulado de PIX por status
sum(pix_transacoes_total) by (status)

# PIX por segundo (média do último minuto)
sum(rate(pix_transacoes_total[1m]))

# Taxa de erro em % (tudo que não é sucesso)
sum(rate(pix_transacoes_total{status!="sucesso"}[5m])) / sum(rate(pix_transacoes_total[5m])) * 100

# Volume financeiro por minuto
sum(rate(pix_valor_total_reais_total[1m])) * 60

# Tempo médio de um PIX (segundos)
rate(pix_duracao_segundos_seconds_sum[1m]) / rate(pix_duracao_segundos_seconds_count[1m])
```

Funções usadas:

- `rate(x[1m])`: quantas vezes por segundo algo aconteceu, na média do último minuto.
- `increase(x[1h])`: quanto o contador cresceu no período.
- `sum(...) by (label)`: soma agrupada por categoria.
- `histogram_quantile(0.95, ...)`: valor abaixo do qual ficam 95% das observações.

---

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Alvo `DOWN` no Prometheus logo após subir | O backend ainda está iniciando (~25 s) | Aguardar; atualizar `/targets` |
| Alvo `DOWN` com `connection refused` | Backend caiu ou porta errada | `docker compose ps` e `docker logs chikenpix_back --tail 40` |
| Alvo `DOWN` com `404` | Endpoint não exposto | Conferir as propriedades `management.*` e rebuildar a imagem |
| Painéis vazios | Sem tráfego recente ou intervalo curto | Rodar o script de carga; usar *Last 15 minutes* |
| `pix_transacoes_total` não aparece | Nenhum PIX foi feito desde que o backend subiu | Fazer ao menos um PIX |
| Painéis do dashboard importado vazios | Data source errado | Editar o painel e selecionar o Prometheus |
| Conta bloqueada por suspeita de fraude | 3 erros de senha seguidos | `UPDATE contas_bancarias SET erros_senha = 0, status = 'ATIVA' WHERE numero_conta = '736256-0';` |
| `docker compose up --build` falha no build | Testes não compilam (veja Limitações) | Usar o `Dockerfile` do projeto, que ignora a compilação dos testes |

Para acessar o banco:

```bash
docker exec -it banco-chiken psql -U myuser -d chickenpix
```

---

## Estrutura dos arquivos de observabilidade

```
.
├── compose.yaml                  # backend, postgres, prometheus e grafana
├── prometheus.yml                # configuração de coleta
├── grafana/
│   └── dashboard-chickenpix.json # dashboard exportado (importar no Grafana)
├── scripts/
│   └── gerar-carga.sh            # gera tráfego de PIX para os gráficos
├── pom.xml                       # dependências (actuator, micrometer, aspectj)
└── src/main/
    ├── resources/application.properties
    └── java/.../service/PixMetricsAspect.java   # métricas customizadas do PIX
```

---

## Limitações conhecidas

1. **`sucesso` significa "PIX registrado sem erro".** O `PixService.realizarPix` apenas cria e registra a transação; não valida saldo nessa etapa. Um PIX de valor maior que o saldo ainda conta como `sucesso`. Para medir a conclusão efetiva, seria preciso instrumentar também `Banco.concluirTransacao`.
2. **Dados do Prometheus não persistem.** O serviço `prometheus` não tem volume: se o container for recriado, o histórico de métricas é perdido (os dashboards do Grafana continuam, pois usam o volume `grafana_data`).
3. **Testes e Dockerfile.** O `PixServiceTest` não compila porque `Banco.addUsuario` é `private`. O `Dockerfile` usa `-Dmaven.test.skip=true` para contornar isso no build da imagem. A correção definitiva é ajustar o teste ou a visibilidade do método.
4. **Credenciais de teste.** As contas de exemplo usam senha em texto puro (`Senha@123`) e o Grafana usa o login padrão `admin/admin`. Adequado apenas para ambiente local.
5. **Scripts só para ambiente local.** O `gerar-carga.sh` altera dados do banco diretamente.