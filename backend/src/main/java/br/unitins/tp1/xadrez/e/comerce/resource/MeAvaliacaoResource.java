package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.AvaliacaoUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.model.Usuario;
import br.unitins.tp1.xadrez.e.comerce.service.AvaliacaoService;
import br.unitins.tp1.xadrez.e.comerce.service.UsuarioService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/me/avaliacoes")
@Tag(name = "Me - Avaliações")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MeAvaliacaoResource {

    @Inject
    UsuarioService usuarioService;

    @Inject
    AvaliacaoService avaliacaoService;

    private Usuario currentUsuario() {
        return usuarioService.obterOuCriarUsuarioLocal();
    }

    @GET
    public Response listarMinhas() {
        Usuario usuario = currentUsuario();
        return Response.ok(avaliacaoService.listarMinhasAvaliacoes(usuario.getId())).build();
    }

    @GET
    @Path("/elegibilidade/{jogoId}")
    public Response verificarElegibilidade(@PathParam("jogoId") Long jogoId) {
        Usuario usuario = currentUsuario();
        return Response.ok(avaliacaoService.verificarElegibilidade(usuario.getId(), jogoId)).build();
    }

    @POST
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    public Response criar(
            @RestForm("jogoId") Long jogoId,
            @RestForm("nota") Integer nota,
            @RestForm("titulo") String titulo,
            @RestForm("comentario") String comentario,
            @RestForm("imagens") List<FileUpload> imagens) {
        Usuario usuario = currentUsuario();
        AvaliacaoRequestDTO dto = new AvaliacaoRequestDTO(jogoId, nota, titulo, comentario);
        AvaliacaoResponseDTO criada = avaliacaoService.criar(usuario.getId(), dto, imagens);
        return Response.status(Response.Status.CREATED).entity(criada).build();
    }

    @PUT
    @Path("/{id}")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    public Response atualizar(
            @PathParam("id") Long id,
            @RestForm("nota") Integer nota,
            @RestForm("titulo") String titulo,
            @RestForm("comentario") String comentario,
            @RestForm("removerImagemIds") List<Long> removerImagemIds,
            @RestForm("imagens") List<FileUpload> novasImagens) {
        Usuario usuario = currentUsuario();
        AvaliacaoUpdateDTO dto = new AvaliacaoUpdateDTO(nota, titulo, comentario, removerImagemIds);
        AvaliacaoResponseDTO atualizada = avaliacaoService.atualizar(usuario.getId(), id, dto, novasImagens);
        return Response.ok(atualizada).build();
    }

    @DELETE
    @Path("/{id}")
    public Response excluir(@PathParam("id") Long id) {
        Usuario usuario = currentUsuario();
        avaliacaoService.excluirMinhaAvaliacao(usuario.getId(), id);
        return Response.noContent().build();
    }
}
