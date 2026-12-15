package com.gestaomatriculas.security;

import com.gestaomatriculas.model.Usuario;
import com.gestaomatriculas.model.enums.Role;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class JwtTokenProviderTest {

    private static final String SEGREDO_FORTE = "um-segredo-de-teste-com-mais-de-32-bytes-ok!!";

    private final TokenBlacklistService blacklist = mock(TokenBlacklistService.class);

    private static MockEnvironment ambiente(String... perfis) {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles(perfis);
        return env;
    }

    @Test
    @DisplayName("Em produção, sem JWT_SECRET a aplicação não sobe")
    void producaoSemSegredoFalha() {
        IllegalStateException ex = assertThrows(IllegalStateException.class,
                () -> new JwtTokenProvider("", 7200000, blacklist, ambiente("prod")));
        assertTrue(ex.getMessage().contains("JWT_SECRET"));
    }

    @Test
    @DisplayName("Segredo menor que 32 bytes é rejeitado em qualquer perfil")
    void segredoCurtoFalha() {
        assertThrows(IllegalStateException.class,
                () -> new JwtTokenProvider("curto", 7200000, blacklist, ambiente("dev")));
    }

    @Test
    @DisplayName("Fora de produção, sem segredo, usa chave aleatória: tokens de outra instância não valem")
    void devSemSegredoGeraChaveAleatoria() {
        JwtTokenProvider a = new JwtTokenProvider("", 7200000, blacklist, ambiente("dev"));
        JwtTokenProvider b = new JwtTokenProvider("", 7200000, blacklist, ambiente("dev"));
        String token = a.gerarToken(usuario());
        assertTrue(a.validarToken(token));
        assertFalse(b.validarToken(token));
    }

    @Test
    @DisplayName("Token assinado com outro segredo é rejeitado")
    void tokenForjadoRejeitado() {
        JwtTokenProvider atacante = new JwtTokenProvider(
                "santoandre_cultural_escolas_livres_secret_token_2026_super_secure_sigma_key",
                7200000, blacklist, ambiente("prod"));
        JwtTokenProvider servidor = new JwtTokenProvider(SEGREDO_FORTE, 7200000, blacklist, ambiente("prod"));
        assertFalse(servidor.validarToken(atacante.gerarToken(usuario())));
    }

    @Test
    @DisplayName("Logout com string arbitrária não é armazenado na blacklist")
    void logoutComTokenInvalidoIgnorado() {
        JwtTokenProvider provider = new JwtTokenProvider(SEGREDO_FORTE, 7200000, blacklist, ambiente("prod"));
        provider.revogarToken("lixo-qualquer");
        verify(blacklist, never()).revogarToken(any(), any());
    }

    private static Usuario usuario() {
        return Usuario.builder().id(1L).nome("Admin").email("admin@teste.com").role(Role.ROLE_ADMIN).ativo(true).build();
    }
}
