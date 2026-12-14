-- Fabricantes
insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Xadrez Sports', '4785983579437', '63 9999-1121', '2026-04-09 08:00:00');
insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Xadrez Brasil', '1234567890123', '61 3333-4444', '2026-04-09 08:05:00');
insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Chess Master', '9876543210987', '11 2222-5555', '2026-04-09 08:06:00');
insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Royal Chess', '5555666677778', '21 9888-7777', '2026-04-09 08:07:00');
insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Estratégia Jogos', '1111222233334', '31 8765-4321', '2026-04-09 08:08:00');

-- Materiais
insert into material (nome, data_cadastro) values ('madeira', '2026-04-09 08:10:00');
insert into material (nome, data_cadastro) values ('vidro', '2026-04-09 08:10:00');
insert into material (nome, data_cadastro) values ('mármore', '2026-04-09 08:10:00');

-- Tabuleiros
insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('8x8', 50.00, 1, 1, '2026-04-09 08:20:00');
insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('10x10', 75.00, 2, 2, '2026-04-09 08:20:00');
insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('8x8 premium', 120.00, 3, 3, '2026-04-09 08:20:00');

-- Peças: 6 tipos × 2 cores × 3 materiais = 36 peças
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 1, 1, 3.5, 5.0, '2026-04-09 08:30:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 1, 2, 3.5, 5.0, '2026-04-09 08:30:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 1, 3, 3.5, 5.0, '2026-04-09 08:30:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 1, 1, 3.5, 5.0, '2026-04-09 08:30:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 1, 2, 3.5, 5.0, '2026-04-09 08:30:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 1, 3, 3.5, 5.0, '2026-04-09 08:30:00');

insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 2, 1, 3.5, 7.0, '2026-04-09 08:31:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 2, 2, 3.5, 7.0, '2026-04-09 08:31:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 2, 3, 3.5, 7.0, '2026-04-09 08:31:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 2, 1, 3.5, 7.0, '2026-04-09 08:31:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 2, 2, 3.5, 7.0, '2026-04-09 08:31:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 2, 3, 3.5, 7.0, '2026-04-09 08:31:00');

insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 3, 1, 3.5, 6.0, '2026-04-09 08:32:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 3, 2, 3.5, 6.0, '2026-04-09 08:32:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 3, 3, 3.5, 6.0, '2026-04-09 08:32:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 3, 1, 3.5, 6.0, '2026-04-09 08:32:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 3, 2, 3.5, 6.0, '2026-04-09 08:32:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 3, 3, 3.5, 6.0, '2026-04-09 08:32:00');

insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 4, 1, 3.5, 6.5, '2026-04-09 08:33:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 4, 2, 3.5, 6.5, '2026-04-09 08:33:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 4, 3, 3.5, 6.5, '2026-04-09 08:33:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 4, 1, 3.5, 6.5, '2026-04-09 08:33:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 4, 2, 3.5, 6.5, '2026-04-09 08:33:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 4, 3, 3.5, 6.5, '2026-04-09 08:33:00');

insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 5, 1, 3.5, 6.0, '2026-04-09 08:34:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 5, 2, 3.5, 6.0, '2026-04-09 08:34:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 5, 3, 3.5, 6.0, '2026-04-09 08:34:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 5, 1, 3.5, 6.0, '2026-04-09 08:34:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 5, 2, 3.5, 6.0, '2026-04-09 08:34:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 5, 3, 3.5, 6.0, '2026-04-09 08:34:00');

insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 6, 1, 3.5, 4.0, '2026-04-09 08:35:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 6, 2, 3.5, 4.0, '2026-04-09 08:35:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 6, 3, 3.5, 4.0, '2026-04-09 08:35:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 6, 1, 3.5, 4.0, '2026-04-09 08:35:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 6, 2, 3.5, 4.0, '2026-04-09 08:35:00');
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 6, 3, 3.5, 4.0, '2026-04-09 08:35:00');

-- Kits de peças
insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (80.00, 1, '2026-04-09 08:40:00');
insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (90.00, 2, '2026-04-09 08:41:00');

-- Itens dos kits
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 1, 1, '2026-04-09 08:42:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 4, 1, '2026-04-09 08:42:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 7, 2, '2026-04-09 08:42:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 13, 2, '2026-04-09 08:42:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 19, 2, '2026-04-09 08:42:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 31, 8, '2026-04-09 08:42:00');

insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 2, 1, '2026-04-09 08:43:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 5, 1, '2026-04-09 08:43:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 8, 2, '2026-04-09 08:43:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 14, 2, '2026-04-09 08:43:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 20, 2, '2026-04-09 08:43:00');
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 32, 8, '2026-04-09 08:43:00');


-- RELÓGIO 1 (Digital)
insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
values (1, 'R2D2', '10x8x3', 80.00, 1, '2026-04-09 08:50:00');

insert into relogio_digital (id, incremento, display_duplo, tem_buzzer)
values (1, 1, true, true);

insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
values (1, 'SIMPLES');


-- RELÓGIO 2 (Digital)
insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
values (2, 'R2D3', '12x9x4', 85.00, 2, '2026-04-09 08:51:00');

insert into relogio_digital (id, incremento, display_duplo, tem_buzzer)
values (2, 2, true, false);

insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
values (2, 'DELAY');

insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
values (2, 'FISCHER');
-- Relógios Analógicos

-- RELÓGIO 3 (Analógico)
insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
values (3, 'R2D4', '8x8x2', 60.00, 3, '2026-04-09 08:52:00');

insert into relogio_analogico (id, tem_bandeira, necessita_pilha, mecanismo)
values (3, true, false, 1); -- CORDA


-- RELÓGIO 4 (Analógico)
insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
values (4, 'R2D5', '7x7x1.5', 70.00, 4, '2026-04-09 08:53:00');

insert into relogio_analogico (id, tem_bandeira, necessita_pilha, mecanismo)
values (4, true, true, 2); -- QUARTZ

-- Jogos xadrez (custoProducao calculado manualmente: kitPeca + tabuleiro + relogio)
insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro) 
values ('Jogo Clássico Madeira', 449.90, 'Jogo completo com kit clássico e tabuleiro de madeira', 12, 1, 1, 1, 210.00, '2026-04-09 09:00:00');

insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro) 
values ('Jogo Premium Mármore', 899.90, 'Jogo completo premium para coleção e torneio', 4, 2, 3, 3, 270.00, '2026-04-09 09:01:00');

insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, custo_producao, data_cadastro) 
values ('Jogo Básico', 299.90, 'Jogo simples sem relógio incluso', 20, 1, 2, 155.00, '2026-04-09 09:02:00');

-- Cupons de desconto (um de cada tipo)
insert into cupom_desconto (tipo, codigo, data_validade, ativo, uso_maximo, usos_realizados, por_usuario, valor, data_cadastro)
	values ('FIXO', 'CUPOM_FIXO_10', '2026-12-31', true, 100, 0, false, 10.0, '2026-05-01 10:00:00');

insert into cupom_desconto (tipo, codigo, data_validade, ativo, uso_maximo, usos_realizados, por_usuario, valor, data_cadastro)
	values ('PERCENTUAL', 'CUPOM_PERCENT_15', '2026-12-31', true, 50, 0, true, 15.0, '2026-05-01 10:05:00');

insert into cupom_desconto (tipo, codigo, data_validade, ativo, uso_maximo, usos_realizados, por_usuario, valor, data_cadastro)
	values ('FRETEGRATIS', 'CUPOM_FRETE', '2026-12-31', true, null, 0, false, 0.0, '2026-05-01 10:10:00');

-- Ajusta sequência do id para relogio após inserts explícitos
SELECT setval(pg_get_serial_sequence('relogio','id'), COALESCE((SELECT MAX(id) FROM relogio), 1));

