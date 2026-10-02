package br.unitins.tp1.xadrez.e.comerce.application;

import jakarta.ws.rs.core.Application;
import org.eclipse.microprofile.openapi.annotations.OpenAPIDefinition;
import org.eclipse.microprofile.openapi.annotations.info.Info;

@OpenAPIDefinition(
    info = @Info(
        title = "Gambito Store API",
        version = "1.0.0",
        description = "API do e-commerce de xadrez Gambito Store"
    )
)
public class GambitoStoreApplication extends Application {
    // Continua vazia e elegante aqui!
}
