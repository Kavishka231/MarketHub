package com.markethub.admin;

import com.markethub.user.User;
import com.markethub.user.UserRepository;
import com.markethub.user.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class InitialAdminBootstrapTests {

    private final UserRepository users = mock(UserRepository.class);
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    @Test
    void createsTheOnlyAdministratorWithAnEncodedPassword() throws Exception {
        when(users.countByRole(UserRole.ADMIN)).thenReturn(0L);
        when(users.existsByEmail("admin@example.com")).thenReturn(false);

        bootstrap(" Admin@Example.com ", "PortfolioAdmin123").run(new DefaultApplicationArguments());

        var captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(users).saveAndFlush(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getEmail()).isEqualTo("admin@example.com");
        assertThat(saved.getRole()).isEqualTo(UserRole.ADMIN);
        assertThat(encoder.matches("PortfolioAdmin123", saved.getPassword())).isTrue();
    }

    @Test
    void skipsBootstrapWhenAnAdministratorAlreadyExists() throws Exception {
        when(users.countByRole(UserRole.ADMIN)).thenReturn(1L);

        bootstrap("other@example.com", "PortfolioAdmin123")
                .run(new DefaultApplicationArguments());

        verify(users, never()).existsByEmail(any());
        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void neverElevatesAnExistingNonAdministrator() {
        when(users.countByRole(UserRole.ADMIN)).thenReturn(0L);
        when(users.existsByEmail("customer@example.com")).thenReturn(true);

        assertThatThrownBy(() -> bootstrap("customer@example.com", "PortfolioAdmin123")
                .run(new DefaultApplicationArguments()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("non-administrator");

        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void rejectsPartialOrWeakConfiguration() {
        assertThatThrownBy(() -> bootstrap("admin@example.com", "").run(new DefaultApplicationArguments()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("provided together");
        assertThatThrownBy(() -> bootstrap("admin@example.com", "short")
                .run(new DefaultApplicationArguments()))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("12-72");
    }

    private InitialAdminBootstrap bootstrap(String email, String password) {
        return new InitialAdminBootstrap(users, encoder, email, password);
    }
}
