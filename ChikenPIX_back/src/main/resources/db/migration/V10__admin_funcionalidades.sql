ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS perfil VARCHAR(20) NOT NULL DEFAULT 'CLIENTE';

CREATE TABLE IF NOT EXISTS atividades (
    id VARCHAR(36) PRIMARY KEY,
    usuario_id VARCHAR(36) NOT NULL REFERENCES usuarios(id),
    tipo VARCHAR(30) NOT NULL,
    descricao VARCHAR(255),
    data_hora TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS contestacoes_pix (
    id VARCHAR(36) PRIMARY KEY,
    transacao_id VARCHAR(20) NOT NULL REFERENCES transacoes(id),
    usuario_id VARCHAR(36) NOT NULL REFERENCES usuarios(id),
    motivo VARCHAR(500),
    status VARCHAR(20) NOT NULL,
    data_pedido TIMESTAMP NOT NULL
);