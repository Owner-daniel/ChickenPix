CREATE TABLE notificacoes (
                              id VARCHAR(36) PRIMARY KEY,
                              transacao_id VARCHAR(36),
                              canal VARCHAR(10) NOT NULL,
                              destino VARCHAR(100) NOT NULL,
                              mensagem VARCHAR(255) NOT NULL,
                              status VARCHAR(20) NOT NULL,
                              tentativas INT NOT NULL DEFAULT 0,
                              erro VARCHAR(255),
                              criada_em TIMESTAMP NOT NULL,
                              ultima_tentativa TIMESTAMP
);