-- ==========================================================
-- 1. FABRICANTES (+30 inserts: IDs gerados 6 a 35)
-- ==========================================================
insert into fabricante (nome, cnpj, telefone, data_cadastro) values
('Torre Forte Artigos', '1000000000001', '11 9100-0001', '2026-04-10 09:00:00'),
('Bispo & Cavalo Jogos', '1000000000002', '11 9100-0002', '2026-04-10 09:01:00'),
('Xeque-Mate Artesanal', '1000000000003', '21 9100-0003', '2026-04-10 09:02:00'),
('Peão de Ouro', '1000000000004', '31 9100-0004', '2026-04-10 09:03:00'),
('Rei dos Tabuleiros', '1000000000005', '41 9100-0005', '2026-04-10 09:04:00'),
('Rainha Branca Manufatura', '1000000000006', '51 9100-0006', '2026-04-10 09:05:00'),
('Abertura Inglesa Sports', '1000000000007', '61 9100-0007', '2026-04-10 09:06:00'),
('Defesa Siciliana Jogos', '1000000000008', '71 9100-0008', '2026-04-10 09:07:00'),
('Gambito da Dama Tabuleiros', '1000000000009', '81 9100-0009', '2026-04-10 09:08:00'),
('Roque Maior Chess', '1000000000010', '85 9100-0010', '2026-04-10 09:09:00'),
('Roque Menor Artigos', '1000000000011', '91 9100-0011', '2026-04-10 09:10:00'),
('Casa Branca Produtos', '1000000000012', '98 9100-0012', '2026-04-10 09:11:00'),
('Casa Negra Marcenaria', '1000000000013', '19 9100-0013', '2026-04-10 09:12:00'),
('En Passant Peças', '1000000000014', '12 9100-0014', '2026-04-10 09:13:00'),
('Fianchetto Artes', '1000000000015', '13 9100-0015', '2026-04-10 09:14:00'),
('Zugzwang Utensílios', '1000000000016', '14 9100-0016', '2026-04-10 09:15:00'),
('Tempo & Espaço Games', '1000000000017', '15 9100-0017', '2026-04-10 09:16:00'),
('Centro de Tabuleiro', '1000000000018', '16 9100-0018', '2026-04-10 09:17:00'),
('Ala do Rei Jogos', '1000000000019', '17 9100-0019', '2026-04-10 09:18:00'),
('Ala da Dama Artigos', '1000000000020', '18 9100-0020', '2026-04-10 09:19:00'),
('Grande Mestre Oficina', '1000000000021', '22 9100-0021', '2026-04-10 09:20:00'),
('Mestre FIDE Criações', '1000000000022', '24 9100-0022', '2026-04-10 09:21:00'),
('Mestre Nacional Jogos', '1000000000023', '27 9100-0023', '2026-04-10 09:22:00'),
('Candidatos Sports', '1000000000024', '28 9100-0024', '2026-04-10 09:23:00'),
('Interzonal Chess Co.', '1000000000025', '32 9100-0025', '2026-04-10 09:24:00'),
('Elo Rating Produtos', '1000000000026', '33 9100-0026', '2026-04-10 09:25:00'),
('Clube de Xadrez Central', '1000000000027', '34 9100-0027', '2026-04-10 09:26:00'),
('Liga Paulista de Tabuleiro', '1000000000028', '35 9100-0028', '2026-04-10 09:27:00'),
('Federação Brasileira Chess', '1000000000029', '37 9100-0029', '2026-04-10 09:28:00'),
('Arena Xadrez Brasil', '1000000000030', '38 9100-0030', '2026-04-10 09:29:00');

-- ==========================================================
-- 2. MATERIAIS (+30 inserts: IDs gerados 4 a 33)
-- ==========================================================
insert into material (nome, data_cadastro) values
('acrílico', '2026-04-10 09:30:00'),
('resina epóxi', '2026-04-10 09:30:01'),
('metal escovado', '2026-04-10 09:30:02'),
('alumínio anodizado', '2026-04-10 09:30:03'),
('bronze fundido', '2026-04-10 09:30:04'),
('latão polido', '2026-04-10 09:30:05'),
('cerâmica esmaltada', '2026-04-10 09:30:06'),
('porcelana fina', '2026-04-10 09:30:07'),
('pedra-sabão', '2026-04-10 09:30:08'),
('granito negro', '2026-04-10 09:30:09'),
('quartzo rosa', '2026-04-10 09:30:10'),
('madeira de ébano', '2026-04-10 09:30:11'),
('madeira de jacarandá', '2026-04-10 09:30:12'),
('madeira de carvalho', '2026-04-10 09:30:13'),
('madeira de nogueira', '2026-04-10 09:30:14'),
('madeira de cerejeira', '2026-04-10 09:30:15'),
('madeira de pinho tratado', '2026-04-10 09:30:16'),
('bambu prensado', '2026-04-10 09:30:17'),
('plástico ABS injetado', '2026-04-10 09:30:18'),
('policarbonato reforçado', '2026-04-10 09:30:19'),
('silicone flexível', '2026-04-10 09:30:20'),
('vinil dobrável', '2026-04-10 09:30:21'),
('couro legítimo', '2026-04-10 09:30:22'),
('fibra de carbono', '2026-04-10 09:30:23'),
('ardósia polida', '2026-04-10 09:30:24'),
('cristal translúcido', '2026-04-10 09:30:25'),
('âmbar sintético', '2026-04-10 09:30:26'),
('cobre natural', '2026-04-10 09:30:27'),
('ferro fundido rústico', '2026-04-10 09:30:28'),
('mármore travertino', '2026-04-10 09:30:29');

-- ==========================================================
-- 3. TABULEIROS (+30 inserts: IDs gerados 4 a 33)
-- ==========================================================
insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values
('8x8 compacto', 45.00, 1, 1, '2026-04-10 10:00:00'),
('8x8 torneio oficial', 85.00, 2, 2, '2026-04-10 10:01:00'),
('8x8 luxo entalhado', 160.00, 3, 3, '2026-04-10 10:02:00'),
('8x8 dobrável vinil', 30.00, 4, 4, '2026-04-10 10:03:00'),
('10x10 internacional', 95.00, 5, 5, '2026-04-10 10:04:00'),
('8x8 acrílico fosco', 70.00, 6, 6, '2026-04-10 10:05:00'),
('8x8 resina perolada', 110.00, 7, 7, '2026-04-10 10:06:00'),
('8x8 metal polido', 140.00, 8, 8, '2026-04-10 10:07:00'),
('8x8 alumínio leve', 65.00, 9, 9, '2026-04-10 10:08:00'),
('8x8 bronze decorativo', 210.00, 10, 10, '2026-04-10 10:09:00'),
('8x8 cerâmica artesanal', 115.00, 11, 11, '2026-04-10 10:10:00'),
('8x8 pedra-sabão clássica', 130.00, 12, 12, '2026-04-10 10:11:00'),
('8x8 granito polido', 180.00, 13, 13, '2026-04-10 10:12:00'),
('8x8 jacarandá maciço', 250.00, 14, 14, '2026-04-10 10:13:00'),
('8x8 carvalho escuro', 135.00, 15, 15, '2026-04-10 10:14:00'),
('8x8 nogueira nobre', 175.00, 16, 16, '2026-04-10 10:15:00'),
('8x8 pinho econômico', 40.00, 17, 17, '2026-04-10 10:16:00'),
('8x8 bambu ecológico', 55.00, 18, 18, '2026-04-10 10:17:00'),
('8x8 plástico escolar', 25.00, 19, 19, '2026-04-10 10:18:00'),
('8x8 silicone de viagem', 35.00, 20, 20, '2026-04-10 10:19:00'),
('8x8 enrolável em couro', 125.00, 21, 21, '2026-04-10 10:20:00'),
('8x8 fibra de carbono tech', 290.00, 22, 22, '2026-04-10 10:21:00'),
('8x8 ardósia cinza', 145.00, 23, 23, '2026-04-10 10:22:00'),
('8x8 cristal lapidado', 320.00, 24, 24, '2026-04-10 10:23:00'),
('8x8 âmbar translúcido', 230.00, 25, 25, '2026-04-10 10:24:00'),
('8x8 ferro rústico', 150.00, 26, 26, '2026-04-10 10:25:00'),
('8x8 mármore travertino', 195.00, 27, 27, '2026-04-10 10:26:00'),
('8x8 cerejeira polida', 165.00, 28, 28, '2026-04-10 10:27:00'),
('8x8 policarbonato ultra', 80.00, 29, 29, '2026-04-10 10:28:00'),
('8x8 cobre escovado', 220.00, 30, 30, '2026-04-10 10:29:00');

