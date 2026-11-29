#!/bin/bash
ORIGEM="736256-0"
SENHA="Senha@123"
CHAVES=("maria_new@email.com" "12345678901")
VALORES=(10 15 20 25 30 50 80 120 150 300 800 1500 3000)
DURACAO=${1:-300}   # segundos (padrão: 5 minutos)

pix() {
  curl -s -o /dev/null -X POST localhost:8080/pix \
    -H "Content-Type: application/json" \
    -d "{\"origem\":\"$ORIGEM\",\"chaveDestino\":\"$1\",\"valor\":$2,\"senha\":\"$3\"}"
}

# desbloqueia contas e zera os erros de senha
liberar() {
  docker exec banco-chiken psql -U myuser -d chickenpix -q \
    -c "UPDATE contas_bancarias SET erros_senha = 0, status = 'ATIVA';" > /dev/null
}

liberar
fim=$((SECONDS + DURACAO))
i=0
while [ $SECONDS -lt $fim ]; do
  i=$((i + 1))
  r=$((RANDOM % 100))
  chave=${CHAVES[$((RANDOM % 2))]}
  valor=${VALORES[$((RANDOM % ${#VALORES[@]}))]}

  if   [ $r -lt 70 ]; then pix "$chave" $valor "$SENHA"            # 70% sucesso
  elif [ $r -lt 80 ]; then pix "chave-inexistente" $valor "$SENHA" # 10% chave inexistente
  elif [ $r -lt 88 ]; then pix "$chave" 0 "$SENHA"                 # 8% valor inválido
  else pix "$chave" $valor "senha-errada"                          # 12% senha errada
  fi

  [ $((i % 5)) -eq 0 ] && liberar   # evita bloqueio permanente da conta
  sleep 0.$((RANDOM % 6 + 2))       # 0,2 a 0,7 s entre chamadas
done
echo "Pronto: $i requisições enviadas."