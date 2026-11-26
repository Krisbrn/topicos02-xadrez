package br.unitins.tp1.xadrez.e.comerce.DTO;

public record AuthSessionResponseDTO(
        boolean authenticated,
        AuthUserResponseDTO user
) {
    public static AuthSessionResponseDTO unauthenticated() {
        return new AuthSessionResponseDTO(false, null);
    }
}