-- ==========================================================
-- 4. PEÇAS (+30 inserts: IDs gerados 37 a 66)
-- Tipos 1 a 6 com materiais 4 e 5 (acrílico e resina)
-- ==========================================================
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values
-- Material 4: Peões, Torres, Cavalos, Bispos, Damas, Reis
(1, 1, 4, 3.2, 4.8, '2026-04-10 10:40:00'),
(2, 1, 4, 3.2, 4.8, '2026-04-10 10:40:01'),
(1, 2, 4, 3.2, 6.8, '2026-04-10 10:40:02'),
(2, 2, 4, 3.2, 6.8, '2026-04-10 10:40:03'),
(1, 3, 4, 3.2, 5.8, '2026-04-10 10:40:04'),
(2, 3, 4, 3.2, 5.8, '2026-04-10 10:40:05'),
(1, 4, 4, 3.2, 6.2, '2026-04-10 10:40:06'),
(2, 4, 4, 3.2, 6.2, '2026-04-10 10:40:07'),
(1, 5, 4, 3.2, 5.8, '2026-04-10 10:40:08'),
(2, 5, 4, 3.2, 5.8, '2026-04-10 10:40:09'),
(1, 6, 4, 3.0, 3.8, '2026-04-10 10:40:10'),
(2, 6, 4, 3.0, 3.8, '2026-04-10 10:40:11'),
-- Material 5: Peões, Torres, Cavalos, Bispos, Damas, Reis
(1, 1, 5, 3.6, 5.2, '2026-04-10 10:40:12'),
(2, 1, 5, 3.6, 5.2, '2026-04-10 10:40:13'),
(1, 2, 5, 3.6, 7.2, '2026-04-10 10:40:14'),
(2, 2, 5, 3.6, 7.2, '2026-04-10 10:40:15'),
(1, 3, 5, 3.6, 6.2, '2026-04-10 10:40:16'),
(2, 3, 5, 3.6, 6.2, '2026-04-10 10:40:17'),
(1, 4, 5, 3.6, 6.8, '2026-04-10 10:40:18'),
(2, 4, 5, 3.6, 6.8, '2026-04-10 10:40:19'),
(1, 5, 5, 3.6, 6.2, '2026-04-10 10:40:20'),
(2, 5, 5, 3.6, 6.2, '2026-04-10 10:40:21'),
(1, 6, 5, 3.2, 4.2, '2026-04-10 10:40:22'),
(2, 6, 5, 3.2, 4.2, '2026-04-10 10:40:23'),
-- Material 6: Seleção complementar
(1, 1, 6, 3.8, 5.5, '2026-04-10 10:40:24'),
(2, 1, 6, 3.8, 5.5, '2026-04-10 10:40:25'),
(1, 2, 6, 3.8, 7.5, '2026-04-10 10:40:26'),
(2, 2, 6, 3.8, 7.5, '2026-04-10 10:40:27'),
(1, 3, 6, 3.8, 6.5, '2026-04-10 10:40:28'),
(2, 3, 6, 3.8, 6.5, '2026-04-10 10:40:29');

-- ==========================================================
-- 5. KITS DE PEÇAS (+30 inserts: IDs gerados 3 a 32)
-- ==========================================================
insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values
(60.00, 1, '2026-04-10 11:00:00'),
(65.00, 2, '2026-04-10 11:01:00'),
(70.00, 3, '2026-04-10 11:02:00'),
(75.00, 4, '2026-04-10 11:03:00'),
(80.00, 5, '2026-04-10 11:04:00'),
(85.00, 6, '2026-04-10 11:05:00'),
(90.00, 7, '2026-04-10 11:06:00'),
(95.00, 8, '2026-04-10 11:07:00'),
(100.00, 9, '2026-04-10 11:08:00'),
(105.00, 10, '2026-04-10 11:09:00'),
(110.00, 11, '2026-04-10 11:10:00'),
(115.00, 12, '2026-04-10 11:11:00'),
(120.00, 13, '2026-04-10 11:12:00'),
(125.00, 14, '2026-04-10 11:13:00'),
(130.00, 15, '2026-04-10 11:14:00'),
(135.00, 16, '2026-04-10 11:15:00'),
(140.00, 17, '2026-04-10 11:16:00'),
(145.00, 18, '2026-04-10 11:17:00'),
(150.00, 19, '2026-04-10 11:18:00'),
(155.00, 20, '2026-04-10 11:19:00'),
(160.00, 21, '2026-04-10 11:20:00'),
(165.00, 22, '2026-04-10 11:21:00'),
(170.00, 23, '2026-04-10 11:22:00'),
(175.00, 24, '2026-04-10 11:23:00'),
(180.00, 25, '2026-04-10 11:24:00'),
(185.00, 26, '2026-04-10 11:25:00'),
(190.00, 27, '2026-04-10 11:26:00'),
(195.00, 28, '2026-04-10 11:27:00'),
(200.00, 29, '2026-04-10 11:28:00'),
(205.00, 30, '2026-04-10 11:29:00');

-- ==========================================================
-- 6. ITENS DOS KITS (+30 inserts vinculando kits criados e peças existentes)
-- ==========================================================
insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values
(3, 3, 1, '2026-04-10 11:35:00'),
(3, 6, 1, '2026-04-10 11:35:01'),
(3, 9, 2, '2026-04-10 11:35:02'),
(3, 15, 2, '2026-04-10 11:35:03'),
(3, 21, 2, '2026-04-10 11:35:04'),
(3, 33, 8, '2026-04-10 11:35:05'),
(4, 37, 1, '2026-04-10 11:35:06'),
(4, 38, 1, '2026-04-10 11:35:07'),
(4, 39, 2, '2026-04-10 11:35:08'),
(4, 40, 2, '2026-04-10 11:35:09'),
(4, 41, 2, '2026-04-10 11:35:10'),
(4, 47, 8, '2026-04-10 11:35:11'),
(5, 49, 1, '2026-04-10 11:35:12'),
(5, 50, 1, '2026-04-10 11:35:13'),
(5, 51, 2, '2026-04-10 11:35:14'),
(5, 52, 2, '2026-04-10 11:35:15'),
(5, 53, 2, '2026-04-10 11:35:16'),
(5, 59, 8, '2026-04-10 11:35:17'),
(6, 1, 2, '2026-04-10 11:35:18'),
(7, 2, 2, '2026-04-10 11:35:19'),
(8, 3, 2, '2026-04-10 11:35:20'),
(9, 4, 2, '2026-04-10 11:35:21'),
(10, 5, 2, '2026-04-10 11:35:22'),
(11, 7, 2, '2026-04-10 11:35:23'),
(12, 8, 2, '2026-04-10 11:35:24'),
(13, 9, 2, '2026-04-10 11:35:25'),
(14, 10, 2, '2026-04-10 11:35:26'),
(15, 11, 2, '2026-04-10 11:35:27'),
(16, 12, 2, '2026-04-10 11:35:28'),
(17, 13, 2, '2026-04-10 11:35:29');

