package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import br.unitins.tp1.xadrez.e.comerce.DTO.PedidoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.event.PedidoEmailEvent;
import br.unitins.tp1.xadrez.e.comerce.event.TipoNotificacaoPedido;
import br.unitins.tp1.xadrez.e.comerce.model.CupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.PagamentoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoItem;
import br.unitins.tp1.xadrez.e.comerce.model.PedidoStatus;
import br.unitins.tp1.xadrez.e.comerce.model.TipoCupomDesconto;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.model.Endereco;
    import br.unitins.tp1.xadrez.e.comerce.model.EnderecoPedido;
    import br.unitins.tp1.xadrez.e.comerce.repository.CupomDescontoRepository;
    import br.unitins.tp1.xadrez.e.comerce.repository.EnderecoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoItemRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.UsuarioRepository;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Event;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class PedidoServiceImpl implements PedidoService {

    @Inject
    PedidoRepository repository;

    @Inject
    PedidoItemRepository pedidoItemRepository;

    @Inject
    UsuarioRepository usuarioRepository;

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    @Inject
    CupomDescontoRepository cupomRepository;

    @Inject
    EnderecoRepository enderecoRepository;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    Event<PedidoEmailEvent> pedidoEmailEvent;

    @Override
    public List<Pedido> findAll(int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(size, 1);
        return repository.findPageAllWithItems(safePage, safeSize);
    }

    @Override
    public Pedido findById(Long id) {
        Pedido pedido = repository.findByIdWithItems(id);

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        return pedido;
    }

    @Override
    public List<Pedido> findByUsuarioId(Long usuarioId, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.max(size, 1);
        return repository.findPageByUsuarioIdWithItems(usuarioId, safePage, safeSize);
    }

    @Override
    @Transactional
    public Pedido create(PedidoRequestDTO dto) {
        validarItens(dto.items());

        Usuario usuario = usuarioRepository.findById(dto.usuarioId());

        if (usuario == null) {
            throw new NotFoundException("Usuário não encontrado");
        }

        if (!usuario.isCadastroCompleto()) {
            throw new WebApplicationException(
                    "Você precisa completar seu cadastro antes de fazer um pedido",
                    Response.Status.PRECONDITION_FAILED);
        }

        Pedido pedido = new Pedido();
        pedido.setUsuario(usuario);
        pedido.setStatus(PedidoStatus.AGUARDANDO_PAGAMENTO);

        // Carregar endereço e criar snapshot
        if (dto.enderecoId() != null) {
            Endereco endereco = enderecoRepository.findById(dto.enderecoId());
            if (endereco == null) {
                throw new NotFoundException("Endereço não encontrado");
            }
            // Validar que o endereço pertence ao usuário
            if (!endereco.getUsuario().getId().equals(usuario.getId())) {
                throw new BadRequestException("Endereço não pertence a este usuário");
            }
            // Criar snapshot do endereço
            EnderecoPedido enderecoPedido = new EnderecoPedido();
            enderecoPedido.setRua(endereco.getRua());
            enderecoPedido.setNumero(endereco.getNumero());
            enderecoPedido.setComplemento(endereco.getComplemento());
            enderecoPedido.setCep(endereco.getCep());
            enderecoPedido.setCidade(endereco.getCidade());
            enderecoPedido.setEstado(endereco.getEstado());
            enderecoPedido.setBairro(endereco.getBairro());
            pedido.setEnderecoPedido(enderecoPedido);
        }

        CupomDesconto cupom = resolverEValidarCupom(dto.cupomCodigo(), usuario);
        if (cupom != null) {
            pedido.setCupom(cupom);
        }

        repository.persist(pedido);

        List<PedidoItem> items = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;

        for (PedidoItemRequestDTO itemDto : dto.items()) {
            JogoXadrez jogo = jogoXadrezRepository.findById(itemDto.jogoId());

            if (jogo == null) {
                throw new NotFoundException("Jogo não encontrado");
            }

            if (!jogo.isAcessivelFrontend()) {
                throw new BadRequestException("O jogo '" + jogo.getNome() + "' não está mais disponível");
            }

            if (itemDto.quantidade() <= 0) {
                throw new WebApplicationException("Quantidade deve ser maior que zero", Response.Status.BAD_REQUEST);
            }

            if (jogo.getEstoqueDisponivel() < itemDto.quantidade()) {
                throw new BadRequestException(
                        "Estoque insuficiente para '" + jogo.getNome()
                                + "' (disponível: " + jogo.getEstoqueDisponivel() + ")");
            }

            jogo.setEstoqueDisponivel(jogo.getEstoqueDisponivel() - itemDto.quantidade());

            BigDecimal precoUnitario = MoneyUtil.scale(BigDecimal.valueOf(jogo.getPreco()));

            PedidoItem item = new PedidoItem();
            item.setPedido(pedido);
            item.setJogo(jogo);
            item.setQuantidade(itemDto.quantidade());
            item.setPrecoUnitario(precoUnitario);

            pedidoItemRepository.persist(item);
            items.add(item);

            subtotal = subtotal.add(precoUnitario.multiply(BigDecimal.valueOf(item.getQuantidade())));
        }

        pedido.setItems(items);
        pedido.setSubtotal(MoneyUtil.scale(subtotal));

        BigDecimal desconto = cupom == null ? MoneyUtil.scale(BigDecimal.ZERO) : cupom.calcularDesconto(subtotal);
        pedido.setDesconto(desconto);

        if (cupom != null) {
            Integer usosAtual = cupom.getUsosRealizados() != null ? cupom.getUsosRealizados() : 0;
            cupom.setUsosRealizados(usosAtual + 1);
        }

        BigDecimal frete = MoneyUtil.scale(BigDecimal.valueOf(20));
        if (cupom != null && cupom.getTipo() == TipoCupomDesconto.FRETEGRATIS) {
            frete = MoneyUtil.scale(BigDecimal.ZERO);
        }

        BigDecimal taxas = MoneyUtil.scale(subtotal.multiply(new BigDecimal("0.05")));

        pedido.setFrete(frete);
        pedido.setTaxas(taxas);
        pedido.setValorTotal(MoneyUtil.scale(subtotal.subtract(desconto).add(frete).add(taxas)));

        return pedido;
    }

    @Override
    @Transactional
    public Pedido cancel(Long usuarioId, Long pedidoId) {
        Pedido pedido = repository.findByUsuarioAndId(usuarioId, pedidoId);

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        if (PedidoStatus.AGUARDANDO_PAGAMENTO.equals(pedido.getStatus())) {
            pedido.setStatus(PedidoStatus.CANCELADO);
            devolverEstoque(pedido);
            liberarUsoCupom(pedido);
            dispararEventoEmail(TipoNotificacaoPedido.PEDIDO_CANCELADO, pedido);
            return pedido;
        }

        if (PedidoStatus.PAGO.equals(pedido.getStatus())) {
            Pagamento pagamento = pagamentoService.findByPedidoId(pedidoId);
            if (pagamento == null || pagamento.getStatus() != PagamentoStatus.AUTORIZADO) {
                throw new WebApplicationException("Não é possível cancelar este pedido porque o pagamento ainda não foi autorizado", Response.Status.BAD_REQUEST);
            }
            // simularEstorno atualiza status do pagamento e pedido, devolve estoque e libera uso do cupom
            pagamentoService.simularEstorno(pedidoId);
            return pedido;
        }

        throw new WebApplicationException("Não é possível cancelar o pedido no status atual", Response.Status.BAD_REQUEST);
    }

    @Override
    @Transactional
    public Pedido updateStatus(Long id, PedidoStatus novoStatus) {
        if (novoStatus == null) {
            throw new BadRequestException("Status do pedido é obrigatório");
        }

        Pedido pedido = repository.findByIdWithItems(id);
        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        PedidoStatus atual = pedido.getStatus();
        if (atual == novoStatus) {
            return pedido;
        }

        boolean transicaoValida = switch (atual) {
            case PAGO -> novoStatus == PedidoStatus.ENVIADO_PARA_ENTREGA || novoStatus == PedidoStatus.ENTREGUE;
            case ENVIADO_PARA_ENTREGA -> novoStatus == PedidoStatus.ENTREGUE;
            default -> false;
        };

        if (!transicaoValida) {
            throw new BadRequestException(
                    "Transição de status inválida: não é possível alterar o pedido de " + atual + " para " + novoStatus + ".");
        }

        pedido.setStatus(novoStatus);
        if (novoStatus == PedidoStatus.ENVIADO_PARA_ENTREGA) {
            dispararEventoEmail(TipoNotificacaoPedido.PEDIDO_ENVIADO, pedido);
        } else if (novoStatus == PedidoStatus.ENTREGUE) {
            dispararEventoEmail(TipoNotificacaoPedido.PEDIDO_ENTREGUE, pedido);
        }
        return pedido;
    }

    private void dispararEventoEmail(TipoNotificacaoPedido tipo, Pedido pedido) {
        PedidoEmailEvent event = PedidoEmailEvent.fromEntities(tipo, pedido, null);
        if (event != null) {
            pedidoEmailEvent.fire(event);
        }
    }

    @Override
    public CupomDesconto resolverEValidarCupom(String cupomCodigo, Usuario usuario) {
        if (cupomCodigo == null || cupomCodigo.isBlank()) {
            return null;
        }

        String codigoLimpo = cupomCodigo.trim();
        CupomDesconto cupom = cupomRepository.find("lower(codigo) = lower(?1)", codigoLimpo).firstResult();
        if (cupom == null) {
            throw new BadRequestException("Cupom de desconto não encontrado");
        }

        validarCupom(cupom, usuario);
        return cupom;
    }

    private void devolverEstoque(Pedido pedido) {
        if (pedido.getItems() == null) {
            return;
        }
        for (PedidoItem item : pedido.getItems()) {
            if (item != null && item.getJogo() != null && item.getQuantidade() > 0) {
                JogoXadrez jogo = item.getJogo();
                jogo.setEstoqueDisponivel(jogo.getEstoqueDisponivel() + item.getQuantidade());
            }
        }
    }

    private void liberarUsoCupom(Pedido pedido) {
        CupomDesconto cupom = pedido.getCupom();
        if (cupom == null) {
            return;
        }
        Integer usosAtual = cupom.getUsosRealizados() != null ? cupom.getUsosRealizados() : 0;
        if (usosAtual > 0) {
            cupom.setUsosRealizados(usosAtual - 1);
        }
    }

    @Override
    @Transactional
    public void delete(Long id) {
        Pedido pedido = repository.findById(id);

        if (pedido == null) {
            throw new NotFoundException("Pedido não encontrado");
        }

        repository.delete(pedido);
    }

    private void validarItens(List<PedidoItemRequestDTO> items) {
        if (items == null || items.isEmpty()) {
            throw new WebApplicationException("Pedido deve conter ao menos um item", Response.Status.BAD_REQUEST);
        }
    }

    private void validarCupom(CupomDesconto cupom, Usuario usuario) {
        if (cupom == null) {
            return;
        }

        if (!cupom.isAtivo()) {
            throw new BadRequestException("Cupom inativo");
        }

        LocalDate dataValidade = cupom.getDataValidade();
        if (dataValidade != null && LocalDate.now().isAfter(dataValidade)) {
            throw new BadRequestException("Cupom expirado");
        }

        Integer usoMaximo = cupom.getUsoMaximo();
        Integer usosRealizados = cupom.getUsosRealizados() != null ? cupom.getUsosRealizados() : 0;
        if (usoMaximo != null && usosRealizados >= usoMaximo) {
            throw new BadRequestException("Cupom esgotado");
        }

        if (cupom.isPorUsuario() && usuario != null) {
            long usosDoUsuario = repository.countByUsuarioAndCupom(usuario, cupom);
            if (usosDoUsuario > 0) {
                throw new BadRequestException("Você já utilizou este cupom");
            }
        }
    }

}
