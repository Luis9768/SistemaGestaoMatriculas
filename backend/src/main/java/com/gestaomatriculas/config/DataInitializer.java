package com.gestaomatriculas.config;

import com.gestaomatriculas.model.Escola;
import com.gestaomatriculas.model.Usuario;
import com.gestaomatriculas.model.enums.Role;
import com.gestaomatriculas.repository.EscolaRepository;
import com.gestaomatriculas.repository.UsuarioRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final EscolaRepository escolaRepository;
    private final UsuarioRepository usuarioRepository;
    private final com.gestaomatriculas.repository.MatriculaRepository matriculaRepository;
    private final com.gestaomatriculas.repository.AlunoRepository alunoRepository;
    private final com.gestaomatriculas.service.MatriculaSeederService matriculaSeederService;
    private final PasswordEncoder passwordEncoder;
    private final org.springframework.cache.CacheManager cacheManager;

    private static final int TAMANHO_MINIMO_SENHA = 8;
    private static final String CARACTERES_SENHA =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

    @org.springframework.beans.factory.annotation.Value("${app.initial.password:}")
    private String initialConfiguredPassword;

    @org.springframework.beans.factory.annotation.Value("${app.initial.admin-email:luis@email.com}")
    private String initialAdminEmail;

    /**
     * Senha do administrador inicial. Sem INITIAL_USER_PASSWORD, gera uma senha aleatória
     * (exibida uma única vez no log). Nunca usa senha fixa no código.
     */
    private String resolveInitialPassword() {
        if (initialConfiguredPassword != null && !initialConfiguredPassword.isBlank()) {
            String senha = initialConfiguredPassword.trim();
            if (senha.length() < TAMANHO_MINIMO_SENHA) {
                throw new IllegalStateException("INITIAL_USER_PASSWORD deve ter no mínimo "
                        + TAMANHO_MINIMO_SENHA + " caracteres.");
            }
            return senha;
        }
        java.security.SecureRandom random = new java.security.SecureRandom();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 16; i++) {
            sb.append(CARACTERES_SENHA.charAt(random.nextInt(CARACTERES_SENHA.length())));
        }
        String gerada = sb.toString();
        log.warn("[SEGURANÇA] INITIAL_USER_PASSWORD não definido. Senha temporária gerada para {}: {} "
                + "(exibida apenas agora; troque-a no primeiro acesso).", initialAdminEmail, gerada);
        return gerada;
    }

    @Override
    public void run(String... args) {
        // 1. Inicializa apenas a estrutura das 4 Escolas Livres de Santo André se o banco estiver vazio
        if (escolaRepository.count() == 0) {
            log.info("Inicializando as 4 Escolas Livres de Santo André...");

            escolaRepository.save(Escola.builder()
                    .nome("Escola Livre de Teatro")
                    .sigla("ELT")
                    .descricao("Referência nacional na formação teatral pública e processos colaborativos.")
                    .corTema("violet")
                    .ativa(true)
                    .build());

            escolaRepository.save(Escola.builder()
                    .nome("Escola Livre de Dança")
                    .sigla("ELD")
                    .descricao("Formação e pesquisa em dança contemporânea e linguagens corporais.")
                    .corTema("rose")
                    .ativa(true)
                    .build());

            escolaRepository.save(Escola.builder()
                    .nome("Escola Livre de Cinema e Vídeo")
                    .sigla("ELCV")
                    .descricao("Capacitação audiovisual em roteiro, direção, fotografia, som e montagem.")
                    .corTema("blue")
                    .ativa(true)
                    .build());

            escolaRepository.save(Escola.builder()
                    .nome("Escola Municipal de Iniciação Artística")
                    .sigla("EMIA")
                    .descricao("Desenvolvimento de sensibilidade artística infantil e jovem dividida por faixas etárias.")
                    .corTema("amber")
                    .ativa(true)
                    .build());
        }

        // 2. Cria o administrador inicial SOMENTE se não existir nenhum ADMIN.
        //    (Antes era recriado sempre que o e-mail fixo sumia, o que permitia
        //    reaparecer um admin com senha padrão após renomear o original.)
        if (!usuarioRepository.existsByRole(Role.ROLE_ADMIN)) {
            String email = initialAdminEmail.trim().toLowerCase();
            usuarioRepository.save(Usuario.builder()
                    .nome("Administrador")
                    .email(email)
                    .senha(passwordEncoder.encode(resolveInitialPassword()))
                    .role(Role.ROLE_ADMIN)
                    .escola(null) // Acesso global
                    .ativo(true)
                    .build());
            log.info("[SEGURANÇA] Administrador inicial {} criado (nenhum ADMIN existia).", email);
        }

        // 3. Dados fictícios de demonstração: apenas com APP_SEED_ENABLED=true e banco
        //    totalmente vazio. O seeder APAGA alunos/responsáveis/presenças antes de semear.
        if (matriculaSeederService.isHabilitado()
                && matriculaRepository.count() == 0
                && alunoRepository.count() == 0) {
            log.info("[DATA INITIALIZER] Seed de demonstração habilitado e banco vazio. Semeando cenários...");
            matriculaSeederService.resetAndSeed();
        }

        // 4. Limpa todos os caches
        try {
            if (cacheManager != null) {
                cacheManager.getCacheNames().forEach(name -> {
                    org.springframework.cache.Cache c = cacheManager.getCache(name);
                    if (c != null) c.clear();
                });
                log.info("[DATA INITIALIZER] Caches sincronizados e limpos com sucesso.");
            }
        } catch (Exception e) {
            log.warn("[DATA INITIALIZER] Aviso ao limpar caches: {}", e.getMessage());
        }
    }
}
