package com.gestaomatriculas.security;

import com.gestaomatriculas.model.Usuario;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Date;

@Slf4j
@Component
public class JwtTokenProvider {

    /** HS256 exige chave de no mínimo 256 bits (32 bytes). */
    static final int TAMANHO_MINIMO_SEGREDO_BYTES = 32;

    private final SecretKey key;
    private final long expirationMs;
    private final TokenBlacklistService tokenBlacklistService;

    public JwtTokenProvider(
            @Value("${jwt.secret:}") String secret,
            @Value("${jwt.expiration:7200000}") long expirationMs,
            TokenBlacklistService tokenBlacklistService,
            Environment environment) {
        this.key = resolverChave(secret, environment);
        this.expirationMs = expirationMs;
        this.tokenBlacklistService = tokenBlacklistService;
    }

    /**
     * O segredo JWT NUNCA pode ter valor padrão no código: quem conhece o segredo
     * consegue assinar tokens de ADMIN.
     * - Em produção (perfil "prod") a aplicação se recusa a subir sem JWT_SECRET forte.
     * - Fora de produção, sem JWT_SECRET, gera um segredo aleatório a cada boot
     *   (seguro, porém todos os usuários são deslogados a cada reinício).
     */
    private static SecretKey resolverChave(String secret, Environment environment) {
        boolean producao = environment.acceptsProfiles(Profiles.of("prod"));

        if (secret == null || secret.isBlank()) {
            if (producao) {
                throw new IllegalStateException(
                        "JWT_SECRET não definido. Gere um com 'openssl rand -base64 48' e configure a variável de ambiente JWT_SECRET.");
            }
            log.warn("[SEGURANÇA] JWT_SECRET não definido: usando segredo aleatório temporário. "
                    + "Os tokens serão invalidados a cada reinício. Defina JWT_SECRET para sessões persistentes.");
            byte[] aleatorio = new byte[64];
            new SecureRandom().nextBytes(aleatorio);
            return Keys.hmacShaKeyFor(aleatorio);
        }

        byte[] bytes = secret.trim().getBytes(StandardCharsets.UTF_8);
        if (bytes.length < TAMANHO_MINIMO_SEGREDO_BYTES) {
            throw new IllegalStateException(
                    "JWT_SECRET muito curto (" + bytes.length + " bytes). Use no mínimo "
                            + TAMANHO_MINIMO_SEGREDO_BYTES + " bytes, ex.: 'openssl rand -base64 48'.");
        }
        return Keys.hmacShaKeyFor(bytes);
    }

    public String gerarToken(Usuario usuario) {
        Date agora = new Date();
        Date validade = new Date(agora.getTime() + expirationMs);

        var builder = Jwts.builder()
                .subject(usuario.getEmail())
                .claim("userId", usuario.getId())
                .claim("nome", usuario.getNome())
                .claim("role", usuario.getRole().name())
                .issuedAt(agora)
                .expiration(validade);

        if (usuario.getEscola() != null) {
            builder.claim("escolaId", usuario.getEscola().getId());
            builder.claim("escolaNome", usuario.getEscola().getNome());
            builder.claim("escolaSigla", usuario.getEscola().getSigla());
        }

        return builder.signWith(key).compact();
    }

    public boolean validarToken(String token) {
        try {
            if (tokenBlacklistService.isRevogado(token)) {
                return false;
            }
            Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    /**
     * Revoga apenas tokens com assinatura válida. Strings arbitrárias são ignoradas,
     * evitando que chamadas anônimas ao /logout encham a blacklist em memória.
     */
    public void revogarToken(String token) {
        if (token == null || token.trim().isEmpty()) {
            return;
        }
        try {
            Claims claims = obterClaims(token);
            tokenBlacklistService.revogarToken(token, claims.getExpiration());
        } catch (JwtException | IllegalArgumentException e) {
            log.debug("[TOKEN BLACKLIST] Token inválido ignorado no logout.");
        }
    }

    public String obterEmailDoToken(String token) {
        return obterClaims(token).getSubject();
    }

    public Claims obterClaims(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
