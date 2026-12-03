-- Migration compatível com Flyway para o módulo de avaliações de produtos
-- Requer PostgreSQL (alinhado ao schema JPA DefaultEntity do projeto)

CREATE TABLE IF NOT EXISTS avaliacoes (
    id                  BIGSERIAL PRIMARY KEY,
    jogo_id             BIGINT       NOT NULL,
    usuario_id          BIGINT       NOT NULL,
    pedido_id           BIGINT       NOT NULL,
    nota                INTEGER      NOT NULL,
    titulo              VARCHAR(120),
    comentario          VARCHAR(2000),
    compra_verificada   BOOLEAN      NOT NULL DEFAULT TRUE,
    data_cadastro       TIMESTAMP    NOT NULL DEFAULT NOW(),
    data_atualizacao    TIMESTAMP    NOT NULL DEFAULT NOW(),
    acessivel_frontend  BOOLEAN      NOT NULL DEFAULT TRUE,
    data_exclusao       TIMESTAMP,

    CONSTRAINT ck_avaliacao_nota         CHECK (nota >= 1 AND nota <= 5),
    CONSTRAINT uk_avaliacao_usuario_jogo UNIQUE (usuario_id, jogo_id),
    CONSTRAINT fk_avaliacao_jogo         FOREIGN KEY (jogo_id)    REFERENCES jogo_xadrez (id),
    CONSTRAINT fk_avaliacao_usuario      FOREIGN KEY (usuario_id) REFERENCES usuario (id),
    CONSTRAINT fk_avaliacao_pedido       FOREIGN KEY (pedido_id)  REFERENCES pedido (id)
);

CREATE INDEX IF NOT EXISTS idx_avaliacao_jogo_ativa_data
    ON avaliacoes (jogo_id, acessivel_frontend, data_cadastro DESC);

CREATE INDEX IF NOT EXISTS idx_avaliacao_jogo_nota
    ON avaliacoes (jogo_id, nota);

CREATE INDEX IF NOT EXISTS idx_avaliacao_usuario
    ON avaliacoes (usuario_id);

CREATE INDEX IF NOT EXISTS idx_avaliacao_pedido
    ON avaliacoes (pedido_id);

CREATE TABLE IF NOT EXISTS avaliacao_imagens (
    id                  BIGSERIAL PRIMARY KEY,
    avaliacao_id        BIGINT       NOT NULL,
    image_key           VARCHAR(255) NOT NULL,
    content_type        VARCHAR(50)  NOT NULL,
    tamanho_bytes       BIGINT       NOT NULL,
    ordem               INTEGER      NOT NULL DEFAULT 0,
    data_cadastro       TIMESTAMP    NOT NULL DEFAULT NOW(),
    data_atualizacao    TIMESTAMP    NOT NULL DEFAULT NOW(),
    acessivel_frontend  BOOLEAN      NOT NULL DEFAULT TRUE,
    data_exclusao       TIMESTAMP,

    CONSTRAINT uk_avaliacao_imagem_key       UNIQUE (image_key),
    CONSTRAINT fk_avaliacao_imagem_avaliacao FOREIGN KEY (avaliacao_id) REFERENCES avaliacoes (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_avaliacao_imagem_avaliacao
    ON avaliacao_imagens (avaliacao_id, ordem);