-- ==========================================================
-- 7. RELÓGIOS (+30 inserts: IDs 5 a 34)
-- ==========================================================
-- IDs 5 a 20: Digitais
insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro) values
(5, 'D-PRO 100', '11x8x3', 82.00, 5, '2026-04-10 12:00:00'),
(6, 'D-PRO 200', '11x8x3', 84.00, 6, '2026-04-10 12:01:00'),
(7, 'D-PRO 300', '11x8x3', 86.00, 7, '2026-04-10 12:02:00'),
(8, 'D-PRO 400', '12x8x3', 88.00, 8, '2026-04-10 12:03:00'),
(9, 'D-PRO 500', '12x8x3', 90.00, 9, '2026-04-10 12:04:00'),
(10, 'D-TOURNEY 1', '13x9x4', 92.00, 10, '2026-04-10 12:05:00'),
(11, 'D-TOURNEY 2', '13x9x4', 94.00, 11, '2026-04-10 12:06:00'),
(12, 'D-TOURNEY 3', '13x9x4', 96.00, 12, '2026-04-10 12:07:00'),
(13, 'D-TOURNEY 4', '13x9x4', 98.00, 13, '2026-04-10 12:08:00'),
(14, 'D-MASTER 10', '14x9x4', 100.00, 14, '2026-04-10 12:09:00'),
(15, 'D-MASTER 20', '14x9x4', 102.00, 15, '2026-04-10 12:10:00'),
(16, 'D-MASTER 30', '14x9x4', 104.00, 16, '2026-04-10 12:11:00'),
(17, 'D-BLITZ 01', '10x7x3', 75.00, 17, '2026-04-10 12:12:00'),
(18, 'D-BLITZ 02', '10x7x3', 78.00, 18, '2026-04-10 12:13:00'),
(19, 'D-BLITZ 03', '10x7x3', 80.00, 19, '2026-04-10 12:14:00'),
(20, 'D-ULTRA X', '15x10x4', 120.00, 20, '2026-04-10 12:15:00');

-- IDs 21 a 34: Analógicos
insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro) values
(21, 'A-CLASSIC 01', '8x8x2', 55.00, 21, '2026-04-10 12:16:00'),
(22, 'A-CLASSIC 02', '8x8x2', 58.00, 22, '2026-04-10 12:17:00'),
(23, 'A-CLASSIC 03', '8x8x2', 60.00, 23, '2026-04-10 12:18:00'),
(24, 'A-CLASSIC 04', '8x8x2', 62.00, 24, '2026-04-10 12:19:00'),
(25, 'A-RETRO WOOD', '9x8x3', 70.00, 25, '2026-04-10 12:20:00'),
(26, 'A-RETRO PINE', '9x8x3', 72.00, 26, '2026-04-10 12:21:00'),
(27, 'A-RETRO OAK', '9x8x3', 75.00, 27, '2026-04-10 12:22:00'),
(28, 'A-QUARTZ 10', '7x7x2', 65.00, 28, '2026-04-10 12:23:00'),
(29, 'A-QUARTZ 20', '7x7x2', 67.00, 29, '2026-04-10 12:24:00'),
(30, 'A-QUARTZ 30', '7x7x2', 69.00, 30, '2026-04-10 12:25:00'),
(31, 'A-CLUB METAL', '8x7x2', 74.00, 1, '2026-04-10 12:26:00'),
(32, 'A-CLUB PRO', '8x7x2', 76.00, 2, '2026-04-10 12:27:00'),
(33, 'A-TRADITION 1', '9x9x3', 85.00, 3, '2026-04-10 12:28:00'),
(34, 'A-TRADITION 2', '9x9x3', 88.00, 4, '2026-04-10 12:29:00');

-- ==========================================================
-- 8. SUBTABELA: RELÓGIO DIGITAL (+16 inserts: IDs 5 a 20)
-- ==========================================================
insert into relogio_digital (id, incremento, display_duplo, tem_buzzer) values
(5, 1, true, true),
(6, 2, true, true),
(7, 3, true, false),
(8, 1, true, false),
(9, 2, true, true),
(10, 5, true, true),
(11, 2, true, false),
(12, 3, true, true),
(13, 1, true, true),
(14, 5, true, true),
(15, 2, true, false),
(16, 3, true, true),
(17, 1, false, false),
(18, 1, false, true),
(19, 2, true, false),
(20, 5, true, true);

-- ==========================================================
-- 9. SUBTABELA: RELÓGIO ANALÓGICO (+14 inserts: IDs 21 a 34)
-- ==========================================================
insert into relogio_analogico (id, tem_bandeira, necessita_pilha, mecanismo) values
(21, true, false, 1),
(22, true, false, 1),
(23, true, false, 1),
(24, true, false, 1),
(25, true, false, 1),
(26, true, false, 1),
(27, true, false, 1),
(28, true, true, 2),
(29, true, true, 2),
(30, true, true, 2),
(31, true, true, 2),
(32, true, true, 2),
(33, true, false, 1),
(34, true, false, 1);

-- ==========================================================
-- 10. MODO DE TEMPO DO RELÓGIO DIGITAL (+30 inserts para IDs 5 a 20)
-- ==========================================================
insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo) values
(5, 'SIMPLES'), (5, 'FISCHER'),
(6, 'DELAY'), (6, 'FISCHER'),
(7, 'SIMPLES'),
(8, 'DELAY'),
(9, 'FISCHER'), (9, 'SIMPLES'),
(10, 'SIMPLES'), (10, 'DELAY'), (10, 'FISCHER'),
(11, 'SIMPLES'), (11, 'FISCHER'),
(12, 'DELAY'), (12, 'FISCHER'),
(13, 'SIMPLES'),
(14, 'FISCHER'), (14, 'DELAY'),
(15, 'SIMPLES'),
(16, 'DELAY'), (16, 'FISCHER'),
(17, 'SIMPLES'),
(18, 'DELAY'),
(19, 'SIMPLES'), (19, 'FISCHER'),
(20, 'SIMPLES'), (20, 'DELAY'), (20, 'FISCHER');

