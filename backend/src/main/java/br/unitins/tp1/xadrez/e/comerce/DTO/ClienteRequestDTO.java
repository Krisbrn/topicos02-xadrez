package br.unitins.tp1.xadrez.e.comerce.DTO;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ClienteRequestDTO(
        @NotBlank(message = "O nome é obrigatório")
        @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres")
        String nome,

        @NotBlank(message = "O CPF é obrigatório")
        @Pattern(regexp = "^(\\d{3}\\.\\d{3}\\.\\d{3}-\\d{2}|\\d{11})$", message = "O CPF deve conter 11 dígitos, com ou sem pontuação")
        @Size(max = 20, message = "O CPF deve ter no máximo 20 caracteres")
        String cpf,

        @NotBlank(message = "O email é obrigatório")
        @Email(message = "Email inválido")
        @Size(max = 80, message = "O email deve ter no máximo 80 caracteres")
        String email,

        @NotBlank(message = "O telefone é obrigatório")
        @Pattern(regexp = "^\\(?\\d{2}\\)?\\s?\\d{4,5}-?\\d{4}$", message = "O telefone deve conter DDD e 8 ou 9 dígitos")
        @Size(max = 40, message = "O telefone deve ter no máximo 40 caracteres")
        String telefone,

        @NotNull(message = "O endereço é obrigatório")
        @Valid
        EnderecoRequestDTO endereco
) {
}
