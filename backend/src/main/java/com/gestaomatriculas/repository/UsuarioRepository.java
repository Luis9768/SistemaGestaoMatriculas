package com.gestaomatriculas.repository;

import com.gestaomatriculas.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByEmail(String email);
    boolean existsByEmail(String email);
    boolean existsByRole(com.gestaomatriculas.model.enums.Role role);
    List<Usuario> findByEscolaId(Long escolaId);
    List<Usuario> findByRoleOrderByNomeAsc(com.gestaomatriculas.model.enums.Role role);
}