-- ==========================================================
-- 11. JOGOS DE XADREZ (+30 inserts: IDs gerados 4 a 33)
-- custo_producao calculado = kit_peca + tabuleiro (+ relogio opcional)
-- ==========================================================
insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro) values
('Jogo Escolar Básico', 249.90, 'Conjunto voltado para escolas e clubes iniciantes', 30, 3, 4, null, 105.00, '2026-04-10 13:00:00'),
('Jogo Escolar com Relógio', 389.90, 'Conjunto para treino escolar com relógio digital', 25, 3, 4, 5, 187.00, '2026-04-10 13:01:00'),
('Jogo Torneio Compacto', 399.90, 'Conjunto oficial compacto para transporte fácil', 15, 4, 5, 6, 234.00, '2026-04-10 13:02:00'),
('Jogo Torneio Luxo', 599.90, 'Conjunto completo de torneio com acabamento artesanal', 10, 5, 6, 7, 316.00, '2026-04-10 13:03:00'),
('Jogo Vinil Prático', 199.90, 'Tabuleiro em vinil enrolável e peças leves', 40, 6, 7, null, 110.00, '2026-04-10 13:04:00'),
('Jogo Internacional Dama', 429.90, 'Conjunto 10x10 adaptado e polivalente', 12, 7, 8, 8, 273.00, '2026-04-10 13:05:00'),
('Jogo Acrílico Moderno', 479.90, 'Estilo contemporâneo em acrílico resistente', 8, 8, 9, 9, 235.00, '2026-04-10 13:06:00'),
('Jogo Resina Perolada', 589.90, 'Design perolado único e acabamento brilhante', 6, 9, 10, 10, 402.00, '2026-04-10 13:07:00'),
('Jogo Metal Premium', 749.90, 'Peças e tabuleiro em metal usinado de alta durabilidade', 5, 10, 11, 11, 319.00, '2026-04-10 13:08:00'),
('Jogo Alumínio Elite', 629.90, 'Leveza e resistência com peças em alumínio anodizado', 7, 11, 12, 12, 336.00, '2026-04-10 13:09:00'),
('Jogo Bronze Nobre', 999.90, 'Peças pesadas e presença imponente em bronze', 3, 12, 13, 21, 345.00, '2026-04-10 13:10:00'),
('Jogo Cerâmica Fina', 689.90, 'Visual artesanal sofisticado e tabuleiro cerâmico', 4, 13, 14, 22, 428.00, '2026-04-10 13:11:00'),
('Jogo Pedra-Sabão Minas', 549.90, 'Tradição artesanal mineira esculpida à mão', 9, 14, 15, 23, 320.00, '2026-04-10 13:12:00'),
('Jogo Granito Supremo', 849.90, 'Peças e tabuleiro em rocha maciça polida', 4, 15, 16, 24, 367.00, '2026-04-10 13:13:00'),
('Jogo Jacarandá Imperial', 1199.90, 'Madeira de lei nobre para colecionadores exigentes', 2, 16, 17, null, 175.00, '2026-04-10 13:14:00'),
('Jogo Carvalho Rústico', 679.90, 'Sensação tátil clássica em carvalho europeu', 11, 17, 18, 25, 265.00, '2026-04-10 13:15:00'),
('Jogo Nogueira Tradicional', 719.90, 'Contraste impecável de cores em madeira selecionada', 8, 18, 19, 26, 242.00, '2026-04-10 13:16:00'),
('Jogo Pinho Eco', 279.90, 'Sustentável e acessível para o dia a dia', 22, 19, 20, null, 185.00, '2026-04-10 13:17:00'),
('Jogo Bambu Natural', 349.90, 'Madeira ecológica com alta densidade e resistência', 18, 20, 21, 27, 355.00, '2026-04-10 13:18:00'),
('Jogo Clube Master', 499.90, 'Conjunto ideal para torneios rápidos em clubes', 14, 21, 22, 13, 548.00, '2026-04-10 13:19:00'),
('Jogo Silicone Portátil', 289.90, 'Perfeito para viagens e partidas ao ar livre', 28, 22, 23, null, 310.00, '2026-04-10 13:20:00'),
('Jogo Couro Artesanal', 699.90, 'Tabuleiro enrolável em couro nobre e peças elegantes', 6, 23, 24, 28, 555.00, '2026-04-10 13:21:00'),
('Jogo Carbono High-Tech', 1299.90, 'Visual futurista e ultra resistente em fibra de carbono', 3, 24, 25, 14, 505.00, '2026-04-10 13:22:00'),
('Jogo Ardósia Studio', 649.90, 'Contemporâneo com toque mineral e base aveludada', 5, 25, 26, 29, 397.00, '2026-04-10 13:23:00'),
('Jogo Cristal Diamond', 1499.90, 'Elegância máxima para exibição em ambientes finos', 2, 26, 27, null, 380.00, '2026-04-10 13:24:00'),
('Jogo Âmbar Vintage', 949.90, 'Tons aconchegantes com acabamento polido', 4, 27, 28, 30, 424.00, '2026-04-10 13:25:00'),
('Jogo Ferro Forjado', 629.90, 'Estética medieval rústica e peças pesadas', 7, 28, 29, 31, 349.00, '2026-04-10 13:26:00'),
('Jogo Mármore Clássico', 899.90, 'Tabuleiros e peças com cortes precisos em mármore', 5, 29, 30, 32, 496.00, '2026-04-10 13:27:00'),
('Jogo Blitz Noturno', 449.90, 'Configuração equilibrada para blitz com relógio digital', 16, 30, 31, 15, 334.00, '2026-04-10 13:28:00'),
('Jogo Colecionador Grand Master', 1599.90, 'Edição especial numerada com peças exclusivas', 2, 31, 32, 20, 520.00, '2026-04-10 13:29:00');

-- ==========================================================
-- 12. CUPONS DE DESCONTO (+30 inserts)
-- ==========================================================
insert into cupom_desconto (tipo, codigo, data_validade, ativo, uso_maximo, usos_realizados, por_usuario, valor, data_cadastro) values
('FIXO', 'DESC_FIXO_05', '2026-12-31', true, 200, 0, false, 5.0, '2026-05-02 08:00:00'),
('FIXO', 'DESC_FIXO_15', '2026-12-31', true, 150, 0, false, 15.0, '2026-05-02 08:01:00'),
('FIXO', 'DESC_FIXO_20', '2026-12-31', true, 100, 0, false, 20.0, '2026-05-02 08:02:00'),
('FIXO', 'DESC_FIXO_25', '2026-12-31', true, 80, 0, false, 25.0, '2026-05-02 08:03:00'),
('FIXO', 'DESC_FIXO_30', '2026-12-31', true, 50, 0, false, 30.0, '2026-05-02 08:04:00'),
('FIXO', 'DESC_FIXO_40', '2026-12-31', true, 40, 0, false, 40.0, '2026-05-02 08:05:00'),
('FIXO', 'DESC_FIXO_50', '2026-12-31', true, 30, 0, false, 50.0, '2026-05-02 08:06:00'),
('FIXO', 'DESC_FIXO_60', '2026-12-31', true, 25, 0, false, 60.0, '2026-05-02 08:07:00'),
('FIXO', 'DESC_FIXO_75', '2026-12-31', true, 20, 0, false, 75.0, '2026-05-02 08:08:00'),
('FIXO', 'DESC_FIXO_100', '2026-12-31', true, 10, 0, false, 100.0, '2026-05-02 08:09:00'),
('PERCENTUAL', 'DESC_PERC_05', '2026-12-31', true, 500, 0, false, 5.0, '2026-05-02 08:10:00'),
('PERCENTUAL', 'DESC_PERC_10', '2026-12-31', true, 300, 0, true, 10.0, '2026-05-02 08:11:00'),
('PERCENTUAL', 'DESC_PERC_12', '2026-12-31', true, 250, 0, true, 12.0, '2026-05-02 08:12:00'),
('PERCENTUAL', 'DESC_PERC_18', '2026-12-31', true, 200, 0, true, 18.0, '2026-05-02 08:13:00'),
('PERCENTUAL', 'DESC_PERC_20', '2026-12-31', true, 150, 0, true, 20.0, '2026-05-02 08:14:00'),
('PERCENTUAL', 'DESC_PERC_25', '2026-12-31', true, 100, 0, true, 25.0, '2026-05-02 08:15:00'),
('PERCENTUAL', 'DESC_PERC_30', '2026-12-31', true, 80, 0, true, 30.0, '2026-05-02 08:16:00'),
('PERCENTUAL', 'DESC_PERC_35', '2026-12-31', true, 50, 0, true, 35.0, '2026-05-02 08:17:00'),
('PERCENTUAL', 'DESC_PERC_40', '2026-12-31', true, 30, 0, true, 40.0, '2026-05-02 08:18:00'),
('PERCENTUAL', 'DESC_PERC_50', '2026-12-31', false, 15, 0, true, 50.0, '2026-05-02 08:19:00'),
('FRETEGRATIS', 'FRETE_SP', '2026-12-31', true, null, 0, false, 0.0, '2026-05-02 08:20:00'),
('FRETEGRATIS', 'FRETE_RJ', '2026-12-31', true, null, 0, false, 0.0, '2026-05-02 08:21:00'),
('FRETEGRATIS', 'FRETE_MG', '2026-12-31', true, null, 0, false, 0.0, '2026-05-02 08:22:00'),
('FRETEGRATIS', 'FRETE_SUL', '2026-12-31', true, null, 0, false, 0.0, '2026-05-02 08:23:00'),
('FRETEGRATIS', 'FRETE_NORDESTE', '2026-12-31', true, null, 0, false, 0.0, '2026-05-02 08:24:00'),
('FRETEGRATIS', 'FRETE_CENTROOESTE', '2026-12-31', true, null, 0, false, 0.0, '2026-05-02 08:25:00'),
('FRETEGRATIS', 'FRETE_NORTE', '2026-12-31', true, null, 0, false, 0.0, '2026-05-02 08:26:00'),
('FRETEGRATIS', 'FRETE_VIP', '2026-12-31', true, 100, 0, true, 0.0, '2026-05-02 08:27:00'),
('FRETEGRATIS', 'FRETE_PRIMEIRACOMPRA', '2026-12-31', true, 1000, 0, true, 0.0, '2026-05-02 08:28:00'),
('FRETEGRATIS', 'FRETE_ANIVERSARIO', '2026-12-31', true, 500, 0, false, 0.0, '2026-05-02 08:29:00');

