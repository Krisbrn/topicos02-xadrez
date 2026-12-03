package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.PagamentoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.PagamentoMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import io.quarkus.panache.common.Page;
import io.quarkus.panache.common.Sort;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/me/pagamentos")
@Tag(name = "Me - Pagamento")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MePagamentosResource {

    @Inject
    UsuarioService usuarioService;

    @Inject
    PagamentoRepository pagamentoRepository;

    @GET
    public Response listarMeusPagamentos(
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("pageSize") @DefaultValue("10") int pageSize) {
        Usuario usuario = usuarioService.obterOuCriarUsuarioLocal();

        if (page < 0) page = 0;
        if (pageSize <= 0) pageSize = 10;
        if (pageSize > 100) pageSize = 100;

        var pagamentos = pagamentoRepository
                .find("pedido.usuario.id = ?1", Sort.by("dataCadastro").descending(), usuario.getId())
                .page(Page.of(page, pageSize))
                .list();

        long total = pagamentoRepository.count("pedido.usuario.id = ?1", usuario.getId());

        List<PagamentoResponseDTO> dtos = pagamentos.stream()
                .map(PagamentoMapper::toResponseDTO)
                .toList();

        return Response.ok(dtos)
                .header("X-Total-Count", total)
                .header("X-Page", page)
                .header("X-Page-Size", pageSize)
                .build();
    }
}
