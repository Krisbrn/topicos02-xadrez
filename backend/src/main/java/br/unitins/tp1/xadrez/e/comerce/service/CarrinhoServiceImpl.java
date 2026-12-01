package br.unitins.tp1.xadrez.e.comerce.service;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.jwt.JsonWebToken;

import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.JogoXadrezMapper;
import br.unitins.tp1.xadrez.e.comerce.model.CarrinhoEntry;
import br.unitins.tp1.xadrez.e.comerce.model.JogoXadrez;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.repository.CarrinhoStore;
import br.unitins.tp1.xadrez.e.comerce.repository.JogoXadrezRepository;
import br.unitins.tp1.xadrez.e.comerce.util.MoneyUtil;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

@ApplicationScoped
public class CarrinhoServiceImpl implements CarrinhoService {

    @Inject
    CarrinhoStore carrinhoStore;

    @Inject
    JogoXadrezRepository jogoXadrezRepository;

    @Inject
    SecurityIdentity securityIdentity;

    @ConfigProperty(name = "app.carrinho.ttl-days", defaultValue = "30")
    long ttlDays;

    @Override
    public CarrinhoResponseDTO obterMeuCarrinho() {
        String userKey = resolveUserKey();
        return hidratarCarrinho(userKey, true);
    }

    @Override
    public CarrinhoResponseDTO adicionarItem(CarrinhoItemRequestDTO dto) {
        String userKey = resolveUserKey();
        JogoXadrez jogo = jogoXadrezRepository.findAcessivelById(dto.jogoId());

        if (jogo == null) {
            throw new NotFoundException("Jogo de xadrez não encontrado");
        }

        if (jogo.getEstoqueDisponivel() <= 0) {
            throw new BadRequestException("Este jogo está esgotado no momento");
        }

        CarrinhoEntry existente = carrinhoStore.findItem(userKey, dto.jogoId());
        int quantidadeAtual = existente != null ? existente.quantidade() : 0;
        int novaQuantidade = quantidadeAtual + dto.quantidade();

        if (novaQuantidade > jogo.getEstoqueDisponivel()) {
            throw new BadRequestException(
                    "Quantidade solicitada excede o estoque disponível ("
                            + jogo.getEstoqueDisponivel() + " unidade(s))");
        }

        Instant adicionadoEm = existente != null && existente.adicionadoEm() != null
                ? existente.adicionadoEm()
                : Instant.now();

        carrinhoStore.putItem(userKey, dto.jogoId(), new CarrinhoEntry(novaQuantidade, adicionadoEm), ttlDuration());
        return hidratarCarrinho(userKey, false);
    }

    @Override
    public CarrinhoResponseDTO atualizarQuantidade(Long jogoId, CarrinhoItemUpdateDTO dto) {
        if (dto.quantidade() == 0) {
            return removerItem(jogoId);
        }

        String userKey = resolveUserKey();
        JogoXadrez jogo = jogoXadrezRepository.findAcessivelById(jogoId);

        if (jogo == null) {
            throw new NotFoundException("Jogo de xadrez não encontrado");
        }

        if (jogo.getEstoqueDisponivel() <= 0) {
            throw new BadRequestException("Este jogo está esgotado no momento");
        }

        if (dto.quantidade() > jogo.getEstoqueDisponivel()) {
            throw new BadRequestException(
                    "Quantidade solicitada excede o estoque disponível ("
                            + jogo.getEstoqueDisponivel() + " unidade(s))");
        }

        CarrinhoEntry existente = carrinhoStore.findItem(userKey, jogoId);
        Instant adicionadoEm = existente != null && existente.adicionadoEm() != null
                ? existente.adicionadoEm()
                : Instant.now();

        carrinhoStore.putItem(userKey, jogoId, new CarrinhoEntry(dto.quantidade(), adicionadoEm), ttlDuration());
        return hidratarCarrinho(userKey, false);
    }

    @Override
    public CarrinhoResponseDTO removerItem(Long jogoId) {
        String userKey = resolveUserKey();
        carrinhoStore.removeItem(userKey, jogoId, ttlDuration());
        return hidratarCarrinho(userKey, false);
    }

    @Override
    public void limparMeuCarrinho() {
        String userKey = resolveUserKey();
        carrinhoStore.clear(userKey);
    }

