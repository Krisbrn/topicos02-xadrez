package br.unitins.tp1.xadrez.e.comerce.resource;

import java.util.List;

import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioAnalogicoRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioDigitalRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.RelogioResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.mapper.RelogioMapper;
import br.unitins.tp1.xadrez.e.comerce.model.Relogio;
import br.unitins.tp1.xadrez.e.comerce.service.RelogioService;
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
import org.eclipse.microprofile.openapi.annotations.media.Content;
import org.eclipse.microprofile.openapi.annotations.media.DiscriminatorMapping;
import org.eclipse.microprofile.openapi.annotations.media.ExampleObject;
import org.eclipse.microprofile.openapi.annotations.media.Schema;
import org.eclipse.microprofile.openapi.annotations.parameters.RequestBody;
import org.eclipse.microprofile.openapi.annotations.tags.Tag;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;

@Path("/admin/relogio")
@Tag(name = "Admin - Relogio")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("ADMIN")
public class RelogioResource {

    @Inject
    RelogioService service;

    @GET
    public Response findAll() {
        List<RelogioResponseDTO> lista = service.findAll()
                .stream()
                .map(RelogioMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @POST
    @Transactional
    public Response create(
            @RequestBody(
                    description = "Selecione o tipo de relógio no menu abaixo.",
                    required = true,
                    content = @Content(
                            mediaType = MediaType.APPLICATION_JSON,
                            examples = {
                                    @ExampleObject(name = "DIGITAL", value = "{\"tipo\": \"DIGITAL\", \"modelo\": \"Relogio Digital\", \"dimensoes\": \"4x4\", \"fabricanteId\": 1, \"incremento\": 5, \"displayDuplo\": true, \"temBuzzer\": false, \"modoTempo\": [\"FISCHER\"]}"),
                                    @ExampleObject(name = "ANALOGICO", value = "{\"tipo\": \"ANALOGICO\", \"modelo\": \"Relogio Analogico\", \"dimensoes\": \"4x4\", \"fabricanteId\": 1, \"temBandeira\": true, \"necessitaPilha\": false, \"mecanismo\": 2}")
                            },
                            schema = @Schema(
                                    oneOf = { RelogioDigitalRequestDTO.class, RelogioAnalogicoRequestDTO.class },
                                    discriminatorProperty = "tipo",
                                    discriminatorMapping = {
                                            @DiscriminatorMapping(value = "DIGITAL", schema = RelogioDigitalRequestDTO.class),
                                            @DiscriminatorMapping(value = "ANALOGICO", schema = RelogioAnalogicoRequestDTO.class)
                                    }
                            )
                    )
            )
            @Valid RelogioRequestDTO dto) {
        Relogio relogio = service.create(dto);

        return Response.status(201)
                .entity(RelogioMapper.toResponseDTO(relogio))
                .build();
    }

    @GET
    @Path("/find/marca/{marca}")
    public Response findByMarca(@PathParam("marca") String marca) {
        List<RelogioResponseDTO> lista = service.findByMarca(marca)
                .stream()
                .map(RelogioMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/find/tipo/{tipo}")
    public Response findByTipo(@PathParam("tipo") Long tipo) {
        List<RelogioResponseDTO> lista = service.findByTipo(tipo)
                .stream()
                .map(RelogioMapper::toResponseDTO)
                .toList();

        return Response.ok(lista).build();
    }

    @GET
    @Path("/{id}")
    public Response findById(@PathParam("id") Long id) {
        Relogio relogio = service.findById(id);

        return Response.ok(RelogioMapper.toResponseDTO(relogio)).build();
    }

    @PUT
    @Path("/{id}")
    @Transactional
    public Response update(
            @PathParam("id") Long id,
            @RequestBody(
                    description = "Selecione o tipo de relógio no menu abaixo.",
                    required = true,
                    content = @Content(
                            mediaType = MediaType.APPLICATION_JSON,
                            examples = {
                                    @ExampleObject(name = "DIGITAL", value = "{\"tipo\": \"DIGITAL\", \"modelo\": \"Relogio Digital\", \"dimensoes\": \"4x4\", \"fabricanteId\": 1, \"incremento\": 5, \"displayDuplo\": true, \"temBuzzer\": false, \"modoTempo\": [\"FISCHER\"]}"),
                                    @ExampleObject(name = "ANALOGICO", value = "{\"tipo\": \"ANALOGICO\", \"modelo\": \"Relogio Analogico\", \"dimensoes\": \"4x4\", \"fabricanteId\": 1, \"temBandeira\": true, \"necessitaPilha\": false, \"mecanismo\": 2}")
                            },
                            schema = @Schema(
                                    oneOf = { RelogioDigitalRequestDTO.class, RelogioAnalogicoRequestDTO.class },
                                    discriminatorProperty = "tipo",
                                    discriminatorMapping = {
                                            @DiscriminatorMapping(value = "DIGITAL", schema = RelogioDigitalRequestDTO.class),
                                            @DiscriminatorMapping(value = "ANALOGICO", schema = RelogioAnalogicoRequestDTO.class)
                                    }
                            )
                    )
            )
            @Valid RelogioRequestDTO dto) {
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
        Relogio atualizado = service.uploadImagem(id, file);
        return Response.ok(RelogioMapper.toResponseDTO(atualizado)).build();
    }

    @DELETE
    @Path("/{id}/imagem")
    @Transactional
    public Response deleteImagem(@PathParam("id") Long id) {
        service.deleteImagem(id);
        return Response.noContent().build();
    }
}

