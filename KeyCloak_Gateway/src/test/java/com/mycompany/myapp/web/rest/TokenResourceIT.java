package com.mycompany.myapp.web.rest;

import static com.mycompany.myapp.test.util.OAuth2TestUtil.TEST_USER_LOGIN;
import static com.mycompany.myapp.test.util.OAuth2TestUtil.authenticationToken;
import static com.mycompany.myapp.test.util.OAuth2TestUtil.registerAuthenticationToken;
import static org.springframework.security.test.web.reactive.server.SecurityMockServerConfigurers.*;

import com.mycompany.myapp.IntegrationTest;
import com.mycompany.myapp.repository.UserRepository;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.client.ReactiveOAuth2AuthorizedClientService;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.reactive.server.WebTestClient;

/**
 * Integration tests for the {@link TokenResource} REST controller.
 */
@AutoConfigureWebTestClient(timeout = IntegrationTest.DEFAULT_TIMEOUT)
@IntegrationTest
class TokenResourceIT {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ReactiveOAuth2AuthorizedClientService authorizedClientService;

    @Autowired
    private ClientRegistration clientRegistration;

    @Autowired
    private WebTestClient webTestClient;

    private Map<String, Object> claims;

    @BeforeEach
    void initTest() {
        claims = new HashMap<>();
        claims.put("sub", "jane");
        claims.put("email", "jane.doe@jhipster.com");
        claims.put("preferred_username", "jane");
        claims.put("given_name", "Jane");
        claims.put("family_name", "Doe");
        claims.put("email_verified", true);
    }

    @AfterEach
    void cleanup() {
        // Remove syncUserWithIdp users
        userRepository.deleteAllUserAuthorities().block();
        userRepository.deleteAll().block();
    }

    @Test
    void testGetTokenWithAuthentication() {
        webTestClient
            .mutateWith(
                mockAuthentication(registerAuthenticationToken(authorizedClientService, clientRegistration, authenticationToken(claims)))
            )
            .mutateWith(csrf())
            .get()
            .uri("/api/auth/token")
            .accept(MediaType.APPLICATION_JSON)
            .exchange()
            .expectStatus()
            .isOk()
            .expectHeader()
            .contentType(MediaType.APPLICATION_JSON_VALUE)
            .expectBody()
            .jsonPath("$.access_token")
            .exists()
            .jsonPath("$.token_type")
            .isEqualTo("Bearer");
    }

    @Test
    void testGetTokenWithoutAuthentication() {
        webTestClient
            .get()
            .uri("/api/auth/token")
            .accept(MediaType.APPLICATION_JSON)
            .exchange()
            .expectStatus()
            .is3xxRedirection(); // Should redirect to login
    }

    @Test
    @WithMockUser(TEST_USER_LOGIN)
    void testGetTokenWithMockUser() {
        // This test might not work as expected since MockUser doesn't provide OAuth2/OIDC tokens
        // but it's useful to test the endpoint accessibility
        webTestClient
            .get()
            .uri("/api/auth/token")
            .accept(MediaType.APPLICATION_JSON)
            .exchange()
            .expectStatus()
            .isBadRequest(); // Should return 400 for unsupported authentication type
    }
}