    private CarrinhoResponseDTO hidratarCarrinho(String userKey, boolean renewTtlOnRead) {
        Map<Long, CarrinhoEntry> entries = carrinhoStore.findAll(userKey);

        if (entries.isEmpty()) {
            return new CarrinhoResponseDTO(
                    List.of(),
                    0,
                    0,
                    MoneyUtil.scale(BigDecimal.ZERO),
                    false,
                    null);
        }

        if (renewTtlOnRead) {
            carrinhoStore.touch(userKey, ttlDuration());
        }

        List<JogoXadrez> jogos = jogoXadrezRepository.findByIds(entries.keySet());
        Map<Long, JogoXadrez> jogosPorId = new HashMap<>();
        for (JogoXadrez jogo : jogos) {
            jogosPorId.put(jogo.getId(), jogo);
        }

        List<CarrinhoItemResponseDTO> itens = new ArrayList<>();
        BigDecimal subtotalGeral = BigDecimal.ZERO;
        int totalQuantidade = 0;
        boolean temIndisponiveis = false;

        List<Map.Entry<Long, CarrinhoEntry>> ordenados = entries.entrySet().stream()
                .sorted(Comparator.comparing(
                        e -> e.getValue().adicionadoEm() != null ? e.getValue().adicionadoEm() : Instant.EPOCH))
                .toList();

        for (Map.Entry<Long, CarrinhoEntry> entry : ordenados) {
            Long jogoId = entry.getKey();
            CarrinhoEntry cartEntry = entry.getValue();
            JogoXadrez jogo = jogosPorId.get(jogoId);

            if (jogo == null) {
                // Remove referência órfã (ex.: base recriada em desenvolvimento)
                carrinhoStore.removeItem(userKey, jogoId, ttlDuration());
                continue;
            }

            BigDecimal precoUnitario = MoneyUtil.scale(BigDecimal.valueOf(jogo.getPreco()));
            int quantidade = cartEntry.quantidade();
            BigDecimal subtotalItem = MoneyUtil.scale(precoUnitario.multiply(BigDecimal.valueOf(quantidade)));
            int estoque = Math.max(jogo.getEstoqueDisponivel(), 0);
            boolean disponivel = jogo.isAcessivelFrontend() && estoque > 0;
            boolean estoqueInsuficiente = !disponivel || quantidade > estoque;

            if (estoqueInsuficiente) {
                temIndisponiveis = true;
            }

            Tema tema = jogo.getTema();
            String temaNome = tema != null ? tema.getNome() : null;
            String temaSlug = tema != null ? tema.getSlug() : null;
            String temaCor = tema != null ? tema.getCorDestaque() : null;

            itens.add(new CarrinhoItemResponseDTO(
                    jogo.getId(),
                    jogo.getNome(),
                    jogo.getDescricao(),
                    JogoXadrezMapper.toImagemUrl(jogo),
                    temaNome,
                    temaSlug,
                    temaCor,
                    precoUnitario,
                    quantidade,
                    subtotalItem,
                    estoque,
                    disponivel,
                    estoqueInsuficiente,
                    cartEntry.adicionadoEm()));

            totalQuantidade += quantidade;
            subtotalGeral = subtotalGeral.add(subtotalItem);
        }

        Long ttlSegundos = itens.isEmpty() ? null : carrinhoStore.getTtlSeconds(userKey);

        return new CarrinhoResponseDTO(
                itens,
                itens.size(),
                totalQuantidade,
                MoneyUtil.scale(subtotalGeral),
                temIndisponiveis,
                ttlSegundos);
    }

    private String resolveUserKey() {
        if (securityIdentity != null && !securityIdentity.isAnonymous()) {
            Principal principal = securityIdentity.getPrincipal();
            if (principal instanceof JsonWebToken jwt && jwt.getSubject() != null && !jwt.getSubject().isBlank()) {
                return jwt.getSubject().trim();
            }
            if (principal != null && principal.getName() != null && !principal.getName().isBlank()) {
                return principal.getName().trim();
            }
        }
        throw new WebApplicationException("Usuário não autenticado", Response.Status.UNAUTHORIZED);
    }

    private Duration ttlDuration() {
        return Duration.ofDays(Math.max(ttlDays, 1));
    }
}
