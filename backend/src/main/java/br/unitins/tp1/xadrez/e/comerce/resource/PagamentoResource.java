package br.unitins.tp1.xadrez.e.comerce.resource;

import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import java.util.List;
import java.util.stream.Collectors;

@Path("/admin/pagamentos")
@Tag(name = "Admin - Pagamento")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class PagamentoResource {

    @Inject
    PagamentoService service;

    @Inject
    PagamentoRepository pagamentoRepository;

    /**
     * Lista todos os pagamentos do sistema (paginado).
     * 
     * @param page número da página (padrão: 0)
     * @param pageSize tamanho da página (padrão: 10)
     * @return lista paginada de pagamentos
     */
    @GET
    public Response listarTodos(
            @QueryParam("page") int page,
            @QueryParam("pageSize") int pageSize) {
        
        // Valores padrão
        if (page < 0) page = 0;
        if (pageSize <= 0) pageSize = 10;
        
        // Busca todos os pagamentos
        var pagamentos = pagamentoRepository
            .findAll(Sort.by("dataCadastro").descending())
            .page(Page.of(page, pageSize))
            .list();
        
        // Conta total
        long total = pagamentoRepository.count();
        
        // Converte para DTOs
        List<Object> dtos = pagamentos.stream()
            .map(PagamentoMapper::toResponseDTO)
            .collect(Collectors.toList());
        
        // Retorna com headers de paginação
        return Response.ok(dtos)
            .header("X-Total-Count", total)
            .header("X-Page", page)
            .header("X-Page-Size", pageSize)
            .build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Pagamento pagamento = service.findById(id);
        return Response.ok(PagamentoMapper.toResponseDTO(pagamento)).build();
    }

    /**
     * Endpoint ADMIN: Simula a confirmação/aprovação de um pagamento.
     * Transição: PENDENTE → AUTORIZADO, Pedido: AGUARDANDO_PAGAMENTO → PAGO
     */
    @POST
    @Path("/pedidos/{pedidoId}/simular-confirmar")
    public Response simularConfirmacao(@PathParam("pedidoId") Long pedidoId) {
        service.simularConfirmacao(pedidoId);
        return Response.noContent().build();
    }

    /**
     * Endpoint ADMIN: Simula a recusa de um pagamento.
     * Transição: PENDENTE → RECUSADO, Pedido permanece AGUARDANDO_PAGAMENTO
     */
    @POST
    @Path("/pedidos/{pedidoId}/simular-recusar")
    public Response simularRecusa(@PathParam("pedidoId") Long pedidoId) {
        service.simularRecusa(pedidoId);
        return Response.noContent().build();
    }

    /**
     * Endpoint ADMIN: Simula o estorno de um pagamento.
     * Transição: AUTORIZADO → ESTORNADO, Pedido: PAGO → CANCELADO
     */
    @POST
    @Path("/pedidos/{pedidoId}/simular-estornar")
    public Response simularEstorno(@PathParam("pedidoId") Long pedidoId) {
        service.simularEstorno(pedidoId);
        return Response.noContent().build();
    }
}