-- ==========================================================
-- 13. REAJUSTE DA SEQUENCE (PostgreSQL)
-- ==========================================================
SELECT setval(pg_get_serial_sequence('relogio','id'), COALESCE((SELECT MAX(id) FROM relogio), 1));

-- ==========================================================
-- 14. USUARIOS / CLIENTES (IDs gerados: 1 a 3)
-- ==========================================================
insert into usuario (email, keycloak_id, nome, telefone, cpf, cadastro_completo, data_cadastro) values
('cliente@xadrez.com', null, 'Cliente Teste Keycloak', '63 99200-1001', '11122233344', true, '2026-04-01 10:00:00'),
('magnus.carlsen@xadrez.com', null, 'Magnus Carlsen', '11 98888-2002', '22233344455', true, '2026-04-02 11:30:00'),
('beth.harmon@xadrez.com', null, 'Beth Harmon', '21 97777-3003', '33344455566', true, '2026-04-03 14:15:00');

-- ==========================================================
-- 15. ENDERECOS DOS CLIENTES (IDs gerados: 1 a 3)
-- ==========================================================
insert into endereco (usuario_id, rua, numero, complemento, bairro, cidade, estado, cep, data_cadastro) values
(1, 'Quadra 104 Sul, Alameda 8', '15', 'Apto 302', 'Plano Diretor Sul', 'Palmas', 'TO', '77020-082', '2026-04-01 10:05:00'),
(2, 'Avenida Paulista', '1578', 'Conjunto 1201', 'Bela Vista', 'São Paulo', 'SP', '01310-200', '2026-04-02 11:35:00'),
(3, 'Avenida Atlântica', '1702', 'Cobertura', 'Copacabana', 'Rio de Janeiro', 'RJ', '22021-001', '2026-04-03 14:20:00');

-- ==========================================================
-- 16. PEDIDOS DE TESTE (IDs gerados: 1 a 6)
-- Status válidos (Enum STRING): AGUARDANDO_PAGAMENTO, PAGO,
-- ENVIADO_PARA_ENTREGA, ENTREGUE, CANCELADO, ESTORNADO
-- ==========================================================
insert into pedido (usuario_id, status, subtotal, desconto, frete, taxas, valortotal, cupom_id, rua, numero, complemento, bairro, cidade, estado, cep, data_cadastro, data_atualizacao) values
-- Pedido 1: AGUARDANDO_PAGAMENTO (Cliente 1, com cupom ID 1 - FIXO R$ 10,00)
(1, 'AGUARDANDO_PAGAMENTO', 449.90, 10.00, 25.00, 0.00, 464.90, 1, 'Quadra 104 Sul, Alameda 8', '15', 'Apto 302', 'Plano Diretor Sul', 'Palmas', 'TO', '77020-082', '2026-04-10 14:30:00', null),
-- Pedido 2: PAGO (Cliente 2, sem cupom)
(2, 'PAGO', 1199.80, 0.00, 35.00, 0.00, 1234.80, null, 'Avenida Paulista', '1578', 'Conjunto 1201', 'Bela Vista', 'São Paulo', 'SP', '01310-200', '2026-04-11 09:15:00', '2026-04-11 09:20:00'),
-- Pedido 3: ENVIADO_PARA_ENTREGA (Cliente 3, com cupom ID 2 - PERCENTUAL 15%)
(3, 'ENVIADO_PARA_ENTREGA', 599.90, 89.99, 0.00, 0.00, 509.91, 2, 'Avenida Atlântica', '1702', 'Cobertura', 'Copacabana', 'Rio de Janeiro', 'RJ', '22021-001', '2026-04-12 16:40:00', '2026-04-13 10:00:00'),
-- Pedido 4: ENTREGUE (Cliente 1, com cupom ID 3 - FRETEGRATIS)
(1, 'ENTREGUE', 779.80, 0.00, 0.00, 0.00, 779.80, 3, 'Quadra 104 Sul, Alameda 8', '15', 'Apto 302', 'Plano Diretor Sul', 'Palmas', 'TO', '77020-082', '2026-04-05 11:00:00', '2026-04-09 17:45:00'),
-- Pedido 5: CANCELADO (Cliente 2, sem cupom)
(2, 'CANCELADO', 249.90, 0.00, 20.00, 0.00, 269.90, null, 'Avenida Paulista', '1578', 'Conjunto 1201', 'Bela Vista', 'São Paulo', 'SP', '01310-200', '2026-04-08 19:20:00', '2026-04-08 20:00:00'),
-- Pedido 6: ESTORNADO (Cliente 3, sem cupom)
(3, 'ESTORNADO', 399.90, 0.00, 22.00, 0.00, 421.90, null, 'Avenida Atlântica', '1702', 'Cobertura', 'Copacabana', 'Rio de Janeiro', 'RJ', '22021-001', '2026-04-06 13:10:00', '2026-04-07 15:30:00');

-- ==========================================================
-- 17. ITENS DOS PEDIDOS (pedido_item)
-- Referenciam jogos de xadrez existentes (jogo_id 1 a 7)
-- ==========================================================
insert into pedido_item (pedido_id, jogo_id, quantidade, precounitario, data_cadastro) values
-- Itens do Pedido 1 (1x Jogo Clássico Madeira - ID 1: R$ 449.90)
(1, 1, 1, 449.90, '2026-04-10 14:30:00'),
-- Itens do Pedido 2 (1x Jogo Premium Mármore - ID 2: R$ 899.90 + 1x Jogo Básico - ID 3: R$ 299.90)
(2, 2, 1, 899.90, '2026-04-11 09:15:00'),
(2, 3, 1, 299.90, '2026-04-11 09:15:00'),
-- Itens do Pedido 3 (1x Jogo Torneio Luxo - ID 7: R$ 599.90)
(3, 7, 1, 599.90, '2026-04-12 16:40:00'),
-- Itens do Pedido 4 (2x Jogo Escolar com Relógio - ID 5: R$ 389.90)
(4, 5, 2, 389.90, '2026-04-05 11:00:00'),
-- Itens do Pedido 5 (1x Jogo Escolar Básico - ID 4: R$ 249.90)
(5, 4, 1, 249.90, '2026-04-08 19:20:00'),
-- Itens do Pedido 6 (1x Jogo Torneio Compacto - ID 6: R$ 399.90)
(6, 6, 1, 399.90, '2026-04-06 13:10:00');

-- ==========================================================
-- 18. PAGAMENTOS DOS PEDIDOS (SINGLE_TABLE: dtype PIX, CARTAO_CREDITO, BOLETO, CARTAO_DEBITO)
-- ==========================================================
insert into pagamento (dtype, pedido_id, status, valor, identificadortransacao, dataconfirmacao, chavepix, linhadigitavel, datavencimento, bandeira, parcelas, nometitular, ultimosdigitos, banco, data_cadastro, data_atualizacao) values
-- Pagamento do Pedido 1 (PIX PENDENTE)
('PIX', 1, 'PENDENTE', 464.90, 'TX-PIX-0001-2026', null, '00020126580014BR.GOV.BCB.PIX0136xadrez-ecommerce-pix-pedido-0001', null, null, null, null, null, null, null, '2026-04-10 14:31:00', null),
-- Pagamento do Pedido 2 (CARTAO_CREDITO AUTORIZADO)
('CARTAO_CREDITO', 2, 'AUTORIZADO', 1234.80, 'TX-CC-0002-2026', '2026-04-11 09:20:00', null, null, null, 'VISA', 3, 'MAGNUS CARLSEN', '4242', null, '2026-04-11 09:16:00', '2026-04-11 09:20:00'),
-- Pagamento do Pedido 3 (PIX AUTORIZADO)
('PIX', 3, 'AUTORIZADO', 509.91, 'TX-PIX-0003-2026', '2026-04-12 16:45:00', '00020126580014BR.GOV.BCB.PIX0136xadrez-ecommerce-pix-pedido-0003', null, null, null, null, null, null, null, '2026-04-12 16:41:00', '2026-04-12 16:45:00'),
-- Pagamento do Pedido 4 (BOLETO AUTORIZADO)
('BOLETO', 4, 'AUTORIZADO', 779.80, 'TX-BOL-0004-2026', '2026-04-06 08:30:00', null, '34191.79001 01043.510047 91020.150008 8 96850000077980', '2026-04-08', null, null, null, null, null, '2026-04-05 11:02:00', '2026-04-06 08:30:00'),
-- Pagamento do Pedido 5 (CARTAO_CREDITO RECUSADO)
('CARTAO_CREDITO', 5, 'RECUSADO', 269.90, 'TX-CC-0005-2026', null, null, null, null, 'MASTERCARD', 1, 'MAGNUS CARLSEN', '5100', null, '2026-04-08 19:22:00', '2026-04-08 20:00:00'),
-- Pagamento do Pedido 6 (CARTAO_DEBITO ESTORNADO)
('CARTAO_DEBITO', 6, 'ESTORNADO', 421.90, 'TX-CD-0006-2026', '2026-04-06 13:15:00', null, null, null, null, null, 'BETH HARMON', '8899', 'Banco do Brasil', '2026-04-06 13:12:00', '2026-04-07 15:30:00');


