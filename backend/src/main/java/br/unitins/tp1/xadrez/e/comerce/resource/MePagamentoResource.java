package br.unitins.tp1.xadrez.e.comerce.resource;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.model.Pedido;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.PedidoRepository;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.NotFoundException;
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.DiscriminatorMapping;
import org.eclipse.microprofile.openapi.annotations.media.ExampleObject;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.RequestBody;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;
import io.quarkus.security.identity.SecurityIdentity;

import java.util.List;
import java.util.stream.Collectors;

@Path("/me/pedidos/{idPedido}/pagamento")
@Tag(name = "Me - Pagamento")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MePagamentoResource {

    @Inject
    SecurityIdentity securityIdentity;

    @Inject
    UsuarioService usuarioService;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    PedidoRepository pedidoRepository;

    @Inject
    PagamentoRepository pagamentoRepository;

    private Usuario currentUsuario() {
        return usuarioService.obterOuCriarUsuarioLocal();
    }

    /**
     * Retorna o pagamento de um pedido específico (verificando ownership).
     */
    @GET
    public Response getMyPagamento(@PathParam("idPedido") Long idPedido) {
        Usuario usuario = currentUsuario();
        
        // Verifica se o pedido pertence ao usuário
        Pedido pedido = pedidoRepository.findById(idPedido);
        if (pedido == null || !pedido.getUsuario().getId().equals(usuario.getId())) {
            throw new NotFoundException("Pedido não encontrado");
        }

        Pagamento pagamento = pagamentoService.findByPedidoId(idPedido);
        return Response.ok(PagamentoMapper.toResponseDTO(pagamento)).build();
    }

    /**
     * Processa um novo pagamento para um pedido.
     * Recebe um DTO polimórfico (PagamentoPixDTO, PagamentoBoletoDTO, etc).
     * Retorna o pagamento criado com dados gerados (PIX QR code, boleto linha, etc).
     * 
     * Endpoint: POST /me/pedidos/{idPedido}/pagamento
     */
    @POST
    public Response processarPagamento(
            @PathParam("idPedido") Long idPedido,
            @RequestBody(
                    description = "Selecione o método de pagamento no menu abaixo.",
                    required = true,
                    content = @Content(
                            mediaType = MediaType.APPLICATION_JSON,
                            examples = {
                                    @ExampleObject(name = "PIX", value = "{\"tipo\": \"PIX\"}"),
                                    @ExampleObject(name = "BOLETO", value = "{\"tipo\": \"BOLETO\"}"),
                                    @ExampleObject(name = "CARTAO_CREDITO", value = "{\"tipo\": \"CARTAO_CREDITO\", \"bandeira\": \"VISA\", \"parcelas\": 1, \"nomeTitular\": \"João Silva\", \"numeroCartao\": \"4111111111111111\", \"cvv\": \"123\"}"),
                                    @ExampleObject(name = "CARTAO_DEBITO", value = "{\"tipo\": \"CARTAO_DEBITO\", \"banco\": \"Banco XYZ\", \"nomeTitular\": \"João Silva\", \"numeroCartao\": \"4111111111111111\", \"cvv\": \"123\"}")
                            },
                            schema = @Schema(
                                    oneOf = {
                                            br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO.class,
                                            br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoBoletoDTO.class,
                                            br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoCreditoDTO.class,
                                            br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoDebitoDTO.class
                                    },
                                    discriminatorProperty = "tipo",
                                    discriminatorMapping = {
                                            @DiscriminatorMapping(value = "PIX", schema = br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoPixDTO.class),
                                            @DiscriminatorMapping(value = "BOLETO", schema = br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoBoletoDTO.class),
                                            @DiscriminatorMapping(value = "CARTAO_CREDITO", schema = br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoCreditoDTO.class),
                                            @DiscriminatorMapping(value = "CARTAO_DEBITO", schema = br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoCartaoDebitoDTO.class)
                                    }
                            )
                    )
            )
            @Valid PagamentoDTO dto) {
        
        Usuario usuario = currentUsuario();
        
        // Verifica se o pedido pertence ao usuário
        Pedido pedido = pedidoRepository.findById(idPedido);
        if (pedido == null || !pedido.getUsuario().getId().equals(usuario.getId())) {
            throw new NotFoundException("Pedido não encontrado");
        }

        // Processa o pagamento
        Pagamento pagamento = pagamentoService.processarPagamento(idPedido, dto);
        
        // Retorna 201 CREATED com o pagamento gerado
        return Response.status(Response.Status.CREATED)
                .entity(PagamentoMapper.toResponseDTO(pagamento))
                .build();
    }

    @GET
    @Path("/pagamentos")
    public Response listarMeusPagamentos(@QueryParam("page") int page, @QueryParam("pageSize") int pageSize) {
        Usuario usuario = currentUsuario();

        if (page < 0) page = 0;
        if (pageSize <= 0) pageSize = 10;

        var pagamentos = pagamentoRepository
            .find("pedido.usuario.id = ?1", Sort.by("dataCadastro").descending(), usuario.getId())
            .page(Page.of(page, pageSize))
            .list();

        long total = pagamentoRepository.count("pedido.usuario.id = ?1", usuario.getId());

        List<Object> dtos = pagamentos.stream().map(PagamentoMapper::toResponseDTO).collect(Collectors.toList());

        return Response.ok(dtos)
            .header("X-Total-Count", total)
            .header("X-Page", page)
            .header("X-Page-Size", pageSize)
            .build();
    }
}
