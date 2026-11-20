package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.PecaRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.PecaResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.PecaMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Peca;
import br.unitins.tp1.xadrez.e.comerce.service.PecaService;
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

@Path("/admin/peca")
@Tag(name = "Admin - Peca")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class PecaResource {

    @Inject
    PecaService service;

    @GET
    public Response findAll() {
        List<Peca> pecas = service.findAll();
        List<PecaResponseDTO> lista = pecas.stream().map(PecaMapper::toResponseDTO).toList();
        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/cor/{corId}")
    public Response findByCor(@PathParam("corId") Long corId) {
        List<PecaResponseDTO> lista = service.findByCor(corId)
                .stream()
                .map(PecaMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/tipo/{tipoId}")
    public Response findByTipo(@PathParam("tipoId") Long tipoId) {
        List<PecaResponseDTO> lista = service.findByTipo(tipoId)
                .stream()
                .map(PecaMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/material/{materialId}")
    public Response findByMaterial(@PathParam("materialId") Long materialId) {
        List<PecaResponseDTO> lista = service.findByMaterial(materialId)
                .stream()
                .map(PecaMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Peca peca = service.findById(id);
        return Response.ok(PecaMapper.toResponseDTO(peca)).build();
    }

    @POST
    @Transactional
    public Response create(@Valid PecaRequestDTO dto) {
        Peca criada = service.create(dto);
        return Response.status(201).entity(PecaMapper.toResponseDTO(criada)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(@PathParam("id") Long id, @Valid PecaRequestDTO dto) {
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
        Peca atualizada = service.uploadImagem(id, file);
        return Response.ok(PecaMapper.toResponseDTO(atualizada)).build();
    }

    @DELETE
    @Path("/{id}/imagem")
    @Transactional
    public Response deleteImagem(@PathParam("id") Long id) {
        service.deleteImagem(id);
        return Response.noContent().build();
    }
}