-- ==========================================================
-- 19. TEMAS / LINHAS TEMÁTICAS (IDs gerados: 1 a 3)
-- ==========================================================
insert into tema (nome, slug, descricao, cor_destaque, ativo, ordem_exibicao, acessivel_frontend, data_cadastro) values
('Marvel vs DC', 'marvel-vs-dc', 'Confronto épico entre heróis da Marvel e a Batfamília da DC em tabuleiros colecionáveis como Asgard e a Arena Multiverso.', '#b91c1c', true, 1, true, '2026-04-15 09:00:00'),
('DC Batfamília', 'dc-batfamilia', 'Linha dedicada a Gotham City com Batman, Robin, Alfred e os maiores aliados enfrentando a galeria de vilões na Batcaverna.', '#1e293b', true, 2, true, '2026-04-15 09:05:00'),
('Linha Clássica', 'classico', 'Conjuntos tradicionais de torneio e coleção em madeira nobre, mármore e acabamentos artesanais.', '#1976d2', true, 3, true, '2026-04-15 09:10:00');

-- Vincula jogos clássicos de destaque ao tema Linha Clássica (ID 3)
update jogo_xadrez set id_tema = 3 where id in (1, 2, 3, 7, 15, 30);

-- ==========================================================
-- 20. TABULEIROS TEMÁTICOS (IDs gerados: 34 a 36)
-- ==========================================================
insert into tabuleiro (tamanho, nome_tematico, custo_producao, id_material, id_fabricante, id_tema, acessivel_frontend, data_cadastro) values
('8x8 temático', 'Asgard', 210.00, 3, 3, 1, true, '2026-04-15 09:15:00'),
('8x8 torneio temático', 'Arena Multiverso', 190.00, 5, 4, 1, true, '2026-04-15 09:16:00'),
('8x8 temático', 'Batcaverna — Gotham City', 205.00, 12, 3, 2, true, '2026-04-15 09:17:00');

-- ==========================================================
-- 21. PEÇAS TEMATIZADAS COM PERSONAGENS (IDs gerados: 67 a 84)
-- CorPeca: 1 = PRETO, 2 = BRANCO
-- TipoPeca: 1 = REI, 2 = RAINHA, 3 = TORRE, 4 = BISPO, 5 = CAVALO, 6 = PEAO
-- ==========================================================
-- Lado Branco — Marvel (IDs 67 a 72)
insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, personagem, id_tema, acessivel_frontend, data_cadastro) values
(2, 1, 3, 3.8, 8.2, 'Homem de Ferro', 1, true, '2026-04-15 09:20:00'),
(2, 2, 3, 3.7, 7.6, 'Feiticeira Escarlate', 1, true, '2026-04-15 09:20:01'),
(2, 3, 3, 3.6, 6.6, 'Hulk', 1, true, '2026-04-15 09:20:02'),
(2, 4, 3, 3.5, 6.9, 'Doutor Estranho', 1, true, '2026-04-15 09:20:03'),
(2, 5, 3, 3.5, 6.4, 'Homem-Aranha', 1, true, '2026-04-15 09:20:04'),
(2, 6, 3, 3.2, 5.0, 'Demolidor', 1, true, '2026-04-15 09:20:05'),
-- Lado Preto — DC Batfamília (IDs 73 a 78)
(1, 1, 12, 3.8, 8.2, 'Alfred', 2, true, '2026-04-15 09:20:06'),
(1, 2, 12, 3.7, 7.8, 'Batman', 2, true, '2026-04-15 09:20:07'),
(1, 3, 12, 3.6, 6.6, 'Asa Noturna', 2, true, '2026-04-15 09:20:08'),
(1, 4, 12, 3.5, 6.9, 'Capuz Vermelho', 2, true, '2026-04-15 09:20:09'),
(1, 5, 12, 3.5, 6.4, 'Batgirl', 2, true, '2026-04-15 09:20:10'),
(1, 6, 12, 3.2, 5.0, 'Robin', 2, true, '2026-04-15 09:20:11'),
-- Lado Branco — Vilões de Gotham (IDs 79 a 84)
(2, 1, 5, 3.8, 8.2, 'Coringa', 2, true, '2026-04-15 09:20:12'),
(2, 2, 5, 3.7, 7.6, 'Arlequina', 2, true, '2026-04-15 09:20:13'),
(2, 3, 5, 3.6, 6.8, 'Bane', 2, true, '2026-04-15 09:20:14'),
(2, 4, 5, 3.5, 6.9, 'Charada', 2, true, '2026-04-15 09:20:15'),
(2, 5, 5, 3.5, 6.4, 'Mulher-Gato', 2, true, '2026-04-15 09:20:16'),
(2, 6, 5, 3.2, 5.0, 'Capanga de Gotham', 2, true, '2026-04-15 09:20:17');

-- ==========================================================
-- 22. KITS DE PEÇAS TEMÁTICOS (IDs gerados: 33 e 34)
-- ==========================================================
insert into kit_peca (nome, custo_producao, id_fabricante, id_tema, acessivel_frontend, data_cadastro) values
('Confronto Marvel vs Batfamília', 240.00, 3, 1, true, '2026-04-15 09:25:00'),
('DC Batfamília vs Vilões de Gotham', 225.00, 3, 2, true, '2026-04-15 09:26:00');

-- Itens do Kit 33 (Marvel Brancas vs DC Batfamília Pretas = 32 peças)
insert into item_kit (kit_id, peca_id, quantidade, acessivel_frontend, data_cadastro) values
(33, 67, 1, true, '2026-04-15 09:27:00'),
(33, 68, 1, true, '2026-04-15 09:27:01'),
(33, 69, 2, true, '2026-04-15 09:27:02'),
(33, 70, 2, true, '2026-04-15 09:27:03'),
(33, 71, 2, true, '2026-04-15 09:27:04'),
(33, 72, 8, true, '2026-04-15 09:27:05'),
(33, 73, 1, true, '2026-04-15 09:27:06'),
(33, 74, 1, true, '2026-04-15 09:27:07'),
(33, 75, 2, true, '2026-04-15 09:27:08'),
(33, 76, 2, true, '2026-04-15 09:27:09'),
(33, 77, 2, true, '2026-04-15 09:27:10'),
(33, 78, 8, true, '2026-04-15 09:27:11');

