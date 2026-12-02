package br.unitins.tp1.xadrez.e.comerce.resource;

import org.eclipse.microprofile.openapi.annotations.tags.Tag;

import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoItemUpdateDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CarrinhoResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutPreviewResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutRequestDTO;
import br.unitins.tp1.xadrez.e.comerce.DTO.CheckoutResponseDTO;
import br.unitins.tp1.xadrez.e.comerce.service.CarrinhoService;
import br.unitins.tp1.xadrez.e.comerce.service.CheckoutService;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.validation.Valid;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

@Path("/me/carrinho")
@Tag(name = "Me - Carrinho")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
@RolesAllowed("CLIENTE")
public class MeCarrinhoResource {

    @Inject
    CarrinhoService carrinhoService;

    @Inject
    CheckoutService checkoutService;

    @GET
    public Response obterMeuCarrinho() {
        CarrinhoResponseDTO carrinho = carrinhoService.obterMeuCarrinho();
        return Response.ok(carrinho).build();
    }

    @POST
    @Path("/itens")
    public Response adicionarItem(@Valid CarrinhoItemRequestDTO dto) {
        CarrinhoResponseDTO carrinho = carrinhoService.adicionarItem(dto);
        return Response.ok(carrinho).build();
    }

    @PUT
    @Path("/itens/{jogoId}")
    public Response atualizarQuantidade(@PathParam("jogoId") Long jogoId, @Valid CarrinhoItemUpdateDTO dto) {
        CarrinhoResponseDTO carrinho = carrinhoService.atualizarQuantidade(jogoId, dto);
        return Response.ok(carrinho).build();
    }

    @DELETE
    @Path("/itens/{jogoId}")
    public Response removerItem(@PathParam("jogoId") Long jogoId) {
        CarrinhoResponseDTO carrinho = carrinhoService.removerItem(jogoId);
        return Response.ok(carrinho).build();
    }

    @DELETE
    public Response limparMeuCarrinho() {
        carrinhoService.limparMeuCarrinho();
        return Response.noContent().build();
    }

    @GET
    @Path("/checkout/preview")
    public Response previewCheckout(@QueryParam("cupomCodigo") String cupomCodigo) {
        CheckoutPreviewResponseDTO preview = checkoutService.preview(cupomCodigo);
        return Response.ok(preview).build();
    }

    @POST
    @Path("/checkout")
    public Response finalizarCheckout(@Valid CheckoutRequestDTO dto) {
        CheckoutResponseDTO response = checkoutService.finalizarCheckout(dto);
        return Response.status(Response.Status.CREATED).entity(response).build();
    }
}
