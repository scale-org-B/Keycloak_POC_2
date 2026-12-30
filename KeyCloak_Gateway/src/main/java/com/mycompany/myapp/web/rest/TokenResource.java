package com.mycompany.myapp.web.rest;

import com.mycompany.myapp.security.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.oauth2.client.ReactiveOAuth2AuthorizedClientService;
import org.springframework.beans.factory.annotation.Autowired;
import reactor.core.publisher.Mono;

import java.util.Map;

/**
 * REST controller for providing JWT tokens to the frontend.
 */
@RestController
@RequestMapping("/api/auth")
public class TokenResource {

    private static final Logger LOG = LoggerFactory.getLogger(TokenResource.class);

    private final ReactiveOAuth2AuthorizedClientService clientService;

    @Autowired
    public TokenResource(ReactiveOAuth2AuthorizedClientService clientService) {
        this.clientService = clientService;
    }

        /**
     * {@code GET  /token} : get the current access and ID tokens.
     *
     * @return the tokens information.
     */
    @GetMapping("/token")
public Mono<ResponseEntity<Map<String, String>>> getToken() {
    LOG.debug("REST request to get tokens (access_token and id_token)");
    return SecurityUtils.getCurrentUserTokens(clientService)
        .map(tokens -> {
            String accessToken = tokens.get("access_token");
            String idToken = tokens.get("id_token");
            if (accessToken != null) {
                LOG.info("Access Token (JWT): {}", accessToken);
            }
            if (idToken != null) {
                LOG.info("ID Token (JWT): {}", idToken);
            }
            if (tokens.isEmpty()) {
                LOG.warn("No tokens found for current user");
                return ResponseEntity.status(401).<Map<String, String>>build();
            }
            return ResponseEntity.ok(tokens);
        })
        .defaultIfEmpty(ResponseEntity.status(401).<Map<String, String>>build());
}
}