-- Itens do Kit 34 (DC Batfamília Pretas vs Vilões de Gotham Brancas = 32 peças)
insert into item_kit (kit_id, peca_id, quantidade, acessivel_frontend, data_cadastro) values
(34, 73, 1, true, '2026-04-15 09:28:00'),
(34, 74, 1, true, '2026-04-15 09:28:01'),
(34, 75, 2, true, '2026-04-15 09:28:02'),
(34, 76, 2, true, '2026-04-15 09:28:03'),
(34, 77, 2, true, '2026-04-15 09:28:04'),
(34, 78, 8, true, '2026-04-15 09:28:05'),
(34, 79, 1, true, '2026-04-15 09:28:06'),
(34, 80, 1, true, '2026-04-15 09:28:07'),
(34, 81, 2, true, '2026-04-15 09:28:08'),
(34, 82, 2, true, '2026-04-15 09:28:09'),
(34, 83, 2, true, '2026-04-15 09:28:10'),
(34, 84, 8, true, '2026-04-15 09:28:11');

-- ==========================================================
-- 23. JOGOS DE XADREZ TEMÁTICOS (IDs gerados: 34 a 37)
-- ==========================================================
insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, id_tema, custo_producao, acessivel_frontend, data_cadastro) values
('Marvel vs DC — Batalha em Asgard', 1199.90, 'Edição especial no tabuleiro Asgard com heróis Marvel (Homem de Ferro, Demolidor) contra a DC Batfamília (Alfred, Batman, Robin) e relógio digital.', 8, 33, 34, 10, 1, 542.00, true, '2026-04-15 09:30:00'),
('Marvel vs DC — Edição Multiverso', 989.90, 'Confronto colecionável na Arena Multiverso reunindo as 32 peças temáticas Marvel e DC Batfamília em acabamento premium.', 10, 33, 35, null, 1, 430.00, true, '2026-04-15 09:31:00'),
('DC Batfamília — Defesa da Batcaverna', 1099.90, 'Tabuleiro Batcaverna em granito negro com Batman, Robin e Alfred frente à galeria de vilões de Gotham e relógio analógico.', 6, 34, 36, 28, 2, 495.00, true, '2026-04-15 09:32:00'),
('DC Batfamília — Edição Essencial Gotham', 849.90, 'Conjunto completo da Batfamília contra os vilões de Gotham no tabuleiro Batcaverna, ideal para partidas casuais e coleção.', 12, 34, 36, null, 2, 430.00, true, '2026-04-15 09:33:00');

-- ==========================================================
-- 24. PEDIDOS ENTREGUES E AVALIAÇÕES DE EXEMPLO (Compra Verificada)
-- Pedidos IDs 7 a 9 para vincular avaliações reais aos jogos em destaque
-- (Outros jogos permanecem sem avaliação para demonstrar o estado vazio)
-- ==========================================================
insert into pedido (usuario_id, status, subtotal, desconto, frete, taxas, valortotal, cupom_id, rua, numero, complemento, bairro, cidade, estado, cep, data_cadastro, data_atualizacao) values
-- Pedido 7: ENTREGUE (Cliente 1 — jogos 1, 34, 35)
(1, 'ENTREGUE', 2639.70, 0.00, 0.00, 0.00, 2639.70, null, 'Quadra 104 Sul, Alameda 8', '15', 'Apto 302', 'Plano Diretor Sul', 'Palmas', 'TO', '77020-082', '2026-04-16 10:00:00', '2026-04-20 14:30:00'),
-- Pedido 8: ENTREGUE (Cliente 2 — jogos 1, 2, 34, 35, 36)
(2, 'ENTREGUE', 4639.50, 0.00, 0.00, 0.00, 4639.50, null, 'Avenida Paulista', '1578', 'Conjunto 1201', 'Bela Vista', 'São Paulo', 'SP', '01310-200', '2026-04-17 11:20:00', '2026-04-21 16:00:00'),
-- Pedido 9: ENTREGUE (Cliente 3 — jogo 35)
(3, 'ENTREGUE', 989.90, 0.00, 0.00, 0.00, 989.90, null, 'Avenida Atlântica', '1702', 'Cobertura', 'Copacabana', 'Rio de Janeiro', 'RJ', '22021-001', '2026-04-18 09:15:00', '2026-04-22 18:10:00');

insert into pedido_item (pedido_id, jogo_id, quantidade, precounitario, data_cadastro) values
(7, 1, 1, 449.90, '2026-04-16 10:00:00'),
(7, 34, 1, 1199.90, '2026-04-16 10:00:00'),
(7, 35, 1, 989.90, '2026-04-16 10:00:00'),
(8, 1, 1, 449.90, '2026-04-17 11:20:00'),
(8, 2, 1, 899.90, '2026-04-17 11:20:00'),
(8, 34, 1, 1199.90, '2026-04-17 11:20:00'),
(8, 35, 1, 989.90, '2026-04-17 11:20:00'),
(8, 36, 1, 1099.90, '2026-04-17 11:20:00'),
(9, 35, 1, 989.90, '2026-04-18 09:15:00');

insert into avaliacoes (jogo_id, usuario_id, pedido_id, nota, titulo, comentario, compra_verificada, acessivel_frontend, data_cadastro, data_atualizacao) values
-- Jogo 35 (Marvel vs DC — Edição Multiverso): notas 5, 5, 4 -> média 4.7 (3 avaliações)
(35, 1, 7, 5, 'Acabamento colecionável impecável', 'As 32 peças temáticas têm peso excelente e o tabuleiro Arena Multiverso chama muita atenção na sala.', true, true, '2026-04-21 10:15:00', '2026-04-21 10:15:00'),
(35, 2, 8, 5, 'Equilíbrio ótimo para jogar e exibir', 'Mesmo sendo um conjunto temático, a leitura das peças durante a partida é super confortável.', true, true, '2026-04-22 15:40:00', '2026-04-22 15:40:00'),
(35, 3, 9, 4, 'Muito bonito, só senti falta de relógio', 'Qualidade das peças excelente e embalagem reforçada. Como não inclui relógio, comprei separado.', true, true, '2026-04-23 19:05:00', '2026-04-23 19:05:00'),
-- Jogo 34 (Marvel vs DC — Batalha em Asgard): notas 5, 4 -> média 4.5 (2 avaliações)
(34, 1, 7, 5, 'Relógio digital e tabuleiro incríveis', 'Conjunto completo com relógio preciso e peças muito bem esculpidas. Entrega rápida.', true, true, '2026-04-21 10:20:00', '2026-04-21 10:20:00'),
(34, 2, 8, 4, 'Ótimo conjunto premium', 'Tabuleiro Asgard com ótimo acabamento; o incremento do relógio digital funciona perfeitamente.', true, true, '2026-04-22 15:45:00', '2026-04-22 15:45:00'),
-- Jogo 36 (DC Batfamília — Defesa da Batcaverna): nota 5 -> média 5.0 (1 avaliação)
(36, 2, 8, 5, 'Tabuleiro em granito espetacular', 'Visual sombrio perfeito para o tema Gotham e o relógio analógico complementa muito bem o kit.', true, true, '2026-04-22 15:50:00', '2026-04-22 15:50:00'),
-- Jogo 1 (Clássico Madeira): notas 5, 4 -> média 4.5 (2 avaliações)
(1, 1, 7, 5, 'Clássico confiável para treino diário', 'Madeira bem acabada e peças com base firme. Excelente custo-benefício.', true, true, '2026-04-21 10:25:00', '2026-04-21 10:25:00'),
(1, 2, 8, 4, 'Bom padrão clássico', 'Ótimo para partidas rápidas e estudo de aberturas em casa.', true, true, '2026-04-22 15:55:00', '2026-04-22 15:55:00'),
-- Jogo 2 (Premium Mármore): nota 4 -> média 4.0 (1 avaliação)
(2, 2, 8, 4, 'Presença elegante no ambiente', 'O mármore dá um visual único para exposição; peças pesadas e estáveis.', true, true, '2026-04-22 16:00:00', '2026-04-22 16:00:00'),
-- Jogo 5 (Pedido 4 já ENTREGUE): nota 5 -> média 5.0 (1 avaliação)
(5, 1, 4, 5, 'Ideal para iniciar com relógio', 'Conjunto prático, resistente e já vem pronto para partidas cronometradas.', true, true, '2026-04-10 12:00:00', '2026-04-10 12:00:00');
