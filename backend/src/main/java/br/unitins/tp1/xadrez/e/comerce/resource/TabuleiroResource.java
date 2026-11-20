package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.TabuleiroResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.TabuleiroMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Tabuleiro;
import br.unitins.tp1.xadrez.e.comerce.service.TabuleiroService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;

@Path("/admin/tabuleiro")
@Tag(name = "Admin - Tabuleiro")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class TabuleiroResource {

    @Inject
    TabuleiroService service;

    @GET
    public Response findAll() {
        List<Tabuleiro> tabuleiros = service.findAll();
        List<TabuleiroResponseDTO> lista = tabuleiros.stream().map(TabuleiroMapper::toResponseDTO).toList();
        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/tamanho/{tamanho}")
    public Response findByTamanho(@PathParam("tamanho") String tamanho) {
        List<TabuleiroResponseDTO> lista = service.findByTamanho(tamanho)
                .stream()
                .map(TabuleiroMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/material/{materialId}")
    public Response findByMaterial(@PathParam("materialId") Long materialId) {
        List<TabuleiroResponseDTO> lista = service.findByMaterial(materialId)
                .stream()
                .map(TabuleiroMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Tabuleiro tabuleiro = service.findById(id);
        return Response.ok(TabuleiroMapper.toResponseDTO(tabuleiro)).build();
    }

    @POST
    @Transactional
    public Response create(@Valid TabuleiroRequestDTO dto) {
        Tabuleiro criado = service.create(dto);
        return Response.status(201).entity(TabuleiroMapper.toResponseDTO(criado)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, @Valid TabuleiroRequestDTO dto) {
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
    @Path("/{id}/imagem")
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    @Transactional
    public Response uploadImagem(@PathParam("id") Long id, @RestForm("file") FileUpload file) {
        Tabuleiro atualizado = service.uploadImagem(id, file);
        return Response.ok(TabuleiroMapper.toResponseDTO(atualizado)).build();
    }

    @DELETE
    @Path("/{id}/imagem")
    @Transactional
    public Response deleteImagem(@PathParam("id") Long id) {
        service.deleteImagem(id);
        return Response.noContent().build();
    }
}
