package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;

import br.unitins.tp1.xadrez.e.comerce.DTO.TemaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TemaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.TemaMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Tema;
import br.unitins.tp1.xadrez.e.comerce.service.TemaService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/admin/tema")
@Tag(name = "Admin - Tema")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class TemaResource {

    @Inject
    TemaService service;

    @GET
    public Response findAll(@QueryParam("incluirExcluidos") @DefaultValue("false") boolean incluirExcluidos) {
        List<TemaResponseDTO> lista = service.findAll(incluirExcluidos)
                .stream()
                .map(TemaMapper::toResponseDTO)
                .toList();
        return Response.ok(lista).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Tema tema = service.findById(id);
        return Response.ok(TemaMapper.toResponseDTO(tema)).build();
    }

    @POST
    @Transactional
    public Response create(@Valid TemaRequestDTO dto) {
        Tema criado = service.create(dto);
        return Response.status(Response.Status.CREATED)
                .entity(TemaMapper.toResponseDTO(criado))
                .build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, @Valid TemaRequestDTO dto) {
        service.update(id, dto);
        return Response.noContent().build();
    }

    @DELETE
    @Path("/{id}")
    @Transactional
    public Response delete(@PathParam("id") Long id) {
        service.delete(id);
        return Response.noContent().build();
    }

    @PATCH
    @Path("/{id}/restaurar")
    @Transactional
    public Response restaurar(@PathParam("id") Long id) {
        Tema restaurado = service.restaurar(id);
        return Response.ok(TemaMapper.toResponseDTO(restaurado)).build();
    }

    @PATCH
    @Path("/{id}/imagem")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    public Response uploadImagem(@PathParam("id") Long id, @RestForm("file") FileUpload file) {
        Tema atualizado = service.uploadImagem(id, file);
        return Response.ok(TemaMapper.toResponseDTO(atualizado)).build();
    }

    @DELETE
    @Path("/{id}/imagem")
    public Response deleteImagem(@PathParam("id") Long id) {
        service.deleteImagem(id);
        return Response.noContent().build();
    }
}
