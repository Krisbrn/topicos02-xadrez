package br.unitins.tp1.xadrez.e.comerce.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.Random;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoBoletoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoCreditoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoDebitoDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.event.PedidoEmailEvent;
import br.unitins.tp1.xadrez.e.comerce.event.TipoNotificacaoPedido;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoBoleto;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoCartaoCredito;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoCartaoDebito;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoPix;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import io.quarkus.panache.common.Sort;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class PagamentoServiceImpl implements PagamentoService {

    private static final String TIPO_PIX = "PIX";
    private static final String TIPO_CARTAO_CREDITO = "CARTAO_CREDITO";
    private static final String TIPO_CARTAO_DEBITO = "CARTAO_DEBITO";
    private static final String TIPO_BOLETO = "BOLETO";

    @Inject
    PagamentoRepository repository;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    Event<PedidoEmailEvent> pedidoEmailEvent;

    @Override
    public List<Pagamento> findAll() {
        return repository.listAll(Sort.by("id"));
    }

    @Override
    public Pagamento findById(Long id) {
        Pagamento pagamento = repository.findById(id);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        return pagamento;
    }

    @Override
    public Pagamento findByPedidoId(Long pedidoId) {
        Pagamento pagamento = repository.findByPedidoId(pedidoId);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        return pagamento;
    }

    @Override
    @Transactional
    public Pagamento create(PagamentoRequestDTO dto) {
        Pedido pedido = pedidoRepository.findById(dto.pedidoId());

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        Pagamento existente = repository.findByPedidoId(dto.pedidoId());
        if (existente != null) {
            throw new WebApplicationException("Já existe pagamento para este pedido", Response.Status.CONFLICT);
        }

        Pagamento pagamento = criarPagamento(dto);
        pagamento.setPedido(pedido);
        preencherCamposComuns(pagamento, dto);

        repository.persist(pagamento);
        return pagamento;
    }

    @Override
    @Transactional
    public void update(Long id, PagamentoRequestDTO dto) {
        Pagamento pagamento = repository.findById(id);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        Pedido pedido = pedidoRepository.findById(dto.pedidoId());

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        Pagamento existente = repository.findByPedidoId(dto.pedidoId());
        if (existente != null && !existente.getId().equals(id)) {
            throw new WebApplicationException("Já existe pagamento para este pedido", Response.Status.CONFLICT);
        }

        pagamento.setPedido(pedido);
        Pagamento novoTipo = criarPagamento(dto);
        if (!pagamento.getClass().equals(novoTipo.getClass())) {
            throw new WebApplicationException("Não é permitido alterar o tipo do pagamento", Response.Status.BAD_REQUEST);
        }

        preencherCamposComuns(pagamento, dto);
        preencherCamposEspecificos(pagamento, dto);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Pagamento pagamento = repository.findById(id);

        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }

        repository.delete(pagamento);
    }

    @Override
    public java.util.List<Pagamento> findByUsuarioId(Long usuarioId) {
        return repository.findByUsuarioId(usuarioId);
    }

    @Override
    @Transactional
    public void estornar(Long id) {
        Pagamento pagamento = repository.findById(id);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado");
        }
        if (pagamento.getPedido() == null || pagamento.getPedido().getId() == null) {
            throw new BadRequestException("Pagamento não está associado a um pedido válido");
        }
        simularEstorno(pagamento.getPedido().getId());
    }

    private Pagamento criarPagamento(PagamentoRequestDTO dto) {
        if (dto.tipo() == null) {
            throw new WebApplicationException("tipo é obrigatório", Response.Status.BAD_REQUEST);
        }

        String tipo = dto.tipo().trim().toUpperCase();

        return switch (tipo) {
            case TIPO_PIX -> {
                PagamentoPix pix = new PagamentoPix();
                pix.setChavePix(dto.chavePix());
                yield pix;
            }
            case TIPO_CARTAO_CREDITO -> {
                PagamentoCartaoCredito credito = new PagamentoCartaoCredito();
                credito.setBandeira(dto.bandeira());
                credito.setParcelas(dto.parcelas());
                credito.setNomeTitular(dto.nomeTitular());
                credito.setUltimosDigitos(dto.ultimosDigitos());
                yield credito;
            }
            case TIPO_CARTAO_DEBITO -> {
                PagamentoCartaoDebito debito = new PagamentoCartaoDebito();
                debito.setBanco(dto.banco());
                debito.setNomeTitular(dto.nomeTitular());
                debito.setUltimosDigitos(dto.ultimosDigitos());
                yield debito;
            }
            case TIPO_BOLETO -> {
                PagamentoBoleto boleto = new PagamentoBoleto();
                boleto.setLinhaDigitavel(dto.linhaDigitavel());
                boleto.setDataVencimento(dto.dataVencimento());
                yield boleto;
            }
            default -> throw new WebApplicationException("Tipo de pagamento inválido", Response.Status.BAD_REQUEST);
        };
    }

    private void preencherCamposComuns(Pagamento pagamento, PagamentoRequestDTO dto) {
        pagamento.setStatus(dto.status());
        pagamento.setIdentificadorTransacao(dto.identificadorTransacao());
        pagamento.setValor(dto.valor());
        pagamento.setDataConfirmacao(dto.dataConfirmacao());
    }

    private void preencherCamposEspecificos(Pagamento pagamento, PagamentoRequestDTO dto) {
        if (pagamento instanceof PagamentoPix pix) {
            pix.setChavePix(dto.chavePix());
        } else if (pagamento instanceof PagamentoCartaoCredito credito) {
            credito.setBandeira(dto.bandeira());
            credito.setParcelas(dto.parcelas());
            credito.setNomeTitular(dto.nomeTitular());
            credito.setUltimosDigitos(dto.ultimosDigitos());
        } else if (pagamento instanceof PagamentoCartaoDebito debito) {
            debito.setBanco(dto.banco());
            debito.setNomeTitular(dto.nomeTitular());
            debito.setUltimosDigitos(dto.ultimosDigitos());
        } else if (pagamento instanceof PagamentoBoleto boleto) {
            boleto.setLinhaDigitavel(dto.linhaDigitavel());
            boleto.setDataVencimento(dto.dataVencimento());
        }
    }

    @Override
    @Transactional
    public Pagamento processarPagamento(Long pedidoId, PagamentoDTO dto) {
        // Busca o pedido
        Pedido pedido = pedidoRepository.findById(pedidoId);
        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        // Verifica se o pedido está em estado correto para pagamento
        if (!PedidoStatus.AGUARDANDO_PAGAMENTO.equals(pedido.getStatus())) {
            throw new WebApplicationException("Pedido não está em estado de aguardando pagamento", 
                Response.Status.BAD_REQUEST);
        }

        // Verifica se já existe pagamento para este pedido
        Pagamento existente = repository.findByPedidoId(pedidoId);
        if (existente != null) {
            throw new WebApplicationException("Já existe pagamento para este pedido", 
                Response.Status.CONFLICT);
        }

        // Cria o pagamento de acordo com o tipo
        Pagamento pagamento = criarPagamentoDoCiclo(dto);
        
        // Define valores comuns
        pagamento.setPedido(pedido);
        pagamento.setValor(pedido.getValorTotal());
        pagamento.setStatus(PagamentoStatus.PENDENTE);
        pagamento.setIdentificadorTransacao(UUID.randomUUID().toString());

        // Popula dados específicos por tipo
        preencherDadosPorTipo(pagamento, dto);

        // Persiste e retorna
        repository.persist(pagamento);
        return pagamento;
    }

    @Override
    @Transactional
    public void simularConfirmacao(Long pedidoId) {
        Pagamento pagamento = repository.findByPedidoId(pedidoId);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado para este pedido");
        }

        if (pagamento.getStatus() != PagamentoStatus.PENDENTE) {
            throw new BadRequestException("Somente pagamentos pendentes podem ser confirmados");
        }

        Pedido pedido = pagamento.getPedido();
        if (pedido == null || pedido.getStatus() != PedidoStatus.AGUARDANDO_PAGAMENTO) {
            throw new BadRequestException("Pedido não está aguardando pagamento");
        }

        // Atualiza pagamento
        pagamento.setStatus(PagamentoStatus.AUTORIZADO);
        pagamento.setDataConfirmacao(LocalDateTime.now());

        // Atualiza pedido (uso do cupom já foi reservado na criação do pedido)
        pedido.setStatus(PedidoStatus.PAGO);

        Pedido pedidoComItens = pedidoRepository.findByIdWithItems(pedidoId);
        dispararEventoEmail(TipoNotificacaoPedido.PAGAMENTO_CONFIRMADO,
                pedidoComItens != null ? pedidoComItens : pedido,
                pagamento);
    }

    @Override
    @Transactional
    public void simularRecusa(Long pedidoId) {
        Pagamento pagamento = repository.findByPedidoId(pedidoId);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado para este pedido");
        }

        if (pagamento.getStatus() != PagamentoStatus.PENDENTE) {
            throw new BadRequestException("Somente pagamentos pendentes podem ser recusados");
        }

        // Apenas altera o status do pagamento
        // Pedido continua AGUARDANDO_PAGAMENTO para permitir nova tentativa
        pagamento.setStatus(PagamentoStatus.RECUSADO);

        Pedido pedidoComItens = pedidoRepository.findByIdWithItems(pedidoId);
        dispararEventoEmail(TipoNotificacaoPedido.PAGAMENTO_RECUSADO,
                pedidoComItens != null ? pedidoComItens : pagamento.getPedido(),
                pagamento);
    }

    @Override
    @Transactional
    public void simularEstorno(Long pedidoId) {
        Pagamento pagamento = repository.findByPedidoId(pedidoId);
        if (pagamento == null) {
            throw new NotFoundException("Pagamento não encontrado para este pedido");
        }

        if (pagamento.getStatus() != PagamentoStatus.AUTORIZADO) {
            throw new BadRequestException("Somente pagamentos autorizados podem ser estornados");
        }

        Pedido pedido = pedidoRepository.findByIdWithItems(pedidoId);
        if (pedido == null) {
            pedido = pagamento.getPedido();
        }
        if (pedido == null || pedido.getStatus() != PedidoStatus.PAGO) {
            throw new BadRequestException("Somente pedidos pagos podem ser estornados");
        }

        // Altera status do pagamento e do pedido para estornado
        pagamento.setStatus(PagamentoStatus.ESTORNADO);
        pedido.setStatus(PedidoStatus.ESTORNADO);

        // Devolve estoque dos itens do pedido
        if (pedido.getItems() != null) {
            for (PedidoItem item : pedido.getItems()) {
                if (item != null && item.getJogo() != null && item.getQuantidade() > 0) {
                    JogoXadrez jogo = item.getJogo();
                    jogo.setEstoqueDisponivel(jogo.getEstoqueDisponivel() + item.getQuantidade());
                }
            }
        }

        // Libera o uso reservado do cupom, se houver
        CupomDesconto cupom = pedido.getCupom();
        if (cupom != null) {
            Integer usosAtual = cupom.getUsosRealizados() != null ? cupom.getUsosRealizados() : 0;
            if (usosAtual > 0) {
                cupom.setUsosRealizados(usosAtual - 1);
            }
        }

        dispararEventoEmail(TipoNotificacaoPedido.PEDIDO_ESTORNADO, pedido, pagamento);
    }

    private void dispararEventoEmail(TipoNotificacaoPedido tipo, Pedido pedido, Pagamento pagamento) {
        PedidoEmailEvent event = PedidoEmailEvent.fromEntities(tipo, pedido, pagamento);
        if (event != null) {
            pedidoEmailEvent.fire(event);
        }
    }

    /**
     * Cria uma instância de Pagamento com base no tipo do DTO recebido.
     */
    private Pagamento criarPagamentoDoCiclo(PagamentoDTO dto) {
        if (dto instanceof PagamentoPixDTO) {
            return new PagamentoPix();
        } else if (dto instanceof PagamentoBoletoDTO) {
            return new PagamentoBoleto();
        } else if (dto instanceof PagamentoCartaoCreditoDTO) {
            return new PagamentoCartaoCredito();
        } else if (dto instanceof PagamentoCartaoDebitoDTO) {
            return new PagamentoCartaoDebito();
        } else {
            throw new WebApplicationException("Tipo de pagamento desconhecido", Response.Status.BAD_REQUEST);
        }
    }

    /**
     * Preenche os dados específicos de cada tipo de pagamento.
     */
    private void preencherDadosPorTipo(Pagamento pagamento, PagamentoDTO dto) {
        if (pagamento instanceof PagamentoPix pix && dto instanceof PagamentoPixDTO) {
            // PIX: gera chavePix fictícia e QR code
            pix.setChavePix(gerarChavePixFicticia());
            // dataVencimento é 30 minutos no futuro (será tratado posteriormente se necessário)
        } else if (pagamento instanceof PagamentoBoleto boleto && dto instanceof PagamentoBoletoDTO) {
            // BOLETO: gera linha digitável e código de barras
            boleto.setLinhaDigitavel(gerarLinhaDigitavel());
            // dataVencimento é 3 dias no futuro
            boleto.setDataVencimento(LocalDate.now().plusDays(3));
        } else if (pagamento instanceof PagamentoCartaoCredito credito && dto instanceof PagamentoCartaoCreditoDTO) {
            // CARTÃO CRÉDITO: salva dados mascarados
            PagamentoCartaoCreditoDTO cartaoDto = (PagamentoCartaoCreditoDTO) dto;
            credito.setBandeira(cartaoDto.getBandeira());
            credito.setParcelas(cartaoDto.getParcelas());
            credito.setNomeTitular(cartaoDto.getNomeTitular());
            // Mascara o número do cartão, salva apenas últimos 4 dígitos
            credito.setUltimosDigitos(mascararNumeroCartao(cartaoDto.getNumeroCartao()));
            // CVV NUNCA é salvo
        } else if (pagamento instanceof PagamentoCartaoDebito debito && dto instanceof PagamentoCartaoDebitoDTO) {
            // CARTÃO DÉBITO: salva dados mascarados
            PagamentoCartaoDebitoDTO cartaoDto = (PagamentoCartaoDebitoDTO) dto;
            debito.setBanco(cartaoDto.getBanco());
            debito.setNomeTitular(cartaoDto.getNomeTitular());
            // Mascara o número do cartão, salva apenas últimos 4 dígitos
            debito.setUltimosDigitos(mascararNumeroCartao(cartaoDto.getNumeroCartao()));
            // CVV NUNCA é salvo
        }
    }

    /**
     * Gera uma chave PIX fictícia (UUID).
     */
    private String gerarChavePixFicticia() {
        return UUID.randomUUID().toString();
    }

    /**
     * Gera uma linha digitável fictícia para boleto (47 dígitos).
     */
    private String gerarLinhaDigitavel() {
        Random random = new Random();
        StringBuilder linha = new StringBuilder();
        
        for (int i = 0; i < 47; i++) {
            linha.append(random.nextInt(10));
        }
        
        return linha.toString();
    }

    /**
     * Mascara o número do cartão, retornando apenas os últimos 4 dígitos.
     */
    private String mascararNumeroCartao(String numeroCartao) {
        if (numeroCartao == null || numeroCartao.length() < 4) {
            return numeroCartao;
        }
        return numeroCartao.substring(numeroCartao.length() - 4);
    }
}
